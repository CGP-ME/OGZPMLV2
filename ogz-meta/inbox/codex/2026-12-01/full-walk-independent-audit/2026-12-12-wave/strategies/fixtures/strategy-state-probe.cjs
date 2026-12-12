'use strict';

// Diagnostic only. Every price, candle, and prior level is synthetic.
// Execute only through scripts/test-isolated.py with this explicit fixture.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = process.cwd();
const BreakAndRetest = require(path.join(root, 'modules/BreakAndRetest.js'));
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config/settings.json'), 'utf8'));
const cfg = settings.strategies.BreakRetest;
const exitCfg = settings.exitContracts.BreakRetest;
const history = Array.from({ length: 30 }, (_, i) => ({
  t: 1700000000000 + i * 60000, o: 99.5, h: 100, l: 99, c: 99.5, v: 100,
}));
const breakout = { t: history.at(-1).t + 60000, o: 99.8, h: 101.2, l: 99.7, c: 101, v: 100 };
const confirmation = { t: breakout.t + 60000, o: 101, h: 102.2, l: 100.8, c: 102, v: 100 };
for (const bar of [...history, breakout, confirmation]) {
  assert(bar.h >= Math.max(bar.o, bar.c) && bar.l <= Math.min(bar.o, bar.c));
  assert(bar.l > 0);
}

function prepare(config) {
  const module = new BreakAndRetest(() => config, () => exitCfg);
  // Normal update generates session_high=100 from the synthetic prior history.
  // The following bars fall between normal keyLevelRefreshBars refreshes.
  module.update(history.at(-1), history);
  assert(module.keyLevels.some(level => level.price === 100 && level.source === 'session_high'));
  return module;
}

const strategy = prepare(cfg);
const seededLevels = structuredClone(strategy.keyLevels);
const first = strategy.update(breakout, [...history, breakout]);
const firstState = {
  direction: first.direction,
  breakBar: strategy.activeBreak.breakBar,
  retestBar: strategy.battleZone.enteredBar,
  storedCandles: strategy.battleZone.candles.length,
  distinctCandles: new Set(strategy.battleZone.candles.map(bar => bar.t)).size,
};
assert.equal(firstState.breakBar, firstState.retestBar);
assert.equal(firstState.storedCandles, 2);
assert.equal(firstState.distinctCandles, 1);
const second = strategy.update(confirmation, [...history, breakout, confirmation]);
assert.equal(second.direction, 'buy');
assert.equal(second.battleCandles, 3);
assert.equal(second.defendingWicks, 2);

// Isolate the flag alternative with one fixture-local control. Production
// minimumDefendingWicks remains untouched. The current candle validly closes
// above the prior flag high but cannot close above its own high.
const flagModule = prepare({ ...cfg, minimumDefendingWicks: 999 });
flagModule.update(breakout, [...history, breakout]);
const priorFlagHigh = flagModule.battleZone.flagHigh;
const flagResult = flagModule.update(confirmation, [...history, breakout, confirmation]);
assert(confirmation.c > priorFlagHigh);
assert.equal(flagModule.battleZone.flagHigh, confirmation.h);
assert.equal(flagResult.direction, 'neutral');

console.log(JSON.stringify({
  diagnostic: 'BreakRetest synthetic state transitions; no execution or profitability proof',
  config: { minBattleCandles: cfg.minBattleCandles, minimumDefendingWicks: cfg.minimumDefendingWicks,
    keyLevelRefreshBars: cfg.keyLevelRefreshBars, breakConfirmPct: cfg.breakConfirmPct,
    retestZonePct: cfg.retestZonePct, strongCandleAtrMultiplier: cfg.strongCandleAtrMultiplier },
  seededLevels, firstState,
  second: { direction: second.direction, confidence: second.confidence,
    battleCandles: second.battleCandles, distinctCandlesSinceBreak: 2,
    defendingWicks: second.defendingWicks, reason: second.reason },
  flagAlternative: { fixtureMinimumDefendingWicks: 999, priorFlagHigh,
    current: confirmation, storedFlagHigh: flagModule.battleZone.flagHigh,
    closeExceedsPriorFlag: confirmation.c > priorFlagHigh,
    closeExceedsStoredFlag: confirmation.c > flagModule.battleZone.flagHigh,
    direction: flagResult.direction },
}, null, 2));
