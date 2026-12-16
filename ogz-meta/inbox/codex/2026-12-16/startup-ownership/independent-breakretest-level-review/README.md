# Independent BreakRetest level-history review

Date: 2026-12-16. Reviewer: startup_ownership_repair. Parent authorized this independent, read-only review after completed alignment. No author's fixture, result, or expected outcome was read before investigation or fixture design.

Neutral review question: **How can the level history consumed by BreakRetest fail or cost money in production?**

Source identity: base `0374364ac55189c2a09eaddd1a8e0c771e2e6798`; candidate `modules/BreakAndRetest.js` blob `9cb3d55f6815a9c8f2a9da3aea28a157c7804fb4`, SHA256 `9b59360ccc6aaa17b70e134ffee82906d698ecfc603325d9a21ec79da27644de`. The candidate blob was not available through `git cat-file`; the reviewed working file independently matched both the supplied SHA256 and `git hash-object` identity, and its full bytes were pinned in the fixture. The base module, CandleHelper, and relevant configuration were read directly from the named commit and pinned with it. Caller evidence below is from that base; unrelated working changes to entry-order execution are outside this review.

The production change is one history-boundary correction at `modules/BreakAndRetest.js:181-183`: `priceHistory.slice(-sessionLookback)` becomes `priceHistory.slice(-sessionLookback - 1, -1)`. This retains the configured number of preceding rows while excluding the completed candle currently being evaluated. No thresholds, refresh cadence, exit contract, order planning or transport behavior changes in this candidate.

Source investigation:

- Read the complete candidate module, lines 1-675, and compared the entire module diff against the base. The prior chronology fix is already in base history (`35a19be7`); this review does not reclassify it as part of the current one-line behavior change.
- `core/StrategyOrchestrator.js:1658-1672` selects `latestCandle = candles[candles.length - 1]` and passes the same history to `observe` or `update`. Thus excluding the final row excludes the evaluation candle, not an unrelated preceding bar. The instance is keyed by symbol and timeframe at lines 847-866; disabled entries still observe the same history through lines 2197-2212.
- `core/TradingLoop.js:1030-1061` captures a clone of the symbol/timeframe history and derives its market candle from the final row. Lines 1285-1289 and 1381-1398 consume that captured input and provide explicit symbol and timeframe to the orchestrator.
- `run-empire-v2.js:968-1013` captures a forming-feed completed bar before ingesting the next forming bar, and a completed-feed bar after ingestion. `core/ReplayClosedCandleBoundary.js:12-29` rejects revisions, backward/duplicate completed decisions and scope mismatch. `core/BacktestRunner.js:462-524` ingests the supplied replay candle, confirms its closure, captures all same-close inputs, then evaluates those snapshots. A future forming row is not intentionally appended after the decision row in these caller paths.
- `core/SymbolTradingContext.js:110-119` reads CandleStore for both views. `core/CandleStore.js:59-67` orders rows and replaces equal timestamps; lines 136-141 return the working tail. The declared working limit in base `config/internals.json` is 250, above the 97 total rows needed for 96 prior rows plus the current bar.
- Candidate lines 188-201 consume only the selected preceding rows for both left and right swing confirmation; lines 230-239 use the same rows for extrema. Current close remains an intentional proximity-ranking input at lines 241-245. The refresh schedule at line 179 remains 10 bars under the base configuration. ATR still includes the completed evaluation candle at lines 111 and 602-614; this is unchanged and distinct from creating prior structural levels.
- Downstream break detection at lines 293-334 uses the level price, candle open/close and ATR; it does not submit an order. A later retest and the configured three battle candles are still required by lines 123-160 before an entry can be emitted. Structural exit geometry is preserved at lines 424-468 and 486-529.

Review outcome: **no actionable defect identified in this bounded follow-up**. The independent isolated helper completed with **exit 0** on 2026-12-16 after the parent granted the serial slot; all five cases passed. Full output is in `probe.log`; extracted results are in `result.json`. The slot was released immediately after completion. No inline defect comment is warranted by this review.

Independent command:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/independent-breakretest-level-review/fixtures/pinned-source.json --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/independent-breakretest-level-review/fixtures/level-history.cjs -- node ogz-meta/inbox/codex/2026-12-16/startup-ownership/independent-breakretest-level-review/fixtures/level-history.cjs
```

The fixture executes the whole pinned baseline/candidate module and CandleHelper with pinned strategy/exit settings and synthetic OHLC rows. Its five cases exercise first bullish and bearish level breaks followed by later retest/confirmation entries, exact 96-prior-row retention, current-row swing confirmation exclusion, and later refresh behavior. It does not inject key levels, call private methods, use the author's fixture, contact a broker or read operator state.

Observed evidence:

| Case | Observation |
| --- | --- |
| Bullish prior-level break | Base module did not create a break when the current candle's high became the session high. Candidate detected prior level 100, emitted no entry on the break, and emitted `buy` only after the later retest accumulated three battle candles. |
| Bearish prior-level break | Mirror case produced no base break; candidate detected prior level 100 and later emitted `sell` after three battle candles. |
| Exact lookback boundary | Candidate retained extrema 120/80 from the oldest included preceding row. Extrema 150/50 immediately before the window and current-row extrema 1000/1 were absent. |
| Swing confirmation | Base counted a second swing using the current candle as its last right-hand confirmation. Candidate left that swing unconfirmed and exposed the same session-high price with one test. |
| Later scheduled refresh | At bar 10, the candidate used prior high 110 and excluded current high 120. Earlier cached refresh behavior remained unchanged. |

Both emitted entries retained finite directional stops/targets and a reported 1.5 reward/risk ratio under the pinned contract. That is an observed fixture result, not calibrated trading performance. The helper reported disposable source, credentials/runtime/network exclusion, and zero actual network calls. The review's source and artifact identities are recorded in `source-manifest.json`.

Review limits: this is the bounded level-history follow-up, not a fresh audit of every BreakRetest policy or the whole trading system. No profitability, parameter calibration, real-feed acceptance, full runner/orchestrator execution, broker acceptance or runtime activation is certified. The inherited ten-bar refresh interval and strategy settings remain provisional strategy choices, not new defects inferred from this source diff. No production file, shared documentation, index, config, operator journal/state, PM2 process, commit or remote was changed by the reviewer. No paid reviewer was dispatched.
