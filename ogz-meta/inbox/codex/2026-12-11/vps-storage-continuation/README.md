# Remaining Mercury archive transfer and live-log preservation

**CANCELED at 2026-12-12 06:11:48 UTC. Do not run the previous PowerShell transfer command.**

Preparing this entire batch on the nearly full source disk made the capacity
problem worse. Trey ordered the bot stopped and emergency deletion. All 305 newly
staged compressed snapshot copies and the compressed log copy are now removed;
the original snapshots and actual PM2 log remain intact. The two removals reclaimed
15,147,298,816 allocated bytes (14.11 GiB). Immediately afterward, available space
was 24,572,096,512 bytes (22.88 GiB), with filesystem usage 92.70%.
See [EMERGENCY-CLEANUP.json](EMERGENCY-CLEANUP.json).

PM2 confirms `ogz-prime-v2` stopped, PID 0. The supervisor, WebSocket and Stripe
services remain online. No restart was performed. The private transfer catalog
was renamed to `VOID-TRANSFER-CATALOG-original.json`, so the old helper cannot
obtain its required catalog. The tracked catalogs, receipts and helper below are
historical evidence, not an available transfer. No Q: receipt was received for this
canceled batch. The separately completed eight-run transfer remains untouched.

Before deletion, manifest identities and the original files' paths, types, sizes
and modification times were checked for all 240,807 files. The log's original
device, inode and minimum length were checked too. This was not a new content
hash of every original. Parent reconciled the removal results against the catalog,
confirmed all payloads absent and all 305 original directories present, and
rechecked PM2/log identity. No independent emergency-deletion review or paid
Mercury call is claimed. Ten inherited modified-file bodies and the stash remain
preserved. Disk usage is still high; long-term retention remains unresolved.

## Historical preparation record — superseded by cancellation above

This is Trey's authorized continuation of the VPS storage cleanup, prepared on
December 11 PST / December 12 UTC. The earlier eight-run batch is already verified
on Q: and its original snapshots were removed; see the separate
[completed first-batch receipt](../vps-storage-check/archive-preparation/CLEANUP.md).
That first batch recovered 1,824,022,528 allocated bytes. It is not counted as a new
reclamation here.

**Preparation completed at 2026-12-12 05:37:28 UTC / December 11 21:37:28 PST.**
All 305 Mercury archives completed their per-member verification. A separate final
hash pass checked all 1,229 files listed for transfer: 15,226,435,963 bytes
(14.18 GiB), plus the separately pinned catalog. [PREPARATION-RESULTS.json](PREPARATION-RESULTS.json)
records the totals and hashes. The returned Q: receipt and original removal remain
pending. Preparation left 9,440,931,840 available VPS bytes (8.79 GiB); this is a
temporary duplication cost, not reclaimed capacity.

## Scope and custody

The remaining batch contains 305 historical Mercury review snapshots: 240,807
regular files, 74,924,663,740 content bytes, and 75,495,587,840 inventoried allocated
descendant bytes. [BATCH.json](BATCH.json) names the exact source directories;
[BEFORE.json](BEFORE.json) records source identity, inherited file hashes, PM2
processes and capacity. None of these snapshot files is Git-tracked. Run ledgers
and the running RAG index are separate from these archived review copies.

Private archives are staged outside Git at
`/opt/ogzprime/archives/2026-12-11-remaining-mercury`. The Windows destination is
`Q:\Mercury Archive\2026-12-11-remaining-mercury`. Archives and manifests remain on
both machines after verified source cleanup. Raw logs, snapshots, manifests and
archive binaries are not being added to Git or LFS, and Git history is not rewritten.

The main PM2 stdout log was captured separately without changing its open file:
44,833,321,843 original bytes compressed to 1,431,755,558 bytes. The entire decoded
snapshot and then the original captured bytes were hashed and compared. See
[LOG-RECEIPT.json](LOG-RECEIPT.json). New writes continued during capture.

## Historical verification and canceled transfer sequence

1. The unchanged, previously reviewed [archive preparation helper](../vps-storage-check/archive-preparation/prepare_batch.py)
   hashes every source entry, archives it with ownership/mode/timestamp metadata,
   decodes and checks every archive member, then rehashes the original source.
   Only a fully verified run receives a receipt. The whole-batch catalog is
   published after all runs complete.
2. The final transfer catalog pins file names, byte counts and SHA-256 hashes.
   [COPY-TO-Q.ps1](COPY-TO-Q.ps1) first checks that catalog's independently supplied
   hash, copies the private batch, hashes every listed destination file and returns
   a Windows receipt to the VPS. The PowerShell script never deletes VPS files.
3. Original removal requires reconciliation of that returned receipt, local
   archive hashes, unchanged source manifests, no tracked source files and fresh
   process-use inspection. Only the exact manifested original files qualify.
   Each source directory receives a recovery pointer. Other evidence, journals,
   learned banks, configuration and source changes are outside this cleanup.
4. Actual removal and reclaimed space require their own receipt. A prepared
   archive or successful transfer is not a completed VPS cleanup.

The transfer script is source-reviewed here; PowerShell is not installed on the
VPS. Its Windows execution and destination verification remain pending until Trey
runs it. It stops on conflicts and retains partial transfers. Do not delete a
partial destination to retry without inspecting it.

The former runnable PowerShell instructions are withdrawn. The historical script
and pinned catalog remain for review, but their compressed payloads no longer
exist. Do not recreate the private catalog name or run the old copy instructions.

Pinned [TRANSFER-CATALOG.json](TRANSFER-CATALOG.json) SHA-256:
`88b6244968c0b9b8970ea4d465616945d896cd424f156fd1ccebf9314b060e46`.
The [Mercury archive catalog](CATALOG.json) is a separate inventory of the 305
verified source snapshots. Neither catalog is a destination receipt.

## Active log is a separate operation

[The operation proposal](LOG-OPERATION-PROPOSAL.md) describes same-file removal of
an archived prefix. It does **not** authorize treating a synthetic result as live
acceptance. [Three isolated append checks](LOG-FIXTURE-RESULT.json) preserve every
synthetic record, but full PM2/reader behavior and mutation failures need separate
consideration. The independent operation review identified an unresolved failure
boundary for recent writes during an ext4 collapse error. The original log therefore
remains intact; its removal is held even after off-host verification. No rename/reload,
truncate, restart, log retention
daemon or production-code change was performed.

Historical byte-offset citations must use the archived snapshot after a prefix
removal; retained active offsets would shift by the exact removed length. The
proposal also records the overlap rule needed to reconstruct a continuous log
without duplicating records.

## Remaining boundaries after cancellation

- Newly staged compressed payloads were deleted; compact manifests and receipts
  remain. Whole-batch staging on the source disk is not to be repeated. The earlier
  reserve checks did not prevent usage reaching approximately 98%.
- The bot remains stopped by Trey's explicit instruction.
- Larger October engineering evidence directories were previously inventoried but
  have not been classified for removal. They are not silently included here.
- No automated retention policy was added. Future log and review-copy growth still
  needs a separately defined storage policy.
- This is storage evidence, not a new runtime trading verification or a walk-stop
  closeout. Ten inherited tracked-file bodies and the saved stash are preserved.
