# December 12 research reconciliation

The three independent investigations are complete for their declared coverage. They establish concrete defects and useful working controls; they do not establish whole-bot correctness, current runtime incidents or repair completion. This is the parent review and bounded interface comparison requested after freezing the first reports.

Read this reconciliation alongside a first report. In particular, **the exit report's TRAI first-leg finding requires a seeded optional decision-to-order association that the currently called observer does not create.** It is not evidence that today's observer is learning that incorrect outcome. The separate current-path explanation and recording defects remain supported.

## What was investigated and delivered

| Topic | Frozen independent packet | Isolated evidence | Delivery |
|---|---|---|---|
| Sizing through filled-position creation | [Report](sizing-fills/REPORT.md), [map](sizing-fills/ARCHITECTURE.md), [coverage](sizing-fills/COVERAGE.md) | Six final scenarios, actual production methods with synthetic inputs/broker responses | `2083409e30256379ee9f1d2a2eec7b64b854e8d3` |
| Owned exits through reconciliation | [Report](exits-reconciliation/REPORT.md), [map](exits-reconciliation/ARCHITECTURE.md), [coverage](exits-reconciliation/COVERAGE.md) | Thirteen lifecycle and seven reconciliation/journal observations | `db890949a13ac1bf61fc27bcf046991ee69d5c49` |
| TRAI evidence through displayed explanation | [Report](trai/REPORT.md), [map](trai/ARCHITECTURE.md), [coverage](trai/COVERAGE.md) | Nine diagnostic groups, real methods/source fragments with synthetic boundaries | `7af29aa21409b459c9830390aff9a7834bd88b82` |

Each commit was pushed and its complete SHA independently confirmed with the remote before the next delivery. Earlier diagnostic attempts remain recorded; they are not counted as additional acceptance runs. Successful fixture exit means the observations were produced and the explicit assertions completed, including observations of incorrect behavior.

Original source identity is `b5a0e5d936b5da06fe21492626b0f113c06c9fae` plus the inherited working bytes in [BASELINE.json](BASELINE.json). First reports and comparison addenda refer to documentation dispatch `03c585502445a6541e06b2c666665b052be676aa`; subsequent delivery commits change research/documentation only. Their production source hashes, rather than a claim of a clean checkout, identify what was investigated. No inherited production edit was adopted, staged or activated by this wave.

## Findings on currently configured or called paths

These are source/isolated findings. Current PM2 configuration, natural occurrence and customer browser rendering were not inspected.

| Finding | Evidence and consequence | Boundary retained |
|---|---|---|
| ORB limit intent is lost or ignored | Sizing F1: real ORB returns a buy limit of 10.21; the real paper executor immediately opens at 10.30515. Candidate hints do not survive public winner output, and preserving them in the fixture still does not make the executor honor the limit. Entry-relative exit geometry shifts too. | Enabled source profiles establish eligibility, not that a real ORB candidate won. The fixture is not a complete competing-strategy replay. Fixing only the output fields would leave the execution defect. |
| Regime invalidation lacks its data contract | Exits F3: ECM requires entry/current `regime`, while the mapped indicator handoff carries trend and keeps detected market regime elsewhere. The real consumer triggers with explicit regime values and not with production-shaped trend-only input. | MarketRegime is disabled in the inspected profiles; RSI2MeanReversion also selects this condition. No strategy-selection/runtime occurrence was observed. Other exits still operate. |
| A stop shown in memory is not immediately saved | Exits F4: an actual trailing update advances the stop from 98 to 109.34, while disposable State-file bytes still contain 98 until another save. | Normal shutdown saves. No real crash was executed; this is a demonstrated persistence boundary, not inevitable loss on every restart. |
| Fill statistics are labeled as trades | Exits F10: one completed losing position produces two exit rows, one winning and one losing, yielding a 50% fill win rate and a correct net loss of 44 including fees. | Fill statistics are legitimate. Their unit must be explicit; this does not reopen the repaired completed-position arithmetic. Browser interpretation was not tested. |
| TRAI can receive invented market evidence | TRAI T01: a no-candle input with a positive daily move becomes a manufactured RSI value labeled real market data. | This is the HTTP analysis evidence path, not a measured RSI passed into the actual strategy executor. The producer must retain unavailability instead of inventing a measurement. |
| TRAI completion and explanation provenance can be lost | T03/T05/T06/T07: plain generation accepts length-stopped text without completion metadata; rule text can hide a provider failure; observer IDs/scope/outcome joins are incomplete; append errors are discarded. | Synthetic provider/write failures were used. Current execution passes null TRAI input; these findings do not grant the observer order authority or prove actual provider failure frequency. |
| Display and application boundaries need correction | T02: external/model markup reaches raw HTML sinks. T04: provider-backed HTTP handlers have no application authorization/admission check. T14: current whale frames use `amount/symbol`, while the Brain expects `size/ticker` and drops them. | Raw DOM assignment was reproduced, not script execution. Loopback/perimeter controls were not audited, so public exploitability is unknown. Whale proof uses the current source-shaped synthetic frame, not a real feed. |

The complete reports retain the other current, optional and alternate-path findings. This table is a repair-planning index, not a list of everything occurring in the running bot. No profitability numbers, new default values or strategy policy were chosen.

## Conditional routes and unsupported selections

The current ConfigLoader admits paper/backtest launch modes. A production-named profile and live market data do not establish live broker execution. Retained native-live/webhook methods were intentionally exercised using synthetic contexts. Keep that condition attached to sizing F2–F4 and exits F5–F7, as well as native-order observations in exits F1/F2/F8.

- **Webhook entry versus exit:** accepted-only entry evidence can create an unproven position; unconfirmed exit evidence correctly remains pending. A confirmed webhook exit can still lack actual execution price. These are separate branches, not contradictory findings.
- **Native fee ownership:** State uses configured fee estimates while reported broker fees remain metadata. Correct fee allocation for supplied inputs does not prove actual settled fees. Currency, cumulative/final semantics and late fee-only corrections require broker evidence; no rate was selected here.
- **Partial-tier cancellation:** the reproduced timing-dependent behavior requires tiering, which is disabled in the inspected base contracts; historical tuning profiles can differ. Correct entry cancellation does not prove the additional tier target/status machinery is correct.
- **Cutoff orphan liquidation:** the modeled duplicate-close race requires broker-only exposure and native live cutoff management. Neither the actual venue race nor current activation was observed. Ordinary owned exits have stronger durable ownership.
- **Live-exposure startup:** flat-account admission correctly refuses existing live exposure, but the mapped startup returns before normal management is started. This is a conditional recovery gap; weakening the refusal or choosing a new flatten/adoption policy is not authorized here.
- **Unfinished/latent selectors:** ATR-multiple profit targets, remainder-trail behavior and optional invalidations have missing consumers or conditions. Accepted metadata is not proof of executable support. Intentionally target-off Donchian/TSM behavior remains valid.

## Reconciled disagreements and proof limits

The three addenda preserve each investigator's own comparison: [sizing/fills](sizing-fills/INTERFACE-COMPARISON.md), [exits](exits-reconciliation/INTERFACE-COMPARISON.md), [TRAI](trai/INTERFACE-COMPARISON.md). First reports, manifests and receipts remain unchanged. Each addendum names its actual peer/source read ranges; this was not a second complete audit of every peer topic.

1. **TRAI outcome reachability:** all three now distinguish the seeded pending-decision bridge from the active observer caller. `TradingLoop.js:1903–1914` supplies null; `OrderExecutor.js:441–455,4069–4087` rejects opportunistic observer attachment. The conditional first-leg +30 result versus completed −40 remains reproduced, but is not an active-observer learning incident. Main completed-position pattern payloads were correct in those isolated cases; actual banks were mocked.
2. **Cumulative economics versus explanatory records:** State's cumulative entry quantity/VWAP and whole-position exit result can be right while the entry decision ledger retains first-fill values and a dashboard counts fills as trades. Preserve these as different facts. No evidence here justifies redoing the already repaired whole-position arithmetic.
3. **Failure injection versus a faulty producer:** exits F8 deliberately throws from a substituted performance callback after State/journal/main-pattern delivery. It shows that later callbacks are outside the exercised retry contract. It does not establish a natural PerformanceAnalyzer error, actual missing-bank outcome or crash frequency. No exception-handling patch is authorized from that injection alone.
4. **Scope of successful controls:** lost-response lookup, duplicate/regressing-fill rejection, pending reservations, one-asset ownership, real save/load and idempotent journal retry have useful positive evidence. They do not prove every tier, cutoff route, consumer or complete restart.
5. **Exact helper name:** sizing's frozen F2 calls the helper `_webhookFillProof`; the actual name is `_extractWebhookFillProof`. Its source location and conclusion are unchanged; the correction is recorded in the sizing addendum.

No opposing mechanical conclusion remains on the compared interfaces once prerequisites are stated. This is not a unanimous production-review verdict: the topics were different, no formal code-review vote was taken, Mercury was not called, and no proposed implementation was reviewed.

## Parent verification and remaining work

The parent read the independent reports/coverage and lifecycle maps, all four synthetic fixtures and the material emitted results, then inspected selected current producer/consumer spans. It independently rehashed all frozen artifacts and source manifests, checked the inherited bodies, inspected the captured inherited diff for research identity and performed a limited credential-pattern scan of the new packet. [PARENT-VERIFICATION.json](PARENT-VERIFICATION.json) records the final checks and their limits. Parent did not rerun the diagnostics or reproduce every finding independently.

The original sizing diff check reported whitespace inside the byte-preserved inherited `.patch` receipt. All other staged files passed. The snapshot was not scrubbed and no source whitespace was edited. Synthetic `.log` receipts were explicitly staged through the repository's general `*.log` ignore rule after content/scope review; these are not real operator logs.

The [observability catalog](../../../2026-12-08/bot-observability-catalog/README.md) now links receipt-truth limits and additional questions about fill custody, saved stops and TRAI evidence. The [provisional-values register](../../../2026-12-10/provisional-values-register/README.md) links the newly inventoried control ownership and unsupported selectors without changing or calibrating any value.

The previously open [startup learning-readiness repair](../../../2026-12-11/startup-learning-readiness/README.md) remains separate and unresolved. This wave does not close Stop 3, certify earlier research wholesale, diagnose engineering Mercury's current service/prompt/RAG health, or prove the combined partial-entry → cancellation → managed exits → complete restart lifecycle. No full gauntlet, paid API, real broker/state/bank, browser, PM2 or runtime activation work occurred.

For the next authorized repair, the most direct entry-path candidate from this wave is ORB's lost limit instruction, followed through selection, pending reservation/fill semantics and strategy-owned exit geometry. Preserve the ongoing walk priorities: do not turn the conditional-route inventory into an unrelated live-broker rebuild. Any repair needs its own producer-level change, behavior reproduction, independent review, atomic push and separately established runtime evidence.
