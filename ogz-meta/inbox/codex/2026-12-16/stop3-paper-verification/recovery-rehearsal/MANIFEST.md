# Recovery rehearsal evidence manifest

- Date: 2026-12-16.
- Source: exact working inputs at HEAD `ee43d4fbbe0e31024996a1b928816b2ab5ac578a`; primary source hashes and qualifications in `fixtures/source-pin.json`.
- Why kept: prove the existing nonflat simulated-paper recovery receipt and startup refusal boundaries while retaining saved holdings and original evidence; prepare a bounded parent operation without changing production source or runtime.
- Delivery files: `README.md`, this `MANIFEST.md`, `artifact-manifest.json`, `fixtures/nonflat-recovery.cjs`, `fixtures/source-pin.json`, `rehearsal.log`, and `result.json`.
- `artifact-manifest.json` records exact fixture, source-pin, log, result and document hashes. It excludes itself to avoid a circular hash.
- Parent's real account observation is linked, not copied into this packet or any fixture. No private broker/account response or real state is included.
- Verification: one serialized mandatory-isolation command, exit 0; six successful assertions groups; full output read. Synthetic startup proof only, with independent review and real recovery/activation owned by the parent.
