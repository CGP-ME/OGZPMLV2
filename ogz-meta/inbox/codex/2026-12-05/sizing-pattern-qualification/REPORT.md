# Learned-history qualification before a sizing increase

December 5, 2026 UTC. Branch `codex/archive-legacy-env`, source HEAD `9eb4a5f0efbcb5dad5add7cd1cf6edb01b4376c1` plus the ten preserved inherited modifications. This continuation examines one dependency of the [sizing reconciliation](../sizing-research-reconciliation/REPORT.md): what the existing learned-success input actually represents. No production repair or policy change is delivered here.

## Existing finding and bounded coverage

This is a current-source reproduction of **D03**, already recorded in the [December 1 decision research](../../2026-12-01/full-walk-independent-audit/decisions/REPORT.md) at line 91 and [learning review](../../2026-12-01/full-walk-independent-audit/learning/PARENT-REVIEW.md) at line 15. It is not a newly introduced regression or a claim that every learning finding has been rechecked. The earlier entry/confidence research requires strategy, direction, timeframe and recipe identity before interpreting historical outcomes; see its [candidate contract](../../2026-12-01/full-walk-independent-audit/entry-exit-research/documents/ogz-meta/inbox/codex/2026-11-30/walk-research/CONFIDENCE.md) at line 35.

The scoped census covers the normal outcome writer, its two exit callers, the checker, memory write/read/signature path, pattern scope, and CandlePattern candidate consumer. Seven relevant core source files, ConfigLoader, both configuration files and the isolation launcher are pinned in [the source manifest](fixtures/source-identity.json). The isolated execution records 50 loaded source identities. Adjacent TRAI and optional fast-path branches were inspected as source, not executed as extra acceptance cases. This is not a full learning-module audit, bank-content inspection or complete exit audit.

## Current chain and the loss of meaning

| Existing owner | Current behavior | Evidence |
| --- | --- | --- |
| Long and short exit callers | Both call the same outcome writer with the original trade and the close result. | `core/OrderExecutor.js:5059`, `:5692` |
| `_recordClosedTradePatternOutcome` | Finds the first valid entry feature vector and sends percentage P&L, duration, exit reason, strategy and account/symbol/timeframe scope. The outgoing object omits the trade's direction, trade ID and frozen policy identity. | `core/OrderExecutor.js:2075`, `:2120` |
| Checker and compatibility writer | `recordPatternResult` forwards to `recordPattern`; that writer constructs another object without direction or trade ID. It also copies the percentage into both P&L fields; that separate economics issue is not repaired by this investigation. | `core/EnhancedPatternRecognition.js:540`; `core/UnifiedPatternMemory.js:1047` |
| Memory outcome owner | Counts positive outcomes as wins and negative outcomes as losses. Its retained outcome object still omits direction, including when a caller supplies it directly. | `core/UnifiedPatternMemory.js:319`, `:355` |
| Memory matching identity | Account/broker/mode/class/symbol/timeframe plus feature signature identify a bucket. Strategy and trade direction do not separate outcomes or queries. | `core/PatternScope.js:48`; `core/UnifiedPatternMemory.js:937` |
| Normal learned-pattern query | Maps high historical success to `buy` and low historical success to `sell`. The original trade direction is unavailable to that calculation. | `core/UnifiedPatternMemory.js:1122` |
| Candidate consumer | The checker carries that result into a pattern, and CandlePattern selects a qualifying highest-score pattern. TradingLoop supplies learned and named candle patterns to the selector. | `core/EnhancedPatternRecognition.js:407`, `:594`; `core/TradingLoop.js:1977`, `:1999`; `core/StrategyOrchestrator.js:1633` |
| Existing sizing influence | A qualifying candidate can affect the winner and same-direction agreement count. The selected public score and agreement/regime multiplier feed the existing sizing calculation. This link was source-traced, not executed in this probe. | `core/StrategyOrchestrator.js:2590`, `:2642`, `:2741`; `core/OrderExecutor.js:3289` |

A successful short trade establishes success of that short setup. Converting its success score into `buy` discards that meaning. Adding a direction check only at the executor would leave the upstream record and query wrong.

## Actual reproduction

[RESULTS.json](RESULTS.json) contains all seven raw observation objects (identity plus six behavior cases), the completion object, source and log hashes, and the exact mandatory-isolation command. The [fixture](fixtures/learned-direction.cjs) uses a synthetic native-shaped candle sequence and the actual feature extractor. It invokes the actual completed-trade outcome writer, checker, memory APIs and registered CandlePattern evaluator. Every memory instance starts empty inside the disposable filesystem. Synthetic credentials are created only inside that namespace; real credentials, banks, runtime state and broker access are excluded.

| Supplied history under identical features | Recorded result | Actual CandlePattern evaluation |
| --- | --- | --- |
| Ten winning long outcomes | Ten wins; direction absent from stored outcomes | `buy`, candidate confidence `1` |
| Ten winning short outcomes | Ten wins; direction absent from stored outcomes | **`buy`, candidate confidence `1`** |
| Ten losing long outcomes | Ten losses; direction absent; query returns `sell`, confidence `0` | No candidate, because its confidence does not qualify |
| Ten losing short outcomes | Ten losses; direction absent; query returns `sell`, confidence `0` | No candidate, because its confidence does not qualify |
| Ten RSI long wins followed by ten CandlePattern short losses | One bucket, ten wins and ten losses; long/RSI and short/CandlePattern queries return the same statistics | Query comparison only; no winner selection claimed |
| Ten short wins passed directly to `recordOutcome`, with explicit direction and unique IDs | Stored outcomes omit the supplied direction and ID; the query returns `buy`, confidence `1` | Direct memory control only |

The configured ten-sample minimum was read from current settings, not introduced by this fixture. Unknown-pattern controls produced no candidate. All operations completed with exit zero; that means the defect was reproduced and recorded, not that the behavior is acceptable. No order was submitted or filled.

This is a stronger connection than the older memory-only example: the four main cases pass through the actual completed-trade writer and checker into the actual candidate method. The completed trades themselves are supplied synthetic records. The probe exercises exact-feature matching; the returned `DTW_MATCH` label does not establish that fuzzy matching ran. The full strategy competition, entry amount, broker order, partial/final-close transport and live bank matching were not exercised. A candidate confidence of `1` is the observed value, not a verified 100% future win probability.

## Counterevidence and adjacent boundaries

- Account/broker/symbol/mode/timeframe matching exists. The reproduction does not claim cross-account contamination.
- The two all-loss histories do **not** establish actual sell entries: the current CandlePattern confidence floor rejects their zero-score candidates.
- The per-candidate learning snapshot is shadow-only (`core/StrategyOrchestrator.js:453`). That does not neutralize the separate learned CandlePattern path demonstrated here.
- Backtests intentionally disable learned decision reads (`core/UnifiedPatternMemory.js:264`, `:1123`). A successful normal backtest therefore cannot establish correctness of this paper/live learned-history path. This is the existing harvest-only rule, not a request to re-enable bank reads.
- The optional fast path derives direction from average P&L (`core/EnhancedPatternRecognition.js:626`). It needs the same semantic repair if retained, but this probe does not claim that optional path ran. The standalone DynamicPositionSizer remains uninstantiated in the runner (`run-empire-v2.js:1071`).
- `trai_core.recordTradeResult` is another source caller that omits direction (`core/trai_core.js:796`). Its observer/execution correlation and broader feature/economic contract remain separately scoped; this is not evidence of duplicate production delivery.
- Existing records whose direction was discarded cannot be assigned a direction by guessing. No operator bank was read, rewritten, deleted or classified by this investigation.

## Prepared producer-level repair boundary

The next source repair should follow the information already owned by the entry and completed trade, rather than introduce a wrapper or another sizing controller:

1. Preserve the actual executed direction, strategy and trade identity through the existing outcome writers and memory record. Establish the selected feature/recipe identity rather than assuming the first available feature vector is specific to the winning setup.
2. Make the historical query answer a defined question about that setup and direction. The normal and optional queries must stop deriving market direction from profitability. Retain named-candle strategies' existing directional evidence.
3. Keep legacy history with missing identity explicitly separate from evidence eligible to influence a trade or boost. Preserve the existing records and surface the missing provenance; do not manufacture a direction or wipe a bank.
4. Prove the mirrored direction cases through the same production owners, then through selection and sizing. Preserve the user's backtest rule that learned banks are not consulted by replay. Only then evaluate an approved boosted allowance.

This is a prepared boundary, not an implemented migration or an invented eligibility formula. Whether learned history supplies a separately ranked directional candidate or adjusts the matching strategy's existing candidate still needs an explicit contract. The normal-cap denominator question and exact boosted-entry policy remain pending. The existing 5%/7.5%/25% configuration values were not changed.

## Independent review and disposition

A fully aligned `gpt-6-astra` reviewer at `max` effort independently traced the current source in response to one neutral question about completed-trade direction reaching a later CandlePattern candidate. Its first assignment contained no author diagnosis, fixture results or desired verdict. It froze the same loss-of-direction conclusion before receiving this evidence packet. The parent verified its full alignment inventory and refreshed changed session context before dispatch.

The subsequent evidence reconciliation read the full fixture, raw log, report, manifest and changelog draft. All seven raw observations and the completion object exactly matched RESULTS; all eleven pins and fifty loaded-source identities matched current bytes. No material contradiction was found. Its publication corrections are applied here: distinguish supplied direction/strategy fields from functioning query filters, name the observed value as candidate confidence, and disclose exact-feature rather than demonstrated fuzzy matching. The reviewer did not execute another probe, inspect real banks or re-audit the linked historical research.

This is a reviewed investigation and repair boundary, not approval or verification of a source repair. No runtime activation or Stop 3/4/9 closure is claimed.
