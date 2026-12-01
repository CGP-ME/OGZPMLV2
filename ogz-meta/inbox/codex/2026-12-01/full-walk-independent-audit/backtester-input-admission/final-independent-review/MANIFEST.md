This packet is the independent input-admission review by `backtester_independent_a`, dated 2026-12-01. It is kept as review evidence for one assigned production replay behavior. Source authority is candidate tree `6251e3defb4e65aa3482f666c71ef3c4239d8c3a` against committed base `1ae7abbb67e530be9ceedfe47da0f8ba7ebe22e6`; only `core/BacktestRunner.js` differs.

- `REVIEW.md`: frozen conclusion, residual finding, exact scope and verification gaps.
- `ASSIGNED-SOURCE.json`, `SOURCE-MANIFEST.json`, `candidate.patch`, `source/`: assignment identity and preserved exact source bytes.
- `ALIGNMENT.json`, `SOURCE-DRIFT.json`: accepted operating-document identities and beginning/end custody checks.
- `fixtures/`: source-restoration payload, synthetic input generator, native probe, mandatory-isolation orchestrator and host-only artifact verifier.
- `runs/`: complete command/exit receipts, raw launcher output, actual native output, supplied data, reports and generated isolated artifacts. Launcher/probe status is distinct from actual worker exit.
- `RESULTS.json`, `RESIDUAL-INTERVAL-RECEIPT.json`, `PROOF-CHECK.json`: indexed observations and independently inspectable paths/hashes.
- `host-artifact-check-v1.failure.txt`, `fixtures/verify-evidence-v1.py`: retained host-verifier failure; it is not an application failure.
- `FREEZE.json`: SHA-256 inventory of every other file, excluding itself.

No real credentials, provider responses, operator state or learned banks were copied into these fixtures. The synthetic credential strings in receipts are deliberately nonfunctional. Runtime verification occurred only through `scripts/test-isolated.py`. No host application/config/index changes, provider/PM2 calls, commits or pushes were performed by this review.
