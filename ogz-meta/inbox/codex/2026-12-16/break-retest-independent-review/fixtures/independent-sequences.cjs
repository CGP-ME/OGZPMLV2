'use strict';

// Independent review fixture. Run only through scripts/test-isolated.py.
// Both revisions use their exact source, unchanged provider values, and valid
// synthetic native OHLC candles. No strategy method or internal state is patched.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();
const pinned = require('./pinned-source.json');
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
assert.equal(sha256(fs.readFileSync(path.join(root, 'core/CandleHelper.js'))), pinned.candleHelperSha256);

function loadVersion(label) {
  const filename = path.join(root, 'modules', `BreakAndRetest.review-${label}.js`);
  const compiled = new Module(filename, module);
  compiled.filename = filename;
  compiled.paths = Module._nodeModulePaths(path.dirname(filename));
  assert.equal(sha256(pinned.moduleSources[label]), pinned.moduleSha256[label]);
  compiled._compile(pinned.moduleSources[label], filename);
  return compiled.exports;
}

function scenario(Strategy, side) {
  const entry = structuredClone(pinned.entryConfig);
  const exit = structuredClone(pinned.exitConfig);
  const instance = new Strategy(() => entry, () => exit);
  const history = [];
  const makeCandle = (index, prices) => {
    const [open, high, low, close] = prices;
    const result = side === 'long'
      ? { o: open, h: high, l: low, c: close }
      : { o: 200 - open, h: 200 - low, l: 200 - high, c: 200 - close };
    assert.ok(result.l <= Math.min(result.o, result.c));
    assert.ok(result.h >= Math.max(result.o, result.c));
    return { ...result, v: 100, t: 1800000000000 + index * 60000,
      etime: 1800000000000 + (index + 1) * 60000, timeframe: '1m', symbol: 'TEST',
      historyComplete: true };
  };
  for (let i = 0; i < 40; i++) history.push(makeCandle(i, [99, 100, 98, 99]));
  instance.update(history.at(-1), history);
  const events = [];
  const next = (prices, method = 'update') => {
    const candle = makeCandle(history.length, prices);
    history.push(candle);
    const output = instance[method](candle, history);
    events.push({ candle, method, output, barCount: instance.barCount,
      activeBreak: structuredClone(instance.activeBreak),
      battleCount: instance.battleZone?.candles.length ?? 0 });
    return output;
  };
  const snapshot = () => JSON.stringify({ barCount: instance.barCount,
    lastCandleTime: instance.lastCandleTime, recentCandles: instance.recentCandles,
    activeBreak: instance.activeBreak, battleZone: instance.battleZone,
    atr: instance.atr, ntz: instance.ntz, keyLevels: instance.keyLevels,
    signalLog: instance.signalLog });
  return { instance, history, next, events, snapshot, entry, exit };
}

function run(label) {
  const Strategy = loadVersion(label);
  const results = [];
  for (const side of ['long', 'short']) {
    const direction = side === 'long' ? 'buy' : 'sell';
    const primary = scenario(Strategy, side);
    const breakOutput = primary.next([99, 101, 98.9, 100.8]);
    const breakState = { direction: breakOutput.direction,
      active: primary.instance.activeBreak?.direction,
      battleCount: primary.instance.battleZone?.candles.length ?? 0,
      reportedBattle: breakOutput.battleZone ?? null };
    const saved = primary.snapshot();
    const duplicateOutput = primary.instance.update(primary.history.at(-1), primary.history);
    const duplicateUnchanged = primary.snapshot() === saved;
    const olderSaved = primary.snapshot();
    const olderOutput = primary.instance.observe(primary.history.at(-2), primary.history);
    const olderUnchanged = primary.snapshot() === olderSaved;
    if (label === 'candidate') {
      assert.equal(breakState.battleCount, 0);
      assert.ok(primary.instance.activeBreak);
      assert.equal(duplicateOutput.direction, 'neutral');
      assert.equal(olderOutput.direction, 'neutral');
      assert.ok(duplicateUnchanged);
      assert.ok(olderUnchanged);
    }

    // A genuine later retest and two separate later bars. The confirmation
    // candle's far wick belongs in the stop but must not block its flag break.
    const sequence = scenario(Strategy, side);
    sequence.next([99, 101, 98.9, 100.8]);
    sequence.next([100.7, 100.8, 100.25, 100.5]);
    const firstCount = sequence.instance.battleZone?.candles.length ?? 0;
    sequence.next([100.5, 100.85, 100.4, 100.6]);
    const confirmation = sequence.next([100.6, 102.2, 99.8, 102]);
    const expectedStop = side === 'long'
      ? 99.8 - sequence.instance.atr * sequence.exit.stopBufferAtrMultiplier
      : 100.2 + sequence.instance.atr * sequence.exit.stopBufferAtrMultiplier;
    if (label === 'candidate') {
      assert.equal(firstCount, 1);
      assert.equal(confirmation.direction, direction);
      assert.equal(confirmation.battleCandles, 3);
      assert.equal(confirmation.defendingWicks ?? confirmation.rejectionWicks, 1);
      assert.ok(Math.abs(confirmation.stopLoss - expectedStop) < 1e-10);
      assert.equal(sequence.instance.activeBreak, null);
      assert.equal(sequence.instance.battleZone, null);
      const postSignal = sequence.snapshot();
      assert.equal(sequence.instance.update(sequence.history.at(-1), sequence.history).direction, 'neutral');
      assert.equal(sequence.snapshot(), postSignal);
    }

    const inclusive = scenario(Strategy, side);
    inclusive.next([99, 101, 98.9, 100.8]);
    for (let i = 0; i < inclusive.entry.maxRetestWait - 1; i++) inclusive.next([101, 101.2, 100.6, 101]);
    inclusive.next([100.7, 100.8, 100.25, 100.5]);
    const inclusiveCount = inclusive.instance.battleZone?.candles.length ?? 0;
    const expired = scenario(Strategy, side);
    expired.next([99, 101, 98.9, 100.8]);
    for (let i = 0; i < expired.entry.maxRetestWait; i++) expired.next([101, 101.2, 100.6, 101]);
    const lateOutput = expired.next([100.7, 100.8, 100.25, 100.5]);
    if (label === 'candidate') {
      assert.equal(inclusiveCount, 1);
      assert.equal(expired.instance.activeBreak, null);
      assert.equal(expired.instance.battleZone, null);
      assert.equal(lateOutput.direction, 'neutral');
      assert.equal(lateOutput.activeBreak, null);
      assert.equal(lateOutput.battleZone, null);
    }

    const observed = scenario(Strategy, side);
    observed.next([99, 101, 98.9, 100.8], 'observe');
    observed.next([100.7, 100.8, 100.25, 100.5], 'observe');
    observed.next([100.5, 100.85, 100.4, 100.6], 'observe');
    const observedSignal = observed.next([100.6, 102.2, 99.8, 102]);
    if (label === 'candidate') {
      assert.ok(observed.events.slice(0, -1).every(row => row.output.direction === 'neutral'));
      assert.equal(observedSignal.direction, direction);
      assert.equal(observedSignal.battleCandles, 3);
    }

    const maxBattle = scenario(Strategy, side);
    maxBattle.next([99, 101, 98.9, 100.8]);
    maxBattle.next([100.7, 100.8, 100.25, 100.5]);
    for (let i = 1; i < maxBattle.entry.maxBattleCandles; i++) maxBattle.next([100.5, 100.85, 100.4, 100.5]);
    const lastValidCount = maxBattle.instance.battleZone?.candles.length ?? 0;
    const overBattleOutput = maxBattle.next([100.6, 102.2, 99.8, 102]);
    if (label === 'candidate') {
      assert.equal(lastValidCount, maxBattle.entry.maxBattleCandles);
      assert.equal(overBattleOutput.direction, 'neutral');
      assert.equal(maxBattle.instance.battleZone, null);
    }

    const invalidated = scenario(Strategy, side);
    invalidated.next([99, 101, 98.9, 100.8]);
    invalidated.next([100.7, 100.8, 100.25, 100.5]);
    const invalidation = invalidated.next([100.5, 100.6, 99.4, 99.6]);
    if (label === 'candidate') {
      assert.equal(invalidation.direction, 'neutral');
      assert.equal(invalidated.instance.battleZone, null);
      assert.equal(invalidated.instance.activeBreak, null);
    }

    // Compare the same native break on the last bar before a level refresh
    // and on the refresh bar. This is an independent existing-behavior check.
    const refreshCases = [];
    for (const prefixCount of [7, 8]) {
      const refresh = scenario(Strategy, side);
      for (let i = 0; i < prefixCount; i++) refresh.next([99, 100, 98, 99]);
      const levelsBefore = structuredClone(refresh.instance.keyLevels);
      refresh.next([99, 101, 98.9, 100.8]);
      const activeAtBreak = structuredClone(refresh.instance.activeBreak);
      const breakBar = refresh.instance.barCount;
      const levelsAfter = structuredClone(refresh.instance.keyLevels);
      refresh.next([100.7, 100.8, 100.25, 100.5]);
      refresh.next([100.5, 100.85, 100.4, 100.6]);
      const finalSignal = refresh.next([100.6, 102.2, 99.8, 102]);
      refreshCases.push({ prefixCount, breakBar, levelsBefore, levelsAfter,
        activeAtBreak, finalDirection: finalSignal.direction });
    }
    results.push({ side, breakState, duplicateUnchanged, olderUnchanged,
      firstRetestCount: firstCount, confirmation,
      inclusiveRetestCount: inclusiveCount,
      lateRetest: { direction: lateOutput.direction, active: expired.instance.activeBreak,
        battleCount: expired.instance.battleZone?.candles.length ?? 0 },
      observedThenEnabled: observedSignal,
      maxBattle: { lastValidCount, nextDirection: overBattleOutput.direction },
      invalidation: { direction: invalidation.direction, active: invalidated.instance.activeBreak },
      scheduledLevelRefresh: refreshCases,
      primaryCandles: sequence.events.map(event => event.candle) });
  }
  return { label, sourceSha256: pinned.moduleSha256[label], results };
}

console.log(JSON.stringify({ sourceIdentity: { base: pinned.base, candidate: pinned.candidate,
  candleHelperSha256: pinned.candleHelperSha256, settingsSha256: pinned.settingsSha256 },
  comparisons: [run('base'), run('candidate')], candidateAssertions: 'passed' }, null, 2));
