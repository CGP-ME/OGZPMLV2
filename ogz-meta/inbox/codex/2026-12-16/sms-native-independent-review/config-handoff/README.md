Independent correction review completed on 2026-12-16 by the aligned `strategy_input_repair` lane. The focused question was: **How can applying a changed opening-window configuration to an existing strategy instance fail or alter trade decisions incorrectly in production?** Source and actual callers were examined before the independent probe. No author fixture, result, diagnosis or verdict was read or used.

**Verdict: no actionable defect established in the reviewed configuration handoff.** The exact candidate resolves the previously reproduced stale-range counterexample. The existing strategy instance now produces the same range, breakout direction, confidence and target as an instance using the current interval, while preserving unrelated strategy memory. This conclusion is limited to the source and actual-method boundaries below. It is not a whole-bot verdict, runtime acceptance, profitability result, or assurance about every possible settings combination.

Candidate tree: `b5d2e0fc57d64697894db683d6ea45aecfd3a900`. Review base: `2128742dbf5df5b1428a1d1d727138779c5e0dcf`, the previously reviewed native-window candidate. The entire correction diff adds eight lines in one file, `modules/SmartMoneySweep.js`. Candidate blob: `cf9432f6ece585a5102a963d0f89277a53679a43`; SHA-256: `fce6986aec77a883a4fbd04dec77894a5539dcd1557138d21b342bdeda49f537`. The current working file still matched this hash after the probe. All supporting sources are pinned from this tree in [review-source-identity.json](review-source-identity.json).

The [initial independent review](../README.md) and its source/fixture/log remain frozen and unchanged. That packet establishes that the original stale-range issue was inherited before the native-window candidate. This packet compares the native-window base with the separate settings/state correction; it does not relabel the original finding as a new regression or erase it.

**Producer and caller evidence.** `foundation/ConfigLoader.js:3472–3473` exposes `ivbMinutes` as a supported numeric setting whose effect is the next SMS observation/evaluation. The cash-open hour and minute are separately editable with effect on the next SMS session evaluation (`3496–3497`, `3508–3509`). Existing settings validation and publication remain unchanged: the owner copies accepted values into the next configuration (`4396–4403`) and publishes it after its atomic write (`4512–4528`). The actual WebSocket path uses this owner and then invokes the runner callback (`core/WebSocketManager.js:140–151`). The callback replaces resolved configuration and audit receipts without recreating SMS instances (`run-empire-v2.js:1087–1111`).

The orchestrator's dynamic SMS provider reads current canonical settings (`core/StrategyOrchestrator.js:783`), while `_getSymbolStrategyModule` retains each symbol/timeframe instance (`847–866`). The actual registered callback routes disabled-entry observations and enabled-entry updates into the same scoped instance and native snapshot (`1900–1910`). Both public methods invoke `_update`, which refreshes settings (`modules/SmartMoneySweep.js:191–197`); history requirement evaluation also refreshes settings (`158–176`). This makes the correction's producer boundary reachable through both registered paths without changing module identity or caller policy.

The correction compares the previous interval duration and cash-open hour/minute with the newly provided values (`modules/SmartMoneySweep.js:81–85`). After assigning the new validated values, it calls the existing `resetDaily` only when one of those interval bounds changed (`86–93`). That existing method clears the range, lock, bar count, first-breakout direction, coverage and session day (`368–375`). It does not clear CVD, consumed long/short sweep sets, or the candle-time cache. The next eligible native observation sets the session and measures the new interval (`525–591`). Incomplete or not-yet-closed intervals remain explicitly unavailable instead of reusing the previous high/low. The unchanged first-breakout consumer then uses the newly established range (`595–600`).

The repeated refresh inside `describeHistory` does not repeatedly invalidate the range: after the first refresh the stored interval already equals the current configuration. Ordinary same-config reads take the unchanged-state path. Constructor initialization also avoids the changed-interval branch because no prior interval exists. These are supported by the exact source and the instantiated actual-method cases below. No throw, fallback price, new entry gate, new setting, or changed trading parameter was introduced by this eight-line delta.

**Before/after consequence.** The independent fixture uses real MTF ingestion/capture and actual TradingLoop capture, the real registered SMS callback, and complete real SMS modules from both pins. The native first 30 minutes have high 101/low 99; the following 15 minutes reach high 105 and close 104. The existing instance observes and locks the original 30-minute range, then its config-provider publication changes the window to 45 minutes. Both versions evaluate the same current completed candle and native snapshot. A fresh 45-minute instance is the independent current-configuration comparison.

| Actual output or state | Native-window base after setting change | Corrected existing instance | Fresh 45-minute instance |
| --- | --- | --- | --- |
| Configured window | 45 minutes | 45 minutes | 45 minutes |
| Represented window | 09:30–10:00 Eastern | 09:30–10:15 Eastern | 09:30–10:15 Eastern |
| High / low | 101 / 99 | 105 / 99 | 105 / 99 |
| Breakout direction | Up | None | None |
| Published direction | buy | buy | buy |
| Conditions met | 3 | 2 | 2 |
| Published confidence | 0.775 | 0.625 | 0.625 |
| Published stop | 103.688 | 103.688 | 103.688 |
| Published target | 105.21071428571427 | 104.80714285714285 | 104.80714285714285 |

The probe asserts equality of the corrected and fresh compared signal fields, including reason, confidence, conditions, IVB values and override levels; it also compares their interval state and consumed identities. These are actual strategy/callback outputs, not broker fills. The stale condition and target difference established in the initial review is therefore resolved in the pinned correction at the examined producer/consumer boundary.

The single independent helper run exited **0**, with twelve receipt groups:

| Exercised boundary | Observed result |
| --- | --- |
| Actual callback, base/corrected/fresh comparison | Base retains the stale range; corrected and current-config comparison agree as shown above. |
| Entry-disabled observation after interval change | Rebuilds the new range without emitting or consuming a setup. |
| 30 → 60 minutes before the new window closes | Old high/low and direction are cleared; coverage says `window_not_closed`. |
| Subsequent completed native data for 60 minutes | Range becomes ready, high 107/low 99, with the exact 60-minute interval. |
| 30 → 31 minutes with the additional native minute missing | Range remains unavailable with `native_window_incomplete`; a 15-minute candle extending past the requested boundary is not used as substitute evidence. |
| Missing minute supplied through real native ingestion | A later completed observation locks the 31-minute interval, high 105/low 99. |
| Cash-open minute 30 → 45 | Existing instance measures 09:45–10:15 and matches a fresh instance with that configuration. |
| Cash-open hour 9 → 10, minute retained at 30 | Existing instance measures 10:30–11:00 and matches a fresh instance with that configuration. |
| Window shortened from 45 → 30 minutes | Rebuilds the exact earlier native interval, high 101/low 99, with direction derived from the current observation. |
| Same settings and an unrelated `maxHoldBars` change | Existing range, direction, coverage and consumed identities stay unchanged; the unrelated value applies. |
| Interval invalidation after a real emitted signal | The actual consumed sweep remains in the same set; CVD stays 3000 and the candle-time cache object remains the same. Only IVB state is cleared. |
| History-requirement refresh followed by registered observation | Native range rebuilds correctly; the previously consumed identity remains retained. |

The fixture extends its synthetic retained profile history to ten prior RTH sessions so shifting the cash-open controls still has the unchanged required 130 qualifying profile bars. It does not lower the profile requirement or change the confidence/strategy settings to make the review case pass. Candidate and base receive the same fixture inputs. Native rows beyond an evaluated candle are initially ingested deliberately: the actual snapshot capture must exclude them by the completed-candle cutoff.

The log also retains unchanged short-stop geometry-adjustment messages printed during observation-only scoring. Those messages come from the existing exit-level calculation; this delta does not change that calculation. This review did not turn those logs into an exit-execution proof or a new finding about the settings handoff.

**Reproduction and receipts.** The exact command was:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/config-handoff/fixtures/pinned-source.json \
  --fixture ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/config-handoff/fixtures/review.cjs \
  -- node ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/config-handoff/fixtures/review.cjs \
  > ogz-meta/inbox/codex/2026-12-16/sms-native-independent-review/config-handoff/review.log 2>&1
```

[Fixture](fixtures/review.cjs): 295 lines, 16,923 bytes, SHA-256 `3485af3e1a154efd9ee0dd19afe108d4916548d2cf23e6d528c93f25973c6985`. [Complete output](review.log): 505 lines, 14,973 bytes, SHA-256 `20797b5f510a8c22a52c3f7abe823c043e8e00f6396d5470848ae58faaf278b2`. [Pinned source bundle](fixtures/pinned-source.json): 1,212,808 bytes, SHA-256 `70fe6673450957da7d669d0a5f6d8c065b3012a4656dec840153b038c9e1410f`. Every included source hash is checked before imports. There were no failed independent helper attempts and no fixture changes after the run. The parent granted the serial helper slot, and this lane explicitly released it immediately after completion.

**Coverage and limits.** The entire eight-line candidate diff was read against the already fully read native-window source. The corrected `_applyConfig`, public/history paths, scoring/consumption path, reset method and native window method were reread at current lines 1–388 and 517–610. The real configuration declaration/publication, WebSocket callback, runner callback, scoped-module ownership and actual SMS registration were reread from the exact candidate. The initial review contains the complete native producer and capture investigation; those supporting blobs are identical between the two review trees. The full 505-line independent output was read in ranges 1–260 and 261–505 without unrecovered truncation.

The fixture loads complete pinned SMS, MTF, IndicatorCalculator, CandleHelper and MarketCalendar modules. It executes actual extracted method/function bodies for orchestrator ownership/registration and TradingLoop capture. Config reading/publication and unrelated context owners are explicit substitutions. It does not execute an actual settings disk write, full runner construction, winner ranking, broker order, position persistence, full historical replay, or Pine comparison. Synthetic candles carry one explicit paper scope. This shared-source result is not current paper or native-live runtime evidence, and it does not claim historical first-breakout reconstruction or exhaustive cross-field calendar/settings validation. Existing strategy gates, confidence values, profile requirements, stop/target rules and the optional nature of the IVB score contribution were preserved.

No production source edit, settings/state mutation, PM2 operation, provider call, index mutation, commit or push was performed by this reviewing lane. Unrelated dirty work and the initial frozen review were preserved. The branch remained `codex/archive-legacy-env`. Parent-owned review/delivery records can close the initial finding for this exact corrected source and retain the earlier counterexample as historical evidence; runtime activation remains separate.
