# Independent nonfiring review delivery manifest

Source: independent Astra source/behavior review. Date: December 25, 2026.

Kept to preserve the original candidate's reproduced score-unit failure, the corrected candidate's scoped verdict, and every execution attempt with exact fixture/source identities. Original packets remain in place; this delivery is a byte-preserving compact copy.

- Baseline: `7a2476ac15c12293a32b07de2d3ee6130b2d8bf0`.
- Original candidate: `0e474f68c12873fd1435f06d9be90e8af1f00199` (not clean).
- Final reviewed candidate: `3befeec41cdb6831bcea317112d29f33732f8f4b`.
- Archive: `evidence.tar.gz`, 758,419 bytes, SHA256 `0adc69268f0c9d486a19580bf5101a06d5f66e5df649dbfe4c899d7923cec52c`.
- 39 archive members, 8,461,566 uncompressed bytes. Every member was re-opened and byte-verified against its retained source; no original file was rewritten for packaging.
- `manifest.json` contains every member path, byte count and SHA256 plus hashes for the readable verdict, reproduction instructions and case summary.
- `VERDICT.md` is the complete scoped conclusion. `CASE-SUMMARY.json` provides readable final rendered values and pin identities. Full receipts are archive members `attempt5-final.json`, `attempt5-baseline.json`, `decision-comparison.json`, and `attempt4-candidate.json`; failed attempts and exact fixtures are retained too.

Stage only this six-file `delivery/` directory for compact review evidence. The parent owns source/shared-document staging and delivery. No provider, production/runtime/config, PM2, index or commit changes were performed by the reviewer.
