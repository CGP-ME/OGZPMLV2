# First Mercury archive batch — transfer pending

Trey authorized the archival plan on December 11, 2026 and designated
`Q:\Mercury Archive` as the destination. This packet records actual preparation,
not a completed off-host backup or reclaimed disk space.

## Prepared and verified

- Eight exact snapshot directories are listed in [BATCH.json](BATCH.json).
- 5,771 regular files contain 1,810,425,705 bytes (1.69 GiB).
- Eight `.tar.zst` archives total 331,023,542 bytes (315.69 MiB): an 81.72%
  reduction of file-content bytes for this batch.
- Every member's contents, size, mode, owner and timestamp were checked. Missing,
  unexpected or duplicate members cause verification failure. Every source was
  rehashed afterward and remained unchanged. A separate verification invocation
  checked the archive/manifest hashes and decoded all eight archives again.
- Archives are mode `0600` under the private `0700` directory
  `/opt/ogzprime/archives/2026-12-11-storage`, outside the Git checkout.
- [CATALOG.json](CATALOG.json) pins archive and complete per-file manifest hashes.
  Its SHA-256 is `ec2ff9ec6fd6652991eaa27c091be1093ab8b13c5f13b57051350472fa26c6ab`.
- All originals remain present. Reclaimed space: **zero**. The temporary extra
  archive allocation is approximately 318 MiB including manifests/receipts.

The preparation command was `python3 prepare_batch.py <archive-directory>`.
The independent second read used `python3 prepare_batch.py <archive-directory> --verify`.
These are filesystem archival operations, with no trading imports. Tar and zstd
run at reduced priority with a single compression worker. Before each archive,
the job reserves its uncompressed size plus 8 GiB and 16 MiB for staging safety.
It contains no upload or original-deletion operation. It rejects existing output
names and unsupported source types; interrupted partial outputs remain inspectable.

## Transfer to the designated Windows drive

Open [COPY-TO-Q.ps1](COPY-TO-Q.ps1) and run its contents in Windows PowerShell on
the PC where `Q:` is mounted. It requires the PC's normal SSH access as
`linuxuser@45.76.11.192` and the OpenSSH `scp` command. It copies the first batch
to `Q:\Mercury Archive\2026-12-11-storage`, checks the independently pinned catalog
hash, checks all archive and manifest hashes, and uploads `WINDOWS-RECEIPT.json`
back to the private VPS archive directory. It refuses an already-existing batch
destination so an interrupted copy can be inspected before retrying.

Matching destination archive hashes would establish that its bytes equal the
fully decoded/verified local archives. The script does not remove any VPS files.
This VPS session cannot access Windows drives; PowerShell execution and actual
transfer are **unverified and pending**. No Windows receipt exists yet.

Before exact original removal, verify the returned receipt, recheck original
manifests and source use, and record the archived path/restore location. Preserve
compact ledgers and archive catalogs so old citations have a recovery route.
To restore on Linux/WSL, first verify the archive against this catalog, then use
`tar --zstd -xpf <archive.tar.zst> -C <new-empty-recovery-directory>`.
Do not extract over the live repository. This packet has not performed extraction
or certified recovery on Trey's Windows machine.

## Remaining storage work and operational limits

- The remaining 305 dated Mercury directories, separate raw/evidence files and
  ledgers have not been transferred or removed. Directory age is not evidence of
  a successful completed review; the first batch preserves complete snapshots
  regardless of the historical review outcome.
- A same-user descriptor scan found no open Mercury files, but nine processes
  were inaccessible. That scan is not complete host-wide proof of inactivity.
- PM2 7.0.3 destroys log streams without draining them when reloading logs, acts
  on all four applications and reports success before asynchronous reopen finishes.
  Independent review therefore held the proposed log rotation. No rename,
  truncation, log reload or application restart occurred. The main stdout file
  was approximately 40.59 GiB during that review.
- [CODEX-SUMMARY.json](CODEX-SUMMARY.json) inventories 40.39 GiB across October 6
  and October 11 packets; only 7.91 MiB of their current files are tracked.
  Private source snapshots and checkpoints require custody classification before
  removal. None was classified as disposable or modified.
- Automatic future snapshot retention and bounded log retention remain
  unimplemented. This batch does not change Mercury's producer or evidence access.
  The ntfy delivery failure remains the previously recorded, deferred limitation.

[RESULTS.json](RESULTS.json) includes exact sizes, process identities and the
before/after hashes of all ten inherited modified files. They remained unchanged
during preparation; all four PM2 processes remained online with the same PIDs and
restart counts. Those observations do not establish fresh whole-bot acceptance.
