# ORB declared opening-window coverage

This packet is the bounded Stop 3 item 4 OpeningRangeBreakout repair. The parent authorized `modules/OpeningRangeBreakout.js` and its registered callback in `core/StrategyOrchestrator.js`; the parent retains the separate selected-result/entry work and owns review, shared documentation and delivery. SmartMoneySweep is a separate logical cause and is not part of this patch. No settings, session clock, broker/runtime state, PM2, paid review, staging or commit operation is authorized to this writer.

The baseline reproduced the coverage defect with **64/64 diagnostic checks**. The final repaired candidate passed **154/154 checks**, including preservation of the existing width-filter evaluation timing. The earlier 149/149 candidate receipt is retained separately. Independent review, atomic delivery and runtime activation are not claimed by this writer.

## Source trace at baseline `0ecb0459`

Current configuration declares `09:30` in `America/New_York` and a 15-minute OR (`config/settings.json:3569–3571`). Before this repair, the registered callback passed only the latest entry candle into `update`/`observe` (`core/StrategyOrchestrator.js:1858–1862`). The module starts with any candle whose start time lies inside the window (`modules/OpeningRangeBreakout.js:239–242`), extends with whole high/low values and finalizes at the next outside-window start (`:289–327`). There is no check that the first observed candle starts at the session boundary, that the intervals are continuous, or that a coarse candle ends inside the declared window.

Those paths can label 09:40–09:45 data as a 09:30–09:45 opening range, include prices from after the window through a coarse candle, or miss a range entirely after restart despite earlier native opening candles already being retained. The actual registered callback and actual module reproduced all three conditions; the complete baseline is retained below.

The existing native producer path is available without new candle construction. `CandleProcessor._updateCandleSignals` ingests accepted native rows into the symbol's MTF owner (`core/CandleProcessor.js:539–540`). `MultiTimeframeAdapter.captureDecisionSnapshot` selects completed rows matching broker, account, account identity source, asset class and execution mode, with `etime <=` the decision cutoff (`modules/MultiTimeframeAdapter.js:270–288`). `TradingLoop.captureDecisionInput` captures that packet (`core/TradingLoop.js:1057`), and its evaluation call already supplies it as `extras.mtf` (`:1394`). BacktestRunner publishes every native row ending at a shared timestamp before capturing entry decisions (`core/BacktestRunner.js:454–509`).

Current observation frames are 1m, 5m, 15m, 30m, 1h, 4h and 1d; entry frames are 1m, 5m, 15m, 1h and 4h (`config/settings.json:3842–3856`). Native MTF retention is 1440 one-minute rows, 576 five-minute rows and 384 fifteen-minute rows (`config/internals.json:1059–1066`). This capacity is not a claim that a broker supplied every row. At REST hydration, rows older than the working 250 are marked `historyOnly` (`run-empire-v2.js:1831–1835`), and only working rows reach the MTF owner (`core/CandleProcessor.js:477–504`). A late restart can therefore retain an exact native 15m opening bar while its MTF 1m buffer lacks the opening minutes. The fixture distinguishes that complete native sequence from a genuinely incomplete window. No broad retention change is included.

## Historical claim versus current source

Commit `b96e0e4aeb195d40f46de8c1c99d27693af373fa`, dated 2026-07-18 and titled “Fixed ORB true opening range — Phase C lane 4”, added `COLLECTING_OR`, the start/extend/finalize methods and a separate post-breakout FVG scan buffer. Its full module diff was inspected. The collection logic remains in the current committed and working module. It never checked native start/end interval coverage. The present issue is incomplete coverage in that earlier repair, not evidence of a reverted repair.

Before editing, the ORB working source and HEAD source both had SHA256 `f2c3c0ada9e4e22c1894d19bf9cc08e566265883d9a9bdce713a33eb7d752042` (20,376 bytes). [baseline-source-identity.json](baseline-source-identity.json) records the pre-probe working identities and HEAD. All three completed isolated executions recorded their loaded source identities. The baseline loaded that exact ORB source; the initial after run loaded the candidate recorded in `edit-source-identity.json`. Running PM2 source was not inspected or changed in this lane.

For the separately queued SmartMoneySweep cause, original commit `14ddf4430736eddcd22e277e42d7b017dbd6ae56` already seeded IVB from the first observed cash candle and used rounded call counts. December commits `c7edec8a` (retained native profile history) and `6edd04c5` (Eastern session clock) remain present and address different behavior. Their actual module diffs were inspected. No SMS repair or whole-strategy acceptance is claimed here.

## Verification scope

[fixtures/window.cjs](fixtures/window.cjs) uses actual native ingestion and capture, the actual registered ORB callback, the actual module and its actual FairValueGapDetector. It imports trading modules only inside `python3 scripts/test-isolated.py`, with synthetic credentials and candles. No production method is mocked or replaced.

Executed cases cover complete native windows, first observation inside/after the window, missing head/interior/tail, future/incomplete/other-account rows, coarse entry bars, an exact retained 15m bar without opening 1m rows, and oversized native bars that cannot provide the declared interval. Long/short entry and observation-only cases preserve entry-frame FVG candle identities, LIMIT hint and structural levels. Direct-module cases retain winter/summer session-clock behavior and next-session reset. No profitability, calibration, browser, paper-runtime, deployment or full-bot result is inferred from these checks.

## Repair and source ownership

[orb-native-window.delta.patch](orb-native-window.delta.patch) is this writer's exact two-file delta, based on the immediately preceding working bytes rather than a whole-checkout diff. [edit-source-identity.json](edit-source-identity.json) records both starting and candidate hashes. The SO portion changes only the two ORB calls at `core/StrategyOrchestrator.js:1859,1862`, supplying the already captured `ctx.extras.mtf` to both observation and entry paths. Root's entry/result changes and the native LiquiditySweep callback were present at the start and are excluded from this delta.

The module's explicit input contract is `update(entryCandle, nativeDecisionSnapshot)` / `observe(entryCandle, nativeDecisionSnapshot)`. The native snapshot is the existing completed, same-scope MTF capture; a direct caller without it is visibly unavailable. `_captureOpeningRange` derives the existing configured opening interval, examines each captured native frame separately, and selects the first fully covering sequence in the capture's configured frame order. Every contributing row must be completed, wholly inside the opening interval and no later than the captured cutoff. A sequence with a gap or overlap cannot establish the range. No rows from different frames are combined, and no OHLC candles are manufactured.

`getState().openingRangeCoverage` records the source, cutoff, exact window, selected frame, covered milliseconds and each examined frame's intervals, gaps and overlap state (`modules/OpeningRangeBreakout.js:279–347,583`). Missing input, an unclosed interval or incomplete native coverage remains `unavailable`; `openingRange` remains null until a complete sequence exists. This is data readiness, not entry permission: the existing width filter may still reject a ready range. Once finalized, the existing session state freezes the range; this patch does not revise an established range after a later broker correction.

The raw entry candles continue into the original breakout and FVG methods (`modules/OpeningRangeBreakout.js:396,429`). Session config application, session-date reset, entry/exit coefficients, FVG scan limits and the width-filter formula are unchanged. The final ordering adjustment keeps the ordinary-entry width filter at the first close after the opening window; the native coverage can already be reported ready at the boundary. The added fixture-only nonzero width multiplier exercises that timing while all current-policy cases still read production `orMinWidthAtr=0`.

## Complete evidence

| Execution | Result | Complete raw output | Complete structured output |
| --- | --- | --- | --- |
| Before | 64/64 diagnostic assertions; exit 0 | [before.log.gz](before.log.gz) | [before-summary.json.gz](before-summary.json.gz) |
| Initial after | 149/149 checks; exit 0; superseded only by the width-filter ordering adjustment | [after.log.gz](after.log.gz) | [after-summary.json.gz](after-summary.json.gz) |
| Final after | **154/154 checks; exit 0** | [after-final.log.gz](after-final.log.gz) | [after-final-summary.json.gz](after-final-summary.json.gz) |

The compressed files are lossless; decompression was compared byte-for-byte with the originals. Original logs and expanded summaries remain local and should not be staged. [compression-manifest.json](compression-manifest.json) records raw and compressed hashes, sizes, line counts and successful round trips. No failed execution has been omitted; all three completed executions exited 0. The initial after receipt is retained because it predates the final ordering adjustment.

The current-config examples show the concrete consequences. Normal complete 5m input retains 105–95. A 09:40 first observation changes from the incorrect 101–95 to 105–95 using the already captured opening minutes. A 1h entry bar whose full high/low is 200–50 uses only the native opening window's 105–95. A late restart with no opening 1m rows uses an exact retained native 15m bar and names that frame. Missing head/interior/tail, incomplete or other-account native rows, an unfinished opening window and an oversized native bar cannot manufacture readiness. The retained long and short cases preserve the original 5m FVG timestamps, order hint and structural entry/stop/target values. Observation-only cases return no entry. Winter/summer starts and the next-session reset are checked through the actual direct API.

## Limits and delivery boundary

This is one ORB input-coverage repair, not whole-strategy or whole-bot approval. Same-scope filtering and the decision cutoff are proved through the actual native adapter; no live broker history or paper runtime was exercised. The fixture supplies native rows directly and does not claim that every venue will provide every minute. A truly incomplete window remains unavailable. Broad retention, account/router transitions, broker correction policy after finalization, holiday/session policy, profitability and calibration remain outside this lane. The current configured clock and duration were preserved, not chosen or calibrated here.

No settings, broker state, PM2 process or learned state was changed by the helper; real credentials and network access were excluded. No throws, fallback trading values or swallowed execution errors were introduced. This writer did not stage, commit or push. Parent owns the required independent Astra behavior review under the user's unpaid-Mercury exception, the shared observability/register/changelog updates and one atomic commit/push. The new readiness receipt is a source/isolated inspection surface; customer-visible dashboard rendering and runtime activation remain unproved.

## Final handoff identity

Final ORB SHA256: `fbff92c799bd42691b817c0517a7b37c33da02df1797bcfde3cc434caee99e85` (22,028 bytes). Final fixture SHA256: `160248c2e0ad95a68eadcf86c42f4c849f1b6570ca395bb37ed5de9755f2d01d` (13,028 bytes). The final helper loaded exactly those ORB bytes and SO `57de1b3acd4244c3f6a5bcaf50588259cf3ca0f1c7551f2f9448643ef27486d1`; the latter includes the parent's subsequent disjoint EMA integration. The own SO delta remains exactly the two ORB input calls. The complete loaded manifests are retained in each compressed summary.

[verification-compact.json](verification-compact.json) lists counts, source identities, each distinct outcome and exact structural signal levels. All 149 initial after check records were compared field-for-field with their final counterparts and were unchanged; the five added checks prove the preserved width-filter timing. The full final case records were compared recursively with the initial records: the existing cases differ only in the finalized capture cutoff for six sequences, plus the new width-filter case. All other final stdout lines match the initial log apart from the added width-filter initialization/rejection. `git diff --check` passed for the two production files.

Commands (each run had the parent's exclusive helper slot):

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/orb-native-window/fixtures/window.cjs -- node ogz-meta/inbox/codex/2026-12-16/orb-native-window/fixtures/window.cjs before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/orb-native-window/fixtures/window.cjs -- node ogz-meta/inbox/codex/2026-12-16/orb-native-window/fixtures/window.cjs after
```

The `before` and initial `after` executions used the original fixture hash recorded above in the identity manifest. The final fixture only adds the five after-mode width-filter assertions; it does not alter the before-mode cases. Final execution exited 0 and closed helper session 88867 before the next agent's helper ran. [evidence-manifest.json](evidence-manifest.json) is the exact receipt delivery list; expanded raw logs/summaries are explicitly local-only copies of the complete compressed evidence.
