# Independent review: completed-position learning eligibility

Disposition: **clean for the supplied two-file metadata change**, with the limits below. No candidate-induced execution or accounting defect was found in the executed contrasts. This is source and isolated behavior evidence, not runtime activation proof.

Question: How does the supplied change affect completed-position learning eligibility records and the completed trade's execution/accounting?

Only the permitted source bundle, manifest and patch were read from the author packet. Author fixtures, results, report and conclusions were not read. This review independently used the actual runner constructor and OrderExecutor, StateManager, IndicatorEngine, FeatureExtractor, EnhancedPatternChecker, UnifiedPatternMemory, DecisionLedgerLogger and cold StateManager loader.

## Exact source

Source baseline HEAD: `5f9468478a4b6bb1e685419535bd76edeaf8e02d`. This is a qualified working-source comparison, including the author's declared inherited timing/EMA dependencies, not an assertion that HEAD alone contains the candidate.

| Source | Base SHA-256 | Candidate SHA-256 |
| --- | --- | --- |
| core/OrderExecutor.js | 91df64a91b90502e4464628816a3e54c85b51a460d9afacf8152398a29df6960 | 429da4330f453c673cd5f2e0400f2409123d0bd7c7c359df428b22a7a96f20b3 |
| core/StateManager.js | f97faf51aeeec2ff99a917ee6eaae5ec8897c8aa529e0a662d32ff7822589093 | aaf788781cc9014d7ba8eb1596c87252558c652197c595588a439be6e1eec252 |

The 184-source input payload has SHA-256 `6a5bf085135779a81bc94d3968b8dd830de07de231a8ef5e0396a8dcfb29c9ef`. Every supplied source is checked before import. The full runner also imports 11 additional unchanged production sources; their actual executed hashes were checked across all final cases and retained separately for reproduction. See `source-pin.json`, `verification-summary.json`, and the private regenerable fixture payloads. Config changes are confined to the disposable sandbox: TRAI and services disabled, paper route set to static stocks. A synthetic account identity is supplied through the real promotion method; no broker connection or runner start occurs.

## Executed result

Six base/candidate contrasts cover long SELL and short COVER, each with ordinary available features, genuinely unavailable features and the existing test-mode recording guard. Every case opens four synthetic shares through real StateManager, then executes a half close and the final remainder through real OrderExecutor. The feature cases use actual IndicatorEngine -> FeatureExtractor -> EnhancedPatternChecker; 220 rows yield nine features, while 19 rows yield `feature_input_unavailable` with `bbPosition` unavailable.

- The partial close retains two shares, produces no completed record or learning outcome, and does not label the remaining active position with completed eligibility.
- The final close produces one completed state record and one decision-ledger outcome. Candidate eligibility is `eligible/entry_features_available`, `unavailable/no_entry_features`, or `disabled/test_mode` as appropriate. These exact records survive a separate process's real StateManager cold load.
- Available-feature closes actually increment UnifiedPatternMemory totalOutcomes and EnhancedPatternChecker tradeResults once. Unavailable and disabled cases do not. `outcomeRecorded` stays null in every metadata record: it describes admission to the later learning attempt and must not be presented as proof that learning succeeded or persisted.
- All 26 compared execution fields, 22 completed-trade identity/economic fields, account/exposure fields and learning counters match base. Each long close completes at aggregate net P&L $3.958 and each short close at $3.962 under the existing simulated slippage and zero-commission configuration. Both half closes and final closes report success and stateMutationSucceeded. No eligibility condition blocks the exit.

Relevant candidate source: OrderExecutor.js:2344 captures eligibility from the existing normalized entry-feature producer; :2358 performs the later outcome attempt; :5253 and :5867 pass the field to accounting. StateManager.js:3895 and :3909 copy it to ledger outcome and completed state only after the entire position closes. The real learning call remains later at OrderExecutor.js:5476 and :6109.

## Commands and receipts

From repo root, each case is reproducible with:

```
python3 ogz-meta/inbox/codex/2026-12-23/completed-learning-eligibility-review/run.py <base|candidate> <long|short> <valid|unavailable|disabled>
python3 ogz-meta/inbox/codex/2026-12-23/completed-learning-eligibility-review/compare.py
```

`run.py` invokes only `python3 scripts/test-isolated.py`, explicitly passes all fixture files, and invokes the real production modules in its disposable snapshot. Each `*.command.json` records the full actual launcher command and return code. `verification-summary.json` names the final result for every contrast and the exact comparison coverage. Raw logs, including unsuccessful fixture preparation, are retained. Preparation corrections concerned dummy credential admission, actual static-route/account setup, and complete output capture; no production source changed.

## Limits and separate observations

- The test-mode contrast directly enables the existing OrderExecutor context guard. Current ConfigLoader derives mode.testMode=false; this proves that guard's behavior, not a presently exposed customer setting.
- The completed state and decision ledger retain eligibility. A successful in-memory outcome was executed; automatic scheduled bank persistence, crash-between-accounting-and-learning, broker fills, dashboard rendering, process activation and all possible malformed historical feature records are not established by these tests. The candidate does not claim those capabilities.
- The synthetic position is opened through StateManager, so there is no original entry in the separate TradeJournal. Its actual listener refuses unmatched exit receipts. That inherited refusal is explicit in logs, is common to base and candidate, and does not prevent the completed-state/decision-ledger assertions. No full journal integration claim is made.
- Random trace/order identifiers are excluded from equality comparisons; trade identity, action, fill quantity, price, economics, execution route, scope, timestamps and completion semantics are compared.
- This review does not address the separate EMA period/readiness defect. No production, shared-document, index, Git, runtime or external-service changes were made.
