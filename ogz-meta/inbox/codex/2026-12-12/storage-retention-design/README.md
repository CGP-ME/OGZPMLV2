# Storage retention and customer audit — design for Trey review

Status: **proposed, not implemented or approved for execution**. December 12, 2026
(Pacific planning date). Trey requested this design before implementation, with
historical cleanup afterward. He expects to leave for Houston in about six hours;
that is scheduling context, not permission to skip verification.

## Intended result

Customers receive the complete, sanitized trading explanation and their own
verifiable records. They do not receive our developer source snapshots, private
review transcripts or piles of console output. Each fact retains its existing
authoritative owner; this proposal does not replace the journal or build another
trading controller. The dashboard and TRAI read those facts instead of reconstructing
accounting or reasoning from developer logs. Missing evidence remains unavailable.

Fix unnecessary production and indefinite retention at the writers. An intelligent
model is not needed to choose deletions. TRAI may explain storage status and link
receipts, but gets no automatic file-deletion, restart or trading authority here.

## Confirmed starting points

- `trai_brain/mercury-bridge/evidence-ingestion.js:430–475` resolves candidate/base
  trees and materializes every admitted blob into a fresh source directory.
  `ask.js:1047–1051` creates the candidate view; `ask.js:1297–1298` can create a
  second baseline view. The success/error paths retain run receipts, while the
  `finally` block at `ask.js:1596–1600` disconnects Mongo without retiring views.
- The 305 retained snapshot directories contain about 69.78 GiB of file contents.
  The previous inventory measured about 70.31 GiB of allocated descendants.
  Neither figure includes all other inbox evidence or implies all copies can
  already be reconstructed from reachable Git objects.
- The actual PM2 stdout log is about 44.85 GB. The ecosystem has no rotation
  settings; current PM2 module configuration is empty, and the inspected system
  logrotate directory has no PM2 rule. This is the inspected deployment, not a
  claim that every possible external rotation mechanism has been audited.
- The existing owners already include `core/TradeJournal.js` (ledger and derived
  reports), `core/TradeJournalBridge.js:158–199` (strategy/decision provenance),
  `core/DecisionLedgerLogger.js` (completed and rejected decision records), and
  `core/TraceSpine.js` -> relay -> `public/js/panels/live-report.js` (display).
  These paths do not yet prove complete durable coverage of every displayed fact.
- [Source identities and inspection limits](SOURCE-RECEIPT.json) and the
  [emergency cleanup receipt](../../2026-12-11/vps-storage-continuation/EMERGENCY-CLEANUP.json)
  distinguish observation, previous deletion and this proposed work.

## Data classes and allowed retention

| Class | Retain | What may be released |
|---|---|---|
| Customer trade truth | Orders, fills, partial/final outcomes, fees, decisions, provenance, reconciliations, failures and corrections | Nothing through the diagnostic cleanup rule; older partitions may be compressed/exported only with verified readable custody |
| Runtime state and learning | Open-position/recovery state, account-scoped journal, learned banks and required market history | Nothing through this cleanup; preserve their existing owners |
| Routine diagnostics | A bounded recent troubleshooting window and explicit error status | Closed segments beyond the approved age/byte policy, once they contain no unique required audit fact |
| Developer review workspaces | Active read views, exact source identity and reproducible reviewed bytes | Completed expanded copies after custody verification; exclude this engineering material from the customer release |
| Historical research | Reports, findings, manifests, unique source changes and evidence still needed for open defects | Only classified redundant copies; do not infer disposability from directory age |

Accountability records are not an unlimited duplicate of console output. Ordinary
repeat status messages may be represented by counts and first/last occurrence,
but not different trades, fills, price changes, strategy decisions or failures.
Deduplication must preserve event identity and references. Dates, percentages,
unavailable values and fill-versus-position labels must retain their real meaning.

## Repair A — Mercury working-copy lifecycle

1. Use the existing Git object store for content already captured as Git blobs.
   Explicitly retain the candidate and baseline identities so garbage collection
   cannot invalidate evidence; a bare tree hash in a JSON file is insufficient.
   Preserve unique supplied evidence and dirty/untracked bytes separately.
2. Keep expanded read-only views only while their reviewers need them. Preserve
   the same permitted source set, tools, exclusions and independent evidence.
   Do not reduce review coverage to save storage or link reviewers to mutable
   working files. No new checkout/worktree or branch switch is required.
3. After the run is finalized and every consumer has finished, verify retained
   content against its manifest, save the result/coverage/source receipt, and
   release the expanded copies. Reconstruct an exact view from retained content
   when an old review actually needs replay. The receipt must say where to get it.
4. An interrupted run is not complete merely because it is old. Recovery checks
   run ownership and durable status; active/unknown consumers remain protected.
   Budget exhaustion stops new optional review-copy creation with an explicit
   status, not the trading process and not protected-data deletion.
5. Before migrating old directories, verify whether their Git objects remain
   present and retained. If not, keep their unique bytes or transfer a verified
   copy to Q:. Existing historical evidence is not presumed redundant.

This changes the producer and its real source-reading consumers together. No
generic wrapper, periodic blind folder purge, hidden source substitution or
model-selected deletion is proposed.

## Repair B — bounded routine logs

- Audit high-volume console producers against the customer fact contract below.
  If a required fact exists only in console text, preserve it through its proper
  structured owner before reducing that output. Do not suppress all console/error
  output globally or invent a record from text that lacks authoritative evidence.
- Use existing process logging facilities for size/age rotation, with one declared
  budget covering active files and retained segments across all service streams.
  Preserve first errors, current failure status and explicit repeated-error counts.
  Routine logs and actual journals have separate paths and retention policies.
- Proposed implementation is rename/reopen of the writer's log, then retirement
  of closed segments after confirming the actual descriptor handoff. Do not infer
  this from a successful PM2 command response: the installed `reloadLogs` dispatch
  at `/usr/local/lib/node_modules/pm2/lib/God/ActionMethods.js:613–642` does not
  establish that every asynchronous writer has completed reopening.
- [Official PM2 documentation](https://pm2.keymetrics.io/docs/usage/log-management/)
  describes log management and rotation, but its native example uses `copytruncate`.
  Do not adopt that example as proof of lossless concurrent rotation. Rehearse
  the selected mechanism with a disposable PM2 process and numbered records.
- Make retention values visible/configurable through existing canonical config
  ownership and the command center. Exact namespaces and descriptors are part of
  implementation; do not add a third runtime configuration file or secret env override.

Proposed starting values for review, **not installed and not trading calibration**:

| Control | Proposed value | Meaning |
|---|---:|---|
| Customer developer diagnostics | Off | Structured customer audit and actionable failure reporting remain on |
| Retained routine diagnostics, all services combined | 256 MiB | Total budget includes active and retained segments; it is not 256 MiB per file |
| Routine diagnostic age | 7 days | Oldest eligible closed segments expire at age or byte threshold |
| Rotation target per segment | 8 MiB | A target, not a proven hard maximum; measured write/poll overshoot must be stated |
| Expanded engineering views, all active jobs combined | 2 GiB | Engineering-only preflight ceiling; actual views/reserve/temporary bytes must fit before writing |
| Customer audit deletion by age | Disabled | No automatic eviction of financial/provenance history under diagnostic limits |

Proposed ownership: customer diagnostic detail, total bytes, age and segment target
belong in `config/settings.json` with visible command-center descriptors. The
engineering working-copy ceiling belongs under `config/internals.json` tooling.
No audit-deletion switch is added in this repair. These are proposed additions;
none of those storage controls is claimed to exist today.

These defaults are a reviewable starting point. Claims of a hard disk ceiling
require actual enforcement/overshoot evidence. Offline historical datasets, model
weights, dependencies, the RAG index and financial history are separate storage
classes; this is not a promise that the entire product fits inside 256 MiB.

## Customer fact and sanitization contract

Use the existing structured sources and publish an explicit field allowlist:

| Customer question | Facts that must survive retention and reach the display |
|---|---|
| What market input was used? | Asset, broker, native timeframe, candle time/completeness, freshness and missing/degraded data |
| Why did that strategy win? | Candidates, original/adjusted confidence, confirmations, reasons for selection/rejection, configured rules and provenance |
| Why that size? | Proposed amount, learning/confidence/MTF adjustments, applicable limits, final quantity and units |
| What actually executed? | Order and position identities, submission/acceptance/fill distinctions, prices, quantities, partial fills and broker reconciliation |
| Why did it exit or stay open? | Owning strategy, frozen/selectable policy, exit trigger, current/saved stop and partial/full close identity |
| What was the result? | All entry/exit fees, gross/net outcome, fill-versus-completed-position unit and corrections |
| What changed or failed? | Configuration revision/source, explicit operator changes, failures, recovery actions, missing evidence and audit availability |
| What did TRAI know? | Source references, observation/model distinction, response completeness and no implication that advice executed an order |

Remove secrets, internal paths, stack dumps, raw provider prompts and other
customers' records from customer output. Do not hide negative outcomes, unsupported
claims, adjustments, error states or uncertainty. Use safe text rendering for
external/model text. Every explanation links to the actual record; TRAI prose is
not a substitute ledger or a lossless archive. Existing gaps stay labeled as gaps.

Keep this contract linked to the
[19-entry observability catalog](../../2026-12-08/bot-observability-catalog/README.md),
whose proof limits remain in force. A complete product claim requires testing the
release's actual authenticated customer surface, not just field existence.

## Verification and delivery sequence after approval

1. Pin the exact authorized change and preserve the ten inherited modifications.
   Deliver A, B and customer-output corrections as separate logical commits when
   independently complete; required producer/consumer edits stay together.
2. Run bounded real-method verification through `scripts/test-isolated.py`, with
   synthetic credentials/data and no raw host trading imports or new Jest suite.
   Obtain independent neutral review under Trey's current Mercury/Astra rules.
3. For A: two reviews sharing most content must retain exact source/line hashes;
   the finished review's expanded copy must disappear without touching an active
   reader; reconstruct and compare its original manifest; repeat a cleanup safely.
   Preserve interrupted and unique dirty evidence. Prove finalization and retained
   source truth through the actual tool entry points, not only helper unit tests.
4. For B: disposable real-writer rotation must retain every numbered record across
   stdout/stderr rollover, show actual segment expiry and measured peak bytes, and
   keep failure/deletion receipts visible. Simulate full/unwritable archive storage
   without exposing live journals. No successful rotation claim from exit code alone.
5. For customer output: follow real production producers in an isolated replay and
   actual dashboard functions for one completed trade with a partial exit/fees,
   one rejected decision and one data/provider failure. Compare all promised facts
   before/after diagnostic expiry; check HTML/text handling, secret/account boundaries,
   historical query/reconnect behavior and explicit absence states. Then collect
   separately authorized paper/browser receipts; this design authorizes no restart.
6. Show each scoped diff, commit and push only its verified change, and confirm
   the remote SHA. Runtime activation remains distinct. No tests establish a
   profitable strategy or whole-bot acceptance.

If verification fails, do not activate the change or start historical deletion.
After activation, disabling/reverting a faulty retention implementation requires
preserving current authoritative data and its receipts; deliberately expired
diagnostic segments cannot be recovered by reverting code. Source-copy release
must be reversible by reconstruction, and protected archives must have a proven
restore path before original removal.

## Historical cleanup after repair verification

- Keep Stop 1 closeout and unresolved-defect evidence. The recorded closeout was
  November 16, 2026 at 9:50:46 PM PST (November 17, 05:50:46 UTC).
  241 of the 305 remaining Mercury snapshots predate it, totaling approximately
  55.78 GiB of file contents. This is candidate inventory, not a deletion list.
- Classify old console records separately from journals and developer source.
  Unknown timestamps/unique unfinished work do not become disposable by guessing.
- Transfer unique material to `Q:\Mercury Archive` only in small verified batches
  or directly to the destination. Do not prepare the full archive set on the VPS.
  Reconcile the actual destination receipt before releasing its only source copy.
- Record exact removed paths, retained custody, bytes reclaimed and actual disk
  usage. Delete only classified eligible material; inspect original-file writers
  separately from PM2 process status. The prior incomplete transfer catalog stays void.
- A failed verification leaves originals intact and reports the failure. The
  retention mechanism cannot halt/restart the bot or erase protected history to
  force itself under budget. Do not resume the bot without Trey's new instruction.

## Researcher status and current boundary

The live roster showed only the parent in this team. The earlier three researchers
finished sizing/fills, exits/reconciliation and TRAI; their reports and bounded
comparison are in the [December 11 research wave](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/README.md).
Their delivery commits and comparison are ancestors of current HEAD. No new wave,
paid call, test run, deletion, code/config edit or PM2 action occurred for this
design. Other independently launched user sessions are outside this roster.

Parent source/document reconciliation is the review performed so far. Trey review,
independent implementation review, real behavior verification, activation and
cleanup remain pending. The proposed values and sequencing above are for approval,
not silently selected production policy.
