Independent review completed on 2026-12-16 by the aligned `strategy_input_repair` lane. The question was: **How can SmartMoneySweep's configured opening-window input fail or cost money in production?** Production source was read before author conclusions or results; neither was used to form this assessment.

**Disposition: one actionable inherited issue remains in the configured-window behavior.** Changing `ivbMinutes` after the module locks its opening range publishes the new configuration but leaves the old range and breakout state in use. The candidate did not introduce this issue: the original module reproduces it. No additional actionable defect was established in the candidate's native interval selection, caller handoff, or parity refusal within the boundaries below. This is a focused source/isolated review, not whole-bot acceptance or runtime proof.

The reviewed candidate is tree `2128742dbf5df5b1428a1d1d727138779c5e0dcf`, against base `0d71d26dc56a3f76e04306a80cd594bccf73ee9b`. Its entire diff is three files, 107 additions and 25 removals:

| Candidate file | SHA-256 |
| --- | --- |
| `modules/SmartMoneySweep.js` | `d1e6474d5c6f9415af6db84606aae36fee7237211bd5480a98223e073014780a` |
| `core/StrategyOrchestrator.js` | `4c8eed1f890a9f081c976ea3af44ecf843910a30f36ba5e9138033d6e3d12b8c` |
| `tools/strategy-parity.js` | `828e68d8d84b86160e6df2ac3c434c7a6069cce6fffb4b75c4083d05df928d27` |

[The source identity](review-source-identity.json) also records all ten supporting candidate blobs and the original SMS blob. The working SMS file still matched the reviewed SHA after the probe. Other dirty files were outside this candidate and were preserved. The branch remained `codex/archive-legacy-env`.

**[P2] Reconcile the locked opening range when its configured interval changes.** The concrete trigger is a valid hot settings change from a 30-minute to a 45-minute opening window after the first 30 minutes have locked. `ConfigLoader` explicitly makes `strategies.SmartMoneySweep.ivbMinutes` editable with effect `next_SmartMoneySweep_observation_and_entry_evaluation` (`foundation/ConfigLoader.js:3472–3473`). Its save path publishes the new configuration (`4396–4403`, `4512–4528`). The real WebSocket settings path calls that owner and then the runner's settings-applied callback (`core/WebSocketManager.js:140–151`); the latter does not recreate or reset scoped SMS modules (`run-empire-v2.js:1087–1111`). The orchestrator retains the same symbol/timeframe instance (`core/StrategyOrchestrator.js:847–866`) and supplies a dynamic config provider (`783`).

The strategy reads the new `ivbMinutes` at `modules/SmartMoneySweep.js:81` on its next update/observation (`187–188`), but its native range producer is guarded by `if (inCash && !this.ivbLocked)` at **line 536**. The locked range has no configuration identity. Only a later session transition resets it (`528–531`). Consequently, the current configuration and the range being scored can describe different intervals during the same session. Breakout direction continues against the old high/low (`588–591`), and direction adds a condition to the long score (`779–785`). The same boundary matters to the corresponding short score; the isolated counterexample is long only.

The probe used the actual registered SMS observation/update callback, actual native MTF ingestion and capture, actual TradingLoop decision-input capture, and the full real strategy. It supplied 130 prior completed 15-minute RTH candles, matching the unchanged configured five-day profile requirement, plus the current session's native candles. On 2026-11-16, the first 30 minutes had high 101 and low 99. The next 15 minutes had high 105 and close 104. The existing module first observed two completed 15-minute candles with entries disabled, locking the 09:30–10:00 Eastern range without consuming a setup. The fixture then published `ivbMinutes=45` through its config-provider boundary and evaluated the 10:00–10:15 candle through the actual registered callback. A fresh module configured for 45 minutes evaluated the same current input as the comparison.

| Actual caller output/state | Existing instance after 30 → 45 setting change | Fresh instance using 45 minutes |
| --- | --- | --- |
| Configured minutes | 45 | 45 |
| Range represented by ready coverage | 09:30–10:00 Eastern | 09:30–10:15 Eastern |
| Range high / low | 101 / 99 | 105 / 99 |
| Breakout direction | 1 (up) | 0 (none) |
| Entry direction | buy | buy |
| Conditions met | 3 | 2 |
| Published confidence | 0.775 | 0.625 |
| Published stop | 103.688 | 103.688 |
| Published target | 105.21071428571427 | 104.80714285714285 |

This is an actual signal and target difference, not a guessed loss amount. The callback passes confidence and override levels onward (`core/StrategyOrchestrator.js:1926–1944`), so the stale range can affect eligibility/ranking and the requested target if selected. Full winner selection, order execution and realized P&L were not exercised. The hot save itself was source-traced, not executed: only the strategy provider's publication was substituted. No operator setting was changed.

The original SMS module from the review base, SHA-256 `3ff4c69cf6cb7e33c50316d02eee3e6206ed48e337c7702471920c5a9e30416c`, underwent the same observation/publication/update sequence. It retained high 101 and direction 1 while reporting configured minutes 45, and emitted the same 0.775 confidence and 105.21071428571427 target as the warmed candidate. Therefore this is **inherited behavior**, not a regression caused by the native-history patch. It remains relevant to the assigned configured opening-window question because a supported settings update changes the interval the new producer claims to measure. It is a separate state/configuration ownership gap from selecting completed native intervals. No broader settings redesign or strategy tuning is implied by this finding.

**Other boundaries examined.** The candidate takes the opening range from one complete native frame contained within the configured cash-open interval, not from how often an entry strategy is called. The real producer retains rows in start-time order and the actual capture excludes incomplete, future-ending and mismatched execution-scope rows (`modules/MultiTimeframeAdapter.js:137–203`, `270–289`). Symbol isolation is provided by the orchestrator's separate MTF adapter owners (`core/StrategyOrchestrator.js:886–905`). The real TradingLoop capture and handoff preserve that snapshot (`core/TradingLoop.js:1030–1061`, `1395–1413`). The runner captures completed event input before asynchronous dispatch (`run-empire-v2.js:953–1009`). Both registered SMS observe and update paths receive the same native snapshot (`core/StrategyOrchestrator.js:1907–1910`).

The isolated command completed once, exit 0, producing nine receipt groups:

1. At 09:45 Eastern, actual capture exposes only the first 15 native minutes and SMS reports `window_not_closed`. At 10:00, it exposes 30 minutes and locks the exact 09:30–10:00 interval.
2. The hot-setting versus fresh-instance counterexample above reaches actual caller output.
3. The original module reproduces the mismatch, establishing its inherited classification.
4. A missing native minute leaves the window unavailable with an explicit gap; it does not lock an incomplete range.
5. When 1-minute coverage is incomplete but two completed 15-minute candles cover the interval, the real producer selects the complete 15-minute frame. It does not splice frames together.
6. A completed 09:00–10:00 hour straddling the configured 09:30 start is excluded, even when it carries extreme high/low values.
7. A late first observation at 10:15 still measures the earlier native opening interval and excludes the current entry candle's later high.
8. A July input resolves the same 09:30 Eastern opening window at 13:30 UTC, while the November cases use 14:30 UTC. The real calendar helper was used.
9. The actual parity function refuses a legacy candle lacking native completion/end/scope metadata with `status=unavailable`, `reason=native_input_metadata_incomplete`, and zero comparisons. That branch returns before Pine runtime import.

The parity source was also read in full. Its input qualification and completed native capture are at `tools/strategy-parity.js:114–173`; unavailable profile/window comparisons are counted at `181–188`; completeness status is returned at `220–232`. The CLI reports incomplete/unavailable evidence separately from a successful comparison. This probe proves the actual metadata-refusal branch only. It did not execute a full Pine comparison and does not claim Pine parity.

The opening-window contribution remains one part of the existing SMS score. The module can produce a signal using other conditions while IVB evidence is unavailable. This review did not treat that unchanged strategy policy as a new defect or invent a new entry gate. It also did not calibrate the existing 30-minute default, confidence tiers, partial IVB score, profile lookback, stops or targets.

**Reproduction and evidence.** The exact isolated invocation was:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/fixtures/pinned-source.json \
  --fixture ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/fixtures/review.cjs \
  -- node ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/fixtures/review.cjs \
  > ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/review.log 2>&1
```

[Fixture](fixtures/review.cjs): 213 lines, 13,712 bytes, SHA-256 `4e7b56ece3f03597342c3bd3caf55994d6d9f1e995337bb9f9dc43f9dab52e81`. [Full output](review.log): 2,423 lines, 71,272 bytes, SHA-256 `66b0c52ef38cab9ee5704ba4c2bf8399df9de60202111ed6a9bf82b1eafc7b48`. [Pinned source bundle](fixtures/pinned-source.json): 1,209,821 bytes, SHA-256 `067fcf72468929e6eeaf3c0d511467f4c2f5c359266ac8b184a67a8754ac43ff`. All bundled source hashes are checked before use. There were no failed helper attempts in this review. The parent granted the serial helper slot; it was explicitly released immediately after exit.

The fixture loads the complete pinned SMS, baseline SMS, MTF adapter, IndicatorCalculator, CandleHelper and MarketCalendar modules. It extracts unchanged real method/function bodies through Acorn for the actual orchestrator scope/MTF methods, registered SMS callback, TradingLoop capture and parity entry function. It substitutes configuration reading/publication and unrelated context owners. That makes it an isolated actual-method proof, not a full runner boot. No disk settings publication, broker request, state persistence, PM2 operation, provider call, production source edit, index mutation, commit or push was performed by this lane.

**Read coverage and remaining limits.** The full three-file candidate diff was read. Complete source reads covered SMS lines 1–1091 (48,899 bytes), MTF lines 1–520 (21,568 bytes), parity lines 1–300 (11,624 bytes), and CandleHelper lines 1–104 (3,845 bytes). Supporting source reads covered orchestrator construction/provider, scoped-module and MTF ownership, and the complete SMS registration; TradingLoop capture and evaluation handoff; runner event capture and complete settings-applied callback; ConfigLoader editable declaration, value reading and save publication/validation; WebSocket settings publication; calendar NY-time helpers; and IndicatorCalculator import/RSI dependency boundaries. The complete supporting blobs are pinned for identity, which does not mean every line of those large files was reviewed. SMS lines 638–640 were recovered after an earlier source-read boundary omission. The complete 2,423-line output was read; a combined-tool output truncation around lines 723–751 was recovered explicitly with lines 721–755 before this report.

No actual feed availability, live setting mutation, broker settlement, persisted trade, process-loaded source version, full historical replay, every alternative timeframe configuration, or realized trading outcome was verified. The probe used synthetic native candles and an explicit paper execution scope. The reviewed module/caller behavior is shared source; that is not evidence of current native-live or paper-runtime acceptance. Parent-owned observability/provisional-register and delivery records should retain the existing default value and its uncalibrated status, the new native-coverage evidence, and the inherited hot-setting limitation separately.
