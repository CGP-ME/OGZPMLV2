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
const candlePath=path.join(scratch,'TSLA_1m.json');
fs.writeFileSync(candlePath,JSON.stringify([{timestamp:1577977200000,open:100,high:111,low:99,close:110,volume:1000}]));
const internalsPath=path.join(root,'config/internals.json');
const syntheticInternals=JSON.parse(fs.readFileSync(internalsPath,'utf8'));
syntheticInternals.backtest.candleDataFile=candlePath;
syntheticInternals.paths.backtestOutputDir=path.join(scratch,'backtest-output');
fs.writeFileSync(internalsPath,JSON.stringify(syntheticInternals));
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
(async()=>{
 const sm=req('core/StateManager').getInstance();sm.initializeFreshState(10000,{source:'synthetic-window-end'});
 assert.equal((await sm.openPosition(1000,100,{...context('window-end'),symbol:'TSLA',executionMode:'backtest'})).success,true);
 const recorder=new BacktestRecorder({startingBalance:10000,feeModel:FeeModel.fromTradingConfig()});
 const ctx={symbol:'TSLA',timeframe:'1m',__dirname:scratch,backtestRecorder:recorder,handleMarketData:()=>({acceptedAsNew:false}),runTradingCycle:async()=>{},runtimeConfig:{execution:{broker:'alpaca',assetClass:'stocks',tradingPair:'TSLA'},mode:{execution:'backtest'},paths:{backtestOutputDir:syntheticInternals.paths.backtestOutputDir},backtest:{reportTag:'synthetic-window-end',candleDataFile:candlePath}}};
 const result=await new (req('core/BacktestRunner'))(ctx).loadHistoricalDataAndBacktest();
 assert.equal(result.success,true,JSON.stringify(result));
 const runDir=path.join(syntheticInternals.paths.backtestOutputDir,'runs');
 const report=JSON.parse(fs.readFileSync(path.join(runDir,fs.readdirSync(runDir)[0],'report-TSLA.json'),'utf8'));
 console.log('ACCOUNTING_RECEIPT_JSON='+JSON.stringify([{case:'backtest_window_end_bypasses_recorder',result,report,stateRealizedPnL:sm.get('realizedPnL'),stateEquity:sm.getEquity(),stateClosedTrades:sm.get('closedTrades'),remainingPositions:sm.get('activeTrades').size,canonicalFees:FeeModel.fromTradingConfig(),slippage:Config.get('fees.slippage')}]))
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
