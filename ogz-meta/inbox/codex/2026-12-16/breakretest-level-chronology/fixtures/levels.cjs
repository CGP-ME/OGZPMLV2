'use strict';

// Synthetic native candles; actual public update/observe methods throughout.
// No strategy method or accumulator is replaced. Run only via test-isolated.py.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const BreakAndRetest = require(path.join(root, 'modules/BreakAndRetest.js'));
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const config = settings.strategies.BreakRetest;
const exitConfig = settings.exitContracts.BreakRetest;
const mode = process.argv[2];
assert(['before', 'after'].includes(mode));
const checks = [];
const cases = [];
const hashFile = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
const flat = [99, 100, 98, 99];
const breaker = [99, 101, 98.9, 100.8];
const retest = [100.7, 100.8, 100.25, 100.5];
const rest = [100.5, 100.85, 100.4, 100.6];
const confirmation = [100.6, 102.2, 99.8, 102];
const priceFor = (price, side) => side === 'long' ? price : 200 - price;
const state = strategy => JSON.parse(JSON.stringify(strategy));

function candle(index, values, side) {
  const [open, high, low, close] = values;
  const row = side === 'long' ? { o: open, h: high, l: low, c: close, v: 100 }
    : { o: 200 - open, h: 200 - low, l: 200 - high, c: 200 - close, v: 100 };
  row.t = 1797292800000 + index * 900000;
  assert(row.l > 0 && row.h >= Math.max(row.o, row.c) && row.l <= Math.min(row.o, row.c));
  return row;
}

function market(side, options = {}) {
  const localConfig = { ...config, ...options.config };
  const strategy = new BreakAndRetest(() => localConfig, () => exitConfig);
  const values = options.history || Array.from({ length: localConfig.minimumHistoryBars }, () => flat);
  const history = values.map((row, index) => candle(index, row, side));
  const rows = [];
  function evaluate(row, input, method = 'update') {
    const signal = strategy[method](row, input);
    const receipt = { candle: row, signal, state: state(strategy), method };
    rows.push(receipt);
    return receipt;
  }
  evaluate(history.at(-1), history);
  return { strategy, history, rows,
    next(values, method = 'update') {
      const row = candle(history.length, values, side);
      history.push(row);
      return evaluate(row, history, method);
    },
    repeat(method = 'update') { return evaluate(history.at(-1), history, method); },
    older() { return evaluate(history.at(-2), history.slice(0, -1), 'observe'); },
  };
}

function check(name, actual, expected) {
  let pass = true;
  try { assert.deepEqual(actual, expected); } catch { pass = false; }
  checks.push({ name, pass, actual, expected });
}

function finishSequence(run, side, name) {
  const beforeRepeat = state(run.strategy);
  check(`${name}:repeat-neutral`, run.repeat().signal.direction, 'neutral');
  check(`${name}:repeat-preserves-state`, state(run.strategy), beforeRepeat);
  run.older();
  check(`${name}:older-preserves-state`, state(run.strategy), beforeRepeat);
  const first = run.next(retest);
  check(`${name}:first-retest-single-count`, first.state.battleZone?.candles.length ?? 0, 1);
  run.next(rest);
  const result = run.next(confirmation);
  check(`${name}:later-confirmation-direction`, result.signal.direction, side === 'long' ? 'buy' : 'sell');
  check(`${name}:later-confirmation-confidence`, Math.abs(result.signal.confidence - 0.53) < 1e-12, true);
  check(`${name}:signal-not-replayed`, run.repeat().signal.direction, 'neutral');
  return result;
}

for (const side of ['long', 'short']) {
  for (const breakBar of [config.keyLevelRefreshBars - 1, config.keyLevelRefreshBars,
    config.keyLevelRefreshBars + 1, config.keyLevelRefreshBars * 2]) {
    const name = `${side}:break-at-${breakBar}`;
    const run = market(side);
    for (let i = 0; i < breakBar - 2; i++) run.next(flat, i % 2 ? 'observe' : 'update');
    const beforeLevels = structuredClone(run.strategy.keyLevels);
    const event = run.next(breaker);
    check(`${name}:counter`, event.state.barCount, breakBar);
    check(`${name}:prior-level-break`, event.state.activeBreak?.level ?? null, 100);
    check(`${name}:break-direction`, event.state.activeBreak?.direction ?? null,
      side === 'long' ? 'bullish' : 'bearish');
    check(`${name}:break-not-retest`, event.state.battleZone, null);
    const final = finishSequence(run, side, name);
    cases.push({ name, kind: 'scheduled-refresh', side, breakBar, beforeLevels,
      activeAtBreak: event.state.activeBreak, finalSignal: final.signal, rows: run.rows });
  }

  {
    const name = `${side}:first-eligible-break`;
    const history = Array.from({ length: config.minimumHistoryBars - 1 }, () => flat).concat([breaker]);
    const run = market(side, { history });
    const event = run.rows[0];
    check(`${name}:prior-level-break`, event.state.activeBreak?.level ?? null, 100);
    check(`${name}:counter`, event.state.barCount, 1);
    const final = finishSequence(run, side, name);
    cases.push({ name, kind: 'first-evaluation', side, activeAtBreak: event.state.activeBreak,
      finalSignal: final.signal, rows: run.rows });
  }

  {
    const name = `${side}:full-preceding-lookback`;
    const history = Array.from({ length: config.sessionLookback + 2 }, () => flat);
    history[0] = [99, 110, 97, 99]; // Older than the configured preceding window.
    history[1] = [99, 105, 98, 99]; // Exactly the oldest included preceding candle.
    history[history.length - 1] = [99, 120, 80, 99]; // Current event cannot make its own levels.
    const run = market(side, { history });
    const expected = [priceFor(98, side), priceFor(105, side)].sort((a, b) => a - b);
    check(`${name}:exact-session-extremes`, run.strategy.keyLevels.map(row => row.price).sort((a, b) => a - b), expected);
    cases.push({ name, kind: 'lookback-boundary', side, inputHistory: run.history, rows: run.rows });
  }

  {
    const name = `${side}:refresh-cadence`;
    const run = market(side);
    run.next([99, 104, 98, 99]);
    check(`${name}:no-early-refresh`, run.strategy.keyLevels.some(row => row.price === priceFor(104, side)), false);
    while (run.strategy.barCount < config.keyLevelRefreshBars - 1) run.next(flat, 'observe');
    check(`${name}:no-refresh-before-boundary`, run.strategy.keyLevels.some(row => row.price === priceFor(104, side)), false);
    run.next(flat);
    check(`${name}:completed-extreme-enters-on-schedule`, run.strategy.keyLevels.some(row => row.price === priceFor(104, side)), true);
    const atBoundary = state(run.strategy);
    run.repeat('observe');
    check(`${name}:repeated-boundary-unchanged`, state(run.strategy), atBoundary);
    run.next([99, 108, 98, 99]);
    check(`${name}:no-refresh-next-bar`, run.strategy.keyLevels.some(row => row.price === priceFor(108, side)), false);
    cases.push({ name, kind: 'refresh-cadence', side, rows: run.rows });
  }

  {
    const name = `${side}:swing-confirmation-is-prior`;
    const history = Array.from({ length: config.minimumHistoryBars }, () => flat);
    history[10] = [99, 101, 98, 99];
    history[history.length - config.swingLookback - 1] = [99, 101, 98, 99];
    const run = market(side, { history });
    const current = run.strategy.keyLevels.find(row => row.price === priceFor(101, side));
    check(`${name}:current-bar-not-a-confirming-test`, current?.tests, 1);
    check(`${name}:unconfirmed-zone-remains-session-level`, current?.source,
      side === 'long' ? 'session_high' : 'session_low');
    while (run.strategy.barCount < config.keyLevelRefreshBars) run.next(flat);
    const later = run.strategy.keyLevels.find(row => row.price === priceFor(101, side));
    check(`${name}:previously-completed-confirmation-counted-later`, later?.tests, 2);
    cases.push({ name, kind: 'swing-confirmation', side, inputHistory: run.history, rows: run.rows });
  }

  {
    const name = `${side}:minimum-prior-level-history`;
    // Isolate the existing level-history boundary without changing production settings.
    const override = { minimumHistoryBars: config.minimumLevelHistoryBars };
    const run = market(side, { config: override });
    check(`${name}:nineteen-prior-bars-not-twenty`, run.strategy.keyLevels.length, 0);
    run.next(flat);
    check(`${name}:configured-prior-count-is-enough`, run.strategy.keyLevels.length, 2);
    cases.push({ name, kind: 'minimum-prior-history', side, fixtureOnlyOverride: override, rows: run.rows });
  }
}

const failed = checks.filter(row => !row.pass);
const expectedRefreshMisses = cases.filter(row => row.kind === 'scheduled-refresh'
  && row.breakBar % config.keyLevelRefreshBars === 0 && row.activeAtBreak === null);
const expectedBootstrapMisses = cases.filter(row => row.kind === 'first-evaluation' && row.activeAtBreak === null);
const report = { mode, base: '35a19be7732c79bb0b114b62161e986b5e93550c',
  sourceSha256: hashFile('modules/BreakAndRetest.js'), settingsSha256: hashFile('config/settings.json'),
  candleHelperSha256: hashFile('core/CandleHelper.js'), fixtureSha256: hashFile(path.relative(root, __filename)),
  configuration: config, checks, cases, desiredChecks: checks.length, desiredPassed: checks.length - failed.length,
  failedNames: failed.map(row => row.name), expectedRefreshMissCount: expectedRefreshMisses.length,
  expectedBootstrapMissCount: expectedBootstrapMisses.length };
console.log('LEVEL_CHRONOLOGY_RESULT=' + JSON.stringify(report, null, 2));

// Re-run the already delivered real-method chronology sequences on this same source.
const regression = spawnSync(process.execPath,
  ['ogz-meta/inbox/codex/2026-12-16/breakretest-chronology/fixtures/chronology.cjs', 'after'],
  { cwd: root, stdio: 'inherit' });
console.log('EXISTING_CHRONOLOGY_EXIT=' + regression.status);
const newBoundaryOutcome = mode === 'after' ? failed.length === 0
  : expectedRefreshMisses.length === 4 && expectedBootstrapMisses.length === 2;
process.exitCode = newBoundaryOutcome && regression.status === 0 ? 0 : 1;
