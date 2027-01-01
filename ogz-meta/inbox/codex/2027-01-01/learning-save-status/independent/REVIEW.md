# Independent L-03 save-status review

The reviewed candidate accurately distinguished a completed local snapshot, a later unsuccessful write, and subsequent recovery in the executed producer and consumer paths. No in-scope candidate blocker was reproduced. This is bounded isolated acceptance of save-status meaning, not evidence of deployment, natural customer observation, immediate saving of every accepted outcome, or crash/power-loss durability.

Question: For the active learned-pattern bank, how accurately do save-status receipts reaching health/reporting consumers describe completed local writes, including an unsuccessful write and a later successful write; how can this fail in production?

The reviewer chose the fixtures and contrasts independently and did not read author or consumer-writer fixtures, results, or verdicts before forming this conclusion. The parent supplied the neutral question and source hashes. No provider/model calls were made.

## Source and scope

Base HEAD: `7158f16552e3ed212882389ef4c9105e8e781caf`; branch: `codex/archive-legacy-env`. The final executed four-file candidate was:

| File | SHA256 |
| --- | --- |
| `core/UnifiedPatternMemory.js` | `520ce3edf2a8858ae4fe629801c732995f7366bfa34ede9c25c3e1174ac76d00` |
| `core/OrderExecutor.js` | `1366f49ade5bc66d72938d66476842114e3a6e414bbddfefe10262b0322e1d70` |
| `public/js/panels/pattern-card.js` | `0f2fcc96cf8a16f24bfb4a8b5c38a44a2dd2f52cddff1648aa94d43c8ef714e5` |
| `public/unified-dashboard-v2.html` | `3399e56f8dfd549372ede480dca2f45f4011986ef55f5fe0b3f9b327b3c7c544` |

`fixtures/final-source-pin.json` records the source identity captured before final execution. `SOURCE-CHECK.json` records all 159 loaded production/configuration/public files, their executed hashes, and the subsequent host-byte comparison: all were pre-pinned, with zero mismatches. The preserved base UPM source has SHA256 `6e67b3971fe8e7ca68a5bbf265ed62b9be389aa13c357bed2a6ae606bfe420ac`.

Only review fixtures and receipts beneath this independent packet were written. No production source, configuration, real learned bank, Git state, PM2 service, browser, or live runtime was changed. The source diff adds write receipts and their health/display interpretation; it does not change save timing, pattern acceptance/matching rules, order authority, sizing, or configured values. This preservation statement is source-qualified; no trading campaign was run.

## Executed result

The final run executed actual UPM and EPR owners, the existing installed persistence-timer callback, OrderExecutor's actual health method, runner broadcast and whole shutdown methods, PipelineSnapshot's statistics consumer, SessionRouter's handoff method, and current public core/socket/PatternCard scripts. Filesystem faults were real operations inside the mandatory disposable namespace. DOM, socket transport, and specified external service boundaries were fixture hosts.

| Contrast | Observed consequence |
| --- | --- |
| Fresh owner, before any write | `not_attempted`, no last-success receipt. The card says no successful local snapshot has been reported for this bank/process. |
| Manual write after one accepted observation/outcome | The primary JSON exists; successful receipt counts match the completed JSON. |
| One further accepted observation/outcome, without saving | Current memory reports two outcomes while the last completed snapshot reports one. The card displays both separately and says newer changes wait for the scheduled save. |
| Directory placed at the real `.tmp` pathname | Actual `writeFileSync` fails with `EISDIR`. `save()` returns `PATTERN_MEMORY_SAVE_FAILED`; the prior primary bytes are unchanged. Candidate statistics report `failed`, retain the prior successful-write counts, and health is false. |
| Actual OrderExecutor health cadence | The failed-write issue reaches the actual health consumer and its generic health log. It does not falsely state that outcome acceptance failed. No order execution was invoked. |
| Obstruction removed; actual installed timer callback invoked | The next save succeeds, primary JSON and receipt counts agree, failure/error code clear, and health returns true for the populated bank. The card replaces the failure with “Last write completed.” |
| Public DTO edited by the fixture caller | Editing returned attempt/error/count objects does not mutate the owner's receipt. |
| A second owner cold-loads the saved file | Loaded population is present, but this new owner reports `not_attempted`; a disk load is not credited as a new local write. |
| Same-bank SessionRouter handoff | No new write receipt is fabricated. |
| Outgoing write fails during a different-bank handoff | The existing exception propagates; the original bank, population, and failed receipt remain active. |
| Successful handoff to an empty different bank | That bank starts with no inherited last-success receipt. Returning to the populated original bank reports a load without inventing another write. |
| Invalid target primary with no backup | The target-load failure propagates and restores the original bank. Its receipt correctly describes the successful outgoing save that preceded the target-load failure; it does not claim the transition succeeded. |
| Persistence-disabled configuration boundary | `save()` reports skipped, status is `disabled`, and no new completed write is invented. The prior receipt remains historical evidence. |
| EPR cleanup fails, then succeeds | Failed save propagates through checker cleanup and the timer is cleared; a later successful cleanup clears failure status. |
| Whole runner shutdown with the real pattern writer failing | Actual shutdown returns only a `pattern_persistence` failure with `PATTERN_MEMORY_SAVE_FAILED` and requests exit code 1. Other absent services were optional; native-history persistence was an explicit successful fixture boundary. |
| Actual runner frame through current public scripts | Save metadata survives EPR, runner, socket routing, and card rendering, including when the current pattern is null. Missing save metadata renders unavailable; disconnect clears the current receipt together with the statistics snapshot. |

The corrected backend run passed 28/28 assertions. The final owner-to-public-consumer run passed 54/54, including the backend contrasts; these counts overlap and are not independent campaigns. The exact base-owner contrast passed its 10 assertions and reproduced the pre-change distinction: after the same real write failure, populated memory still returned `healthy: true` and exposed no persistence receipt. That is an isolated reproduction of the reporting gap, not proof that a natural production save failed or records were lost.

## Authoritative paths and remaining meaning

- `core/UnifiedPatternMemory.js:740` records the attempt before directory/write/rename operations. Success and snapshot counts are recorded only after `renameSync` completes at lines 751–763. The existing `save()` failure result remains at line 680. `getStats()` exposes copied receipts at line 1081, and `healthCheck()` incorporates failed-write state at line 1110.
- The configured scheduler uses `pruneAndSave()` at `core/UnifiedPatternMemory.js:257`; cleanup reaches the same writer at line 1304. `core/EnhancedPatternRecognition.js:468` passes the receipt through statistics and line 483 passes cleanup's result through. The runner calls that cleanup at `run-empire-v2.js:3981` and preserves unsuccessful cleanup at lines 3900–3916 and 3997–4005.
- The actual exit-health consumer is `core/OrderExecutor.js:2460`; its existing cadence/disabled-outcome rules remain. The new message at line 2490 can describe a save failure without mislabeling accepted outcomes as rejected. The receipt does not add an immediate health poll or trading halt on every filesystem failure.
- `core/SessionRouter.js:1172` calls the authoritative scope switch. `core/UnifiedPatternMemory.js:869` saves the outgoing bank, resets receipt state for the target, and restores the original receipt on rollback. The executed handoff method used explicit qualified target scopes; it was not a complete broker/session-transition rehearsal.
- Backup recovery also reaches the same primary writer at `core/UnifiedPatternMemory.js:804` and line 815. These restore branches were source-traced, not separately executed in the successful final fixture. Snapshot backup copying at line 724 is a separate existing operation; this receipt does not certify that a backup copy succeeded. The retained initial attempt accidentally exercised backup recovery, but it is not relied upon as a clean designed recovery proof.
- `run-empire-v2.js:3485` reads the checker DTO and line 3522 forwards it. `core/PipelineSnapshot.js:299` returns the same DTO. `public/js/panels/pattern-card.js:966` distinguishes in-memory counters, the last local write, previous snapshot counts, unavailable metadata, and report time. The revised entrypoint cache version is at `public/unified-dashboard-v2.html:1138`.

A successful status certifies the last synchronous primary-file write/rename in this owner, not every newer in-memory record. The status remains tied to the currently active bank/owner; it is not a persistent per-bank write-history ledger across process restarts or scope reloads. A filesystem error remains reachable, so the candidate makes its latest attempt visible without claiming to eliminate that error. Reports update through existing consumer cadence; this work does not establish immediate customer notification after every write.

No abrupt-process-loss, power-loss, fsync guarantee, live disk-full incident, production broker transition, or customer browser display was proved. Those are explicit limits, not inferred defects or requested persistence redesigns.

## Commands, failed attempt, and custody

Every execution used `scripts/test-isolated.py`. Exact argv, exit code, and fixture hash are retained in each `*-command.json`; raw stdout/stderr remain alongside the parsed receipts.

1. `backend-candidate-attempt-1`: exit 2, 23/28 assertions passed. The fixture assumed the paper profile's initial bank was crypto, but actual current configuration starts stocks. Its later bank assertions consequently compared the wrong population. It also tried removing a `.bak` filename while the owner uses `.backup.json`, so intended target-load failure instead recovered from the actual backup. These are fixture errors, not candidate defects. The original fixture is retained as `fixtures/save-status-review-attempt-1.cjs`.
2. `backend-candidate-attempt-2`: exit 0, 28/28 after correcting fixture scope and backup pathname. Source was unchanged. Its exact fixture is retained as `fixtures/save-status-review-attempt-2.cjs`.
3. `backend-baseline-attempt-2`: exit 0, 10/10 using the exact base UPM bytes with the current unchanged reporting callers and current OE message. This is an owner contrast, not a whole-base checkout. Baseline bytes are retained in `fixtures/baseline-owner.json`.
4. `final-consumer-attempt-1`: exit 0, 54/54 using all four final candidate hashes. This is the final reviewed execution.

Final command:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/learning-save-status/independent/fixtures/save-status-review.cjs --fixture ogz-meta/inbox/codex/2027-01-01/learning-save-status/independent/fixtures/final-source-pin.json --fixture ogz-meta/inbox/codex/2027-01-01/learning-save-status/independent/fixtures/public-consumer.cjs -- node ogz-meta/inbox/codex/2027-01-01/learning-save-status/independent/fixtures/save-status-review.cjs consumer
```

The scheduler callback was invoked directly from the real installed Node timer; this is not elapsed-time cadence evidence. The disabled-policy contrast supplied `persistToDisk: false` at the configuration-read boundary and restored it afterward, entirely inside isolation. Public rendering used the real scripts with a minimal DOM and offline socket host, not an actual browser or deployed server. The runner shutdown fixture intercepted `process.exit` after the whole method selected its result. No production credentials or learned-bank data entered these fixtures.

`ARTIFACT-INDEX.json` records retained artifact sizes and SHA256 hashes. The complete final report was read before freezing and returning the review to the coordinator.
