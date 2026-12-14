# Logging and storage delivery — December 14, 2026

Trey authorized completing the remaining logging/storage list before discussion. The five implementation/cleanup items below are delivered. **The bot remains deliberately stopped.** Its source changes have isolated behavior proof and independent reviews; they have not been loaded into a restarted paper bot or accepted in an authenticated customer browser. The separate storage-maintenance service is installed and has successful actual scheduled runs. This closeout does not close Stop 3 or claim whole-bot acceptance.

## What is delivered and what proves it

| Item | Result | Evidence and boundary |
| --- | --- | --- |
| Developer console output versus customer trace | Optional console detail no longer controls structured subscriber/WebSocket delivery. `settings.observability.evalTraceEnabled=false` is the single exposed console-detail owner. | Actual isolated TraceSpine/WebSocket and canonical save/getter checks; [routing review](TRACE-ROUTING-REVIEW.md), [control review](CONSOLE-SETTING-REVIEW.md). Other ordinary console statements are not governed by this one flag. |
| Truthful customer failure output | The reviewed autopsy/state-integrity paths preserve failure, persistence, journal, trust and reconciliation facts while excluding raw private exception detail. StateManager uses its real trace owner, and the loaded live-report consumer recognizes the affected events. A failed diagnostic write no longer vetoes an already selected protective exit. | [Customer-failure review](CUSTOMER-FAILURE-REVIEW.md), [actual producer/socket/panel verification](STATE-TRACE-OPERATIONS.md), [before/after exit-handoff verification](AUTOPSY-EXIT-REVIEW.md). Executor/DOM doubles where identified; no live fills or authenticated browser proof. Transient trace delivery is not durable replay. |
| Permanent diagnostic retention | Eight named PM2 stdout/stderr streams have one removal owner, canonical customer controls, explicit expiry facts and scheduled maintenance. | [Operations and controls](RETENTION-OPERATIONS.md), [first successful live retirement](retention-live-first-success.json), [later scheduled verification](retention-live-verification.json). 256 MiB combined is a periodic cleanup target, not a hard quota. Seven days is observed-prefix age, not guaranteed availability under size pressure. |
| Mercury source-copy lifecycle | Exact admitted source/base identity and reader ownership survive completion; verified duplicate expansions can be released and reconstructed. Unique/ambiguous/interrupted material is preserved. | [Seventeen isolated behavior groups, source manifests and full independent review](../mercury-source-retention/README.md). No paid model calls, historical migration or RAG reindex. Local retention refs require separate backup; a normal branch push does not back them up. |
| Historical console cleanup and remaining storage classification | Full stopped-bot stdout/stderr were verified into compressed archives, then their matching original prefixes were released. Remaining large engineering storage is classified separately. | [Archive custody and sizes](archive-custody-closeout.json), [protected records](post-cleanup-protected-data.json), inventory below, independent [operational verification](STORAGE-CLOSEOUT-REVIEW.md). No blanket removal of research, journals, learned banks or Git history. |

No TRAI or paid model decides these deletions: the explicit file scope, canonical policy and custody checks own the operation.

The independent reviews were performed by aligned Astra reviewers under Trey's unpaid-Mercury exception. Review findings were corrected and behavior rerun. The complete final answers and failed attempts are retained; a clean source review alone is not represented as runtime success.

## Current storage and runtime receipts

- Original stdout/stderr prefix bytes released: **50,248,364,032** (46.80 GiB). Allocated blocks released: **50,248,433,664**.
- Complete compressed archives retained locally: **2,839,174,298 bytes** (2.64 GiB). Archive-preserving net logical reduction for capture plus release is **47,409,189,734 bytes** (44.15 GiB); do not double-count the compressed copies as deleted.
- The separate first live retention check retired **431,542,272** diagnostic bytes from WebSocket stdout. Combined selected consoles changed from **699,976,497** to **268,434,225 bytes**, below the configured 268,435,456-byte target.
- Later automatic checks succeeded. At the 22:18:16 UTC observation, the last timer trigger was 22:18:14, the service result was success/exit 0, and the timer was enabled and active. An inactive/dead oneshot service between timer invocations is expected; it is not the bot's status.
- All eight selected log inodes and the saved recent-tail SHA-256 checks matched after retention. The same six active PM2 append descriptors had passed the live permission preflight. The bot's retained original stdout/stderr suffixes remained 966 and 392 bytes.
- A later independent check at 22:20:59 UTC confirmed two size-expiry operations totaling 431,546,368 bytes and all eight saved tails/inodes intact; the extra 4,096 bytes were normal subsequent maintenance, not an inconsistency in the first-run receipt. The [latest closeout observation](closeout-status.json) is dated separately.
- At 22:18:16 UTC, disk space available was **142,327,857,152 bytes** (132.55 GiB); used space was 194,336,112,640 bytes, approximately **58%** under `df` accounting.
- PM2 remained: supervisor PID 3002739 online, WebSocket PID 3002740 online, Stripe PID 3002741 online, bot PID 0/stopped. No PM2 restart or start occurred during logging delivery. The earlier [stop-intent repair](../pm2-stop-intent/MAINTENANCE.md) remains a separate delivered change.

The first maintenance activation failed on Linux descriptor permissions and retired zero bytes. The timer was stopped and the execution environment corrected; that failure is retained in [its receipt](retention-first-activation.json). The final permission review and read-only preflight are in [RETENTION-RUNTIME-REVIEW.md](RETENTION-RUNTIME-REVIEW.md). This is trusted helper code with broader read authority, not a complete containment sandbox against modified code. No inaccessible writer is silently treated as safe.

## Archive custody

Both complete new archives, capture hashes and release-intent/completion records are under `/opt/ogzprime/archives/2026-12-14-pm2-logs/`. They are **VPS-local**. Full gzip decode/hash checks occurred during capture/release; the closeout check establishes continued presence and recorded size, not a redundant full rehash.

The previous verified handoff reports that the Q: stdout archive covered 44,852,199,083 decoded bytes. The new complete stdout covers 49,888,158,662 decoded bytes, including later data. The old Q: receipt must not be described as proof that these complete new archives were transferred. No new Q: transfer was performed here. [Earlier stdout custody reference](old-q-custody-reference.json). The separately completed [305-source-copy reclamation](../../2026-12-12/storage-reclamation/README.md) has its own archive batch and is not counted as new cleanup here.

These archives contain diagnostic logs, not whole-repository snapshots. Mercury source views are a different class: admitted source copies pinned to a review, not running-state or customer-history backups. The release helper now refuses independent prefix removal on files adopted by automatic retention; capture remains available.

## Protected data and inherited work

The primary before/after comparison covers 3,661 original data files: 3,660 were byte-for-byte unchanged, none were missing, and the active supervisor only appended to its ledger. Its original prefix hash still matched. It covers the saved paper state, journals and learning banks present in that recorded baseline; it is not a claim about every possible file outside the baseline. A later independent verification checks the original prefixes after retention activation. The detailed baseline remains local because its filenames include account scope; the committed summary does not publish that inventory or private contents.

[Inherited-source verification](inherited-source-preservation.json) confirms preservation of all nine recorded inherited source bodies. Six files are byte-for-byte unchanged. For three files receiving scoped delivery edits, exact unique committed changes were reversed **in memory only**, and the reconstructed original SHA-256 matched the baseline. No working file was reverted. Inherited changes remain uncommitted and are not approved by this delivery. The same branch, `codex/archive-legacy-env`, remains in use.

## Remaining engineering footprint

The bounded directory census is dated evidence, not a new customer installation benchmark:

| Storage class | Observed size | Disposition |
| --- | ---: | --- |
| Working repository including local evidence | about 103.75 GiB | Not a customer distribution size |
| `ogz-meta/inbox` | 95.30 GiB | Predominantly accumulated engineering evidence; no blanket deletion |
| `ogz-meta/inbox/codex` | 89.98 GiB | Included in the inbox total, not additional |
| `ogz-meta/cognition-history` | about 2.78 GiB | Retained review evidence; classify before historical migration |
| `.git` directory | about 3.25 GiB | History/objects; no history rewrite or LFS migration |
| Repository `logs/` | about 1.27 GiB | Outside the eight PM2 console paths; not automatically culled |
| Installed `node_modules` | about 0.51 GiB | Dependencies, not diagnostic output |
| `data/` | about 0.38 GiB | Protected runtime/financial/learning material |

The largest inbox dates are October 6 (24.86 GiB) and October 11 (15.53 GiB). Their bounded inventories identify copied candidate/base/patch-check sources and run/checkpoint/private-copy folders. Classification alone does not prove all those bytes reconstructible or archived off-host. The new Mercury lifecycle prevents the reviewed normal completion path from retaining redundant expansions; it does not retroactively migrate all old formats.

At the inventory's recorded commit, tracked file blobs totaled 807,873,469 bytes across 11,155 files—about 770 MiB, not 103 GiB. That excludes Git history, installed dependencies, runtime records and untracked engineering copies. It also includes tracked research/tuning content, so it is not a minimal customer package. [Tracked-file inventory](tracked-storage-inventory.json), [directory census](storage-inventory.txt), [metadata census](meta-storage-inventory.txt). A customer release package and a custody-preserving migration of historical engineering material are separate work; neither is claimed here.

## Atomic source delivery

Every logical change received its own commit and push:

| Commit | Logical change |
| --- | --- |
| `96d165ef` | Separate developer console detail from structured trace delivery |
| `7fc9d72e` | Contain private decision-record failure details |
| `117c60f2` | Expose the canonical console-detail customer control |
| `aefa1bb4` | Verified diagnostic archive capture/prefix release |
| `f7d29264` | Remove diagnostic-write veto over selected protective exits |
| `8c53f1e7` | Carry state-integrity facts through the customer consumer |
| `38277daf` | Exact Mercury review-source lifetime and reconstruction |
| `7ebe959b` | Classified console retention with one prefix-removal owner |
| `4c146819` | Installed-service inspection permissions and degraded-run visibility |

The final documentation commit records operational closeout. Each source change and its verification/review/activation boundary is recorded in `CHANGELOG.md`. This packet contains sanitized receipts, not raw log contents or secrets. GitHub's push output also reported 122 existing default-branch dependency alerts (2 critical, 42 high, 67 moderate, 11 low); they were not investigated or fixed by this storage task.
