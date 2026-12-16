# ORB native opening-window evidence manifest

- Date: 2026-12-16 UTC.
- Source: authorized Stop 3 item 4 work in `/opt/ogzprime/OGZPMLV2`, branch `codex/archive-legacy-env`; baseline HEAD `0ecb0459b3522d1e2a6bc832bc014eb2969047f2`.
- Why kept: preserves the actual native producer/callback reproduction, exact two-file repair delta, historical fix-claim comparison, loaded source identities and all verification outcomes for independent review and atomic parent delivery.
- Production scope: `modules/OpeningRangeBreakout.js` and only its two registered SO callback calls. Shared-file starting bytes and own delta are recorded separately so unrelated changes are preserved.
- Fixture: synthetic candles and synthetic credentials; actual MTF ingestion/capture, registered callback, ORB and FVG detector; all module execution through `scripts/test-isolated.py` under the parent's single helper lease.
- Retention: complete raw logs and full structured summaries are losslessly gzip-compressed for delivery. Expanded originals remain local and are excluded from staging. Hashes, sizes and byte-for-byte decompression checks are in `compression-manifest.json`.
- Status: baseline 64/64 diagnostic, initial after 149/149 and final after 154/154 executions complete; final loaded source matches the candidate. No independent-review, commit, push or PM2/runtime activation claim by this writer. See `README.md` for the current result and limits.
