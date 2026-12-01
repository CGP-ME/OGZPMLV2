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
syntheticSettings.features.enableLearning = false;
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
  const sm = req('core/StateManager').getInstance();
  sm.initializeFreshState(10000,{source:'synthetic-executor'});
  const OrderExecutor = req('core/OrderExecutor');
  const {EnhancedPatternChecker:Enhanced} = req('core/EnhancedPatternRecognition');
  const checker = new Enhanced();
  const Performance = req('core/PerformanceAnalyzer');
  const analyzer = new Performance();
  const frames = [];
  const journalAttempts = [];
  const ctx = { config:{tradingMode:'PAPER',enableLearning:false}, paperTrading:true,backtestMode:false,backtestFast:true,
    patternChecker:checker,performanceAnalyzer:analyzer, dashboardWs:{readyState:1,send:p=>frames.push(JSON.parse(p))},
    runner:{journalBridge:{recordExit:row=>{journalAttempts.push(row);return false;}}},
    backtestRecorder:new BacktestRecorder({startingBalance:10000,feeModel:FeeModel.fromTradingConfig()}) };
  const executor = new OrderExecutor(ctx);
  const features = [0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9];
  const entryContext = {...context('executor-trade'),patterns:[{name:'synthetic-pattern',features,confidence:0.7}],confidence:70};
  assert.equal((await sm.openPosition(1000,100,entryContext)).success,true);
  const partial = await executor.executeTrade({action:'SELL',confidence:100,tradeId:'executor-trade',exitFraction:0.8,exitReason:'profit_tier_1'},{totalConfidence:100},110,{rsi:50},[],null,null,'TEST','1m');
  assert.equal(partial.success,true,JSON.stringify(partial));
  const partialBank = checker.memory.getPatternStats(features,scope);
  const final = await executor.executeTrade({action:'SELL',confidence:100,tradeId:'executor-trade',exitFraction:1,exitReason:'stop_loss'},{totalConfidence:100},90,{rsi:50},[],null,null,'TEST','1m');
  assert.equal(final.success,true,JSON.stringify(final));
  results.push({case:'executor_simulated_partial_full',partial,final,realizedPnL:sm.get('realizedPnL'),closedTrades:sm.get('closedTrades'),tradeFrames:frames.filter(f=>f.type==='trade'),
    performance:analyzer.state,bankAfterPartial:partialBank,bankAfterFull:checker.memory.getPatternStats(features,scope),
    learningConfigurationInContext:ctx.config.enableLearning,canonicalLearningConfiguration:Config.get('features.enableLearning'),journalRefusals:journalAttempts.length,brokerOrderReceipts:sm.getBrokerOrders(),recorder:JSON.parse(JSON.stringify(ctx.backtestRecorder.trades))});
  const faultId='proof-write-failure';
  assert.equal((await sm.openPosition(1000,100,{...context(faultId),patterns:[],entryTime:Date.now()-60000})).success,true);
  const oldAppend=fs.appendFileSync;
  fs.appendFileSync=function(file,...args){ if(String(file).endsWith('trading-proof.jsonl')){const e=new Error('ENOSPC synthetic proof log fault');e.code='ENOSPC';throw e;}return oldAppend.call(this,file,...args);};
  let failure;
  try{failure=await executor.executeTrade({action:'SELL',confidence:100,tradeId:faultId,exitReason:'manual_close'},{totalConfidence:100},110,{rsi:50},[],null,null,'TEST','1m');}
  finally{fs.appendFileSync=oldAppend;}
  results.push({case:'proof_write_failure_after_state_commit',returned:failure,positionStillOpen:sm.get('activeTrades').has(faultId),closedTrade:sm.get('closedTrades').find(t=>t.tradeId===faultId),performanceTradeCount:analyzer.state.totalTrades,brokerOrderReceipts:sm.getBrokerOrders()});
  const Webhook=req('core/WebhookOrderAdapter');
  const webhook=new Webhook({webhookUrl:'https://synthetic.invalid/orders',enabled:true,dryRun:false,liveTrading:true,timeout:100,entryThrottleMs:0,orderLogCap:10});
  const posted=[];
  webhook._post=async payload=>{posted.push(payload);return{status:202,body:'{"accepted":true}'};};
  const ack=await webhook.emit({action:'buy',symbol:'TEST',quantity:10,clientOrderId:'synthetic-unique'});
  webhook._post=async payload=>{posted.push(payload);throw new Error('synthetic response lost after delivery');};
  const ambiguous=await webhook.emit({action:'buy',symbol:'TEST',quantity:10,clientOrderId:'synthetic-unique'});
  results.push({case:'webhook_ack_and_ambiguity',posted,ack,ambiguous});
  await checker.cleanup();
  console.log('ACCOUNTING_RECEIPT_JSON='+JSON.stringify(results));
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
