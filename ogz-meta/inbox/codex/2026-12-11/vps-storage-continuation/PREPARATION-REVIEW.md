**Preparation review completed: no material mismatch found in the exact pinned batch or the source-level Q: copy/receipt workflow.** This supports delivery of the read-only preparation and copy script. It does not establish that Windows execution, the Q: copy or returned-receipt reconciliation has occurred. No original-removal implementation was included in this review.

Reviewed December 12, 2026 UTC, with source baseline `cc0ec2d7297796ff4d90729d619a0482961ba2be`. The transfer catalog SHA-256 is `88b6244968c0b9b8970ea4d465616945d896cd424f156fd1ccebf9314b060e46`; the packet and private-root copies are byte-identical. The reviewed PowerShell SHA-256 is `c43088669226155bf4285eba185d4bd633c85a57420ee2a510cf734be19b80c4`. Conclusions below apply to those bytes and the completed staged batch, not to an arbitrary replacement catalog.

**Independent reconciliation.** I parsed every entry in the transfer catalog, Mercury catalog, 305 per-run receipts and 305 manifests. I checked the actual staged file set and sizes and independently hashed all 923 non-archive transfer files, totaling 79,794,660 bytes. This was a metadata/receipt review; I did not rehash or decode the 306 archive payloads, repeat source-file hashing, or rerun preparation. The parent's separate completed full-file hash pass remains the evidence for the current compressed payload bytes.

| Relationship checked | Observed result |
|---|---|
| Exact source-run set | All 305 `BATCH.json` run names equal the completed Mercury catalog's unique run set. |
| Transfer-file set | All 1,229 listed paths exist as ordinary files; the private root contains exactly those files plus the separately pinned transfer catalog. No extra or missing file was observed. |
| Transfer totals | 15,226,435,963 cataloged bytes; every listed size matches the staged file. |
| Mercury archive/receipt linkage | Each catalog row equals its per-run receipt. Archive names, archive hashes, archive sizes and manifest hashes agree with the transfer catalog. All 305 receipts state `originals_unchanged: true`, `originals_removed: false`. |
| Manifest totals | 259,720 entries: 240,807 regular files and 18,913 directories. File bytes sum to 74,924,663,740; every run's count and bytes agree with its receipt. Member paths stay beneath the named run. |
| Mercury compressed bytes | 13,714,885,745, agreeing with preparation results. |
| Log snapshot linkage | The transfer entry for the 1,431,755,558-byte log archive matches `LOG-RECEIPT.json`'s archive name, size and SHA-256. The log receipt still records no prefix removal and no off-host verification. |
| Metadata integrity | All 923 independently computed metadata hashes match the pinned transfer catalog. |
| Path compatibility | No case-insensitive catalog collisions, nonregular transfer members, traversal components or checked Windows-invalid member characters were found. The decoded destination string matches the script's intended `Q:\Mercury Archive\2026-12-11-remaining-mercury`. |
| Returned evidence | `WINDOWS-RECEIPT.json` does not yet exist in the private batch. |

The nine files outside the four-files-per-Mercury-run groups are `BATCH.json`, `BEFORE.json`, `CATALOG.json`, `LOG-CAPTURE.log`, `PREPARATION.log`, and the four `LIVE-LOG/` files: plan, receipt, compression stderr and compressed snapshot. All are covered by the transfer catalog. Its own bytes are protected by the separately supplied catalog hash, avoiding a self-hash dependency.

**Why the verification chain is coherent.** The unchanged [preparation helper](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-11/vps-storage-check/archive-preparation/prepare_batch.py:21) hashes source files and records metadata, rejecting unsupported entry types and observed changes during reads (21–39). Its streaming verifier rejects unexpected, duplicate or missing tar members and checks type, size, content digest, ownership, mode and timestamp tolerance (50–79). It verifies the compressed archive and then repeats the source snapshot comparison before publishing a per-run receipt; the complete catalog is published only after all runs finish (145–168). The current manifests and receipt relationships agree with that process. This review did not independently replay its archive decoder.

The [PowerShell workflow](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-11/vps-storage-continuation/COPY-TO-Q.ps1:12) checks the Q: path, rejects existing destination/catalog conflicts, and verifies the independently supplied catalog hash before parsing its contents (12–38). It checks free space, requires successful copy exit status, and checks the copied catalog again (39–53). For every pinned entry, it checks duplicate names, lexical destination containment, that the target is not a directory, length and SHA-256 before appending that entry to `verified_files` (55–70). The global stop preference also makes cmdlet errors stop this path. SHA-256 is requested explicitly using literal paths. [Microsoft Get-FileHash contract](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash?view=powershell-7.6).

Only after that loop does the script serialize a receipt containing the destination, verification time, pinned catalog hash and each verified file's path, bytes and hash (71–82). It checks the receipt-upload command's exit status before printing success (83–90). Consequently, an actual receipt produced by a successful run of these bytes identifies the entire pinned archive-file payload through its per-file digests, and binds its metadata/manifest chain through the same catalog. The reviewed header counts also agree with the actual archive sets; they are not being accepted solely because the script prints them.

The [documented Windows command](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-11/vps-storage-continuation/README.md:66) checks the downloaded script's pinned SHA-256 and passes the correct catalog hash. This protects the intended entry point as well as the transferred catalog.

**The receipt does not claim source deletion.** Its explicit field is `original_source_deletion_authorized_by_this_script: false` (script line 78). The script contains no source-removal operation; the preparation helper only removes its own temporary archive link after exclusive publication, not the original tree. `PREPARATION-RESULTS.json` records `windows_transfer_verified: false`, `originals_removed: false` and active-log removal held. The README requires a separate removal/reclamation receipt. These distinctions are coherent. The existing active-log review and hold remain unchanged.

**Missing proof and downstream conditions.**

- PowerShell is unavailable on this VPS and no Windows run was performed. Q: availability, free-space reporting, native `scp` behavior, Windows filesystem access and actual receipt upload remain execution boundaries. Delivery should continue to say **source reviewed; Q: verification pending** until the returned evidence exists.
- Acceptance of the returned receipt must compare its catalog hash, destination and complete `verified_files` set, sizes and hashes with this pinned catalog; a success sentence or the two summary counts alone is insufficient. No receipt-ingestion or source-deletion implementation was delivered for this review to assess.
- The documented `powershell.exe` command normally runs Windows PowerShell. Its `Set-Content -Encoding UTF8` receipt can contain a UTF-8 BOM; a later VPS reader must accept that encoding. PowerShell 7's UTF-8 behavior differs. This is an integration condition for the pending consumer, not a demonstrated defect in an existing consumer. [Microsoft encoding documentation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_character_encoding?view=powershell-7.4).
- Keep the completed batch fixed during copying. `scp -r` copies the directory, while the verification loop covers the pinned list. A later unlisted addition would not gain verification merely by being copied. The actual file-set check above found no such addition. Files altered after their destination hash are likewise outside that time-specific observation.
- A returned hash receipt establishes bytes successfully read during verification. It is not a power-failure durability test, an executed restore rehearsal, or proof that originals were removed. No additional such claims are made here.

**Read and source identity record.**

| Source | Coverage | SHA-256 |
|---|---|---|
| `COPY-TO-Q.ps1` | Complete lines 1–90 | `c43088669226155bf4285eba185d4bd633c85a57420ee2a510cf734be19b80c4` |
| Earlier-batch `prepare_batch.py` | Complete lines 1–173 | `c3f6aab493419feca9473d496d1899c42c6318704b0c2bfc143dc6a85daafa1d` |
| `README.md` | Complete current lines 1–106 | `544bb218b89c48218bba38ea8d5b4c8a6924aced328b9277077119c96f87fbaa` |
| `PREPARATION-RESULTS.json` | Complete lines 1–21 | `d01376af52f2ddfd4726e7c0433b195b677e6f8d628b03cb02383202251ce12f` |
| `BATCH.json` | Complete JSON structure/run set parsed and reconciled; packet/private copies compared | `cd67b026993f8625a1b93a05897e0fd964fd2f12c5bbc1521dca61c004585f9a` |
| `CATALOG.json` | All 305 rows parsed and reconciled; packet/private copies compared | `456fe35f876eef0090d5396b4a5ae8bd7c183f8c012d6e0ba42bb7ab7953e972` |
| `TRANSFER-CATALOG.json` | All 1,229 rows parsed and reconciled; packet/private copies compared | `88b6244968c0b9b8970ea4d465616945d896cd424f156fd1ccebf9314b060e46` |
| Private per-run manifests and receipts | All 305 of each parsed and reconciled; all included in the 923-file metadata hash check | Individual hashes are pinned in the transfer catalog above. |
| `capture_live_log.py` | Complete lines 1–130 read in the preceding log-operation review; unchanged hash reconfirmed here | `0662b865d0c42a29fa7491546861371c002851ab44615dbfef7cd55c7e724131` |

Packet-relative paths are beneath `ogz-meta/inbox/codex/2026-12-11/vps-storage-continuation/`; private paths are beneath `/opt/ogzprime/archives/2026-12-11-remaining-mercury/`. Structural JSON inspection is recorded as parsing and reconciliation, not a claim to have manually read every rendered manifest line. Read-only metadata checks completed with zero reported mismatches. Only this review was authored; no archive, source snapshot, live log, runtime, provider, original-removal operation or Git state was changed, and the earlier `REVIEW.md` was preserved.
