# Measurement investigation delivery manifest

Source: existing item 6 measurement and volume recovery investigation under `ogz-meta/inbox/codex/2026-12-24/measurement-closeout/`. Date packaged: 2026-12-24 UTC. Kept because these complete receipts establish the reproduced original contracts, ordinary contrasts, profile/ranking consequences, and the unresolved recovery-admission consequence. This is documentation-only delivery; it does not approve a volume production patch, change a missing-data policy, or claim runtime/customer verification.

Readable documents: [measurement report](REPORT.md), [volume recovery scope proposal](SCOPE-PROPOSAL.md). Their captured source versions remain authoritative for the historical findings. The coordinator owns later repair/review/runtime/disposition updates. Originals remain unchanged at their existing workspace paths and are also preserved byte for byte inside the archive. Readable copies contain packaging notes and corrected links; the substantive investigation text is retained.

## Archive verification receipt

- Archive: [measurement-closeout-raw.tar.xz](measurement-closeout-raw.tar.xz).
- SHA-256: `4941ae1d59194b7dda2f10fd08778c48dc5ea3ebe1d7c9478ae3c1af6271ca28`.
- Compressed size: **37,184 bytes**.
- Original content: **17 regular files, 3,348,238 bytes**; no source evidence was omitted.
- Verification performed: reopened/decompressed the completed archive; verified the exact ordered member inventory with no extra/missing members; compared every archived file against its original in byte chunks through EOF; then rechecked every original byte count and SHA-256 against its pre-archive identity. **All 17 files matched; all originals remained unchanged.**
- Archive construction normalizes ownership and timestamps for reproducibility; original file content bytes are preserved. No investigation fixture or trading module was rerun for packaging.
- Baseline diagnostic receipt identifies HEAD `20e5db9ac4c4ba301bf39dd381fb7f3bd74529c1` and fourteen source hashes; the later recovery receipt contains its eleven-file executed source manifest. Those identities are retained inside their complete JSON files, not replaced by packaging-time source assumptions.

## Member inventory

Every path below is relative to the archive prefix `measurement-closeout/`. Earlier failed/corrected attempts are deliberately retained beside the final successful diagnostics.

| Original path / archive member suffix | Bytes | SHA-256 |
| --- | ---: | --- |
| `REPORT.md` | 15927 | `8bec983f4de13c1e2ba104c44b7a070c140b8d6c175202dc84641e3c6ad0f9b0` |
| `RESULTS.json` | 51345 | `9c0c7629957e5b60eb8ed3868a0a9d0c350bdf5fdddfda2d5881125e5d0f3930` |
| `fixtures/measurement-contracts.cjs` | 10756 | `591a1851cb235e412cdf2222a7d35fba96ec21dadf33fa0455a1f5feb921ff7c` |
| `initial-execution.log` | 1519 | `7cf0408cf4f7f4d541d788d40d89cad90f2ab1c20bca0720e8e8fed3094e3964` |
| `production-methods-final.json` | 800728 | `1b88fbaba27375f79356cda3c23583951f1c2e1dafe0a0a2c2ed09e4c2d09bd5` |
| `production-methods-final.log` | 565807 | `a819a58f4068c3323950648ade6bdc807344d6c4c0d631b32d8ed3b3c8f78af7` |
| `production-methods-v1.log` | 1520 | `dbb4d74954f76bb14ebb54a82b3bb26d390c9ef0896e18297a614305247dbe7d` |
| `production-methods-v2.log` | 6469 | `f532f81bca4117454d22da4392d04d3ff3a3eca6930a5a81940f3014688cbd4f` |
| `production-methods-v3.json` | 360707 | `cf27a599efa5f2a8347fd65074f62af2f69dbf4efea1202b5930b690780d1bbe` |
| `production-methods-v3.log` | 263579 | `526c39dcf607f093ed624583f219469bf86e40343438d43fe19695f954817cd8` |
| `production-methods-v4.json` | 724072 | `d70430ebd4b0d99902b1248aeadb1da62b1dacad71609e04bba27967f7c4c4ae` |
| `production-methods-v4.log` | 522402 | `3bf6224d8caf287ac9c00ffe21e54eddd5a6be43c687e79afe180e1b3cf60f46` |
| `volume-repair/SCOPE-PROPOSAL.md` | 8356 | `486373b709a2d0157b5867b211b1d5c9f13194c961d28de5a19f7ae9b8772b38` |
| `volume-repair/SHA256SUMS` | 382 | `16cf7cd6992cbc59f262d67c1d8787658c383734a8a539dd2ce676fb1e5c7534` |
| `volume-repair/fixtures/recovery-volume-admission.cjs` | 4358 | `44f67c897eaf8f22fda2a1a8e4166a60ae62aad57ae0c746ddfdbf6f6c08d643` |
| `volume-repair/recovery-volume-admission.json` | 5985 | `70b16bce007d97848e2fd4e4721eb0c0d9101d4b9fbad27cc2dba821533c5fd5` |
| `volume-repair/recovery-volume-admission.log` | 4326 | `97ecc86ce960273dcf4ef5ec8a0a901d230acda2feabbb1a5d1beebb5b2a72f3` |

## Reading and replay boundaries

From the repository root, list the complete archive without changing files:

```sh
tar -tJf ogz-meta/inbox/codex/2026-12-24/measurement-closeout/delivery/measurement-closeout-raw.tar.xz
```

Read an exact archived receipt without extracting or overwriting originals:

```sh
tar -xOJf ogz-meta/inbox/codex/2026-12-24/measurement-closeout/delivery/measurement-closeout-raw.tar.xz measurement-closeout/volume-repair/recovery-volume-admission.json
```

The original commands remain in the readable reports. To rerun from a checkout that has only this delivery packet, restore the required fixture member to its original repository-relative `fixtures/` path first, without overwriting an existing file. Execute it only through `python3 scripts/test-isolated.py --fixture <repo-relative-fixture> -- node <repo-relative-fixture>`. The baseline measurement fixture asserts reproduced pre-repair behavior: it is historical evidence, not a current regression test, and later ATR repairs can correctly make those old diagnostic assertions fail. The source manifests determine applicability. No replay or production activation is authorized by packaging.

Only this delivery directory is intended for the separate documentation commit: the two readable Markdown reports, this manifest, and the compressed archive. Do not stage the loose original evidence in addition to the archive. Shared CHANGELOG/disposition, staging, commit and push remain coordinator-owned.
