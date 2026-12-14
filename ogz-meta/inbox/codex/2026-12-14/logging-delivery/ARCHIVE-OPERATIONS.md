# Verified diagnostic archival and prefix release

This helper owns explicitly selected diagnostic console files only. Never use it on financial journals, state, learned banks or unique research evidence. Capture and release are separate operator actions; it is not automatic retention.

```
python3 scripts/archive-diagnostic.py capture --source /absolute/console.log --archive /absolute/console.log.gz
python3 scripts/archive-diagnostic.py release --receipt /absolute/console.log.gz.receipt.json
```

Capture preserves the source, writes gzip level 1, decodes the entire archive and compares its original byte length and SHA-256, and records both compressed and decoded identities. Published archives and custody receipts cannot replace existing files. Keep the archive, its capture receipt, release intent and completion receipt together. A normal Git push does not back them up.

Release requires the exact captured inode, size, modification time and byte hash to remain unchanged. It verifies the archive again, obtains a source lock, writes a durable intent and collapses only the verified block-aligned prefix. The final filesystem block stays in the original inode; the receipt maps its original byte offset and warns that its first line may be partial. Existing O_APPEND descriptors keep working. Quiet or deliberately stopped writers are required during capture/verification; an uncoordinated truncate/rotation or positional writer violates this contract. External deletion of the archive is not prevented.

An interrupted release with an intent but no completion is not automatically retried: inspect the recorded source identity/size and archive before deciding whether the collapse occurred. Unsupported filesystems preserve source contents but can leave such an intent. Partial captures and unique evidence are retained for inspection.

## Verification and review

The final mandatory-isolation rehearsal used a disposable ext4 source snapshot via `TMPDIR=/opt/ogzprime/archives python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-14/logging-delivery/fixtures/check-diagnostic-archive.py -- python3 ogz-meta/inbox/codex/2026-12-14/logging-delivery/fixtures/check-diagnostic-archive.py`. Runtime state, real logs and credentials were excluded. This TMPDIR selects a collapse-capable host filesystem for the disposable sandbox; it does not expose archive data inside it.

[Final result](archive-check-v4.log) verifies full gzip contents, exact retained suffix, open append descriptor continuity, inode preservation, allocated-byte reduction, completed-operation idempotence, corrupt/changed-source refusal, unfinished-intent refusal, overlapping capture refusal, competing archive publication and immutable custody records. Initial tmpfs rehearsal rejected unsupported collapse; its result is retained. Review exposed retry, overlapping-generation and artifact-overwrite bugs; each was corrected at the owning operation. [Full latest review history](ARCHIVE-REVIEW.md) ends with a clean source review of tree `e2162950fc2f194091267e64c110342dedfd027e` against `117c60f2442826c679090600dfa7543459b19bf4`.

## Current full stdout capture

The complete stopped bot stdout was captured to `/opt/ogzprime/archives/2026-12-14-pm2-logs/ogz-prime-v2-out.log.gz`: 49,888,158,662 decoded bytes, 2,829,658,022 compressed bytes. Decoded SHA-256 `175f4fdfef9f156140067d6bfd84729e204c41715951b6e7a8d22d6462af9bda`; compressed SHA-256 `898c5bf638657222d2b2334cd7a050bdb85ee1d275f83d9898f69fc35af855ad`. Full decode and unchanged-source checks completed at 2026-12-14T21:27:39Z. The older Q: copy covered only 44,852,199,083 bytes; this new archive includes the subsequent tail. This capture remains on the VPS; no new Q: transfer is claimed. No source prefix had been released when this helper delivery was recorded. Operational release will receive its own receipt.

## Dated release completion

The pre-release statement above records the helper-delivery stage. Actual stdout release completed at 21:43:13 UTC and stderr release at 21:46:03 UTC on December 14. Together they released 50,248,364,032 original prefix bytes while retaining both complete verified archives locally and preserving the original inodes/suffixes. [Exact custody and current metadata](archive-custody-closeout.json), [stdout release](archive-release.log), [stderr release](archive-stderr-release.log). These are diagnostic archives, not complete repository backups; no new Q: transfer is claimed.

The retention owner subsequently adopted the eight PM2 log inodes. Manual archive capture remains possible, but this helper now refuses release on an adopted inode so it cannot invalidate retention's logical offsets. Use the existing owner/status rather than a second truncation path.
