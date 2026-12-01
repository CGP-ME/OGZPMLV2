'use strict';
// Synthetic evidence only. Invoke exclusively through scripts/test-isolated.py.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = process.cwd();
const req = p => require(path.join(root, p));
req('test/helpers/require-isolation.cjs');
const scratch = path.join(__dirname, 'synthetic-runtime');
fs.mkdirSync(scratch, { recursive: true });
const dotenvPath = path.join(scratch, 'synthetic.env');
fs.writeFileSync(dotenvPath, 'ALPACA_API_KEY=PK_SYNTHETIC_ACCOUNTING\nALPACA_API_SECRET=synthetic_accounting_secret\nKRAKEN_API_KEY=synthetic_accounting_key\nKRAKEN_API_SECRET=c3ludGhldGlj\nWEBSOCKET_AUTH_TOKEN=synthetic_accounting_token\n');
process.env.DOTENV_CONFIG_PATH = dotenvPath;
process.env.PROFILE = 'paper';
// Change only the launcher's disposable config copy to exercise nonzero fees.
const settingsPath = path.join(root, 'config/settings.json');
const syntheticSettings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
syntheticSettings.fees = { ...syntheticSettings.fees, model: 'percent', makerFee: 0.01, takerFee: 0.01, totalRoundTrip: 0.02 };
fs.writeFileSync(settingsPath, JSON.stringify(syntheticSettings));
const Config = req('foundation/ConfigLoader');
Config.load({ silent: true });
const { StateManager } = req('core/StateManager');
const FeeModel = req('core/FeeModel');
const BacktestRecorder = req('core/BacktestRecorder');
const TradeJournal = req('core/TradeJournal');
const results = [];
const scope = { brokerId: 'alpaca', accountId: 'synthetic-account', accountIdSource: 'broker', assetClass: 'stocks', executionMode: 'paper', symbol: 'TEST', timeframe: '1m' };
const historical = Date.UTC(2020, 0, 2, 15, 0);
const contract = { strategyName: 'synthetic-strategy', useStructuralExits: false, stopLossPercent: -2, takeProfitPercent: 3 };
function context(id, direction = 'long') {
  return { ...scope, orderId: id, action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction,
    entryStrategy: 'synthetic-strategy', exitContract: contract, entryTime: historical,
    entryOrderQuantity: 10, remainingOrderQuantity: 10, entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares',
    ledgerData: { candleTimestamp: historical, strategySignals: [], orchestratorDecision: { winnerStrategy: 'synthetic-strategy', finalConfidence: 0.7, reason: 'synthetic' },
      positionSizing: { basePercent: 10, confidenceMultiplier: 1, confluenceMultiplier: 1, finalPercent: 10, finalSizeUsd: 1000, formula: 'synthetic quantity times price' }, exitContract: contract } };
}
function fresh() {
  const sm = new StateManager();
  const r = sm.initializeFreshState(10000, { source: 'accounting-synthetic-fixture' });
  assert.equal(r.success, true);
  return sm;
}
async function exit(sm, id, intentId, quantity, price, fee, eventTime, lifecycle = 'full_fill', reserveOptions = {}) {
  let trade = sm.get('activeTrades').get(id);
  if (!trade.pendingExitIntent) {
    const reserve = await sm.reserveExitSlot(id, intentId, { submittedAtMs: Date.now(), exitFraction: quantity / trade.remainingOrderQuantity, ...reserveOptions });
    assert.equal(reserve.reserved, true, JSON.stringify(reserve));
  }
  trade = sm.get('activeTrades').get(id);
  const fill = { fillId: intentId + '-fill-' + eventTime, brokerOrderId: intentId + '-broker', tradeId: id, intentId, sourceEventId: intentId + '-event', lifecycleState: lifecycle,
    filledQuantity: quantity, filledQuantityUnit: 'shares', filledSizeUsd: quantity * price, fillPrice: price, fee,
    expectedQuantity: reserveOptions.targetQuantity ?? quantity, remainingQuantity: trade.remainingOrderQuantity - quantity,
    submittedAtMs: trade.pendingExitIntent.submittedAtMs, confirmedAtMs: Date.now(), eventTimeMs: eventTime,
    expectedTradeRevision: trade.pendingExitIntent.tradeRevision, executionMode: 'paper', simulated: true, exitReason: 'manual_close' };
  const result = await sm.applyFill(fill);
  assert.equal(result.applied, true, JSON.stringify(result));
  return { result, fill };
}
(async () => {
  const sm = fresh();
  assert.equal((await sm.openPosition(1000, 100, context('partial-trade'))).success, true);
  const entry = sm.get('activeTrades').get('partial-trade');
  const entryFee = entry.entryFee;
  const journal = new TradeJournal({ dataDir: path.join(scratch, 'journal'), scope, startingBalance: 10000, maxInMemoryTrades: 100, maxEquityPoints: 100 });
  assert(journal.recordEntry({ ...scope, orderId: 'partial-trade', direction: 'BUY', entryPrice: 100, size: 1000, usdValue: 1000, confidence: 70, fees: entryFee, timestamp: historical }));
  const first = await exit(sm, 'partial-trade', 'slice-1', 8, 110, 1, historical + 60000);
  assert(journal.recordExit({ orderId: 'partial-trade', fillId: first.fill.fillId, exitPrice: 110, exitSize: 800, pnl: 80, fees: 1, reason: 'manual_close', exitTimestamp: historical + 60000 }));
  const second = await exit(sm, 'partial-trade', 'slice-2', 2, 90, 1, historical + 120000);
  assert(journal.recordExit({ orderId: 'partial-trade', fillId: second.fill.fillId, exitPrice: 90, exitSize: 200, pnl: -20, fees: 1, reason: 'manual_close', exitTimestamp: historical + 120000 }));
  const messages = [];
  sm.dashboardWs = { readyState: 1, send: payload => messages.push(JSON.parse(payload)) };
  sm.broadcastToDashboard({}, { source: 'synthetic-fixture' });
  results.push({ case: 'partial_then_full_closure', entryFee, expectedTradeGross: 60, expectedTradeNet: 58 - entryFee,
    stateRealizedPnL: sm.get('realizedPnL'), stateClosedTrade: sm.get('closedTrades')[0], dashboard: messages,
    journalNet: journal.getSnapshot().netPnl, journalCount: journal.getSnapshot().totalTrades, journalRows: journal.getSnapshot().recentTrades,
    expectedHistoricalClose: historical + 120000, actualLastTradeTime: sm.get('lastTradeTime') });
  const pct = FeeModel.percent({ makerFee: 0.01, takerFee: 0.01 });
  const minFee = new FeeModel({ model: 'per_share_minimum', perShare: 0.001, minOrderFee: 1 });
  const rec = new BacktestRecorder({ startingBalance: 10000, feeModel: minFee });
  const scoped = { ...scope, executionMode: 'backtest', scopeKey: 'backtest:alpaca:synthetic-account:stocks:TEST:1m' };
  for (const [q, price, partial] of [[8,110,true],[2,90,false]]) {
    rec.recordTrade({ ...scoped, tradeId: 'one-entry-two-exits', direction: 'long', entryPrice: 100, exitPrice: price,
      closedOrderQuantity: q, entryOrderQuantity: 10, quantityUnit: 'shares', isPartialClose: partial });
  }
  results.push({ case: 'recorder_minimum_entry_fee_allocation', correctTotalFees: minFee.calculateOrderFee({notionalUsd:1000,quantity:10,side:'entry'}) + 2,
    recordedTotalFees: rec.trades.reduce((a,t)=>a+t.feesDollars,0), recordedNet: rec.balance-10000, rows: rec.trades });
  const short = fresh();
  assert.equal((await short.openPosition(1000,100,context('short-trade','short'))).success,true);
  const before = short.get('realizedPnL');
  const actualFee = FeeModel.fromTradingConfig();
  const closed = await short.closePosition(90,false,null,{tradeId:'short-trade',reason:'BACKTEST_END_CLOSE'});
  assert.equal(closed.success,true,JSON.stringify(closed));
  results.push({ case:'legacy_short_close_fee', configuredFeeModel:actualFee, expectedExitNotional:900, usedExitNotional:1100,
    expectedExitFee:actualFee.calculateOrderFee({notionalUsd:900,quantity:10,side:'exit'}), observedExitFee:100-(short.get('realizedPnL')-before), closed,
    illustrativeOnePercentFees:{correct:pct.calculateOrderFee({notionalUsd:900,quantity:10,side:'exit'}),actualFormula:pct.calculateOrderFee({notionalUsd:1100,quantity:10,side:'exit'})} });
  const marks = fresh();
  assert.equal((await marks.openPosition(1000,100,context('unmarked-trade'))).success,true);
  results.push({case:'cross_symbol_equity_fallback', callerPriceForOtherAsset:50000, targetEntryPrice:100, equity:marks.getEquity(50000), integrity:marks.get('equityIntegrity')});
  const planner = req('core/ProfitExitPlanner');
  const tierPolicy = { contract: { ...contract, tpMode: 'off' }, profitManagement: { beScaleOut: { enabled:false }, tieredExit: {enabled:true,allocationBasis:'open_tier_weight',tiers:[{name:'tier1',exitFraction:0.5,targetProfitMove:0.01},{name:'final',exitFraction:0.5,targetProfitMove:0.2}]} } };
  for (const terminalOnFirstObservation of [true,false]) {
    const tier = fresh();
    const id = terminalOnFirstObservation ? 'terminal-partial' : 'cancel-retry';
    assert.equal((await tier.openPosition(1000,100,{...context(id),frozenExitPolicy:tierPolicy})).success,true);
    const firstPlan = planner.plan({...tier.get('activeTrades').get(id),intentId:'tier-attempt-1'},{currentPrice:110});
    await exit(tier,id,'tier-attempt-1',2,110,0,historical+60000,terminalOnFirstObservation?'full_fill':'partial_fill',{stateKey:'tierStates',tierIndex:0,exitFraction:firstPlan.exitFraction,targetQuantity:5});
    const released = await tier.releaseExitSlot(id,'tier-attempt-1',{reason:'broker_order_canceled'});
    const remaining = tier.get('activeTrades').get(id);
    const retryPlan = planner.plan({...remaining,intentId:'tier-attempt-2'},{currentPrice:110});
    results.push({case:'tier_partial_cancel',terminalOnFirstObservation,firstPlan,released,remainingQuantity:remaining.remainingOrderQuantity,tierState:remaining.tierStates[0],retryPlan,retryOrderQuantity:retryPlan.exitFraction===null?null:retryPlan.exitFraction*remaining.remainingOrderQuantity,originalTargetQuantity:5,alreadyFilledQuantity:2,unfilledOriginalTarget:3});
  }
  console.log('ACCOUNTING_RECEIPT_JSON=' + JSON.stringify(results));
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
