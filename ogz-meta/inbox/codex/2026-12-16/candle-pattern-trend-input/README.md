# Candle-pattern trend input repair — 2026-12-16

The detector now consumes the actual IndicatorEngine trend vocabulary, `up` and
`down`, in its four reversal-confidence checks. The producer already uses those
values; TradingLoop passes them through without conversion. The repair changes
four comparisons and documents the input contract in `core/CandlePatternDetector.js`.
No bonus, confidence cap, inclusion threshold, geometry, entry direction, setting,
or runtime process was changed by this repair.

Implementation and isolated before/after verification are complete. Independent
review, CHANGELOG/catalog maintenance, atomic commit and push remain parent-owned
and pending. This receipt does not approve runtime activation.

## Current producer and consumer evidence

- `core/indicators/IndicatorEngine.js:869-906`: SuperTrend produces `up`/`down`.
- `core/indicators/IndicatorEngine.js:456-457`: the snapshot publishes that value
  as `superTrendDirection`.
- `core/TradingLoop.js:1054`: decision capture clones the indicator snapshot.
- `core/TradingLoop.js:1999-2019`: the gathering method assigns the same value to
  `trend`, preserving unavailable as null, and passes it to the detector.
- `core/CandlePatternDetector.js:148,170,209,230`: hammer, shooting star, bullish
  engulfing and bearish engulfing own the four configured trend bonuses.
- `core/TradingLoop.js:2021-2029`: the configured inclusion threshold filters
  the measured detector confidences.
- `core/StrategyOrchestrator.js:1705-1728`: the CandlePattern strategy selects the
  highest-confidence directional pattern from that supplied collection.

The current active source search found one detector caller, TradingLoop. Archived
source snapshots and the retired ledger copy are not additional active callers.

## Actual verification

The [fixture](fixtures/trend-contract.cjs) calls real
`IndicatorEngine.computeBatch/getSnapshot`, `CandlePatternDetector.detect` and
`TradingLoop._gatherData` methods using four synthetic, valid 260-candle histories.
It uses the real configuration loader and settings. It replaces only external
memory lookup with an empty result and the broadcast port with a captured result;
the existing `backtestFast` route prevents learning observations. It never calls
an order or broker API. Credentials are unmistakably synthetic and exist only
inside the disposable helper process.

Both commands exited 0. In `before` mode the assertions confirm the reproduced
defect; that exit status does not mean the pre-repair behavior was correct.

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/candle-pattern-trend-input/fixtures/trend-contract.cjs -- node ogz-meta/inbox/codex/2026-12-16/candle-pattern-trend-input/fixtures/trend-contract.cjs before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/candle-pattern-trend-input/fixtures/trend-contract.cjs -- node ogz-meta/inbox/codex/2026-12-16/candle-pattern-trend-input/fixtures/trend-contract.cjs after
```

The first command was executed before the source edit. The second was executed
after it. Both were individually scheduled in the parent's single helper slot.

| Pattern | Real producer trend | Before confidence | After confidence | Before/after inclusion at 0.70 |
| --- | --- | ---: | ---: | --- |
| Hammer | down | 0.7928571428571428 | 0.9428571428571428 | included / included |
| Shooting star | up | 0.7928571428571428 | 0.9428571428571428 | included / included |
| Bullish engulfing | down | 0.65 | 0.80 | excluded / included |
| Bearish engulfing | up | 0.65 | 0.80 | excluded / included |

Each measured bonus changes from zero to the configured 0.15. Opposite trend,
null trend and omitted trend retain their unboosted confidence. All four histories
produce complete measured feature vectors; the gathering method preserves the
detector's confidence and its filtered broadcast output. Existing confidence caps
and reversal directions remain intact. `git diff --check -- core/CandlePatternDetector.js`
also completed without findings.

Complete stdout/stderr is in [before.log](before.log) and [after.log](after.log).
Each contains SHA-256 identities for the fixture, producer, gathering method,
feature and regime sources, inherited StateManager/ConfigLoader and configuration.
Every recorded hash matches between runs except the edited detector:

- Before: `ccabedf2e3f2f744137a9bc0c2da14b2a3b6fedf10a92cff3a6151326f7914a8`
- After: `583bb1f46049967b475d211ee873b7395091b89e7b2e894aa7eb3f798c8d9114`

The StateManager initialization messages in these logs concern disposable helper
storage. No host state, real learned bank, journal, PM2 socket, credentials, home
or external network was mounted in the helper.

## Historical finding and limits

The original current research finding is learning L-11 at
`2026-12-12-wave/learning/REPORT.md:134-142`. That report explicitly described source
arithmetic, not an executed diagnostic or an observed missed trade. These new
receipts supply the isolated method evidence it lacked.

The [source/history receipt](source-history.json) records full commit identities,
the bounded history query, the source path and the scoped diff:

- `431bec0e` introduced the detector with the alias comparisons already present.
- `546e9cc7` wired the detector into TradingLoop.
- `55c2804a` added the `trend` field from `superTrendDirection`, addressing a
  field-name mismatch while leaving the incompatible detector value comparisons.
- `c9a6e512` restored detection after a prior memory-keying problem.
- `27395045` preserved unavailable trend as null instead of substituting sideways.
- `1d9ae686` centralized the numeric policy and retained the same alias checks.
- `add73a69` already produced `up`/`down` in the indicator engine.

The available tracked history supports an unresolved integration mismatch. It does
not demonstrate that a prior canonical-vocabulary repair was later reversed.
No fresh running-process identity inspection was performed in this lane. Committed
history, isolated source behavior and running-source activation remain separate.
The receipts prove no live incident frequency, missed fill, P&L improvement,
calibration quality, live dashboard rendering or paper-runtime acceptance.

## Parent delivery checkpoint

The independent [review](../candle-pattern-trend-review/README.md) found no defect in this canonical-vocabulary correction and reproduced a separate existing SuperTrend band-state defect. This atomic delivery includes the detector, before/after receipts, complete review and CHANGELOG/catalog update. The producer follow-up remains open; no runtime activation or reliable-trend acceptance is claimed.
