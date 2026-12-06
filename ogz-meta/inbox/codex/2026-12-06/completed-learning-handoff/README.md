# Completed-position learning handoff repair

Date: 2026-12-05 Pacific / 2026-12-06 UTC.

Trey authorized correcting the demonstrated producer/consumer defect and required proof that the repair changes the failing behavior. This change makes the primary pattern-learning handoff consume the accounting owner's completed-position result. It does not select a new confidence, entry, exit or sizing policy.

## Source and change

Base commit: `315d403aea791834057ffec92b936ab59c7e62e4`. Reviewed production candidate tree: `567b112059dec2792187a810d0e6adcc54ccbfb2`. Exactly three production files change:

- `core/StateManager.js`: a successful final fill returns a detached copy of the same completed-position record it persists. Partial or rejected fills do not return a completed outcome. The record now retains its existing normalized exit reason.
- `core/OrderExecutor.js`: both long and short primary pattern-learning callers consume that completed record. Net percentage, net dollars, original trade ID, executed direction, strategy, hold duration and execution-event time come from the accounting owner. The current feature-selection method and scope fields remain in use. Outcome health counting occurs on completed positions.
- `core/UnifiedPatternMemory.js`: the existing percentage-based compatibility API forwards completed-position metadata; stored outcomes preserve it. A completed record must carry its identity, direction, event time and net dollars. Existing direct/legacy callers retain their existing processing-time convention; their missing metadata is not invented.

`pnl`, `pnlPercent` and accumulated pattern `totalPnL` retain percentage units on this path; `netPnlDollars` records the authoritative money amount separately. This prevents mixing dollar and percentage samples in existing aggregates. No new throw, module, wrapper, retry framework, default trading value, bank migration or configuration edit is included.

## Executed evidence

[RESULTS.json](RESULTS.json) retains both complete runs, source pins, loaded-file hashes and 18 paired cases. All 854 eligible source files were verified inside mandatory isolation before imports. The base run used exact committed source; the candidate run used the exact staged tree, without inherited uncommitted source/config edits. The same 18 primary-route cases were also exercised on the working source before and after the edit; their complete records are in `workingRuns`. The working configuration has zero commission, while the exact committed base/candidate configuration still charges a configured $0.75 order minimum. That inherited configuration difference is explicitly preserved, not endorsed or changed by this repair. It is why net dollars differ between the two source pairs.

| Actual production route, both long and short | Before | After |
| --- | --- | --- |
| Paper: full win, loss, price-flat | One gross outcome | One corresponding net completed outcome |
| Paper: three partial exits, final leg loses | Three samples: +10%, +5%, -10% | One +4.7% / +$47 sample, only after full closure |
| Paper: three partial exits, final leg wins | Three samples: -10%, -5%, +10% | One -5.3% / -$53 sample, only after full closure |
| Paper: $1 gross gain with explicit $2 synthetic entry expense | Positive learned outcome | One -0.175% / -$1.75 net loss, including the configured exit charge |
| Broker reconciliation: full fill | One gross outcome without original identity | One net outcome with original identity |
| Broker reconciliation: cumulative partial fills | Three samples | One +4.85% / +$48.50 completed net outcome |
| Broker reconciliation: fill observed one day later | Learning timestamp one day late | Learning timestamp equals execution event time |

The table reports the exact delivered-source pair. In the zero-commission working-source pair, corresponding partial winners/losers are +$50/+5% and -$50/-5%; the explicit expense case is -$1/-0.1%. Both pairs show learning matching the respective accounting result. The reviewer caught the initial draft mistakenly using working-source figures in the delivered-source table; this correction was made before publication. No fee setting was edited.

For each case, every completed accounting field compares exactly except the newly added exit reason and independently generated execution IDs. Original trade ID, direction, close time and all economics match. Remaining quantity, completed-position count and realized account P&L also match after every fill. Repeated reconciliation continues to produce no extra account mutation or learned outcome: pending orders reread unchanged cumulative evidence, while terminal orders exercise the settled-order shortcut. All 18 exact-source candidate cases check exact identity/economics and an explicit save/reload in disposable storage. The working-source runs used earlier retained fixture hashes and did not perform save/reload; no persistence claim is derived from those runs.

Commands use `python3 scripts/test-isolated.py --fixture .../fixtures/verify.cjs --fixture .../fixtures/source-identity.json --fixture .../fixtures/delivery-sources.json -- node .../fixtures/verify.cjs base` and the identical command ending in `candidate`. The private delivery-source fixture contains only pinned repository source overlays, not runtime data or credentials. It remains untracked; public receipts retain its tree identities and complete source hashes.

To reproduce after checking out the delivered repair, run from the repository root:

```bash
python3 ogz-meta/inbox/codex/2026-12-06/completed-learning-handoff/fixtures/prepare-sources.py 315d403aea791834057ffec92b936ab59c7e62e4 HEAD
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-06/completed-learning-handoff/fixtures/verify.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-06/completed-learning-handoff/fixtures/source-identity.json \
  --fixture ogz-meta/inbox/codex/2026-12-06/completed-learning-handoff/fixtures/delivery-sources.json \
  -- node ogz-meta/inbox/codex/2026-12-06/completed-learning-handoff/fixtures/verify.cjs candidate
```

Run the same isolated command ending in `base` for the before case. The preparation command reads public Git source only; it does not import trading code or capture live state. Replace `HEAD` with the delivered repair commit if the checkout has subsequently advanced.

Two initial delivery launches were rejected by the isolation launcher because source-fixture preparation was still running. They never imported production modules. After preparation completed, both exact-source runs exited successfully. The first accounting comparison also exposed random simulation/intent IDs, not an economic difference; the comparison now explicitly separates those generated IDs. Original failed setup logs are retained privately.

## Boundaries and remaining defects

This proves the specified handoff using actual executor, accounting and memory methods. Entries and exit instructions are synthetic; broker transport is synthetic; memory/state are disposable. It is not a full signal-generation replay, real-broker verification, profitability result or live PM2 acceptance. Save/reload is explicitly invoked by the fixture and does not prove automatic crash recovery.

The prior investigation's separate findings remain open: history-to-direction interpretation, attribution to the selected feature producer, optional fast-path observation denominator, duplicate direct writer calls, the conditional TRAI writer, and the interruption window between accounting persistence and learning persistence. Existing banks are preserved; this change does not relabel old samples or claim they are corrected. See [prior investigation](../learning-outcome-isolation/REPORT.md). These limits must not be reported as whole-learning-system completion.

## Review and activation

Independent fully aligned Astra source and artifact review completed under Trey's Mercury exception: no introduced blocker in this bounded handoff and no remaining material contradiction in the corrected evidence. See [REVIEW.md](REVIEW.md). No Mercury API request or PM2 restart has been performed for this repair. A read-only PM2 check found all four canonical services online, but the current bot activation predates additional source/configuration edits in this shared checkout. Restarting it would activate more than this three-file repair; this packet does not authorize or qualify those other pending changes. The reviewed source, evidence and primary changelog record are delivered together in one atomic commit. Activation remains unperformed and live proof remains open.
