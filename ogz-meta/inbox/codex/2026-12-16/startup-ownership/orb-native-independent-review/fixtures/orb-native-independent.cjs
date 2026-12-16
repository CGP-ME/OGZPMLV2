'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
require(root + '/test/helpers/require-isolation.cjs')();
const pin = JSON.parse(fs.readFileSync(path.join(__dirname, 'pinned-source.json'), 'utf8'));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
// All replacement writes are inside the mandatory disposable source namespace.
// No production module has been imported before the exact candidate is installed.
for (const [name, source] of Object.entries(pin.candidateSources)) {
  assert.equal(sha(source), pin.candidateSha256[name], name);
  fs.writeFileSync(root + '/' + name, source);
}
require(root + '/test/fixtures/canonical-config-snapshot')();
const Config = require(root + '/foundation/ConfigLoader');
const originalGet = Config.get;
Config.get = function (key, ...rest) {
  if (key === 'strategies.soloFilter') return ['OpeningRangeBreakout'];
  return originalGet.call(Config, key, ...rest);
};
const ORB = require(root + '/modules/OpeningRangeBreakout');
const { StrategyOrchestrator } = require(root + '/core/StrategyOrchestrator');
const scope = { symbol: 'TSLA', brokerId: 'alpaca', accountId: 'review-account',
  accountIdSource: 'fixture', assetClass: 'stocks', executionMode: 'paper' };
const start = Date.parse('2026-12-16T14:30:00Z');
const minute = 60000;
const receipts = [];
let activeCase = null;

function bar(time, minutes, prices = {}, overrides = {}) {
  return { ...scope, timeframe: minutes === 60 ? '1h' : minutes + 'm',
    t: time, etime: time + minutes * minute, o: 100, h: 105, l: 95, c: 100,
    v: 1000, historyComplete: true, ...prices, ...overrides };
}
function setup({ duration = 15 } = {}) {
  const orchestrator = new StrategyOrchestrator({ mtfBaseTimeframe: '1m' });
  const settings = { ...Config.get('strategies.OpeningRangeBreakout'), orDurationMinutes: duration };
  return { orchestrator, orb: new ORB(() => settings, () => Config.get('exitContracts.OpeningRangeBreakout')) };
}
function opening(orchestrator, { at = start, duration = 15, omit = [], frame = 1,
  prices = {}, overrides = {} } = {}) {
  const rows = [];
  for (let offset = 0; offset < duration; offset += frame) {
    const row = bar(at + offset * minute, frame, prices, overrides);
    rows.push(row);
    if (!omit.includes(offset)) orchestrator.ingestMarketCandle('TSLA', row);
  }
  return rows;
}
function capture(orchestrator, entry) {
  orchestrator.ingestMarketCandle('TSLA', entry);
  return orchestrator.captureDecisionMtf('TSLA', entry);
}
function record(name, observations) { receipts.push({ name, ...observations }); }

async function main() {
  {
    activeCase = 'hour-entry-does-not-expand-opening-interval';
    const { orchestrator, orb } = setup();
    opening(orchestrator);
    const entry = bar(start - 30 * minute, 60, { h: 900, l: 10 });
    const snapshot = capture(orchestrator, entry);
    assert.equal(orb.update(entry, snapshot), null);
    const state = orb.getState();
    assert.equal(state.openingRange.high, 105);
    assert.equal(state.openingRange.low, 95);
    assert.equal(state.openingRangeCoverage.timeframe, '1m');
    assert.equal(state.openingRangeCoverage.coveredMilliseconds, 15 * minute);
    assert.equal(state.state, 'WATCHING_FOR_BREAK');
    record(activeCase, { state });
  }
  {
    activeCase = 'missing-native-minute-then-late-native-recovery';
    const { orchestrator, orb } = setup();
    const rows = opening(orchestrator, { omit: [7] });
    const first = bar(start - 30 * minute, 60);
    const oldSnapshot = capture(orchestrator, first);
    assert.equal(orb.update(first, oldSnapshot), null);
    const unavailable = structuredClone(orb.getState());
    assert.equal(unavailable.openingRange, null);
    assert.equal(unavailable.openingRangeCoverage.reason, 'native_window_incomplete');
    orchestrator.ingestMarketCandle('TSLA', rows[7]);
    assert.equal(oldSnapshot.candles['1m'].length, 14, 'captured evidence stays unchanged');
    const next = bar(start + 30 * minute, 60);
    const newSnapshot = capture(orchestrator, next);
    assert.equal(orb.update(next, newSnapshot), null);
    assert.equal(orb.getState().openingRangeCoverage.status, 'ready');
    assert.equal(orb.getState().openingRange.high, 105);
    record(activeCase, { unavailable, ready: orb.getState(), oldSnapshotRows: oldSnapshot.candles['1m'].length });
  }
  {
    activeCase = 'capture-cutoff-and-exact-closing-candle';
    const { orchestrator, orb } = setup();
    opening(orchestrator);
    const beforeEnd = bar(start + 5 * minute, 5);
    const earlySnapshot = capture(orchestrator, beforeEnd);
    assert.equal(earlySnapshot.candles['1m'].length, 10);
    assert.equal(orb.update(beforeEnd, earlySnapshot), null);
    assert.equal(orb.getState().openingRangeCoverage.reason, 'window_not_closed');
    const exactEnd = bar(start + 10 * minute, 5);
    assert.equal(orb.update(exactEnd, capture(orchestrator, exactEnd)), null);
    assert.equal(orb.getState().openingRangeCoverage.status, 'ready');
    assert.equal(orb.getState().state, 'COLLECTING_OR');
    assert.equal(orb.getState().barsSinceBreakout, 0);
    record(activeCase, { earlyCapturedMinuteCount: 10, exactCloseState: orb.getState() });
  }
  {
    activeCase = 'complete-five-minute-alternative-with-one-minute-gap';
    const { orchestrator, orb } = setup();
    opening(orchestrator, { omit: [7], prices: { h: 104, l: 96 } });
    opening(orchestrator, { frame: 5 });
    const entry = bar(start - 30 * minute, 60);
    orb.update(entry, capture(orchestrator, entry));
    assert.equal(orb.getState().openingRangeCoverage.timeframe, '5m');
    assert.equal(orb.getState().openingRange.high, 105);
    assert.equal(orb.getState().openingRange.low, 95);
    record(activeCase, { state: orb.getState() });
  }
  {
    activeCase = 'wrong-scope-and-forming-native-bars-are-excluded';
    const { orchestrator, orb } = setup();
    opening(orchestrator, { overrides: { accountId: 'other-account' }, prices: { h: 900 } });
    opening(orchestrator, { frame: 5, overrides: { historyComplete: false } });
    const entry = bar(start - 30 * minute, 60);
    const snapshot = capture(orchestrator, entry);
    assert.equal(snapshot.candles['1m'].length, 0);
    assert.equal(snapshot.candles['5m'].length, 0);
    assert.equal(orb.update(entry, snapshot), null);
    assert.equal(orb.getState().openingRange, null);
    assert.equal(orb.getState().openingRangeCoverage.reason, 'native_window_incomplete');
    record(activeCase, { state: orb.getState() });
  }
  for (const [name, at, duration] of [
    ['summer-dst-clock', Date.parse('2026-07-15T13:30:00Z'), 15],
    ['winter-clock', start, 15],
    ['configured-twenty-minute-window', start, 20],
    ['configured-seventeen-minute-window', start, 17],
  ]) {
    activeCase = name;
    const { orchestrator, orb } = setup({ duration });
    opening(orchestrator, { at, duration });
    const entry = bar(at - 30 * minute, 60, { h: 900, l: 10 });
    orb.update(entry, capture(orchestrator, entry));
    assert.equal(orb.getState().orWindowStartMs, at);
    assert.equal(orb.getState().orWindowEndMs, at + duration * minute);
    assert.equal(orb.getState().openingRangeCoverage.coveredMilliseconds, duration * minute);
    assert.equal(orb.getState().openingRange.high, 105);
    record(name, { state: orb.getState() });
  }
  {
    activeCase = 'actual-disabled-observer-callback-retains-native-range';
    const { orchestrator } = setup();
    opening(orchestrator);
    const callback = orchestrator.registeredStrategies.find(strategy => strategy.name === 'OpeningRangeBreakout');
    assert.ok(callback);
    const closed = bar(start + 10 * minute, 5);
    const snapshot = capture(orchestrator, closed);
    assert.equal(callback.evaluate({ entriesEnabled: false, priceHistory: [closed],
      extras: { symbol: 'TSLA', timeframe: '5m', mtf: snapshot } }), null);
    const actual = orchestrator.symbolStrategyModules.get('OpeningRangeBreakout').get('TSLA').get('5m');
    assert.equal(actual.getState().openingRangeCoverage.status, 'ready');
    assert.equal(actual.getState().hasPendingSignal, false);
    record(activeCase, { state: actual.getState() });
  }
  {
    activeCase = 'actual-callback-and-selection-preserve-native-range-and-limit-signal';
    const { orchestrator } = setup();
    opening(orchestrator);
    const history = [];
    const entries = [bar(start + 10 * minute, 5),
      bar(start + 15 * minute, 5, { o: 105.2, h: 106, l: 105.1, c: 105.8 }),
      bar(start + 20 * minute, 5, { o: 106, h: 108, l: 106, c: 107 }),
      bar(start + 25 * minute, 5, { o: 107, h: 109, l: 107, c: 108 })];
    const observations = [];
    for (const entry of entries) {
      history.push(entry);
      const output = orchestrator.evaluate({ atr: 1, rsi: 55 }, [],
        { currentRegime: 'trending', confidence: 1, parameters: {} }, history,
        { symbol: 'TSLA', timeframe: '5m', price: entry.c, mtf: capture(orchestrator, entry) });
      observations.push({ action: output.action, winner: output.winnerStrategy,
        orderTypeHint: output.orderTypeHint ?? null, limitPrice: output.limitPrice ?? null });
      if (entry !== entries.at(-1)) assert.equal(output.action, 'HOLD');
      else {
        assert.equal(output.winnerStrategy, 'OpeningRangeBreakout', JSON.stringify(output));
        assert.equal(output.direction, 'buy');
        const selectedResult = output.allResults.find(row => row.strategyName === 'OpeningRangeBreakout');
        assert.equal(selectedResult.orderTypeHint, 'LIMIT');
        assert.equal(selectedResult.limitPrice, 107);
        // This ORB-only tree excludes the separate entry-intent repair.
        // Preserve the actual inherited downstream omission as evidence.
        assert.equal(output.orderTypeHint, undefined);
        assert.equal(output.limitPrice, undefined);
        observations.at(-1).selectedCallbackResult = selectedResult;
        observations.at(-1).exitContract = output.exitContract;
        observations.at(-1).inheritedEntryBoundary = 'top-level order intent omitted in both base and ORB-only candidate';
        const signal = selectedResult.signalData;
        assert.equal(signal.openingRange.high, 105);
        assert.equal(signal.openingRange.low, 95);
        assert.equal(signal.limitPrice, 107);
        assert.equal(output.exitContract.stopLossPercent, signal.exitContractHint.stopLossPercent);
      }
    }
    record(activeCase, { observations });
  }
  console.log('ORB_REVIEW_RESULT=' + JSON.stringify({ complete: true,
    candidateTree: pin.reviewTree, base: pin.reviewBase, sourceSha256: pin.candidateSha256,
    caseCount: receipts.length, receipts }));
}
main().then(() => { Config.get = originalGet; process.exit(0); }).catch(error => {
  console.error('ORB_REVIEW_PARTIAL=' + JSON.stringify({ complete: false,
    candidateTree: pin.reviewTree, activeCase, receipts, error: { message: error.message, stack: error.stack } }));
  Config.get = originalGet;
  process.exit(1);
});
