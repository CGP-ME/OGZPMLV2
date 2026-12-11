# Archive assessment — proposed cleanup, no originals removed

December 11, 2026. Trey asked whether the large Mercury records should be
compacted, archived to an owned drive, removed from Git, or placed in LFS.
This assessment checks the existing mechanisms and measures one lossless archive.
It does not implement a retention policy, transfer private data or delete originals.

## Findings

- At approximately 09:00 PST / 17:00 UTC, `df -h /` reports 93% used and 25 GiB
  available. The capacity alarm's contemporaneous unrounded reading is 92.03%;
  `df` rounds its percentage upward. The earlier 92% / 27 GiB observation remains
  dated evidence, not a current reading.
- Mercury's run directory occupies 80,278,540,288 allocated bytes (74.77 GiB).
  Its 313 dated run directories account for 77,320,925,184 bytes (72.01 GiB).
  Separate `raw` and `evidence` directories use 1,053,077,504 bytes; top-level
  files and directory overhead account for the remainder. Directory names span
  October 2 through November 28. Names/age alone do not establish safe deletion.
- `git ls-files` reports zero tracked files under `mercury-runs`. The Codex inbox
  has 8,559 tracked files totaling 514,964,548 current file bytes (0.48 GiB),
  against its earlier measured approximately 90 GiB allocation. Git objects use
  approximately 1.75 GiB. Most of the storage problem is outside Git tracking;
  a successful Git push does not back up these untracked bodies.
- No additional data drive is mounted on this VPS. The destination question is
  pending with Trey. No credentials or external storage account was requested.

## What the previous mechanisms cover

`ask.js:1819–1825` routes `--prune-traces` to MongoDB. In
`trace-memory.js:277–303`, the operation deletes selected trace collection records;
it does not prune on-disk review snapshots. Context compaction likewise concerns
model-visible messages rather than this filesystem usage.

The October 17 changelog entry records a retention/delivery design whose automatic
cleanup remained unimplemented. It is a historical proposal for review-input
lifecycle, not proof that today's snapshot directory has a working compactor.

The current producer, `evidence-ingestion.js:430–458`, materializes each admitted
Git blob into a new `source-*` directory. `ask.js:1047–1050` creates the candidate
view, and `ask.js:1297–1298` creates a separate baseline view for selected peers.
The sampled run contains repeated historical candle datasets in both views.
These pinned views preserve the exact evidence reviewed, including candidate trees
that may not be reachable from a normal commit. Preserve their content before
replacing the expanded copies; a commit SHA alone is not adequate proof of custody.

## Compression trial and verification

The sample is `2026-11-16T23-37-24-518Z-2619331-240702614fb2`.
GNU tar streamed directly to single-worker `zstd -3`; no uncompressed staging tar
was created. Both commands ran at reduced CPU priority. The resulting archive is
in private `/tmp`, which is temporary storage, not an off-host backup.

| Measurement | Result |
| --- | ---: |
| Regular files | 1,486 |
| Original file-content bytes | 456,835,297 (435.67 MiB) |
| Compressed archive bytes | 83,345,404 (79.48 MiB) |
| Reduction against file-content bytes | 81.76% |
| Compression wall time | 2.995 seconds |
| Archived bodies matching original SHA-256 and size | 1,486 / 1,486 |
| Original files changed | 0 |

Verification streamed the archive back through the decompressor, read every
regular-file member, compared its size/hash with the pre-capture manifest, rejected
missing/duplicate/unexpected members, and rechecked every original file afterward.
No disk extraction or original deletion occurred. The source contains no symlinks.
The hash inventory is [SAMPLE-FILES.json.gz](SAMPLE-FILES.json.gz); the archive hash
and measurements are in [COMPRESSION-RESULT.json](COMPRESSION-RESULT.json).
This is one sample, not a guaranteed compression ratio for all 75 GiB.

## Proposed sequence

1. **Archive completed review snapshots first.** Inventory the exact dated run
   directories, check that none is in use, preserve all source and receipt bytes,
   and create bounded `.tar.zst` archives. Keep the compact ledger and archive
   catalog searchable on the VPS. The current directory inventory identifies
   72.01 GiB in dated directories; it is a candidate inventory, not deletion authority.
2. **Transfer to Trey's selected drive.** Prefer streaming bounded archives over
   SSH to that drive, avoiding a second 75 GiB staging copy on the nearly full VPS.
   Verify destination archive hashes and restored/streamed file contents against
   the source manifest. Preserve a second verified copy where practical before
   surrendering the only VPS copy. Record archive location and restore instructions.
3. **Remove only verified, approved local copies.** Present the exact path list
   and verified destination first. Leave tracked source/docs, live state, journals,
   learned banks, active investigations and unrelated dirty work intact. Existing
   receipts must explicitly identify archived source paths and how to restore them;
   do not represent unavailable source as still directly readable.
4. **Address the growing PM2 log.** The earlier main stdout reading was 38.65 GiB.
   No pm2-logrotate entry or PM2-specific rule in `/etc/logrotate.d` was found.
   Prepare correct writer-aware rotation and archival, with a verified logging
   handoff; do not blindly truncate or discard the current evidence. This remains
   a separate, unapplied operational change.
5. **Then classify older Codex packets.** Retain the approximately 0.48 GiB of
   tracked receipts and inspect untracked material for unique dirty-source copies
   and active work before offering exact archive/removal batches. This assessment
   does not certify that the rest of the inbox is disposable.
6. **Fix ongoing snapshot retention at its producer.** After a review is finalized,
   preserve and verify a lossless archive before releasing expanded snapshot copies.
   Retain the same source identity, evidence coverage and canonical exclusions.
   Select the actual retention policy with Trey; do not introduce an age-only
   purge or silently reduce review access. No implementation was attempted here.

LFS addresses large files intentionally versioned with source. It is not needed
to recover these untracked snapshot bytes, and no Git history rewrite is proposed.
References: [GitHub's LFS explanation](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage),
[Zstandard](https://github.com/meta/zstd), and
[PM2 log management](https://pm2.keymetrics.io/docs/usage/log-management/).

## Capacity notification limitation

The installed `ogz-disk-alarm.timer` is enabled and active. Its service detects
the critical disk condition, but journal entries at 08:59–09:00 PST show ntfy
HTTP 429 responses and `disk_alarm_delivery_failed`. The alarm is not currently
providing dependable notification delivery. Trey previously deferred ntfy work;
this assessment records the failure without changing or invoking the notifier.

No production/configuration edits, PM2 operations, paid model calls, history
rewrites, uploads, log rotation, truncation or original-file deletions occurred.
No disk space has been reclaimed by this assessment. The destination and exact
cleanup approval remain pending.
