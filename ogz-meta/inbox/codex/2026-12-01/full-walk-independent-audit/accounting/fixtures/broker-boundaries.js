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
  const sm = req('core/StateManager').getInstance();
  sm.initializeFreshState(10000,{source:'synthetic-broker-boundaries'});
  const OrderExecutor = req('core/OrderExecutor');
  const journalAttempts=[];
  let evidenceUnavailable=false;
  let partialCanceled=false;
  let sends=0;
  let savedBeforeSubmit=false;
  const router={
    normalizeSymbol:s=>s,
    executionOrderOwner:()=>({available:true}),
    sendOrder:async request=>{sends++;savedBeforeSubmit=sm.getBrokerOrders().some(o=>o.clientOrderId===request.options.clientOrderId);return{success:true,orderId:'broker-order-'+sends};},
    getExecutionOrder:async order=> evidenceUnavailable ? {available:false,reason:'synthetic_rest_unavailable'} : ({available:true,orderId:order.orderId,clientOrderId:order.clientOrderId,brokerId:order.brokerId,accountId:order.accountId,symbol:order.symbol,side:order.side,orderQuantity:order.requestedQuantity,filledAmount:partialCanceled?2:order.requestedQuantity,filledNotional:(partialCanceled?2:order.requestedQuantity)*110,status:partialCanceled?'canceled':'filled',terminal:true,brokerFee:0.23,feeSource:'synthetic_broker_actual',eventTimeMs:historical+60000,observedAtMs:Date.now(),evidenceSource:'synthetic_rest'}),
  };
  const ctx={performanceAnalyzer:new (req('core/PerformanceAnalyzer'))(),config:{tradingMode:'LIVE',enableLearning:false},paperTrading:false,backtestMode:false,backtestFast:true,executionMode:'live',orderRouter:router,runner:{journalBridge:{recordExit:r=>{journalAttempts.push(r);return true;}}}};
  const executor=new OrderExecutor(ctx);
  const tierPolicy={contract:{...contract,tpMode:'off'},profitManagement:{beScaleOut:{enabled:false},tieredExit:{enabled:true,allocationBasis:'open_tier_weight',tiers:[{name:'tier1',exitFraction:0.5,targetProfitMove:0.01},{name:'final',exitFraction:0.5,targetProfitMove:0.2}]}}};
  const id='broker-terminal-partial';
  assert.equal((await sm.openPosition(1000,100,{...context(id),executionMode:'live',frozenExitPolicy:tierPolicy})).success,true);
  partialCanceled=true;
  const terminal=await executor.executeTrade({action:'SELL',confidence:100,tradeId:id,exitFraction:0.5,exitReason:'profit_tier_1',exitIntent:{stateKey:'tierStates',tierIndex:0}},{totalConfidence:100},110,{rsi:50},[],null,null,'TEST','1m');
  assert.equal(terminal.success,true,JSON.stringify(terminal));
  const remaining=sm.get('activeTrades').get(id);
  results.push({case:'broker_terminal_partial_actual_producer',savedBeforeSubmit,sends,returned:terminal,remainingQuantity:remaining.remainingOrderQuantity,pendingExitIntent:remaining.pendingExitIntent,tierState:remaining.tierStates[0],retryPlan:req('core/ProfitExitPlanner').plan({...remaining,intentId:'retry'},{currentPrice:110}),journalExit:journalAttempts[0],stateRealizedPnL:sm.get('realizedPnL'),brokerFee:0.23,configuredExpectedFee:2.2});
  evidenceUnavailable=true;
  const unresolved=await executor.executeTrade({action:'SELL',confidence:100,tradeId:id,exitFraction:1,exitReason:'manual_close'},{totalConfidence:100},110,{rsi:50},[],null,null,'TEST','1m');
  const beforeRetry=sends;
  const retry=await executor.executeTrade({action:'SELL',confidence:100,tradeId:id,exitFraction:1,exitReason:'manual_close'},{totalConfidence:100},110,{rsi:50},[],null,null,'TEST','1m');
  results.push({case:'ambiguous_broker_evidence_keeps_reservation',unresolved,retry,sendsBeforeRetry:beforeRetry,sendsAfterRetry:sends,pendingExitIntent:sm.get('activeTrades').get(id).pendingExitIntent,persistedBrokerOrders:sm.getBrokerOrders()});
  const paper=fresh();
  assert.equal((await paper.openPosition(1000,100,{...context('cutoff-paper'),entryTime:Date.now()-60000})).success,true);
  let executed=0;
  const cutoff=new (req('core/TtpCutoffEnforcer'))({evalRuleEngine:{getTtpMarketTimeState:()=>({enabled:true,liquidationEnabled:true,currentDateET:'2026-12-01',cutoffMinute:950,currentMinuteET:951,phase:'regular',blocksNewEntries:true,inLiquidationWindow:true})},stateManager:paper,orderRouter:{getAllPositions:async()=>[]},executeTrade:async()=>{executed++;},getExitPrice:()=>110,assetClass:'stocks',symbols:['TEST'],brokerNames:['alpaca'],brokerReconciliationEnabled:true,brokerPositionReadEnabled:true,brokerOrderManagementEnabled:false});
  const cutoffResult=await cutoff.enforce();
  results.push({case:'paper_cutoff_uses_real_broker_position_truth',result:cutoffResult,exitCalls:executed,positionRemains:paper.get('activeTrades').has('cutoff-paper'),quarantine:paper.get('ttpCutoffQuarantine')});
  console.log('ACCOUNTING_RECEIPT_JSON='+JSON.stringify(results));
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
