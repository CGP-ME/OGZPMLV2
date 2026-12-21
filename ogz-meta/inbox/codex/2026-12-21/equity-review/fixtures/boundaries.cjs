'use strict';
const pin = require('./restore-source.cjs');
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
      const accepted = state.updateLastPrice('AAPL',mark,now+(future?600000:0));
      const correctiveAccepted = future ? state.updateLastPrice('AAPL',101,now) : null;
      const d = driver(), before = snapshot();
      const result = await submit(d,'long');
      emit(`entry-${direction}-${future?'future':'current'}-held-mark`, {
        accepted,correctiveAccepted,before,result,plans:d.plans,after:snapshot(),
        heldExecutionEvidence:d.ex._simulatedPriceEvidence(state.getLastPriceObservation('AAPL'),'AAPL',mark,now) });
    }
    reset(); await open('long','AAPL');
    const exiting = await open(direction,'MSFT',100,10), d = driver();
    now += 1000; state.updateLastPrice('MSFT',11,now);
    const before = snapshot();
    const result = await d.ex.executeTrade({action:direction==='long'?'SELL':'COVER',tradeId:exiting.orderId,
      confidence:100,exitReason:'independent_equity_review_close'}, {totalConfidence:100},11,{atr:.1,volatility:1},[],null,
      {winnerStrategy:'TimeSeriesMomentum',confidence:100,sizingMultiplier:1,marketCondition:'ranging',exitContract:contract},
      'MSFT','1m',{priceHistory:[],marketData:{...scope('MSFT'),price:11,timestamp:now},executionEventTimeMs:now,
        executionPriceEvidence:state.getLastPriceObservation('MSFT')});
    emit(`exit-${direction}-while-other-position-unpriced`, {before,result,after:snapshot(),
      closedTrades:state.get('closedTrades'),activeIds:[...state.get('activeTrades').keys()]});
  }
  for (const wanted of [0,-100]) {
    reset(1000); await open('short');
    const mark = 100+1000+state.get('realizedPnL')-wanted;
    state.updateLastPrice('AAPL',mark,now);
    const before=snapshot(),d=driver(),result=await submit(d,'long');
    emit(`nonpositive-equity-${wanted}`,{before,result,plans:d.plans,after:snapshot()});
  }
  console.log('REVIEW_RESULT '+JSON.stringify({variant:pin.variant,records,traces}));
}
main().then(()=>{Date.now=realNow;process.exit(0);},error=>{console.error(error.stack||error);Date.now=realNow;process.exit(1);});
