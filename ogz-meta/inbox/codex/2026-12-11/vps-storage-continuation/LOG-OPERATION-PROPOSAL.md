# Archived-prefix proposal — held, not executed

Trey authorized completing the storage cleanup and preserving evidence on
`Q:\Mercury Archive`. This proposal addresses the active PM2 stdout log separately
from the immutable Mercury snapshots. The archive capture is completed; original
removal was held after independent review identified an unresolved failure boundary
for the active writer. This document preserves the considered operation; it is not
an instruction to execute it after transfer.

The immediate cleanup will reclaim the immutable Mercury snapshots only, after Q:
verification. The active log stays intact. Its compressed snapshot is retained as
an additional verified copy. No live-prefix removal helper was implemented.

## Captured source

- Source: `/home/linuxuser/.pm2/logs/ogz-prime-v2-out.log`.
- Device/inode: `64770 / 4708918`.
- Fixed snapshot: `44,833,321,843` bytes, captured starting
  `2026-12-12T05:23:42Z`; decoded and source-rehash verification completed
  `2026-12-12T05:27:57Z`.
- Proposed prefix length: `43,758,542,848` bytes. The retained portion of the
  captured snapshot is `1,074,778,995` bytes; subsequent appended bytes are also
  retained. The cut is divisible by 4096 and immediately follows a newline.
- Archive: private `LIVE-LOG/ogz-prime-v2-out.log.zst` inside
  `/opt/ogzprime/archives/2026-12-11-remaining-mercury/`.
- The archive contains the **whole fixed snapshot**, including the proposed
  retained portion. `LOG-RECEIPT.json` records compressed and decoded hashes.
- Read-only process inspection found the PM2 daemon as the sole writer, with
  `O_APPEND`. This is a dated observation, not a lock or permanent guarantee.

## Candidate operation and required evidence

1. Verify the returned Q: receipt against the pinned transfer catalog and all
   listed file hashes. Rehash the local archive before relying on it.
2. Open the original file without following symlinks, verify its saved identity,
   and rehash the captured byte range. Stop if it has changed or shortened.
3. Refresh process/descriptor use immediately before any mutation. Unresolved
   readers, non-append writers, rotation or source-identity changes require a new
   plan. Check current block alignment and the complete-line boundary.
4. Preserve a pre-operation receipt and retained-tail digest. The proposed syscall
   is `fallocate(fd, FALLOC_FL_COLLAPSE_RANGE, 0, prefix_length)`, using the already
   verified descriptor. No rename, stream reload, copytruncate, PM2 restart or
   production-code edit is part of this proposal.
5. Verify the same inode, retained bytes, continuing append activity, process
   identities and reclaimed allocation. Do not automatically retry a failed
   mutation: inspect its actual result and preserve both archives and evidence.

Removing a prefix changes active-file byte offsets. A previously captured byte
offset still identifies the corresponding byte in the **archived whole snapshot**.
For bytes retained in the active file, new offset = old offset minus the removed
prefix length. This mapping must accompany any eventual removal receipt.

The archived whole snapshot overlaps the retained active log by at least
`1,074,778,995` bytes. To reconstruct the continuous history after a successful
collapse, use only the first `43,758,542,848` decoded archive bytes followed by a
fixed capture of the retained active log. Blindly concatenating the whole archive
and active log would duplicate the overlap. Standalone inspection of the archived
snapshot needs no concatenation.

## Evidence and limits

The Linux [`fallocate(2)` documentation](https://man7.org/linux/man-pages/man2/fallocate.2.html)
describes aligned range collapse as removal without a hole, with a range ending
before EOF. [`open(2)`](https://man7.org/linux/man-pages/man2/open.2.html) documents
local `O_APPEND` positioning and writes as one atomic step. These facts do not
establish the safety of every application reader or a crash during collapse.

The host reports `7.0.0-34-generic` and ext4. Upstream v7.0
[`extents.c`](https://raw.githubusercontent.com/torvalds/linux/v7.0/fs/ext4/extents.c)
and [`file.c`](https://raw.githubusercontent.com/torvalds/linux/v7.0/fs/ext4/file.c)
show inode-lock serialization in the relevant collapse and buffered-write paths.
The installed Ubuntu patchset was not independently audited.

[The bounded fixture](LOG-FIXTURE-RESULT.json) preserved all 32,768 records in each
of three concurrent Node append scenarios on the host's ext4 staging filesystem,
inside the mandatory isolation launcher. It does not establish full PM2 behavior,
reader compatibility or crash/storage-failure atomicity.

The installed PM2 log-reload implementation was also inspected. Its stream
destruction and asynchronous acknowledgment are why an unverified rename/reload
or copytruncate operation was not substituted. No active log has been altered.
There is no automatic retention or deletion policy in this change.
