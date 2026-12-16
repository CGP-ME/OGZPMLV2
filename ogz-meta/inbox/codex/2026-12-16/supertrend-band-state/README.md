# SuperTrend preceding-close band-state repair — 2026-12-16

The engine now resets a trailing band when the preceding candle closes across it. Previously its upper band could only decrease and lower band could only increase, retaining lifetime extrema. After a rise and retracement, steady candles could alternate the published direction on every update. That direction feeds the candle-pattern trend bonus, so adding one otherwise steady bar changed whether the same engulfing setup crossed the configured inclusion floor.

## Change and provenance

Only `core/indicators/IndicatorEngine.js` changes. `_updateSuperTrend` uses the preceding close when determining whether to retain each previous band. The existing ATR source, period, multiplier, warm-up, reversal comparisons and initial direction remain unchanged. This implements the preceding-close reset condition documented in [TradingView's Supertrend calculation](https://www.tradingview.com/support/solutions/43000634738-supertrend/); it does not claim complete numerical equivalence to that platform's indicator or change its existing calibration.

`git log -G 'const upper =.*basicUpper' -- core/indicators/IndicatorEngine.js` identifies `add73a69` (2025-12-22) as the introduction of the old recurrence. The independent review of the preceding detector-vocabulary repair identified this separate producer defect before that delivery and kept it open. This is not evidence of a reverted completed band-state repair.

## Actual behavior evidence

The author [fixture](fixtures/bands.cjs) adapts the retained independent counterexample and executes actual IndicatorEngine and CandlePatternDetector methods. It uses synthetic valid OHLC and isolated synthetic credentials. The full [before](before.log.gz) and [after](after.log.gz) outputs are losslessly compressed; parsed [before result](before-result.json) and [after result](after-result.json) identify every loaded source and configuration scaffold.

Both helpers exited 0 after checking their declared phase. Before proves the defect, not acceptable behavior. All nine assertions pass for each intended phase: before steady bars alternate up/down and one extra steady bar changes engulfing confidence by the configured 0.15; after the same tail remains down and that extra bar no longer changes confidence/admission. No thresholds were tuned.

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/supertrend-band-state/fixtures/bands.cjs -- node ogz-meta/inbox/codex/2026-12-16/supertrend-band-state/fixtures/bands.cjs before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/supertrend-band-state/fixtures/bands.cjs -- node ogz-meta/inbox/codex/2026-12-16/supertrend-band-state/fixtures/bands.cjs after
```

Before engine SHA256: `6888556b86b41ccc08ce4cbdf5d8aa38ec455b34d4450925438a787d756532a9`. After engine SHA256: `5d795aff23a042dc86ccfbb0a269535d2f111a4a1d9cb6246c79739d422d96ca`. Independent review source tree: `c3bb6dd6d88aa46900dcbb75a8bc25cb1b2b6341`, base `0374364ac55189c2a09eaddd1a8e0c771e2e6798`. The author's inherited configuration-loader/settings scaffold is explicitly identified in the results; it is not included in this repair.

## Review and limits

The independent aligned Astra review is retained [alongside this packet](../supertrend-independent-review/README.md). Its independently authored fixture checks mirrored price movement, actual 2000-candle capacity rollover, same-candle and retained-history revision, batch hydration, missing-candle insertion and reset. Its reported 23 checks passed; the complete review defines the precise boundary and any adjacent findings. Mercury is unavailable; Trey's clean-Astra exception applies.

A large gap can still temporarily put the bands across one another before the next preceding-close reset. The repair proves the corrected recurrence and direction in the exercised cases; it does not establish a global no-crossing invariant. Dormant MarketRegime vocabulary is a separate consumer issue, not corrected here. No new exception, fallback, wrapper, configuration value, state mutation, PM2 restart or broker call was introduced. Source and isolated behavior are established; natural paper, full strategy/order execution, customer-visible rendering and profitability are not claimed. Stop 3 remains open.
