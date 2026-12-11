# Verified first-batch transfer and removal

Completed December 11, 2026 at 19:09 UTC (11:09 PST). This continues Trey's
authorized archival operation to `Q:\Mercury Archive`. It changes stored
historical review snapshots, not trading source or learned-pattern banks.

## Destination and custody proof

The Windows receipt reports verification at `2026-12-11T18:57:35.9819808Z` in
`Q:\Mercury Archive\2026-12-11-storage`. All eight archives and eight complete
manifests match the pinned catalog's hashes and current local byte sizes.
The parent and independent Astra reviewer each reconciled all sixteen entries.

- Catalog SHA-256: `ec2ff9ec6fd6652991eaa27c091be1093ab8b13c5f13b57051350472fa26c6ab`.
- Returned Windows receipt SHA-256: `70cf07b441248cc158db81dd7393cf7d6ab330adc3451c82a1e7d773f2fd6802`.
- Private local recovery directory: `/opt/ogzprime/archives/2026-12-11-storage`.
- The complete machine-readable receipt and results are in [CLEANUP.json](CLEANUP.json).

The compressed local archives remain alongside the Windows copies. Archive
contents had already been independently decoded and checked against all 5,771
original files. This session verified the returned Windows receipt; it did not
mount Q: or perform an extraction/restored-use check on Windows.

## Review and removal

The already aligned `astra_selector_review` read the complete removal program,
rechecked alignment hashes and independently rehashed all original files and
6,226 file/directory entries. It found no actionable defect for this pinned
batch, conditional on a fresh source-use check. Reviewed program SHA-256:
`80fe7ddcd7efb86bfa859b297f4c6f122d628713c925a7d9694747900475e473`.

The first process scan overlapped the parent's hashing operation and found that
one descriptor; it did not authorize removal. After all readers finished, the
final root scan inspected 317 processes: zero inaccessible processes, zero
references to the selected sources and zero Mercury processes. The removal
program rehashed every original again and required that final scan to be less
than two minutes old. All eight directories contained zero tracked files.

The executed command was:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 ogz-meta/inbox/codex/2026-12-11/vps-storage-check/archive-preparation/remove_verified_batch.py
```

The program wrote its recovery plan before unlinking only manifest-listed files.
It removed 5,771 regular files containing 1,810,425,705 bytes. It retained each
source root with an `ARCHIVED.md` pointer identifying both recovery locations,
the archive hash and restoration instructions. All eight markers were checked
afterward; all sixteen local archive/manifest hashes were rechecked too.

Source allocation fell from 1,824,088,064 to 65,536 bytes: **1,824,022,528 bytes
(1.70 GiB) reclaimed**. Available filesystem capacity increased by 1,790,005,248
bytes during the measured window; ongoing writes explain why that is a different
measurement. The resulting `df` observation was 328G total, 288G used, 26G
available, **92% used**. The wider capacity problem remains open.

## Preservation and remaining limits

All ten inherited modified-file hashes remained unchanged during removal. The
index was unchanged and empty, and the stash reference was preserved. All four
PM2 applications retained their PIDs, online status and restart counts. No bot
restart, environment change, log rotation/truncation, bank edit or paid model
call occurred. Those process observations are not fresh whole-bot acceptance.

Separate compact run ledgers remain in place. The eight old expanded snapshots
now require restoration before source-reading tools can use their former files.
Verify the catalog hash and archive hash, then extract into a new empty directory
with `tar --zstd -xpf ARCHIVE -C NEW_EMPTY_DIRECTORY`; never restore over the live
checkout. The operation is deliberately bounded to this exact batch and is not
a general retention service or an automatically resumable cleanup.

The use checks are point-in-time observations, not an exclusive lock. An
interruption could have left a partial batch requiring inspection; this run
completed all eight, and its final marker/hash checks passed. The other dated
Mercury snapshots, large PM2 log, automatic future retention and previously
deferred ntfy failure remain outside this completed batch.
