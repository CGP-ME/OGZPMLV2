'use strict';

// Independent synthetic method proof. Run only through scripts/test-isolated.py.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert/strict');
const Module = require('module');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const label = process.argv[2];
assert(['base', 'candidate'].includes(label));
const pins = JSON.parse(fs.readFileSync(path.join(__dirname, 'pinned-source-v1.json')));
const loaded = {};
for (const extension of ['.js', '.json']) {
  const original = Module._extensions[extension];
  Module._extensions[extension] = (module, filename) => {
    const relative = path.relative(root, filename).replaceAll(path.sep, '/');
    if (!relative.startsWith('../') && !relative.startsWith('node_modules/') && !filename.startsWith(__dirname + path.sep)) {
      const pin = label === 'base' && relative === 'core/StateManager.js'
        ? pins.baseStateManager : pins.files[relative];
      assert(pin, `Fixture dependency not pinned: ${relative}`);
      const digest = crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
      assert.equal(digest, pin.sha256, `Source mismatch ${relative}`);
      loaded[relative] = digest;
    }
    return original(module, filename);
  };
}

process.env.PROFILE = 'backtest-all';
process.env.WEBSOCKET_AUTH_TOKEN = 'synthetic-isolated-timing-token';
process.env.BACKTEST_RUN_DESCRIPTOR_PATH = path.join(__dirname, 'descriptor-v2.json');
const WALL = Date.parse('2026-12-01T14:35:00.000Z');
const ENTRY = Date.parse('2020-06-01T14:30:00.000Z');
Date.now = () => WALL;
const config = require(path.join(root, 'foundation/ConfigLoader'));
config.load({ silent: true, loadDotenv: false });
assert.equal(config.get('mode.backtest'), true);
const { getInstance } = require(path.join(root, 'core/StateManager'));
const OrderExecutor = require(path.join(root, 'core/OrderExecutor'));
const ledgerLogger = require(path.join(root, 'core/DecisionLedgerLogger'));
const { getLedgerDir } = require(path.join(root, 'core/OutputPaths'));
const manager = getInstance();
const builder = Object.create(OrderExecutor.prototype);
const exitContract = { strategyName: 'SyntheticTiming', useStructuralExits: false,
  stopLossPercent: -1, takeProfitPercent: 2 };

async function open(id, direction, entryTime = ENTRY) {
  manager.initializeFreshState(10000, { source: 'synthetic-fill-time-proof' });
  const result = await manager.openPosition(1000, 100, {
    orderId: id, action: direction === 'long' ? 'BUY' : 'SELL_SHORT', direction,
    entryStrategy: 'SyntheticTiming', entryTime, timestamp: entryTime,
    symbol: 'SYNTH', brokerId: 'alpaca', accountId: 'synthetic-account',
    assetClass: 'stocks', executionMode: 'backtest', timeframe: '1m',
    entryOrderQuantity: 10, entryOrderQuantityUnit: 'shares',
    remainingOrderQuantity: 10, remainingOrderQuantityUnit: 'shares', exitContract,
    ledgerData: {
      candleTimestamp: entryTime, strategySignals: [],
      orchestratorDecision: { winnerStrategy: 'SyntheticTiming', finalConfidence: 0.6, reason: 'synthetic fixture' },
      positionSizing: { basePercent: 10, confidenceMultiplier: 1, confluenceMultiplier: 1,
        finalPercent: 10, finalSizeUsd: 1000, formula: 'synthetic explicit position' }, exitContract,
    },
  });
  assert.equal(result.success, true, JSON.stringify(result));
  return manager.getState().activeTrades.get(id);
}

async function reserve(id, quantity) {
  const trade = manager.getState().activeTrades.get(id);
  const result = await manager.reserveExitSlot(id, `${id}-intent`, {
    submittedAtMs: WALL - 1000, sourceEventId: `${id}-decision`,
    exitFraction: quantity / trade.remainingOrderQuantity,
    expectedRemainingQuantity: trade.remainingOrderQuantity - quantity,
    targetQuantity: quantity, stateKey: 'beScaleOutState',
  });
  assert.equal(result.reserved, true, JSON.stringify(result));
  return result.pendingExitIntent;
}

function build(id, quantity, eventTimeMs, confirmedAtMs, lifecycleState = 'full_fill') {
  const trade = manager.getState().activeTrades.get(id);
  return builder._buildExecutionFill({
    exitPlan: { tradeId: id, action: trade.direction === 'long' ? 'SELL' : 'COVER',
      remainingOrderQuantity: trade.remainingOrderQuantity, orderQuantity: trade.remainingOrderQuantity,
      exitReason: 'take_profit', triggeredBy: 'synthetic_fixture' },
    executedExitPlan: { tradeId: id, orderQuantity: quantity, quantityUnit: 'shares', executionMode: 'backtest', exitReason: 'take_profit' },
    tradeResult: { orderId: `${id}-fill-${quantity}-${eventTimeMs}` },
    fillPrice: trade.direction === 'long' ? 101 : 99, fee: 0.75,
    exitIntent: trade.pendingExitIntent, lifecycleState, confirmedAtMs, eventTimeMs, simulated: true,
  });
}

function moneyAndOperation() {
  const state = manager.getState();
  return { balance: state.balance, initialBalance: state.initialBalance, realizedPnL: state.realizedPnL,
    totalPnL: state.totalPnL, inPosition: state.inPosition, position: state.position,
    positionCount: state.positionCount, lastTradeTime: state.lastTradeTime,
    active: [...state.activeTrades.values()].map(t => ({ remainingOrderQuantity: t.remainingOrderQuantity,
      sizeUsd: t.sizeUsd, tradeRevision: t.tradeRevision, pendingExitIntent: t.pendingExitIntent,
      beScaleOutState: t.beScaleOutState })),
    closed: state.closedTrades.map(t => ({ pnl: t.pnl, pnlPercent: t.pnlPercent, direction: t.direction,
      positionEffect: t.positionEffect, entryPrice: t.entryPrice, exitPrice: t.exitPrice,
      fillId: t.fillId, lifecycleState: t.lifecycleState })) };
}

function persisted(id) {
  ledgerLogger.flush();
  const rows = fs.readdirSync(getLedgerDir()).filter(n => n.startsWith('decisions_'))
    .flatMap(n => fs.readFileSync(path.join(getLedgerDir(), n), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse));
  const result = rows.filter(r => r.tradeId === id).at(-1);
  assert(result, `Missing persisted decision ledger ${id}`);
  return result;
}

async function scenario(direction, partial, aligned = false) {
  const id = `${direction}-${partial ? 'partial' : 'full'}-${aligned ? 'aligned' : 'historical'}`;
  const entry = aligned ? WALL - 120000 : ENTRY;
  await open(id, direction, entry);
  await reserve(id, 10);
  const event1 = aligned ? WALL : ENTRY + 60000;
  const event2 = aligned ? WALL + 60000 : ENTRY + 120000;
  const fill1 = build(id, partial ? 4 : 10, event1, WALL, partial ? 'partial_fill' : 'full_fill');
  const result1 = await manager.applyFill(fill1);
  assert.equal(result1.applied, true, JSON.stringify(result1));
  const firstEconomics = moneyAndOperation();
  let firstLeg = null;
  if (partial) {
    const trade = manager.getState().activeTrades.get(id);
    firstLeg = trade.decisionLedger.exits.at(-1);
    assert.equal(firstLeg.timestamp, label === 'candidate' ? event1 : WALL);
    assert.equal(trade.pendingExitIntent.lastFillAtMs, WALL);
    // Existing normalizeBeScaleOutState omits lastUpdatedMs; compare actual state across pins.
    assert.equal(trade.remainingOrderQuantity, 6);
    const result2 = await manager.applyFill(build(id, 6, event2, WALL + 1000));
    assert.equal(result2.applied, true, JSON.stringify(result2));
  }
  const finalEvent = partial ? event2 : event1;
  const finalConfirmation = partial ? WALL + 1000 : WALL;
  const expected = label === 'candidate' ? finalEvent : finalConfirmation;
  const ledger = persisted(id);
  const closed = manager.get('closedTrades').at(-1);
  assert.equal(ledger.exits.at(-1).timestamp, expected);
  assert.equal(ledger.outcome.exitTime, expected);
  assert.equal(ledger.outcome.holdTimeMs, expected - entry);
  assert.equal(closed.closedAt, expected);
  assert.equal(closed.holdMs, expected - entry);
  assert.equal(manager.get('lastTradeTime'), finalConfirmation);
  assert.equal(manager.get('activeTrades').size, 0);
  const transaction = manager.transactionLog.at(-1);
  assert.equal(transaction.context.eventTimeMs, finalEvent);
  assert.equal(transaction.context.confirmedAtMs, finalConfirmation);
  return { id, entry, finalEvent, finalConfirmation, firstEconomics, finalEconomics: moneyAndOperation(),
    firstLeg, ledger, closed, transactionContext: transaction.context };
}

(async () => {
  const cases = [];
  for (const direction of ['long', 'short']) {
    cases.push(await scenario(direction, false));
    cases.push(await scenario(direction, true));
  }
  cases.push(await scenario('long', false, true));

  await open('invalid-event', 'long');
  await reserve('invalid-event', 10);
  const beforeInvalid = moneyAndOperation();
  const invalid = await manager.applyFill(build('invalid-event', 10, null, WALL));
  assert.equal(invalid.applied, false);
  assert.equal(invalid.code, 'FILL_INVALID_DTO');
  assert.deepEqual(moneyAndOperation(), beforeInvalid);

  await open('alternate-close', 'long');
  const alternate = await manager.closePosition(101, false, null, { tradeId: 'alternate-close', reason: 'BACKTEST_END_CLOSE' });
  assert.equal(alternate.success, true);
  const alternateLedger = persisted('alternate-close');
  assert.equal(alternateLedger.outcome.exitTime, WALL);

  console.log('RESULT_JSON ' + JSON.stringify({ label, sourceTree: label === 'candidate' ? pins.candidate : pins.base,
    config: config.getReceipt(), clocks: { ENTRY, WALL }, cases, invalid,
    alternate: { closed: manager.get('closedTrades').at(-1), ledger: alternateLedger }, loaded }));
  console.log(`PASS ${label}: five valid fill scenarios, missing-event rejection, unchanged alternate-close control`);
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
