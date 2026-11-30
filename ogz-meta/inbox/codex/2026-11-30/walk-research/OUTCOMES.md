# Completed outcomes, attribution and learning

Date: 2026-11-30. Baseline: `078e83edc38015e0cab58f7945c9324ee17829f2` on `codex/archive-legacy-env`, with preserved inherited changes. Research by the existing independent reviewer; its exact continuation model/effort is unverified. The parent checked consequential source ranges and synthesized this report. Working-tree source identities are in `source-manifest.json`.

This is static research, not a production review verdict or runtime acceptance. The broker-fill repair changes acknowledgement/fill accounting; it does not repair completed-result or learning semantics. No fresh probes, backtests, bank reads or runtime/provider operations occurred in this lane.

## The root dependency

A trade may have several entry and exit fills, but its completed financial result is one outcome. Preserve fill-level facts, then produce one completed net result with its original direction, strategy, account, symbol, timeframe and policy. Reporting and learning must consume that fact consistently. A new confidence formula cannot repair bad outcome labels.

## Findings and their actual consumers

### 1. The terminal summary is still the final exit leg

`core/StateManager.js:3656-3674` calculates current-fill gross P&L and subtracts that exit's fee. On full closure, `:3744-3781` writes those current-fill values into `decisionLedger.outcome` and `closedTrades`. Prior exit legs and the entry fee are absent from those completed-summary values.

Account accounting is different: entry fees are deducted on entry and each exit updates realized P&L. The account can therefore contain the correct aggregate money while the completed-trade summary is wrong. `core/CandleProcessor.js:1161` and `core/StateManager.js:4995` classify wins using `closedTrades.pnl`, making the summary defect visible in statistics.

The saved position/entry ledger carries original broker/account/timeframe/scope and policy identity (`core/StateManager.js:1304`). The terminal record beginning at `:3763` retains some facts, including direction, strategy and execution mode, but drops broker/account/timeframe/scope and entry-policy attribution. Do not describe it as wholly unscoped or assume the missing facts can be reconstructed from today's configuration.

### 2. Learning counts exit fills as trades and uses gross returns

Both successful exit paths call `_recordClosedTradePatternOutcome` without requiring full closure (`core/OrderExecutor.js:5035,5663`). Each passes that exit leg's gross price percentage. The helper selects the first entry pattern with usable features (`:2062`) and forwards scope/strategy plus that percentage (`:2107-2120`). It omits trade identity, fill identity, direction, completion status and policy identity.

`core/UnifiedPatternMemory.js:1033-1060` puts the percentage into both `pnl` and `pnlPercent`. Its outcome recorder increments win/loss counts per call (`:315`) and uses them in confidence/promotion (`:492`). A position closed in several fills gets more statistical weight than one closed in a single fill. A gross gain can strengthen the learned score even if costs make the trade net negative.

Account, broker, symbol, execution mode and timeframe isolation do exist in `core/PatternScope.js:20-75`; this is not a claim of indiscriminate cross-account pooling. The lookup key is scope plus features, without strategy or direction. Strategy is stored on individual outcomes. Whether learning represents strategy/setup performance or shared market context is a genuine policy choice; preserve attribution whichever choice is made.

### 3. Success is converted into invented direction

Stored outcomes omit direction. `core/UnifiedPatternMemory.js:1107-1120` turns high learned confidence into `buy` and low confidence into `sell`. `core/EnhancedPatternRecognition.js:437` emits that learned pattern; `core/TradingLoop.js:1992` includes it in patterns; the CandlePattern strategy selects the highest-confidence pattern at `core/StrategyOrchestrator.js:1839`.

Successful short outcomes can therefore support a later buy candidate. That candidate can affect size through enabled confidence sizing (`core/OrderExecutor.js:3287`). This is not evidence that learning alters every strategy: the generic learning snapshot declares `applied:false`/`none_shadow_only` (`core/StrategyOrchestrator.js:545`), and the separate DynamicPositionSizer remains unwired (`run-empire-v2.js:1066`).

### 4. Fill recovery does not guarantee learning delivery

StateManager persists the fill and cumulative broker progress together (`core/StateManager.js:3843-3858`). A process interruption after that save but before the later learning call leaves execution accounted but learning undelivered. Recovery sees no additional filled quantity and skips `_completeTradeExecution` (`core/OrderExecutor.js:214`); pending receipt replay at `:177` delivers journal records, not an idempotent completed-outcome learning event. UPM has no corresponding trade-event deduplication contract for safe replay.

This is a source-supported interruption window, not a newly executed crash reproduction. Address it through existing persisted outcome ownership and acknowledgment; do not introduce another daemon or silently claim a same-process reload proves restart recovery.

### 5. BacktestRecorder can duplicate the entry minimum fee

The recorder receives the current closed quantity as its entry-fee quantity and calculates a whole round trip for each exit leg (`core/BacktestRecorder.js:217-225`). `core/FeeModel.js:119-130` applies the per-share minimum separately to each reconstructed entry.

With the inspected configured model of $0.005/share and a $0.75 order minimum, a ten-share entry followed by two separate five-share exit orders has three minimum fees, $2.25. The recorder instead models two round trips, $3.00. This $0.75 discrepancy is source arithmetic, not a fresh executed example. The recorder is constructed for backtest/file modes (`run-empire-v2.js:735`); this finding concerns evaluation results, not an observed live cash deduction. Fees must follow actual order identity, including partial fills of one order versus separate exit orders.

## Correct existing paths to preserve

- **TradeJournal:** allocates remaining original entry fees across exits and records net fill P&L (`core/TradeJournal.js:907-946`). The bridge sums all matching exit fills for a terminal notification/replay (`core/TradeJournalBridge.js:1093-1105`). Preserve those facts and reuse their accounting basis. A fill count remains a fill count; do not relabel the general fill report as completed trades.
- **PerformanceAnalyzer:** receives a leg's gross percentage, increments counts and discards supplied trade/strategy/account identity (`core/PerformanceAnalyzer.js:177`). Align it with the completed outcome where it claims completed-trade statistics. No inspected production caller establishes sizing influence from this analyzer.
- **RiskManager:** own-fill totals use gross P&L; external comparison receives a separate net `reconciliationPnl`. Reports declare `report_only`, and the multiplier is null (`core/RiskManager.js:23,55,110`). These distinct accounting bases do not establish a hidden learned sizing controller.
- **TRAI alternate learning:** its alternate writer uses dollar P&L where the compatibility path uses percentage and consumes correlation on the first exit. However, the normal TradingLoop passes null for the TRAI decision (`core/TradingLoop.js:1907-1917`), and `_shouldStoreTraiDecisionForOrder` rejects passive responses (`core/OrderExecutor.js:428-442`). Current normal-loop duplicate TRAI learning is not established. Before enabling that alternate producer, align units, completed-event identity and full scope/correlation; current symbol/action/age checks are not proof of account/order identity matching.

The delivered broker repair also supersedes an older recovery finding: unresolved legacy exits now retain a halt when the original order is absent from the open-order list (`core/OrderExecutor.js:1427`), rather than releasing the intent. Do not repeat the earlier empty-list reproduction as an unchanged current defect. Startup integration and financial-halt clearance remain separate open work.

Broker-flat reconciliation at `core/StateManager.js:1844` removes exposure with `verifiedFill:false` without inventing P&L. Such an incomplete financial record must not become a learned win, loss or presumed breakeven.

## Three coherent repair units

| Unit | Existing owners and necessary producer/consumer changes |
| --- | --- |
| A: completed-result truth | StateManager accumulates confirmed entry/exit facts and emits one terminal result: trade identity, gross P&L, recorded costs, net P&L, explicit units and original attribution. Update terminal ledger, closed-trade/dashboard and completed-trade analyzer consumers together. Preserve individual fill rows and account accounting. |
| B: attributed learning delivery | OrderExecutor/EPR and any enabled TRAI producer deliver that completed event to UPM through one identifiable, idempotent contract. Preserve direction, strategy, scope, entry features and policy. Update storage and matching consumers together so success cannot manufacture direction. Use existing state/recovery ownership for undelivered events. |
| C: recorder costs | BacktestRecorder consumes or allocates original entry cost and the actual exit cost instead of rebuilding an entry on every exit. Preserve both fill and completed-trade statistics. Verify agreement with StateManager and TradeJournal for identical synthetic facts. |

Unit A must not rely on the optional decision ledger for its required totals. Initialize new trade facts at their producer; do not silently assign zero totals to old partial trades. Unit B depends on A and the learning-target decision. Unit C is a separate cost repair and should not include confidence or strategy-weight changes. Keep each repair unit's necessary producer/consumer edits together in one atomic commit, and separate independent units, with actual verification and independent review.

New broker execution currently labels costs `configured_fee_estimate` and preserves broker fee evidence separately (`core/OrderExecutor.js:230`). The completed result must retain that distinction: net after recorded costs is not automatically verified final broker net.

## Earlier observations versus new proof

The retained [ownership observations](../stop3-ownership-trace/observations.json) and [isolated production-method fixture](../stop3-ownership-trace/fixtures/observe-ownership.cjs) recorded:

| Earlier synthetic case | Observed result |
| --- | --- |
| Ten shares at $100; five exit at $110 and five at $98; $1 per exit, zero entry fee | State/journal net +$38; closed summary -$10; learning counted one win and one loss. |
| Ten shares exit at $100.01 with a $1 exit fee | Gross +$0.10, net -$0.90, learned as a win. |
| Ten profitable short feedback inputs | Prediction buy, confidence 1. |

These are earlier actual method observations with synthetic inputs, not complete live trades. Their StateManager/OrderExecutor hashes predate the broker repair; current source still contains the offending formulas. UPM/EPR hashes match the prior evidence. No rerun or fresh full-runner proof is claimed here.

The repaired candidate needs isolated before/after receipts for long/short multi-leg exits, nonzero entry costs, percentage and minimum fees, partial entry fills, fee-only losses and true breakevens. There must be no completed learning while quantity remains, and exactly one completed net event afterward. Repeat evidence and interrupt before/after delivery acknowledgment; reload between legs. Verify attribution for identical features under different directions, strategies, accounts, symbols, frames and policies according to the approved pooling rule. State totals, completed ledger, journal/replay, reporting and learning must agree while preserving fill-level records.

Use the prescribed isolated launcher with pinned source and synthetic facts. A StateManager reload in one process is not a full runner restart. Natural paper/runtime verification remains a separate activation step.

## Policy and historical limits

The facts can be repaired without inventing a confidence formula. The remaining decisions are what learning predicts (strategy/direction/setup performance or shared context), how a factual net breakeven participates in statistics, whether later final broker costs revise a learned result, and whether to authorize historical evidence inventory/replay. Ask these one at a time when their implementation is ready.

Historical repair requires preserved originals and a dry-run inventory. Reconstruct only attributable facts; never guess direction from P&L sign, strategy name or current settings. No learned banks or raw operator trading/state records were read or changed; earlier synthetic observation receipts and fixtures were inspected. Existing prior observation receipts, source formulas, proposed behavior and runtime proof remain distinct.
