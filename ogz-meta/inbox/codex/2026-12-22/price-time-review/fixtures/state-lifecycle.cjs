'use strict';
const pin = require('./restore-source.cjs');
const path = require('path');
const assert = require('assert/strict');
const root = process.cwd();
process.env.PROFILE = 'paper';
for (const name of ['WEBSOCKET_AUTH_TOKEN','ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET']) {
  process.env[name] = 'independent-price-time-review-synthetic-not-a-credential';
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
  state.initializeFreshState(balance, { source: 'independent_price_time_review' });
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
  state.broadcastToDashboard({}, { source: 'independent_price_time_review' });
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
  emit('configuration', { fingerprint: loaded.fingerprint, fees: ConfigLoader.get('fees') });
  for (const direction of ['long','short']) {
    for (const future of [false,true]) {
      reset(); await open(direction);
      state.updateLastPrice('AAPL',100,now,now);
      const value = future ? (direction === 'long' ? 500 : 50) : 101;
      const accepted = state.updateLastPrice('AAPL',value,now+(future?600000:0));
      now += 10;
      const correction = state.updateLastPrice('AAPL',101,now);
      const before = state.getLastPriceObservation('AAPL');
      const d=driver(); const result=await submit(d,direction);
      emit(`entry-${direction}-${future?'future':'ordinary'}`, {accepted,correction,observation:before,
        equity:state.getEquity(),available:state.getAvailableCapital(),result,
        plans:d.plans,trades:Array.from(state.get('activeTrades').values())});
    }
  }
  reset(); const t=now;
  const events=[];
  for (const [name,price,time,clock] of [
    ['at-clock',100,t,t], ['older',99,t-1,t], ['equal-revision',101,t,t],
    ['future',500,t+1,t], ['unavailable',200,null,t], ['invalid-clock',300,t+1,null],
    ['current-correction',102,t+1,t+1], ['other-symbol',50,t-1000,t]]) {
    const symbol=name==='other-symbol'?'MSFT':'AAPL';
    events.push({name,symbol,accepted:state.updateLastPrice(symbol,price,time,clock),
      observation:state.getLastPriceObservation(symbol)});
  }
  emit('admission-sequence',{events});
  reset(); state.updateLastPrice('AAPL',100,now,now);
  const old=now-86400000;
  state.initializeFreshState(20000,{source:'independent_price_time_review_reset'});
  const afterReset=state.getLastPriceObservation('AAPL');
  const accepted=state.updateLastPrice('AAPL',95,old,old);
  emit('reset-historical-clock',{afterReset,accepted,after:state.getLastPriceObservation('AAPL')});
  const fs=require('fs');
  for (const kind of ['current','future','missing','zero','invalid','stale']) {
    reset(); await open('long');
    state.updateLastPrice('AAPL',100,now,now);
    const saved=state._stateSnapshotForPersistence();
    saved.lastPrices.AAPL=kind==='future'?500:101;
    if (kind==='missing') delete saved.lastPriceTimes;
    else saved.lastPriceTimes.AAPL=kind==='future'?now+600000:kind==='zero'?0:kind==='invalid'?'bad':kind==='stale'?now-86400000:now;
    const stateFile=ConfigLoader.get('paths.stateFile'); fs.mkdirSync(path.dirname(stateFile),{recursive:true});
    fs.writeFileSync(stateFile,JSON.stringify(saved));
    const restored=new StateManager();
    const afterLoad={observation:restored.getLastPriceObservation('AAPL'),equity:restored.getEquity(),
      integrity:structuredClone(restored.get('equityIntegrity')),trades:restored.getAllTrades().length};
    const savedAfterLoad=JSON.parse(fs.readFileSync(stateFile));
    const correction=restored.updateLastPrice('AAPL',102,now+1,now+1);
    emit('restore-'+kind,{afterLoad,savedPrice:savedAfterLoad.lastPrices?.AAPL??null,
      savedTime:savedAfterLoad.lastPriceTimes?.AAPL??null,correction,
      recovered:restored.getLastPriceObservation('AAPL'),recoveredEquity:restored.getEquity()});
  }
  emit('rejection-traces',{events:traces.filter(t=>String(t.event).includes('LAST_PRICE'))});
  console.log('RESULT_JSON '+JSON.stringify({variant:pin.variant,records}));
}
main().then(()=>{Date.now=realNow;process.exit(0)},e=>{console.error(e.stack);process.exit(1)});
