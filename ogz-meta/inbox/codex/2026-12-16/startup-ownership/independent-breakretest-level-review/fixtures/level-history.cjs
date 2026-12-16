'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const pinned = JSON.parse(fs.readFileSync(path.join(__dirname, 'pinned-source.json'), 'utf8'));
assert.equal(crypto.createHash('sha256').update(pinned.candidate).digest('hex'), pinned.candidateSha256);

function load(source, filename, dependencies = {}) {
  const module = { exports: {} };
  const requirePinned = name => {
    assert.ok(Object.hasOwn(dependencies, name), `unexpected dependency ${name}`);
    return dependencies[name];
  };
  new vm.Script(`(function(require,module,exports){\n${source}\n})`, { filename })
    .runInThisContext()(requirePinned, module, module.exports);
  return module.exports;
}
const helper = load(pinned.candleHelper, 'pinned/core/CandleHelper.js');
const Candidate = load(pinned.candidate, 'candidate/modules/BreakAndRetest.js', { '../core/CandleHelper': helper });
const Baseline = load(pinned.baseline, 'baseline/modules/BreakAndRetest.js', { '../core/CandleHelper': helper });
const make = Type => new Type(() => pinned.config, () => pinned.exitConfig);
const start = Date.UTC(2026, 10, 2, 14, 30);
function candle(index, values = {}) {
  return { t: start + index * 60000, etime: start + (index + 1) * 60000,
    o: 99, h: 100, l: 98, c: 99, v: 100, symbol: 'TSLA', timeframe: '1m', ...values };
}
function inspect(Type, history) {
  const instance = make(Type);
  const signal = instance.update(history.at(-1), history);
  return { instance, signal };
}
const receipts = [];

// A first actionable completed candle is included as the final history item,
// exactly as the production orchestrator supplies it.
for (const direction of ['bullish', 'bearish']) {
  const history = Array.from({ length: 29 }, (_, i) => candle(i,
    direction === 'bearish' ? { o: 101, h: 102, l: 100, c: 101 } : {}));
  history.push(candle(29, direction === 'bullish'
    ? { o: 99, h: 102, l: 98.9, c: 101.5 }
    : { o: 101, h: 101.1, l: 98, c: 98.5 }));
  const baseline = inspect(Baseline, history);
  const candidate = inspect(Candidate, history);
  assert.equal(baseline.instance.activeBreak, null);
  assert.equal(candidate.instance.activeBreak?.direction, direction);
  assert.equal(candidate.instance.activeBreak?.level, 100);
  assert.equal(candidate.instance.battleZone, null);
  assert.equal(candidate.signal.direction, 'neutral');
  const sequence = direction === 'bullish'
    ? [{ o: 101.5, h: 101.5, l: 99.9, c: 100.1 },
      { o: 100.1, h: 100.4, l: 99.95, c: 100.2 },
      { o: 100.2, h: 101.7, l: 100.05, c: 101.6 }]
    : [{ o: 98.5, h: 100.1, l: 98.5, c: 99.9 },
      { o: 99.9, h: 100.05, l: 99.6, c: 99.8 },
      { o: 99.8, h: 99.95, l: 98.3, c: 98.4 }];
  const signals = [];
  for (const values of sequence) {
    history.push(candle(history.length, values));
    signals.push(candidate.instance.update(history.at(-1), history));
  }
  assert.deepEqual(signals.map(row => row.direction), ['neutral', 'neutral', direction === 'bullish' ? 'buy' : 'sell']);
  assert.equal(signals.at(-1).levelPrice, 100);
  assert.equal(signals.at(-1).battleCandles, 3);
  receipts.push({ case: `first_${direction}_break_and_later_confirmation`,
    baselineBreak: baseline.instance.activeBreak, candidateEntry: signals.at(-1),
    emittedDirections: signals.map(row => row.direction) });
}

// The 96 preceding rows are retained; both the older row and current extremes
// are excluded from the price-level set.
{
  const history = Array.from({ length: 101 }, (_, i) => candle(i));
  history[3] = candle(3, { h: 150, l: 50 });
  history[4] = candle(4, { h: 120, l: 80 });
  history[100] = candle(100, { h: 1000, l: 1 });
  const { instance } = inspect(Candidate, history);
  assert.equal(instance.keyLevels.find(level => level.source === 'session_high')?.price, 120);
  assert.equal(instance.keyLevels.find(level => level.source === 'session_low')?.price, 80);
  assert.ok(instance.keyLevels.every(level => ![150, 50, 1000, 1].includes(level.price)));
  receipts.push({ case: 'exact_96_prior_rows', levels: instance.keyLevels });
}

// A right-hand swing-confirmation bar cannot also be the current candle under
// evaluation. Without that last bar, only one of these two swings is confirmed.
{
  const history = Array.from({ length: 31 }, (_, i) => candle(i));
  history[15] = candle(15, { h: 105 });
  history[25] = candle(25, { h: 105 });
  const baseline = inspect(Baseline, history).instance;
  const candidate = inspect(Candidate, history).instance;
  assert.equal(baseline.keyLevels.find(level => level.price === 105)?.tests, 2);
  assert.equal(candidate.keyLevels.find(level => level.price === 105)?.tests, 1);
  assert.equal(candidate.keyLevels.find(level => level.price === 105)?.source, 'session_high');
  receipts.push({ case: 'current_bar_cannot_confirm_swing', baseline: baseline.keyLevels,
    candidate: candidate.keyLevels });
}

// Refresh cadence continues to use prior history on a later refresh. No
// manually injected key level or private method call is used in these cases.
{
  const history = Array.from({ length: 30 }, (_, i) => candle(i));
  const { instance } = inspect(Candidate, history);
  for (let step = 2; step <= 10; step++) {
    history.push(candle(history.length, step === 9 ? { h: 110 } : step === 10 ? { h: 120 } : {}));
    instance.update(history.at(-1), history);
    if (step < 10) assert.equal(instance.keyLevels.find(level => level.source === 'session_high')?.price, 100);
  }
  assert.equal(instance.barCount, 10);
  assert.equal(instance.keyLevels.find(level => level.source === 'session_high')?.price, 110);
  receipts.push({ case: 'refresh_uses_prior_completed_rows', barCount: instance.barCount,
    levels: instance.keyLevels });
}

console.log('BREAKRETEST_LEVEL_REVIEW_RESULT ' + JSON.stringify({ assertions: 'passed',
  base: pinned.base, candidateBlob: pinned.candidateBlob, candidateSha256: pinned.candidateSha256,
  configuredLookback: pinned.config.sessionLookback, configuredRefresh: pinned.config.keyLevelRefreshBars,
  cases: receipts, actualNetworkCalls: 0 }));
