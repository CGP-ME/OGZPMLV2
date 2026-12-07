Conclusion
The learned-pattern lifecycle is connected, but it does not yet preserve meaning end to end. The strongest remaining defect is that success of past trades is still converted into BUY/SELL direction without conditioning that evidence on the executed direction or originating strategy. That result can become a CandlePattern candidate and affect selection and sizing.

Two important improvements are real:

The primary learning writer now consumes the accounting owner’s completed-position net result, rather than teaching each partial exit’s gross return.
During this investigation, concurrent work replaced the incompatible feature producers with one shared, schema-tagged measurement. I refreshed the evidence and do not report the old three-layout problem as an outstanding defect in the final source.
I also joined 29 distinct saved completed outcomes to accounting, entry and exit records. Their net economics, direction, strategy, duration and completion time agreed. That is useful recorded evidence—not proof of predictive value, crash-safe delivery, or the source currently loaded by the bot.

No repairs, application imports, probes, tests, agents, orders or service operations were performed by me. The old fee/backtester tasks remain outside this assignment.

1. Evidence identity and independence
The investigation started at:

70132342f696316874e1b9d3be94558d140703ef

Concurrent work advanced the checkout to:

15f5786fcf5bc181a2392d14efcfc1b1aa88d53a
Branch: codex/archive-legacy-env

Final source check: 2026-12-07 00:53:29 UTC. All 30 supporting source/configuration hashes in the final manifest remained unchanged at that check; the index was empty.

The same ten inherited paths remained modified. Four changed during the investigation—CHANGELOG.md, config/settings.json, core/OrderExecutor.js, and foundation/ConfigLoader.js—as concurrent work landed. The other six retained their starting hashes. I did not modify or stage any of them.

This was independent reasoning, not a blind review. Earlier learning/TRAI findings and mandatory-document claims were already known. I recorded provisional source conclusions before opening the comparison packets, then reconciled those conclusions against the new feature repair and earlier outcome/actionability repairs.

All references below are relative to /opt/ogzprime/OGZPMLV2 and describe the final working bytes, including inherited changes—not merely HEAD.

2. Independently traced lifecycle
Scoped market candles
  → CandleStore / symbol-and-timeframe IndicatorEngine
  → confirmed closed-candle boundary
  → cloned TradingLoop decision input
  → one FeatureExtractor record
       ├─ named candle patterns
       ├─ EnhancedPatternRecognition → UnifiedPatternMemory query
       └─ TRAI observer query

Named patterns + learned-memory result
  → CandlePattern directional-candidate selection
  → strategy ranking / eligibility / confluence
  → executor confidence sizing and existing risk/position limits
  → saved position with entry patterns, scope and strategy

Confirmed exit fills
  → StateManager partial accounting
  → final completed-position net result
  → executor selects first valid saved entry feature record
  → UnifiedPatternMemory outcome mutation
  → periodic prune/save
  → later reload and compatible query
Important branches and ownership
Boundary
What actually happens
Evidence
Candle → decision	Forming-bar feeds capture the completed prior bar before ingesting the next forming bar; completed-bar feeds capture after ingestion. Decision history and indicators are cloned.	run-empire-v2.js:969–1007; ReplayClosedCandleBoundary.js:12–29; TradingLoop.js:1020–1044
Measurement → patterns	One extracted record supplies named patterns, memory queries and TRAI. Unavailable measurements do not become a fabricated valid vector.	TradingLoop.js:1966–2002; EnhancedPatternRecognition.js:175–214
Memory → trading	The compatibility evaluator supplies direction/confidence; CandlePattern admits directional results and competes with other strategies.	UnifiedPatternMemory.js:1155–1182; StrategyOrchestrator.js:1637–1658
Selection → size	Ranking, confluence and confidence sizing are separate operations. Executor confidence sizing remains active when enabled.	StrategyOrchestrator.js:2591–2656; OrderExecutor.js:3264–3328
Shadow evidence	The orchestrator’s learningSnapshot is explicitly unapplied. That does not neutralize the separate learned CandlePattern candidate.	StrategyOrchestrator.js:453–499
TRAI	The normal loop dispatches an observer but passes null as the TRAI execution decision. Passive/stale/uncorrelated decisions cannot automatically populate the order-feedback map.	TradingLoop.js:1476,1885–1895; OrderExecutor.js:441–455,4067–4085
Position custody	Entry patterns and scope are saved; broker intent serializes the execution context, and partial-entry updates retain existing context.	OrderExecutor.js:69–86,4139–4153; StateManager.js:1363–1412,1458–1475
Completion → learning	Only successful whole-position completion supplies the primary outcome. Both long and short callers use it.	StateManager.js:3829–3860,3948–3992; OrderExecutor.js:5075–5079,5708–5710
Optional alternatives	DynamicPositionSizer is explicitly unwired. Pattern-exit tracking exists, but the searched runtime callers did not establish an active exit-evaluation consumer.	run-empire-v2.js:1069–1070; bounded caller searches
3. Feature and record contracts
Current nine-coordinate measurement
All coordinates are clamped to [0,1]. The normal producer uses the analyzed symbol/timeframe’s cloned closed-candle history and indicator snapshot—not exit-time indicators.

Index / label
Actual meaning and units
Current configured transformation
0 — rsiNormalized	RSI fraction	RSI / 100
1 — trendStrength	Categorical trend encoding, not measured strength	Bullish 0.85, bearish 0.15, neutral 0.5
2 — volatilityLevel	ATR as percentage of price, normalized	Normal path: atrPercent / 5
3 — bbPosition	Position between Bollinger bands	Flat snapshot %B / 100; nested legacy fraction accepted directly
4 — volumeProfile	Relative latest volume—not a price/volume-profile distribution	Latest volume / mean positive volume over up to 20 bars / 2; requires 10 candles
5 — priceAction	Absolute candle body / high-low range	Zero-range candle produces unavailable input
6 — structureType	Close-to-close return—not a structural pattern category	0.5 + returnFraction × 10
7 — momentumScore	MACD-minus-signal in price units, normalized	0.5 + delta / 1000
8 — directionBias	Previous-trade direction encoding	Normal caller supplies no previous trade, so this is 0.5; it is not the proposed or executed side
Sources: FeatureExtractor.js:59–77,89–195,206–306; IndicatorEngine.js:394–425,576–578; ConfigLoader.js:1126.

The feature definition contains ordered labels, a version and normalization settings; its SHA-256 becomes featureSchema. It does not currently identify every upstream indicator definition or its settings.

Records, readers and compatibility
Record
Writer → reader
Preserved meaning / remaining limitation
Feature record	FeatureExtractor → loop/checker/TRAI	Vector, readable definition and schema hash travel together.
Observation	TradingLoop → UPM	Key combines scope, schema and quantized features. timesSeen counts calls; supplied candle timestamp is not retained as the observation timestamp.
Scope	PatternScope → all memory operations	Mode, broker, account, asset class, symbol and timeframe. Strategy and executed side are not query partitions.
Saved entry	Executor → StateManager → close writer	Patterns retain entry features/schema. Primary outcome selection still takes the first valid saved feature record, not a selected-setup pointer.
Completed outcome	StateManager → executor → UPM	Original trade ID, side, strategy, close-event time, hold duration, net dollars and net percentage. pnl, pnlPercent, totalPnL use percentage units on this route.
Bank snapshot	UPM → JSON → UPM	Version 2, records, counters and selected settings. Reload validation checks the envelope, not the complete bodies of records.
Learned result	UPM → EPR/CandlePattern; shadow receipt; TRAI	Exact or fuzzy historical success score. Not a calibrated probability of rising price.
Harvest pack	BacktestRecorder → harvester → TRAIPatternIntegration	Separate categorical format; current producer/consumer contracts disagree.
Sources: PatternScope.js:20–75; UnifiedPatternMemory.js:287–390,696–708,817–823,931–989; OrderExecutor.js:2080–2153.

Retrieval: exact keys quantize features to two decimals. Fuzzy retrieval requires matching scope/schema and vector length, then min-max normalizes and applies DTW across the feature coordinates. Exact confidence uses recent outcome weighting; fuzzy confidence moves that result toward 0.5 according to similarity. Promotion/quarantine uses configured sample and score thresholds—not held-out validation.
Sources: UnifiedPatternMemory.js:71–105,408–471,506–594.

4. Consequence-ordered findings
F1 — Historical success still becomes market direction
Established from source; consequential path is reachable. No offending natural trade demonstrated.

Chain: completed outcomes → pooled record → historical success score → BUY/SELL compatibility adapter → CandlePattern → selector → confidence sizing.

UnifiedPatternMemory.js:1170–1171 maps a score at or above 0.6 to buy, and at or below 0.4 to sell. The query key does not condition on executed side or strategy. Completed outcomes now retain those fields, but retrieval does not use them.

Trigger: a compatible record accumulates enough winning shorts—or results from another strategy—then matches a later query. Success can become a high-confidence buy.

Containment and contrary evidence:

HOLD/neutral patterns are now excluded before CandlePattern ranks candidates.
Minimum confidence and other existing gates can prevent an order. They do not correct the score’s meaning.
The inspected banks did not contain a qualifying record: their maximum lifetime nonzero-outcome count per record was one, and all records were unclassified under the new feature contract.
Smallest correction: retain action/setup ownership in the existing learning/query contract; stop interpreting success probability as price direction. Whether evidence qualifies an independently proposed action or creates a separate candidate must remain an explicit product decision—not an invented formula.

Discriminating check: isolated long/short histories with identical market features and different originating strategies, traced through actual candidate selection and sizing. Winning shorts must not silently become evidence for buying.

F2 — Compatible schema does not yet guarantee compatible comparison
Established from source; performance impact unmeasured.

Two remaining semantic gaps:

DTW warps heterogeneous feature positions. It can align an RSI coordinate with a different measurement coordinate. These nine numbers are not nine time samples of the same quantity.
Indicator-setting changes can retain the same schema. IndicatorEngine recalculates retained history when its settings change, but the feature hash contains normalization settings, not RSI/MACD/ATR/Bollinger/SuperTrend definitions.
Sources: UnifiedPatternMemory.js:71–91,571–588; FeatureExtractor.js:59–77; IndicatorEngine.js:194–205; editable indicator controls at ConfigLoader.js:2913–2943.

Smallest correction: preserve coordinate identity in the existing matcher and include the upstream measurement settings that change feature meaning in compatibility identity. Do not select profitable weights or thresholds as part of this repair.

Checks:

Construct vectors where cross-coordinate warping produces a match that same-coordinate comparison should distinguish.
Change an actual indicator period while holding feature-normalization settings fixed; verify that old and new measurement definitions are no longer silently pooled.
The new shared-feature repair is still valuable. This finding does not negate it.

F3 — Correct completion labels are not yet durable, idempotent learning delivery
Established from source; interruption loss and duplicate production delivery were not exercised.

Accounting is saved before the primary learning update. Memory mutation then waits for periodic persistence. There is no durable learning-delivery acknowledgement/recovery link across that boundary.

Separately, recordOutcome accepts a repeated completed trade ID and increments counters again; retaining identity is not deduplicating it.

Sources: StateManager.js:1153–1171,3948–3992; OrderExecutor.js:5075–5079,5708–5710; EnhancedPatternRecognition.js:316–325; UnifiedPatternMemory.js:319–390,254–261.

Contrary evidence: ordinary broker polling has cumulative-fill and settled-order protections. Earlier retained repair receipts report repeated reconciliation without extra accounting or learning. That does not settle a crash between accounting save and memory save.

Smallest correction: use the existing completed-position identity and persistence owners to record pending/accepted learning delivery and make acceptance idempotent. Preserve entry measurement and event time in the recoverable payload; do not introduce another P&L calculator.

Check: isolated interruptions immediately after accounting persistence, after memory mutation, and after bank persistence. Restart/reconcile must yield one completed outcome, with unchanged accounting, including repeated delivery.

Conditional TRAI concern: its separate writer still passes dollar pnl into the same percentage aggregate and omits the completed-outcome identity envelope. The normal loop’s null execution-TRAI argument contains this route; it is not proof of routine double-writing. Correct this producer before enabling correlated feedback.
Sources: OrderExecutor.js:5211–5256; trai_core.js:755–792.

F4 — Existing records are preserved as unclassified, but retention and reload remain weak
Source-established mechanisms, plus observed bank changes.

Reload accepts a version-2 object without validating each record’s counters, outcomes, feature definition or key/body consistency.
Scope normalization checks self-consistency, not membership in the currently opened mode/class bank.
Cap sorting uses statusOrder[status] || 2, converting promoted rank zero into two.
A schema string is accepted without verifying that it describes the stored definition/vector.
Sources: UnifiedPatternMemory.js:629–638,817–823,931–965; PatternScope.js:20–75.

Contrary evidence: normal producers supply resolved scope; SessionRouter verifies one switchable owner and the expected destination, with rollback. All inspected records belonged to their expected paper/class bank. No cross-account contamination or malformed-record incident was observed.
SessionRouter.js:1033–1124.

Observed preservation limit: between the captured crypto snapshots, 32 records disappeared and 32 appeared. One removed record contained a legacy outcome; none of the 29 identified completed outcomes disappeared. Existing retention can remove outcome-bearing history. I did not establish the exact deletion cause from logs.

Smallest correction: validate/handle incompatible persisted records at the owner before publishing them; preserve rejected evidence rather than silently relabeling it. Correct the priority lookup. State the bank-owner and retention rules explicitly.

Checks: corrupt body and backup cases; mismatched bank scope; promoted versus neutral cap ordering; preservation of legacy and classified records across reload and retention. Multiwriter safety remains a conditional verification requirement, not an observed incident.

F5 — Observation counts and learning statistics describe different populations
Established from source; one existing synthetic receipt also exposes the count behavior.

The current loop records once per pattern. Named patterns and the generic learned pattern now share the same vector, so one market observation can increment the same record more than once. timesSeen therefore does not mean unique candles or completed trades.

PatternMaturity prefers that count and elapsed observation time. It can call a record Confirmed/Mature without completed-outcome evidence.

Additional denominator differences:

Zero-PnL outcomes are retained but increment neither wins nor losses.
The recent confidence calculation includes them as non-wins.
The optional fast path divides wins by observations, not completed outcomes; the normal loop does not request it.
Sources: TradingLoop.js:1994–2048; PatternMaturity.js:17–58; UnifiedPatternMemory.js:347–379,538–564; EnhancedPatternRecognition.js:387–435.

Smallest correction: define and expose distinct counts for detector emissions, unique market observations and unique completed outcomes. Make flat-result treatment consistent. If maturity is intentionally observation-based, label it accordingly.

Check: one candle producing several detections; repeated delivery of that candle; zero-outcome history; flat outcomes; and the optional fast path. Each displayed denominator must match its stated meaning.

F6 — Harvested packs still cannot reliably match their consumer
Established from source; normal order impact is contained by TRAI’s observer role.

Producer dimensions include:

strategy, session, dayOfWeek, holdBucket, confidenceTier, exitType

The consumer does not produce strategy, confidenceTier or exitType, and requires every supplied dimension to match. It instead uses confTier, different session/hold categories, and confidence cutoffs in percentage units while TRAI supplies a fraction.

It also returns early for an anti-pattern-only pack.

Sources: harvest-pattern-pack.js:82–99,198–238; TRAIPatternIntegration.js:75–84,148–208; TRAIDecisionModule.js:194–236; BacktestRecorder.js:334–403.

More importantly: realized hold duration and exit type are future information at entry. Renaming fields or dropping them only after statistical selection would not repair that leakage. Aggregation also lacks unique-trade deduplication and relevant scope partitions; a high win rate alone can qualify a boost despite negative average P&L.

The current saved pack identified itself as seed defaults with zero source trades, not measured learned evidence.

Smallest correction: one versioned, entry-available dimension contract shared by recorder/harvester/consumer; keep realized outcomes separate; group before selection; preserve identities and provenance. Retain advisory authority.

Check: an actual generated pack must match an equivalent entry context without future information, across confidence units, DST/session boundaries, anti-only input and repeated source reports.

F7 — Receipts cannot yet reconstruct the exact learned decision
Established from source and the saved-record join.

There is already meaningful provenance: all 29 joined entry records had decision configuration, entry configuration, entry-policy hash, winner attribution and learning snapshots.

But:

Journal/replay pattern projections retain name/confidence, not the exact feature record.
The memory result does not expose the matched bank generation and full query lineage.
Exact matches can be labeled DTW_MATCH.
Backtest summary reads nonexistent totalWins/totalLosses fields and substitutes zero.
Generic unknown “Learning Pattern” geometry can become ml_detected, with UI text claiming repeatable model-discovered structure.
Sources: TradeJournal.js:762–785; TradeReplayCapture.js:174–203; UnifiedPatternMemory.js:1178; BacktestRunner.js:615–628; dashboard-pattern-contract.js:58–67,92–113; pattern-card.js:508–511,620–644.

Smallest correction: extend existing receipts with the entry/query feature identity, matched record/generation, actual match method, score meaning and distinct counts. Consume those fields without inventing zeros or model-discovery claims.

Check: trace one exact, one fuzzy and one unknown query through persisted entry/completion receipts and rendered output. Reconstruction must not require guessing a schema from plausible numbers.

5. What is verified correct
Current-source behavior
Closed-candle selection and cloned decision inputs provide an explicit information-availability boundary.
Fresh normal-path producers now share one feature record.
Missing feature measurements remain unavailable.
Classified queries exclude unclassified history; old records are not assigned invented schemas.
Backtests explicitly disable bank loading and learned decision reads while retaining the separate harvest path.
CandlePattern filters non-entry directions before ranking.
Primary partial exits do not create completed learning outcomes.
Primary completion preserves net economics and event time.
SessionRouter checks the shared memory owner and destination and restores the prior owner state on failed handoff.
Saved records observed
At the 00:50:09 UTC data capture:

Saved bank
Records
Records with retained outcomes
Schema-tagged
Paper crypto	10,000	304	0
Paper stocks	10,000	151	0
Declared and enumerated record counts agreed. Each outcome-bearing record had one retained outcome; maximum lifetime wins-plus-losses per record was also one.

For 29 unique completed outcomes—27 long and 2 short:

All joined to completed accounting, an entry journal record and exit records.
All matched accounting net dollars, net percentage, direction, strategy, hold duration and close time.
All matched the entry’s selected strategy and scope.
None of those entry receipts contained an exact feature vector/schema/definition.
All 29 completed outcome objects remained unchanged across the compared bank snapshots.
These were separately read files, not an atomic system snapshot. They demonstrate retained consistency across those boundaries, not universal lifecycle correctness or deployed-build identity.

6. Effective configuration and operator meaning
The source default is the paper launch profile, unless launch context selects another profile. That source profile enables CandlePattern and uses a 0.5 entry-confidence minimum. Current files also enable learning and dynamic sizing.

The active memory settings include:

Minimum samples: 10
Success/failure classification: 0.65 / 0.35
Fuzzy threshold: 0.62
Retained outcome window: 100
Bank cap: 10,000
Save interval: 300000 ms
These are observed settings, not recommendations.

Controls are not interchangeable:

patternMemory.* governs active lookup/statistics/retention.
patternRecognition.confidenceThreshold affects the checker’s high-confidence counter; it is not the executor’s entry minimum.
features.enableLearning does not disable every learned read and primary outcome write. Its catalog description is narrower: observations and TRAI memory operations.
persistToDisk controls persistence, not general decision authority.
The nested legacy patternMemory.bank settings should not be credited as controlling the active UPM promotion mechanism.
Sources: ConfigLoader.js:435–445,2785–2809; UnifiedPatternMemory.js:245–265,408–471,506–531; TradingLoop.js:2004–2016; OrderExecutor.js:2090–2092,3281–3319.

I did not attest the running process’s resolved configuration or loaded files.

7. Minimal repair and verification order
Implementation remains with Astra.

Finish measurement-contract acceptance without duplicating the landed repair.
Preserve its shared owner and legacy exclusion. Verify actual position save/reload and both executor feedback branches, then resolve upstream indicator identity and coordinate-preserving comparison.

Correct action/setup meaning before trusting learned directional influence.
Carry the originating action/setup through query and outcome. Preserve existing strategy ownership, thresholds, sizing and risk limits.

Make completed learning recoverable and idempotent.
Extend existing completion/persistence owners; test interruption and repeated delivery. Bring any enabled TRAI writer onto the same outcome-unit contract.

Repair record admission and retention.
Preserve original legacy evidence, correct cap ordering and distinguish incompatible records from corrupted ones. No guessed migration.

Repair harvest production and consumption together.
Entry-available dimensions, consistent units/time categories, unique outcome identities and explicit candidate-pack provenance.

Make receipts, controls and displays describe those mechanisms truthfully.
Separate observations, outcomes, match similarity, historical success and validation.

Every proposed executable check must use scripts/test-isolated.py. None was run in this assignment.

Preservation requirements
Do not relabel the 20,000 unclassified records from their numeric appearance.
Preserve pre-change positions’ original feature identity when they close.
Preserve original banks and retained outcome evidence before authorized retention/migration work.
Keep percentage aggregates and dollar economics distinct.
Do not reconstruct entry predictors using realized hold duration, exit reason or post-exit candles.
Do not claim a bank rewrite, successful reload or high win rate proves predictive value.
8. Comparison with the repair packets
The comparison supported—not replaced—the source trace:

Completed-learning handoff: the retained results enumerate 18 cases and report unchanged accounting in all 18. This agrees with current completion ownership and the 29 saved joins. Explicit fixture save/reload does not settle F3.
CandlePattern actionability: the retained 20-observation comparison agrees with the current directional filtering. It does not repair pooled success-to-direction.
Feature identity: all 11 changed-source working hashes matched the packet’s working manifest. Its ten retained observations support shared measurements and incompatible-history exclusion. The packet itself limits its schema claim to layout/normalization and distinguishes source-traced position custody from executed fixture coverage.
Earlier claims that primary learning still counts every gross partial exit, or that ordinary backtests still consume learned banks, are superseded for the final inspected source.
Historical activation receipts describe earlier fixed windows. They are not current activation proof for 15f5786f.
Remaining operator decision
The genuine unresolved choice is: should learned evidence assess an independently proposed strategy/action, or remain a separate directional candidate? The present pooled-win-rate conversion is not a valid substitute for deciding that contract. No operator answer is needed to preserve evidence or investigate the mechanical defects above.

Principal final SHA-256 identities