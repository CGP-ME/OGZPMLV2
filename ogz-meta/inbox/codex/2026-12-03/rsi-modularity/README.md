# RSI ownership extraction — author evidence

The existing RSI setup, regime-MA decision, confidence calculation, MTF decisions and exit hints now live in `modules/RSIStrategy.js`. `StrategyOrchestrator` registers that actual instance in the existing position and calls its MTF method at the existing candidate-scoring stage. The prior inline implementation and RSI switch case are removed. Shared MTF reads/cache, score mutation, attribution, filters, selection and final exit-contract creation retain their existing owner.

Scope is two production files. Configuration values, configuration ownership, RSI2MeanReversion and other strategies are unchanged. Existing RSI config validation moved with its implementation; no new validation branch, throw, default, fallback or forwarding implementation was added.

Pinned delivery source:

- Base commit: `4f3e5dc86808aa6bd6618758a46d5b5882f94282`, tree `9035d56dc5fcb71438175034a97a48be3f8c8eb6`.
- Parent-staged candidate tree: `58077c20c75d74059480e487b46b224315673182`.
- Candidate orchestrator SHA256: `1dfedc8a023e364b31539f0acafdae038b6bb4eb8f3dff4157e0a40ca1b491da`.
- New module SHA256: `d785c5453e47667d7b0bef1891824324a10d720b22237a9de49013ec38244ff0`.
- Working orchestrator SHA256: `7d54b9e092b4cdb20fa2ddc3891f85525d7cb57bd02c5020c82d4e18010eed8b`. Its only additional difference from the candidate is the two inherited blank lines, retained in the shared checkout. The other 19 inherited modified files remain byte-identical at author completion.

`fixtures/behavior.cjs` produced 36 actual-method observations in each of four separate isolated processes. Working-before versus working-after matched exactly; committed-base versus staged-candidate also matched exactly. The latter pair verified all 853 base / 854 candidate eligible source hashes inside isolation before imports. No imported production dependency changed within either pair except the orchestrator and added RSI module. `parity.json` records the comparisons; `source-manifest.json` records source, observation and full-output identities.

The fixture exercises the registered evaluator and full selector, real ConfigLoader saves/reloads, real RSI/SMA calculations, the shared MTF read cache, and real ExitContractManager methods. Observation hooks record calls and delegate to the actual methods. Synthetic inputs include candles, higher-frame indicator readings and one explicitly named custom competitor for tie checks. The fixture pins `Date.now` for comparison, changes only disposable sandbox settings, and captures decisions/contracts. Actual fills: **zero**.

Material observations, identical in both pairs:

- Warmup and overbought input return no RSI signal; exact buy threshold is rejected, while just-below qualifies. MA checks cover equality/below rejection, disabled filtering, actual SMA calculation, and available/unavailable trading, 1h and 4h data.
- Hot RSI period/exit/confidence settings change the next signal and hint. The earlier hint remains unchanged. Hot pipeline disable/re-enable preserves the same registered instance and diagnostic behavior.
- A 0.9 base signal receives the existing 0.95 conflict multiplier and then 0.1 boost, producing 0.955. Floor protection followed by boost produces 0.6; additive score cap remains 1. Read order and every attribution contributor match.
- Contract-confidence rejection happens before RSI MTF scoring. ATR rejection happens afterward. Regime boosting remains after RSI MTF scoring. With equal scores, the existing candidate order still selects the first candidate.
- Complete candidate/selector output, exit-contract output, diagnostic increments, relevant configuration-read order, contract-call order, registration and inputs match exactly.

Verification commands all begin `python3 scripts/test-isolated.py`. The working-before run supplied `fixtures/behavior.cjs`; working-after additionally supplied the exact new-module source as a fixture. The exact Git pair additionally supplied `fixtures/committed-base-source.cjs` / `fixtures/staged-candidate-source.cjs` and the corresponding `*-manifest.json`, then invoked the same helper with those filenames as arguments. Those source payloads only replace inherited bytes in the disposable sandbox. The parent-owned shared checkout and index were not changed by these probes.

Full output and observations are retained under `private/`: `before.log`, `after.log`, `committed-base.log`, `staged-candidate.log`, `before-observations.json`, `after.json`, and `*-observations.json`. Two initial baseline attempts failed in fixture setup: an incorrect MTF switch path, then an attempt to hot-edit a noneditable ATR contract field. The fixture was corrected to use the canonical launch-profile switch and a low-ATR input; both failed logs are retained. No production change was made to satisfy either failure.

An author evidence-path collision temporarily overwrote the parent's `private/before.json` preservation manifest with observation JSON. The observation was moved to `private/before-observations.json`; the original 2,145 bytes were restored from the author's earlier complete session output, without JSON reserialization. Restored SHA256: `54939c2534a300fa0e766ed145f487b661c6f360c6be05d1bf3af805cde122a5`. All 20 hashes also match the independent native-before source manifest. Preserved source backups were untouched. Exact recovery provenance is retained in `private/evidence-recovery.json`.

Publication set: this README, `parity.json`, `source-manifest.json`, and `fixtures/behavior.cjs`. Keep raw logs, copied source payloads, private baselines and full observation files private. `candidate.patch` is an exact code-only delivery aid, not an additional production implementation. Parent owns the native before/after replay, independent review, CHANGELOG, atomic delivery and activation. These focused receipts establish bounded RSI parity; they do not establish fills, profitability or live acceptance.

## Parent verification: actual native replay

The parent reused the existing isolated native capture with fresh source manifests. Both executions used `node run-empire-v2.js`, the same 35 saved broker-native streams (five stock symbols, seven frames), the same zero stock commission selection, and separate disposable state/output paths. Each completed all 4,831 supplied candles and 38 positions. Both have empty execution, processing and window-end failure lists, no positions left open, and no overlapping same-symbol positions. Net P&L is identical at $39.12416000000109 on the same $10,000 simulation account; this is a parity observation, not a profitability claim.

The comparison checks complete trade records, summary, coverage, metrics and failure collections. All economic, strategy, signal, attribution, candle and frozen exit-policy values match. The 153 observed differences are exactly the two runs' duration and each trade's generated ID, policy build time, configuration fingerprint and resulting policy hash. The separate descriptor paths explain the provenance differences; canonical settings/internals revisions and hashes match. The allowlist is explicit in `fixtures/compare-native.py` and every observed difference is retained in `receipts/native-comparison.json`.

Both raw stderr streams retain the same 210 feature-vector-unavailable warnings and 4,374 TRAI network failures inside the network-disabled sandbox. Neither has an RSI configuration error, TypeError, ReferenceError or STRATEGY_UNAVAILABLE record. No external TRAI request could leave isolation. This extraction does not repair those inherited feature conditions or verify TRAI service operation. The historical sample contains no completed RSI position; the separate focused observations establish RSI candidate/selector/contract parity without fills.

Additional publication evidence: `candidate.json`, `receipts/native-before-report.json.gz`, `receipts/native-after-report.json.gz`, `receipts/native-before-summary.json`, `receipts/native-comparison.json`, and `fixtures/compare-native.py`. The comparison is reproducible with `python3 ogz-meta/inbox/codex/2026-12-03/rsi-modularity/fixtures/compare-native.py`; it reads retained report data and imports no bot module. Raw replay captures, historical input copies and copied source payloads remain unpublished in the packet's `native-before/` and `native-after/` directories.
