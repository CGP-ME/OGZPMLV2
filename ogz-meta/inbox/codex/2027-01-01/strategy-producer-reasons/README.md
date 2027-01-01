# Stop 3 item 7 — strategy-owned no-entry explanations

This is the existing missing-producer-reason repair, not another Stop 3 audit. Base `5144317f310c4d6c482b0d0b5ca2bd25c2ded0b4`; reviewed production candidate identity is recorded in `SOURCE.json`. The branch remains `codex/archive-legacy-env`.

## Problem and correction

The actual public dashboard received ordinary strategy outcomes with a no-candidate status and no supplied reason. Its existing tooltip truthfully said the strategy had not supplied one. The missing information originated in strategy `null` returns or neutral DTOs with empty reasons, before the existing orchestrator/reporting/display path.

The existing owners now supply their actual stopping condition: warmup/history, trend, crossover, threshold, pending setup, session, confirmation or exit-geometry eligibility. Native neutral DTOs retain their shape and gain a reason. Formerly-null enabled evaluations return the already supported directionless `evaluation` record. TPO, ORB and SmartMoneySweep registrations preserve that record before their candidate-only handling; diagnostic records cannot consume an ORB signal or enter SmartMoneySweep candidate counters. PropSafe long/short evaluation and EMA-retest period competition explicitly distinguish candidate direction from a diagnostic return, preserving existing search order.

All sixteen built-in registration owners are represented across the fifteen changed production files. The effective paper configuration enables fifteen; optional MarketRegime remains disabled. Existing thresholds, scores, candidate fields, ranking, sizing, execution, exit rules, clocks, settings and enabled switches remain unchanged. No new control, provisional value, wrapper, fallback, throw or live fault injection was introduced. The existing provisional-values register requires no new row.

## Executed evidence

| Layer | Observed result | Limit |
| --- | --- | --- |
| Actual public page before | Authenticated natural frames show missing producer reasons; received rows join their rendered heatbar tooltips. | One observation window; row copies include masked and canonical names, not distinct strategies. |
| Eight stateful/native producers | 19,240 calls across eleven ordinary/mirrored sequences; complete candidate DTOs and enumerable state remain equal apart from declared reporting fields. All previously missing enabled reasons in these sequences are supplied. Four additional disabled-observation sequences retain state and no candidates. | Synthetic native data, direct registered methods; private fields are not directly enumerated. |
| Five direct strategy producers | 91 contrasts, including 87 public evaluations and four labeled helper seams. All 23 candidate objects and instance/config snapshots match; 68 null outcomes gain concrete reasons. | Not exhaustive branch coverage. See `stateless/HANDOFF.md`. |
| RSI/inline registration guards | Twelve actual warmup/missing-measurement/non-directional branches gain explanations without a candidate. RSI threshold/regime and both pattern/regime direction contrasts run through the pipeline. | Synthetic inputs; no ordinary corruption claim. |
| Complete isolated decision-to-record path | 49 paired cases cover all sixteen owners, 31 saved paper entries, both directions where supported, ORB pending/reload/fill, decisions, orders, positions, journals and reporting. No difference in ten compared decision/execution/state sections outside explicitly excluded reporting/generated-ID fields. 157 retained customer-payload rows have supplied reasons. | Actual `captureDecisionInput`, `_analyze`, native indicators, production strategy/orchestrator, paper executor/router, state reload and journal; no full runner queue/session ingress, exchange fills or profitability claim. |

The complete machine-readable cases, source hashes, commands, outputs, comparison exclusions and failed fixture attempts are retained in the compact evidence archives and indexes. The TPO probe deliberately retains only the last forty transport frames while retaining all evaluations. Early TPO consumer loss was caught before the final candidate and is preserved. Helper setup attempts lacked required synthetic configuration fields; a large ORB receipt exposed a probe stdout-pipe failure. Only the fixture output writer changed to await completion; its market data and production calls remained unchanged. These are retained failed evidence attempts, not suppressed production failures.

Existing retained unit checks are maintained only where their `null` expectation intentionally changed to an evaluation record. No tests or suites were added. The original and updated retained-suite executions expose the same eighteen pre-existing failures (obsolete ConfigLoader cleanup, configuration-mutability and shared-ATR assumptions). Those failures are not a clean-suite claim or an excuse to change the trading rules. Exact evidence and the final eight assertion changes are recorded in the stateless handoff.

## Independent review and delivery

The separate fully aligned Astra reviewer receives the pinned source and one neutral question about failure or money consequences of this return contract. Author fixtures, conclusions and preferred answers are withheld from its initial investigation. Review must execute the actual code and identify reachable consequences or explicit limits. Trey's clean-Astra exception applies while Mercury is unavailable; no paid provider request is made.

The [completed independent review](review/REVIEW.md) found no blocking defect in the pinned contract. Its own nine snapshots plus 400 progressing evaluations preserve trading projections; all 5,476 noncandidate rows have reasons. Separate real ORB state/consume/re-arm, five configured-short contrasts, actual reporting/UI-handler and disposable autopsy-writer executions pass. These are independent isolated checks, not the author comparison or actual browser proof. Review excludes explanation fields and named nondeterministic IDs/timestamps from trading equality, and states exact bounds.

The reviewer also source-traced an optional offline `tools/strategy-parity.js` confidence-only comparison: a directionless object can reach an undefined-confidence comparison previously skipped for null. That CLI was not executed; no production consequence was reproduced. This is retained as a named tooling limitation, not silently declared fixed or promoted to another production repair.

Source delivery is complete as `37d56d41ed04f75071d525a95ef8e418fab68143`. The [actual paper activation/customer receipt](runtime/README.md) now supersedes the source checkpoint: one paper-bot restart, two fresh natural frames, 26 reason/display joins and ten formerly missing owners matched in the same account/symbol/timeframe scope. No missing reasons were observed in that window. Verification-helper review caught and corrected attempt-before-dispatch, unique/fresh process identity and same-owner/scope/post-activation browser acceptance gaps; [helper-review.json](helper-review.json) records source-only acceptance. Position custody remains bounded to named entry/contract/sizing fields and prior completed records, not all mutable exit/pending/session state. The runtime packet distinguishes what was observed from what remains bounded; an online process alone does not establish runtime correctness.

## Requirement custody

This changes only the missing producer-reason portion of original item 7 in the [existing eight-item disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md). All original rows, delivered credits, unobserved natural-event limits, MASR meaning decision, legacy customer-surface limit, learning-contract work, S07 timing and prior upside disposition remain accounted for there. Stop 3 is not closed by this repair. No requirement is newly dropped or deferred.

The observability catalog is updated with the owner → registration → `nonCandidateResults` → `signal_analysis` / `bot_thinking.strategy_stack` → actual customer heatbar path and its proof levels. The existing customer controls and all canonical values are preserved. The unrelated documented TRAI provider authentication failure remains outside this repair and is not claimed recovered.

## Reproduce the bounded pipeline comparison

Restore `author-execution-evidence.tar.gz` into this packet directory and `investigation/producer-execution-evidence.tar.xz` into its `investigation/` directory. Both archives have byte-verified member indexes. Then, from the repository root:

```bash
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/run-loop-cases.py before
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/run-loop-cases.py candidate
python3 ogz-meta/inbox/codex/2027-01-01/strategy-producer-reasons/fixtures/compare-loop-cases.py
```

Every trading import runs through `scripts/test-isolated.py`; baseline substitution occurs only inside its disposable filesystem. Do not import trading modules directly on the host. Actual browser/PM2 scripts are separately authorized runtime operations, not offline fixtures.
