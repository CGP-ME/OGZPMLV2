'use strict';
const b = require('./bootstrap.cjs');
const {root, fs, path, assert, variant, C} = b;
const {spawnSync} = require('child_process');
const Bot = require(path.join(root, 'run-empire-v2'));
const state = require(path.join(root, 'core/StateManager')).getInstance();
const IndicatorEngine = require(path.join(root, 'core/indicators/IndicatorEngine'));
const {ExitContractManager} = require(path.join(root, 'core/ExitContractManager'));
const bot = new Bot();
bot.promoteBrokerAccountIdentity({accountId: 'synthetic-sizing-account-a'}, {brokerId: 'alpaca', source: 'isolated-review'});
const executor = bot.orderExecutor;
const now = 1798074000000;
Date.now = () => now;
const result = {variant, configuration: C.getReceipt(), actions: [], snapshots: []};
function frame(name) {
  const messages = [];
  state.dashboardWs = {readyState: 1, send: text => messages.push(JSON.parse(text))};
  assert.equal(state.broadcastToDashboard({}, {source: name}), true);
  const value = {name, message: messages.at(-1), trades: JSON.parse(JSON.stringify([...state.get('activeTrades')]))};
  result.snapshots.push(value); return value;
}
function market(symbol, price) {
  const candles = Array.from({length: 220}, (_, i) => {
    const close = price + (i - 219) * 0.002 + Math.sin(i / 5) * 0.02;
    const etime = now - (219 - i) * 900000;
    return {symbol, timeframe: '15m', t: etime - 900000, etime, o: close - 0.01, h: close + 0.03, l: close - 0.03, c: close, v: 10000 + i * 5};
  });
  const engine = new IndicatorEngine({...C.get('indicators.engine'), ...C.get('internals.indicators.engine'), symbol, tf: '15m'});
  engine.updateCandles(candles);
  const indicators = engine.getSnapshot().indicators;
  return {candles, indicators, input: {priceHistory: candles, indicators, executionPriceEvidence: {symbol, price, eventTimeMs: now}, executionEventTimeMs: now}};
}
async function entry(symbol, action, confidence, sizingMultiplier) {
  const price = symbol === 'TSLA' ? 20 : 30;
  const {candles, indicators, input} = market(symbol, price);
  const contract = new ExitContractManager().createExitContract('RSI', {}, {timeframe: '15m'});
  const decision = {action, confidence, ledgerData: {candleTimestamp: now, strategySignals: [], orchestratorDecision: {winnerStrategy: 'RSI', finalConfidence: confidence / 100, reason: 'synthetic sizing-display review'}, exitContract: contract}};
  const orch = {winnerStrategy: 'RSI', exitContract: contract, sizingMultiplier, sizingContributors: {strategy: sizingMultiplier, confluence: 1, regime: 1, learning: 1}, entryConfirmation: {requiredCount: 0, confirmedCount: 0, availableCount: 0}, marketCondition: 'ranging'};
  state.updateLastPrice(symbol, price, now, now);
  const execution = await executor.executeTrade(decision, {confidence}, price, indicators, [], null, orch, symbol, '15m', input);
  result.actions.push({name: 'entry', symbol, action, execution});
  assert.equal(execution.success, true, JSON.stringify(execution));
  const trade = state.getTradesBySymbol(symbol)[0];
  assert.ok(trade?.decisionLedger?.positionSizing, symbol + ' executor sizing receipt');
  return {trade, price, indicators, input, originalReceipt: JSON.parse(JSON.stringify(trade.decisionLedger.positionSizing))};
}
async function exit(owner, fraction) {
  const {trade, indicators} = owner;
  const price = trade.direction === 'long' ? owner.price + 1 : owner.price - 1;
  state.updateLastPrice(trade.symbol, price, now, now);
  const execution = await executor.executeTrade({action: trade.direction === 'long' ? 'SELL' : 'COVER', tradeId: trade.id, exitFraction: fraction, exitReason: 'invalidation', confidence: 80}, {confidence: 80}, price, indicators, [], null, null, trade.symbol, '15m', {executionPriceEvidence: {symbol: trade.symbol, price, eventTimeMs: now}, executionEventTimeMs: now});
  result.actions.push({name: 'exit', symbol: trade.symbol, fraction, execution});
  assert.equal(execution.success, true, JSON.stringify(execution));
}
(async () => {
  await state.initializeFreshState(10000, {source: 'isolated-entry-sizing-review'});
  frame('initial_empty');
  const long = await entry('TSLA', 'BUY', 80, 1.5);
  frame('long_entry');
  const short = await entry('NVDA', 'SELL_SHORT', 90, 0.8);
  frame('two_positions');
  if (variant === 'candidate') {
    const projection = state._buildScopedDashboardPositions();
    const before = JSON.stringify(state.getTradesBySymbol('TSLA')[0].decisionLedger.positionSizing);
    projection.find(position => position.symbol === 'TSLA').entrySizing.sizingBudget.limits.absolutePositionCapUsd = -12345;
    assert.equal(JSON.stringify(state.getTradesBySymbol('TSLA')[0].decisionLedger.positionSizing), before);
    result.projectionMutationDidNotChangeSavedReceipt = true;
  }
  await exit(long, 0.5);
  frame('partial_long_exit');
  assert.deepEqual(state.getTradesBySymbol('TSLA')[0].decisionLedger.positionSizing, long.originalReceipt);
  const legacyScope = executor._runtimeScope('COIN', {timeframe: '15m'});
  const legacyContract = new ExitContractManager().createExitContract('RSI', {}, {timeframe: '15m'});
  state.updateLastPrice('COIN', 20, now, now);
  const legacy = await state.openPosition(40, 20, {...legacyScope, symbol: 'COIN', orderId: 'legacy-without-sizing', action: 'BUY', direction: 'long', entryStrategy: 'RSI', exitContract: legacyContract, entryTime: now - 60000, entryOrderQuantity: 2, remainingOrderQuantity: 2, entryOrderQuantityUnit: 'shares', remainingOrderQuantityUnit: 'shares'});
  assert.equal(legacy.success, true, JSON.stringify(legacy));
  frame('legacy_receipt_absent');
  assert.equal(state.save().success, true);
  const child = spawnSync(process.execPath, [path.join(__dirname, 'restore.cjs'), variant], {encoding: 'utf8', maxBuffer: 4 * 1024 * 1024});
  result.coldReload = {exitCode: child.status, log: child.stdout + child.stderr};
  assert.equal(child.status, 0, result.coldReload.log);
  const line = child.stdout.split('\n').find(line => line.startsWith('RELOADED '));
  assert.ok(line, result.coldReload.log);
  result.coldReload.data = JSON.parse(line.slice(9));
  assert.deepEqual(result.coldReload.data.trades, result.snapshots.at(-1).trades);
  frame('after_reload_source_unchanged');
  await exit(long, 1);
  frame('long_removed');
  await exit(short, 1);
  frame('short_removed');
  const legacyExit = await executor.executeTrade({action: 'SELL', tradeId: 'legacy-without-sizing', exitFraction: 1, exitReason: 'invalidation', confidence: 80}, {confidence: 80}, 21, long.indicators, [], null, null, 'COIN', '15m', {executionPriceEvidence: {symbol: 'COIN', price: 21, eventTimeMs: now}, executionEventTimeMs: now});
  assert.equal(legacyExit.success, true, JSON.stringify(legacyExit));
  frame('all_positions_closed');
  if (fs.existsSync(path.join(__dirname, 'renderer.cjs'))) result.renderer = require('./renderer.cjs').run(result.snapshots, result.coldReload.data.messages.at(-1));
  result.summary = {entries: result.actions.filter(action => action.name === 'entry').length, partialAndFullExits: result.actions.filter(action => action.name === 'exit').length + 1, snapshots: result.snapshots.length, coldReload: true, renderer: result.renderer?.summary || null};
  await b.emit(result); process.exit(0);
})().catch(async error => {result.error = error.stack; result.activeTradesAtFailure = [...state.get('activeTrades')]; await b.emit(result); process.exit(1);});
