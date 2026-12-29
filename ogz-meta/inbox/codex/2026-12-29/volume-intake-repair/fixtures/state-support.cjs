'use strict';
require(process.cwd() + '/test/helpers/require-isolation.cjs')();
const pin = { variant: process.argv[2] };
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const assert = require('assert/strict');
const root = process.cwd();
process.env.PROFILE = 'paper';
for (const name of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET']) {
  process.env[name] = 'independent-equity-review-synthetic-not-a-credential';
}
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ loadDotenv: false, silent: true });
const { StateManager, getInstance } = require(path.join(root, 'core/StateManager'));
const state = getInstance();
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const OrderRouter = require(path.join(root, 'core/OrderRouter'));
const AlpacaAdapter = require(path.join(root, 'brokers/AlpacaAdapter'));
const { subscribeTrace } = require(path.join(root, 'core/TraceSpine'));
const records = [], traces = [];
subscribeTrace(event => traces.push(event));
const realNow = Date.now;
let now = Date.parse('2026-12-18T15:05:00Z');
Date.now = () => now;
let sequence = 0;
const contract = require(path.join(root, 'core/ExitContractManager')).getInstance()
  .createExitContract('TimeSeriesMomentum', { confidence: 0.8 }, { volatility: 1, timeframe: '1m' });
const scope = symbol => ({ symbol, brokerId: 'alpaca', accountId: 'independent-review-account',
  accountIdSource: 'broker', assetClass: 'stocks', executionMode: 'paper', timeframe: '1m' });
const emit = (name, data) => {
  const record = { name, variant: pin.variant, ...data }; records.push(record);
  console.log('CASE ' + JSON.stringify(record));
};
function reset(balance = 20000) {
  now += 3600000;
  state.dashboardWs = null;
  state.initializeFreshState(balance, { source: 'independent_equity_review' });
}
async function open(direction, symbol = 'AAPL', size = 100, price = 100) {
  const orderId = `equity-review-${++sequence}`;
  const quantity = size / price;
  const result = await state.openPosition(size, price, { ...scope(symbol), orderId,
    action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction,
    entryStrategy: 'TimeSeriesMomentum', exitContract: contract,
    entryOrderQuantity: quantity, remainingOrderQuantity: quantity,
    entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
    quantityUnit: 'shares', entryTime: now, timestamp: now });
  assert.equal(result.success, true, JSON.stringify(result));
  return state.get('activeTrades').get(orderId);
}
function snapshot(callerPrice = 50000) {
  const equity = state.getEquity(callerPrice);
  const available = state.getAvailableCapital(callerPrice);
  const frames = [];
  state.dashboardWs = { readyState: 1, send: text => frames.push(JSON.parse(text)) };
  state.broadcastToDashboard({}, { source: 'independent_equity_review' });
  state.dashboardWs = null;
  return { equity, available, integrity: structuredClone(state.get('equityIntegrity')),
    pricing: state._getDashboardPricingStatus(), positions: state._buildScopedDashboardPositions(),
    frame: frames.at(-1), realizedPnL: state.get('realizedPnL'), balance: state.get('balance') };
}
function driver() {
  const adapter = new AlpacaAdapter({ apiKey: 'synthetic', apiSecret: 'synthetic', mode: 'paper', accountId: 'independent-review-account' });
  const router = new OrderRouter(); router.registerBroker(adapter, ['AAPL','MSFT','TSLA']);
  const plans = [];
  const ex = new OrderExecutor({ config: { ...loaded.config, ...scope('MSFT') },
    executionMode: 'paper', paperTrading: true, backtestMode: false, backtestFast: true,
    orderRouter: router, performanceAnalyzer: { processTrade() {} }, logTrade() {} });
  const original = ex._buildEntryPlan.bind(ex);
  ex._buildEntryPlan = args => {
    const plan = original(args);
    plans.push({ equity: args.currentEquity, available: args.currentBalance,
      positionSize: args.positionSize, plan: structuredClone(plan) });
    return plan;
  };
  return { ex, plans };
}
async function submit(d, direction, symbol = 'MSFT', price = 10) {
  now += 1000;
  state.updateLastPrice(symbol, price, now);
  const rows = Array.from({ length: 40 }, (_, i) => ({ ...scope(symbol),
    t: now - (40 - i) * 60000, etime: now - (39 - i) * 60000,
    o: price, h: price + 0.1, l: price - 0.1, c: price, v: 1000 }));
  const winner = { winnerStrategy: 'TimeSeriesMomentum', direction: direction === 'long' ? 'buy' : 'sell',
    confidence: 80, sizingMultiplier: 1, marketCondition: 'ranging', exitContract: contract };
  const decision = { action: direction === 'long' ? 'BUY' : 'SELL_SHORT', confidence: 80 };
  return d.ex.executeTrade(decision, { totalConfidence: 80 }, price,
    { atr: 0.1, volatility: 1 }, [], null, winner, symbol, '1m',
    { priceHistory: rows, marketData: rows.at(-1), executionEventTimeMs: now,
      executionPriceEvidence: state.getLastPriceObservation(symbol) });
}
async function main() {
  for (const direction of ['long','short']) {
    for (const future of [false,true]) {
      reset(); await open(direction);
      const mark = future ? (direction === 'long' ? 500 : 50) : 101;
      const eventTime = now + (future ? 600000 : 0);
      const accepted = state.updateLastPrice('AAPL',mark,eventTime);
      const poisoned = snapshot();
      const correctiveAccepted = future ? state.updateLastPrice('AAPL',101,now) : null;
      const before = snapshot(), d = driver();
      const result = await submit(d,'long');
      emit(`entry-${direction}-${future?'future':'current'}-held-mark`, {
        accepted,correctiveAccepted,poisoned,before,result,plans:d.plans,
        executionEvidence:d.ex._simulatedPriceEvidence({symbol:'AAPL',price:mark,eventTimeMs:eventTime},'AAPL',mark,now)
      });
      if (pin.variant !== 'before' && future) {
        assert.equal(accepted,false); assert.equal(poisoned.equity,null);
        assert.equal(correctiveAccepted,true);
        assert.equal(before.equity,state.get('initialBalance') + poisoned.realizedPnL + (direction==='long'?1:-1));
      }
    }
  }
  reset(); await open('long');
  // Reproduce a file written by the old writer, then exercise the real load path.
  state.state.lastPrices.set('AAPL',500); state.state.lastPriceTimes.set('AAPL',now+600000);
  assert.equal(state.save().success,true); state.load();
  const loaded=snapshot(); const correction=state.updateLastPrice('AAPL',101,now);
  emit('persisted-future-mark',{loaded,correction,after:snapshot()});
  if(pin.variant!=='before'){assert.equal(loaded.equity,null);assert.equal(correction,true);}
  reset(); state.updateLastPrice('AAPL',101,now);
  state.initializeFreshState(20000,{source:'fresh_replay_clock'});
  const fresh=state.getLastPriceObservation('AAPL');
  const replayTime=Date.parse('2020-01-01T00:00:00Z');
  const replayAccepted=state.updateLastPrice('AAPL',99,replayTime,replayTime);
  emit('fresh-replay-clock',{fresh,replayAccepted,after:state.getLastPriceObservation('AAPL')});
  if(pin.variant!=='before'){assert.equal(fresh.eventTimeMs,null);assert.equal(replayAccepted,true);}
  const hashes=Object.fromEntries(Object.keys(require.cache).filter(f=>f.startsWith(root+'/')&&!f.includes('/node_modules/'))
    .map(f=>[path.relative(root,f),crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
  console.log('PRICE_TIME_RESULT '+JSON.stringify({variant:pin.variant,hashes,records,traces}));
}
module.exports = { state, scope, reset, open, driver, submit, snapshot, traces, loaded, emit, records, getNow:()=>now };
if (require.main === module) main().then(()=>{Date.now=realNow;process.exit(0);},error=>{console.error(error.stack||error);Date.now=realNow;process.exit(1);});
