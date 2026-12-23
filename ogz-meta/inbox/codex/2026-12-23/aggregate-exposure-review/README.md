# Independent aggregate entry exposure review

Question: How can concurrent entry admission exceed or misreport the configured aggregate exposure budget?

**Disposition: no candidate-specific actionable defect reproduced in this bounded review.** The candidate accounts for a competing entry while it waits at an asynchronous gate, releases rejected admission reservations, includes a durable pending LIMIT order, and transfers its filled notional into the actual position without counting a duplicate fill. Customer settings save, runtime application and reload agreed on the values exercised. This is an isolated behavior result, not runtime activation or a whole-runner certification.

The comparison is exact **equity-only** source versus **equity plus `aggregate-delivery.patch`**, both derived from Git base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`. The aggregate patch SHA256 is `e6c480bc419fae4c88ea18ee1ca5cd43a29dadf2827111eed7038ae0dcb27eaa`. Its only changed files relative to equity-only are:

| Candidate source | SHA256 |
| --- | --- |
| `core/OrderExecutor.js` | `c958fcd13d6aa9bb2d9c12ae67869e4ccc8c377fcbf735e3f6fb811b07adc046` |
| `foundation/ConfigLoader.js` | `31b995fc6c855deb65ff677c0f0a46ac3aa2006355b6c2ccbae9d4204497e3b7` |
| `config/settings.json` | `9065d4351d476ecf594b735dadde6bafe67a2502025d1cc1909d20bf667f54a4` |

I independently read Git blobs, applied the two supplied unified patches by exact context and verified all 856 source-file hashes in each variant against the source-only delivery manifest. Each disposable execution restored those pinned files before importing trading modules. All 39 loaded source-module hashes matched the selected variant. Subsequent customer settings writes occurred only inside the disposable filesystem through the real `ConfigLoader.saveSettings` owner. Concurrent confidence-control edits and later delivery commits never entered the source under test. No author behavioral fixtures, results or conclusions were read.

The executed path used the actual `ConfigLoader`, `OrderExecutor.executeTrade`, `_buildEntryPlan`, `StateManager` admission/position/order methods, `OrderRouter`/Alpaca price-resolution methods, `TradeJournalBridge` and `TradeJournal`. A deterministic gate function supplied deferred promises through the existing `preOrderEntryGate` interface so two real entry calls could overlap. Signals and native-shaped OHLC inputs were synthetic; the real exit contract producer supplied the selected contract. No broker transport was connected or called.

The candidate's source ownership is explicit:

- `core/OrderExecutor.js:3274` acquires same-asset entry ownership before asynchronous work; `3671` stores the calculated dollar reservation before awaiting the existing gate. The outer `finally` at `4207` removes that in-flight reservation on completion or refusal.
- `_buildEntryPlan`, lines `2810–2818`, includes in-flight dollars only while neither a position nor an unsettled order has taken ownership. It computes committed exposure from equity minus available capital, then bounds the selected budget by the percentage ceilings, available capital and remaining aggregate room.
- `core/StateManager.js:905–924` subtracts open-position notional and unfilled saved-order notional. Long and short exposures are both positive reservations; they are not offset against each other.
- Candidate planner line `2854` records quantity times budget price as planned notional. Lines `2897–2902` retain the aggregate-budget inputs and zero-room reason; the actual `ORDER_PLAN` trace at `3690–3693` publishes those inputs.
- The existing durable LIMIT producer is `OrderExecutor._submitSimulatedLimit`, lines `246–306`; the real native-candle evidence/reconciliation path at `309–420` applies the fill to the real state and journal. `StateManager.saveBrokerOrder` and `updateBrokerOrder`, lines `1295–1318`, persist and retire that owner.
- `foundation/ConfigLoader.js:3407–3410` declares the editable control, its account-fraction unit, finite nonnegative domain and `next_entry_size_calculation` effect. `1813–1818` validates the loaded value; `getSettingsView` at `4343` exposes it and `saveSettings` at `4356` uses the existing revision/hash validation and atomic writer at `4530`.

The customer request was 0.02, or $200 against the $10,000 starting account. The candidate's source default remains 0.25. The equity-only source does **not** declare the field and rejects the same save request as `setting_not_hot_editable`; its comparison totals demonstrate the absence of this control, not a claim that it promised to enforce an existing 2% setting.

| Executed case | Equity-only result | Aggregate candidate result |
| --- | ---: | ---: |
| Two opposite-direction entries held concurrently at the gate | In-flight map values were $0 / $0; final gross $289.995 | Reservations $140.07 / $49.975; final gross $190.045 |
| First entry rejected, replacement admitted while second still waits | Final gross $289.995 | First reservation released; replacement sees only $49.975 pending; final gross $190.045 |
| Duplicate same-asset entry during the held gate | `asset_entry_in_progress` | `asset_entry_in_progress` |
| Saved unfilled LIMIT followed by another asset entry through a fresh executor instance sharing real state | $148.50 pending plus $149.925 active = $298.425 | $148.50 pending plus $49.975 active = $198.475 |
| Subsequent supplied native candle fills the saved LIMIT at $9.88 | Gross $298.125, no unfilled reservation | Gross $198.175, no unfilled reservation |
| Duplicate delivery of the same fill candle | No added position notional | No added position notional |
| Save zero, then request a new asset entry | Save unsupported; entry proceeded | Zero saved/applied; entry refused `max_total_exposure` |
| Close an existing short after that zero-setting request | State close succeeded | State close succeeded; entry budget did not obstruct exit |

The actual candidate second concurrent plan recorded equity $10,000, open exposure $0, in-flight exposure $140.07, aggregate room $59.93 and planned notional $49.975 after whole-share rounding. The replacement after rejection recorded only the surviving $49.975 reservation and room $150.025. These plans and actual `ORDER_PLAN` trace fields agree with the exercised quantities. The entry journal append and a new `TradeJournal` reload matched actual active-position notionals for both concurrent scenarios and the LIMIT fill. Each active position had exactly one initial journal entry; duplicate fill delivery did not add another.

The settings boundary also executed these contrasts:

- 0.02 saved, applied to the next entry calculation, and persisted at the canonical settings field. Repeating that value returned an unchanged successful save.
- 0 saved and was used as zero, with no default substitution.
- 1.5 saved, persisted and survived a real forced ConfigLoader reload. The declared domain does not impose an invented 100% maximum; the separate existing available-capital bound still exists in the planner.
- Negative numeric input and numeric text were both rejected as `invalid_setting_value`, leaving disk, revision and the active 1.5 value unchanged.
- Passing the real loaded source map with a deliberately missing aggregate field to the real runtime validator produced exactly the new aggregate-domain error. The equity-only validator returned no error for the absent undeclared field.

Both final isolated commands exited 0. `command-receipt.json` records exact commands, exits and fixture/log hashes. `equity-results.json` and `aggregate-results.json` preserve real plans, reservations, state summaries, saved/reloaded entry records, setting receipts and trace events. `comparison.json` is the concise side-by-side result. `source-receipt.json` and `source-evidence.txt` preserve source identity and numbered pinned excerpts; `workspace-after.json` records concurrent host changes.

**Separate component observation, not an aggregate regression finding:** the historical-time exit contrast closed state but left the corresponding journal entry open in both variants. `StateManager.openPosition` sets `entryTime` from the execution context but defaults the distinct `timestamp` field to wall-clock time (`core/StateManager.js:1408–1427`). The bridge selects that `timestamp` (`core/TradeJournalBridge.js:213`), and the journal computes exit hold time from its entry timestamp (`core/TradeJournal.js:876`). In this fixture the historical exit therefore preceded the journal entry timestamp, and the real journal refused `holdTime`.

The actual pinned `BacktestRunner` supplies historical close availability as `executionEventTimeMs` at `core/BacktestRunner.js:512` and calls the ordinary runner cycle at `527`. A bounded source search across root/core/backtest/scripts found no Date replacement or fake-timer installation. **The whole BacktestRunner was not executed here**, and this fixture deliberately combines the customer-editable paper configuration owner with the backtest execution component. The observation remains a component-reproduced, source-supported lead; it is not proof of an active whole-runner replay regression. Parent received the lead. It was not repaired or broadened into a journal audit.

**Limits:** No PM2/runtime activation, actual provider feed, broker REST, broker partial/rejected/worse-price fills, full-process restart, whole strategy-selection loop, customer browser, authenticated settings transport or profitability/calibration claim. The fresh executor used the same durable StateManager instance; this is a durable-owner handoff check, not process-recovery proof. The exercised budget is admission-time gross entry notional; no claim is made about a continuously maintained exposure ratio after subsequent market moves. The `preOrderEntryGate` was a controlled promise boundary. Exit analytics/logging used named recording sinks, and the journal time limitation above prevents claiming fully correct completed-exit reporting. Entry save/reload evidence is real. None of these checks establishes Stop 3 closure.

Preliminary logs are retained: both `*-first.log` runs stopped at ConfigLoader because the isolated paper profile had no credentials; synthetic literals were then supplied, without making network calls. Both `*-v2.log` runs reached state exit but lacked the fixture's advisory `performanceAnalyzer` dependency; named recording sinks completed that boundary. Both `*-final.log` runs succeeded, but the deliberate validator call lacked the real source map and reported unrelated source-provenance errors. The final `*-verified.log` runs supplied that map and isolate the one missing-field error. The repeated historical journal refusal is preserved as the separate observation above, not classified as fixture success or candidate repair.

**WHAT I DID:** exact-source reconstruction, independent isolated producer/admission/reservation/pending/fill/state/journal/settings execution, comparison and evidence reporting in this inbox.

**WHAT I DID NOT DO:** change host production/configuration, Git/index, shared docs, runtime/state/banks; call broker/model services; add Jest; delegate; inspect author outcomes; begin timing source edits. Parent owns delivery and activation.

**WHAT I ASSUMED:** the named source-only manifest and two patches define the review boundary. The initial host HEAD was `050334acb929b0cccdf2013dc34c1607b81ff59f`; a later census observed `5dc05081449c3a98487e2e9670c8034410928972` and a changed index during parent delivery. Those host changes are recorded, not attributed to this reviewer and not imported into the disposable evidence sources. The branch remained `codex/archive-legacy-env`.
