'use strict';
// Method-boundary diagnostics, synthetic data only; isolation launcher required.
const assert = require('assert/strict');
const path = require('path');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'));
Object.assign(process.env, { PROFILE: 'paper', ALPACA_API_KEY: 'synthetic-key', ALPACA_API_SECRET: 'synthetic-secret', KRAKEN_API_KEY: 'synthetic-key', KRAKEN_API_SECRET: 'synthetic-secret', WEBSOCKET_AUTH_TOKEN: 'synthetic-token' });
const ConfigLoader = require(path.join(root, 'foundation/ConfigLoader'));
const loaded = ConfigLoader.load({ loadDotenv: false, silent: true });
const output = { configuration: ConfigLoader.getReceipt(), boundaries: [] };
const note = (name, inputs, actual, limits) => output.boundaries.push({ name, inputs, actual, limits });

async function main() {
  const { StrategyOrchestrator } = require(path.join(root, 'core/StrategyOrchestrator'));
  const OpeningRangeBreakout = require(path.join(root, 'modules/OpeningRangeBreakout'));
  const orb = new OpeningRangeBreakout(() => loaded.config.strategies.OpeningRangeBreakout, () => loaded.config.exitContracts.OpeningRangeBreakout);
  orb.openingRange = { low: 99, high: 100 };
  const currentCandle = { t: Date.UTC(2026, 11, 1, 15), etime: Date.UTC(2026, 11, 1, 15, 15), o: 100, h: 101, l: 99.9, c: 100.5, v: 1000, symbol: 'SYNTH', timeframe: '15m' };
  const fvg = { direction: 'bullish', gapHigh: 99.8, gapLow: 99.6, midpoint: 99.7, gapPercent: 0.2, firstCandleLow: 98, firstCandleHigh: 99.6 };
  const produced = orb._generateSignal(fvg, currentCandle);
  assert.equal(produced.orderType, 'LIMIT');
  orb.update = () => produced;
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '15m' });
  const registeredOrb = orchestrator.registeredStrategies.find(s => s.name === 'OpeningRangeBreakout');
  orchestrator.registeredStrategies = [registeredOrb];
  orchestrator.strategies = [registeredOrb];
  orchestrator.builtinStrategies = new Set([registeredOrb]);
  orchestrator.symbolStrategyModules.set('OpeningRangeBreakout', new Map([['SYNTH', new Map([['15m', orb]])]]));
  const bars = Array.from({ length: 30 }, (_, i) => ({ ...currentCandle, t: currentCandle.t - (29 - i) * 900000, etime: currentCandle.etime - (29 - i) * 900000 }));
  for (const bar of bars) orchestrator.ingestMarketCandle('SYNTH', bar);
  const mtf = orchestrator.captureDecisionMtf('SYNTH', currentCandle);
  const result = orchestrator.evaluate({ atr: 1, volatility: 1, price: 100.5, trend: 'bullish', ema9: 100.2, ema20: 100 }, [], null, bars, { symbol: 'SYNTH', timeframe: '15m', price: 100.5, mtf });
  assert.equal(result.winnerStrategy, 'OpeningRangeBreakout');
  assert.equal(result.orderTypeHint, undefined);
  assert.equal(result.limitPrice, undefined);
  assert.equal(orb.state, 'DONE');
  note('orb_intent_boundary', { fvg, currentPrice: 100.5, producerLimit: produced.limitPrice },
    { producerOrderType: produced.orderType, candidateOrderType: result.allResults[0].orderTypeHint ?? null, candidateLimit: result.allResults[0].limitPrice ?? null, outputOrderType: result.orderTypeHint ?? null, outputLimit: result.limitPrice ?? null, exitContract: result.exitContract, strategyStateAfterEvaluation: orb.state },
    'Actual FVG-level generator, registered wrapper, arbitration and contract construction. ORB.update is stubbed at its signal return; no natural OR/FVG detection proof.');

  const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
  const smModule = require(path.join(root, 'core/StateManager'));
  const singleton = smModule.getInstance();
  const capturedOrders = [];
  singleton.saveBrokerOrder = async order => ({ success: true, syntheticClientOrderId: order.clientOrderId });
  singleton.updateBrokerOrder = async () => ({ success: true });
  const executor = new OrderExecutor({ orderRouter: { executionOrderOwner: () => ({ available: true }), sendOrder: async order => { capturedOrders.push({ ...order, options: { ...order.options, signal: '[synthetic capture]' } }); return { success: true, orderId: 'synthetic-order' }; } } });
  executor._reconcileBrokerExecution = async () => ({ success: true, pending: true, syntheticBoundary: true });
  await executor._submitBrokerExecution({ symbol: 'SYNTH', executionScope: { brokerId: 'synthetic', accountId: 'synthetic-account' }, decision: { action: 'BUY', decisionId: 'synthetic-decision' }, orchResult: result }, { side: 'buy', orderQuantity: 2, quantityUnit: 'shares', sizeUsd: 199.6, orderTypeHint: 'LIMIT', limitPrice: produced.limitPrice });
  assert.equal(capturedOrders[0].type, 'market');
  note('broker_order_type', { planType: 'LIMIT', planLimit: produced.limitPrice }, capturedOrders,
    'Actual submit method; ownership, broker send, persistence and reconciliation are synthetic stubs. No broker request or fill occurred.');

  const { getInstance: getECM } = require(path.join(root, 'core/ExitContractManager'));
  const ecm = getECM();
  const currentIndicators = { price: 100, rsi: 40 };
  const canonicalTrade = { action: 'BUY', direction: 'long', entryIndicators: { ema9: 100 }, regimeAtEntry: 'trending_up', exitContract: loaded.config.exitContracts.RSI2MeanReversion };
  const withoutKeys = ecm.checkInvalidationConditions(['regime_change'], canonicalTrade, currentIndicators);
  const withKeys = ecm.checkInvalidationConditions(['regime_change'], { ...canonicalTrade, entryIndicators: { regime: 'trending_up' } }, { ...currentIndicators, regime: 'trending_down' });
  assert.equal(withoutKeys.triggered, false);
  assert.equal(withKeys.triggered, true);
  note('regime_invalidation_interface', { storedEntryRegime: canonicalTrade.regimeAtEntry, currentIndicators }, { canonicalShape: withoutKeys, consumerExpectedShape: withKeys },
    'Actual invalidation method. Canonical producer field omission is established separately by TradingLoop and OrderExecutor source.');

  const StateManager = smModule.StateManager;
  const state = Object.create(StateManager.prototype);
  const trade = { id: 'synthetic-trade', orderId: 'synthetic-trade', symbol: 'SYNTH', action: 'BUY', direction: 'long', entryStrategy: 'OpeningRangeBreakout', strategy: 'OpeningRangeBreakout', entryPrice: 100, entryTime: 1000, sizeUsd: 1000, size: 1000, remainingOrderQuantity: 10, remainingOrderQuantityUnit: 'shares', tradeRevision: 1, pendingExitIntent: { intentId: 'synthetic-exit', tradeRevision: 0, lifecycleState: 'accepted', exitReason: 'take_profit' }, decisionLedger: { tradeId: 'synthetic-trade', exits: [] }, processedFillIds: [] };
  state.state = { activeTrades: new Map([[trade.id, trade]]), realizedPnL: -2, totalPnL: 0, closedTrades: [], entryPrice: 100, entryTime: 1000 };
  state.acquireLock = async () => {};
  state.releaseLock = () => {};
  state._applyStateUpdatesLocked = updates => { Object.assign(state.state, updates); return { success: true }; };
  const ledgerLogger = require(path.join(root, 'core/DecisionLedgerLogger'));
  let writtenLedger = null;
  ledgerLogger.writeOnClose = ledger => { writtenLedger = ledger; };
  const baseFill = { brokerOrderId: 'synthetic-exit-order', tradeId: trade.id, intentId: 'synthetic-exit', filledQuantityUnit: 'shares', fee: 1, expectedQuantity: 10, submittedAtMs: 2000, executionMode: 'paper', simulated: true, exitReason: 'take_profit' };
  const first = await state.applyFill({ ...baseFill, fillId: 'synthetic-fill-1', sourceEventId: 'synthetic-event-1', lifecycleState: 'partial_fill', filledQuantity: 4, filledSizeUsd: 440, fillPrice: 110, remainingQuantity: 6, expectedTradeRevision: 0, confirmedAtMs: 3000, eventTimeMs: 3000 });
  assert.equal(first.applied, true);
  const second = await state.applyFill({ ...baseFill, fillId: 'synthetic-fill-2', sourceEventId: 'synthetic-event-2', lifecycleState: 'full_fill', filledQuantity: 6, filledSizeUsd: 540, fillPrice: 90, remainingQuantity: 0, expectedTradeRevision: 2, confirmedAtMs: 4000, eventTimeMs: 4000 });
  assert.equal(second.applied, true);
  assert.equal(state.state.realizedPnL, -24);
  assert.equal(writtenLedger.outcome.pnlDollars, -60);
  assert.equal(state.state.closedTrades[0].pnl, -60);
  note('partial_fill_final_outcome', { entry: '10 shares at 100, entry fee 2', fills: ['4 at 110 fee 1', '6 at 90 fee 1'], expectedWholeTradeGross: -20, expectedWholeTradeNet: -24 }, { first, second, bookRealized: state.state.realizedPnL, ledger: writtenLedger, closedTrade: state.state.closedTrades[0] },
    'Actual applyFill, quantity/revision validation and PnL computation. In-memory state seeded; locks, atomic persistence and final ledger append stubbed. No natural signal, broker execution or crash-recovery proof.');

  const learned = [];
  const learningExecutor = new OrderExecutor({ config: { tradingMode: 'PAPER' }, patternChecker: { recordPatternResult: (features, outcome) => { learned.push(outcome); return true; } } });
  const learningTrade = { ...trade, patterns: [{ name: 'synthetic-pattern', features: Array(9).fill(0.1) }], brokerId: 'synthetic', accountId: 'synthetic-account', accountIdSource: 'config', assetClass: 'stocks', executionMode: 'paper', timeframe: '15m' };
  const a = learningExecutor._recordClosedTradePatternOutcome(learningTrade, { exitReason: 'take_profit' }, 10, 2000);
  const b = learningExecutor._recordClosedTradePatternOutcome(learningTrade, { exitReason: 'take_profit' }, -10, 3000);
  assert.equal(a && b, true);
  assert.equal(learned.length, 2);
  note('partial_fill_learning_unit', { sameTradeId: trade.id, fillReturns: [10, -10] }, { outcomeCalls: learned.length, learned },
    'Actual pattern-outcome method; memory writer captured. Source call sites establish invocation after partial as well as full exits; no real learned bank opened.');
  console.log('EXECUTION_BOUNDARY_RESULT=' + JSON.stringify(output));
}
main().then(() => process.exit(0)).catch(error => { console.error(error.stack); process.exit(1); });
