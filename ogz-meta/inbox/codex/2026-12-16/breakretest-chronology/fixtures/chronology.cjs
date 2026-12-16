'use strict';

// Synthetic OHLC only. Run through scripts/test-isolated.py with --fixture.
// Uses the actual public update/observe methods without replacing strategy methods.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
const BreakAndRetest = require(path.join(root, 'modules/BreakAndRetest.js'));
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const config = settings.strategies.BreakRetest;
const exitConfig = settings.exitContracts.BreakRetest;
const mode = process.argv[2];
assert(['before', 'after'].includes(mode));
const checks = [];
const cases = [];
const timestamp = bar => bar.t ?? bar.timestamp ?? bar.time;
const baseTime = 1797292800000;
const hashFile = file => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');

function bar(index, values, side = 'long', format = 't') {
  const [open, high, low, close] = values;
  const result = side === 'long'
    ? { o: open, h: high, l: low, c: close, v: 100 }
    : { o: 200 - open, h: 200 - low, l: 200 - high, c: 200 - close, v: 100 };
  result[format] = baseTime + index * 60000;
  assert(result.h >= Math.max(result.o, result.c));
  assert(result.l <= Math.min(result.o, result.c));
  assert(result.l > 0);
  return result;
}

function state(strategy) {
  return {
    bars: strategy.barCount,
    recentTimes: strategy.recentCandles.map(timestamp),
    activeBreak: structuredClone(strategy.activeBreak),
    battleZone: strategy.battleZone ? {
      ...structuredClone(strategy.battleZone),
      candles: strategy.battleZone.candles.map(timestamp),
    } : null,
    events: strategy.signalLog.map(({ bar: count, type }) => ({ bar: count, type })),
  };
}

function prepare(side, overrides = {}, format = 't') {
  let history = Array.from({ length: config.minimumHistoryBars }, (_, i) =>
    bar(i, [99.5, 100, 99, 99.5], side, format));
  const strategy = new BreakAndRetest(() => ({ ...config, ...overrides }), () => exitConfig);
  strategy.update(history.at(-1), history);
  assert(strategy.keyLevels.some(level => level.price === 100));
  const rows = [];
  return {
    strategy,
    rows,
    send(index, values, method = 'update') {
      const candle = bar(index, values, side, format);
      const prior = history.filter(row => timestamp(row) < timestamp(candle));
      const eventHistory = [...prior, candle];
      if (timestamp(candle) >= timestamp(history.at(-1))) history = eventHistory;
      const signal = strategy[method](candle, eventHistory);
      const row = { index, method, candle, signal, state: state(strategy) };
      rows.push(row);
      return row;
    },
  };
}

function check(name, actual, expected) {
  let pass = true;
  try { assert.deepEqual(actual, expected); } catch { pass = false; }
  checks.push({ name, pass, actual, expected });
}

function record(name, run, extra = {}) {
  cases.push({ name, ...extra, rows: run.rows });
}

const firstIndex = config.minimumHistoryBars;
const breakout = [99.8, 101.2, 99.7, 101];
const retest = [100.5, 100.7, 99.95, 100.3];
const defense = [100.3, 100.6, 100, 100.35];
const confirmation = [100.35, 101.5, 100.3, 101.3];
const flagRetest = [100.5, 101.2, 100.25, 100.6];
const flagRest = [100.7, 101.1, 100.4, 100.6];
const flagConfirmation = [100.6, 102.2, 100.5, 102];
const desired = side => side === 'long' ? 'buy' : 'sell';

for (const side of ['long', 'short']) {
  const prefix = name => `${side}:${name}`;
  const replay = prepare(side);
  const first = replay.send(firstIndex, breakout);
  check(prefix('breakout-not-retest'), first.state.battleZone, null);
  const repeat = replay.send(firstIndex, breakout);
  check(prefix('repeat-preserves-state'), repeat.state, first.state);
  check(prefix('repeat-cannot-signal'), repeat.signal.direction, 'neutral');
  const observedAgain = replay.send(firstIndex, breakout, 'observe');
  check(prefix('observe-repeat-preserves-state'), observedAgain.state, first.state);
  const stale = replay.send(firstIndex - 1, [99.5, 100, 99, 99.5]);
  check(prefix('older-event-preserves-state'), stale.state, first.state);
  record(prefix('duplicate-and-older'), replay);

  const falseRetest = prepare(side);
  falseRetest.send(firstIndex, breakout);
  const away = falseRetest.send(firstIndex + 1, [101, 102.2, 100.8, 102]);
  check(prefix('no-return-no-entry'), away.signal.direction, 'neutral');
  check(prefix('no-return-no-battle'), away.state.battleZone, null);
  record(prefix('original-premature-entry'), falseRetest);

  const valid = prepare(side);
  valid.send(firstIndex, breakout);
  const one = valid.send(firstIndex + 1, retest);
  check(prefix('first-retest-count'), one.state.battleZone?.candles.length, 1);
  check(prefix('first-retest-distinct'), new Set(one.state.battleZone?.candles).size, 1);
  check(prefix('retest-after-break'), one.state.battleZone?.enteredBar > one.state.activeBreak?.breakBar, true);
  const two = valid.send(firstIndex + 2, defense);
  check(prefix('second-retest-no-entry'), two.signal.direction, 'neutral');
  const entry = valid.send(firstIndex + 3, confirmation);
  check(prefix('valid-later-entry'), entry.signal.direction, desired(side));
  check(prefix('valid-count'), entry.signal.battleCandles, 3);
  check(prefix('valid-wicks'), entry.signal.defendingWicks ?? entry.signal.rejectionWicks, 2);
  const expectedConfidence = config.baseConfidence + 2 * config.wickConfidencePerCount
    + config.strongCandleConfidenceBoost + config.battleConfidencePerBar
    + config.levelTestConfidencePerCount;
  check(prefix('unchanged-confidence-formula'), entry.signal.confidence, expectedConfidence);
  const repeatEntry = valid.send(firstIndex + 3, confirmation);
  check(prefix('signal-event-not-replayed'), repeatEntry.signal.direction, 'neutral');
  check(prefix('reset-keeps-event-cursor'), repeatEntry.state, entry.state);
  record(prefix('valid-sequence'), valid);

  for (const isolateFlag of [false, true]) {
    const overrides = isolateFlag ? { minimumDefendingWicks: 999 } : {};
    const flag = prepare(side, overrides);
    flag.send(firstIndex, breakout);
    flag.send(firstIndex + 1, flagRetest);
    flag.send(firstIndex + 2, flagRest);
    const flagEntry = flag.send(firstIndex + 3, flagConfirmation);
    check(prefix(`flag-entry-${isolateFlag ? 'isolated' : 'canonical'}`), flagEntry.signal.direction, desired(side));
    check(prefix(`flag-wicks-${isolateFlag ? 'isolated' : 'canonical'}`),
      flagEntry.signal.defendingWicks ?? flagEntry.signal.rejectionWicks, 0);
    record(prefix(`flag-${isolateFlag ? 'isolated' : 'canonical'}`), flag, {
      fixtureOnlyOverrides: overrides,
      precedingRange: side === 'long' ? { high: 101.2, low: 100.25 } : { high: 99.75, low: 98.8 },
    });
  }

  const wickStop = prepare(side, { minimumDefendingWicks: 999 });
  wickStop.send(firstIndex, breakout);
  wickStop.send(firstIndex + 1, flagRetest);
  wickStop.send(firstIndex + 2, flagRest);
  const wickEntry = wickStop.send(firstIndex + 3, [100.6, 102.2, 99.5, 102]);
  check(prefix('confirmation-wick-entry'), wickEntry.signal.direction, desired(side));
  const expectedStop = side === 'long'
    ? 99.5 - wickStop.strategy.atr * exitConfig.stopBufferAtrMultiplier
    : 100.5 + wickStop.strategy.atr * exitConfig.stopBufferAtrMultiplier;
  check(prefix('confirmation-wick-kept-in-stop'), wickEntry.signal.stopLoss, expectedStop);
  record(prefix('confirmation-wick-geometry'), wickStop, { fixtureOnlyOverrides: { minimumDefendingWicks: 999 } });

  const inside = prepare(side, { minimumDefendingWicks: 999 });
  inside.send(firstIndex, breakout);
  inside.send(firstIndex + 1, [100.5, 103, 100.25, 100.6]);
  inside.send(firstIndex + 2, flagRest);
  const noBreak = inside.send(firstIndex + 3, flagConfirmation);
  check(prefix('inside-preceding-range-no-entry'), noBreak.signal.direction, 'neutral');
  const laterBreak = inside.send(firstIndex + 4, [102, 104, 101.8, 103.8]);
  check(prefix('later-flag-break-entry'), laterBreak.signal.direction, desired(side));
  record(prefix('preceding-range-retained'), inside, { fixtureOnlyOverrides: { minimumDefendingWicks: 999 } });

  const disabled = prepare(side);
  disabled.send(firstIndex, breakout, 'observe');
  disabled.send(firstIndex + 1, retest, 'observe');
  const disabledTwo = disabled.send(firstIndex + 2, defense, 'observe');
  const enabledSame = disabled.send(firstIndex + 2, defense);
  check(prefix('enable-same-event-preserves-state'), enabledSame.state, disabledTwo.state);
  check(prefix('observation-counts-once'), disabledTwo.state.battleZone?.candles.length, 2);
  const enabledLater = disabled.send(firstIndex + 3, confirmation);
  check(prefix('enable-later-event-entry'), enabledLater.signal.direction, desired(side));
  check(prefix('enable-later-count'), enabledLater.signal.battleCandles, 3);
  record(prefix('observe-to-enabled'), disabled);

  const disabledEntry = prepare(side);
  disabledEntry.send(firstIndex, breakout, 'observe');
  disabledEntry.send(firstIndex + 1, retest, 'observe');
  disabledEntry.send(firstIndex + 2, defense, 'observe');
  const ignored = disabledEntry.send(firstIndex + 3, confirmation, 'observe');
  const sameEnabled = disabledEntry.send(firstIndex + 3, confirmation);
  check(prefix('disabled-entry-not-replayed'), sameEnabled.signal.direction, 'neutral');
  check(prefix('disabled-entry-state-stable'), sameEnabled.state, ignored.state);
  record(prefix('disabled-confirmation'), disabledEntry);

  const invalidated = prepare(side);
  invalidated.send(firstIndex, breakout);
  invalidated.send(firstIndex + 1, retest);
  const invalid = invalidated.send(firstIndex + 2, [100.3, 100.4, 99.3, 99.5]);
  check(prefix('invalidation-clears-setup'), [invalid.state.activeBreak, invalid.state.battleZone], [null, null]);
  check(prefix('invalidation-event'), invalid.state.events.at(-1)?.type, 'INVALIDATED');
  const invalidRepeat = invalidated.send(firstIndex + 2, [100.3, 100.4, 99.3, 99.5]);
  check(prefix('invalidated-event-not-replayed'), invalidRepeat.state, invalid.state);
  record(prefix('invalidation'), invalidated);

  for (const delay of [config.maxRetestWait, config.maxRetestWait + 1]) {
    const waiting = prepare(side);
    waiting.send(firstIndex, breakout);
    for (let index = 1; index < delay; index++) {
      waiting.send(firstIndex + index, [101, 101.2, 100.8, 101], 'observe');
    }
    const arrival = waiting.send(firstIndex + delay, retest, 'observe');
    if (delay === config.maxRetestWait) {
      check(prefix('retest-at-last-allowed-bar'), arrival.state.battleZone?.candles.length, 1);
    } else {
      check(prefix('late-retest-expired'), [arrival.state.activeBreak, arrival.state.battleZone], [null, null]);
      check(prefix('late-retest-timeout-event'), arrival.state.events.at(-1)?.type, 'RETEST_TIMEOUT');
    }
    record(prefix(`retest-delay-${delay}`), waiting);
  }

  const expiring = prepare(side);
  expiring.send(firstIndex, breakout, 'observe');
  const firstBattle = expiring.send(firstIndex + 1, flagRetest, 'observe');
  for (let repeatIndex = 0; repeatIndex < config.maxBattleCandles + 1; repeatIndex++) {
    expiring.send(firstIndex + 1, flagRetest, 'observe');
  }
  check(prefix('duplicates-do-not-expire-battle'), state(expiring.strategy), firstBattle.state);
  for (let index = 2; index <= config.maxBattleCandles; index++) {
    expiring.send(firstIndex + index, flagRest, 'observe');
  }
  check(prefix('battle-last-allowed-count'), expiring.strategy.battleZone?.candles.length, config.maxBattleCandles);
  const expired = expiring.send(firstIndex + config.maxBattleCandles + 1, flagRest, 'observe');
  check(prefix('battle-expiry-event'), expired.state.events.at(-1)?.type, 'BATTLE_EXPIRED');
  check(prefix('battle-expiry-clears-setup'), [expired.state.activeBreak, expired.state.battleZone], [null, null]);
  record(prefix('battle-expiry'), expiring);

  for (const format of ['timestamp', 'time']) {
    const aliased = prepare(side, {}, format);
    const original = aliased.send(firstIndex, breakout);
    const duplicate = aliased.send(firstIndex, breakout);
    check(prefix(`timestamp-alias-${format}`), duplicate.state, original.state);
    record(prefix(`timestamp-alias-${format}`), aliased);
  }
}

const failed = checks.filter(check => !check.pass).map(check => check.name);
const output = {
  verification: 'Actual BreakAndRetest public methods; synthetic market inputs; no broker, replay or profitability claim',
  mode,
  source: Object.fromEntries(['modules/BreakAndRetest.js', 'core/CandleHelper.js', 'config/settings.json',
    path.relative(root, __filename)].map(file => [file, hashFile(file)])),
  canonicalEntryConfig: config,
  canonicalExitGeometry: { rewardRiskRatio: exitConfig.rewardRiskRatio, stopBufferAtrMultiplier: exitConfig.stopBufferAtrMultiplier },
  checked: checks.length,
  passed: checks.length - failed.length,
  failed,
  checks,
  cases,
};
console.log('CHRONOLOGY_RESULT=' + JSON.stringify(output));
if (mode === 'before') {
  for (const side of ['long', 'short']) {
    for (const name of ['breakout-not-retest', 'repeat-preserves-state', 'first-retest-count', 'flag-entry-isolated']) {
      assert(failed.includes(`${side}:${name}`), `baseline did not reproduce ${side}:${name}`);
    }
  }
  console.log('BASELINE_DEFECTS_REPRODUCED; zero exit means the defects were observed, not that the strategy is correct.');
} else {
  assert.deepEqual(failed, []);
  console.log(`CANDIDATE_BEHAVIOR_VERIFIED ${checks.length}/${checks.length}`);
}
