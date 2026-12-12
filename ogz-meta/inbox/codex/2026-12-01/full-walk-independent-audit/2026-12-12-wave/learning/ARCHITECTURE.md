# Implemented pattern, ML and PID lifecycle

Independent source map, Astra researcher B, 2026-12-12. This describes inspected working files, not a running process. Initial HEAD was `61399b21b0f70b26c462f5d3b5158f81d2b1bc2a`; the parent subsequently delivered documentation-only HEAD `dd34597f3977ec7d073f4d1399bf7b6828af66e7`. Production files with inherited modifications are identified separately in `SOURCE-READS.json`. No private bank, journal, credential or broker state was opened. Runtime remains stopped according to the parent; no activation was performed.

The implemented learner is chiefly a scoped feature-to-outcome store with exact/fuzzy lookup and hand-written scoring rules. It is not evidence of a trained or calibrated prediction model. Pretrained LLM inference and conversation retrieval are separate systems. The canonical strategy ledger explicitly marks pattern learning as shadow evidence; the present position-sizing path does not use PID or DynamicPositionSizer.

```mermaid
flowchart TD
  C[Captured candles and indicator snapshot] --> F[FeatureExtractor: measured labeled coordinates and schema]
  C --> D[CandlePatternDetector: named directional heuristics]
  F --> E[EnhancedPatternRecognition]
  U[UnifiedPatternMemory: scoped patterns and outcomes] --> E
  E --> N[Neutral learning pattern with outcome-history score]
  F --> O[Observation recording per returned pattern]
  D --> O
  N --> O
  O --> U
  D --> S[StrategyOrchestrator directional candidates]
  U --> L[Shadow learning snapshot: applied false]
  L --> S
  S --> X[OrderExecutor and strategy-owned exit contract]
  F --> T[Entry trade retains features, schema and scope]
  X --> T
  T --> A[StateManager accumulates fills and fees]
  A --> P[Completed-position net economics]
  P --> R[OrderExecutor records one canonical outcome]
  R --> U
  U --> B[Periodic or orderly-shutdown snapshot and backup]
  U --> V[Stats, trace, pipeline and dashboard consumers]
  N --> V
  Q[PIDController] -. no active caller found .-> X
  Z[DynamicPositionSizer] -. runner sets null .-> X
```

The dashed links are intended interfaces or comments, not actual execution edges. Learned agreement cannot originate direction. Trey's current clarification allows a historical pattern to be evaluated across setups and requires any sizing influence to be explicit/configurable. Strategy-owned exit variants are the authorized comparison direction; optional ML-driven intratrade exit selection is not an active requirement.

## Feature and observation boundary

`TradingLoop.captureDecisionInput` captures a decision-specific history/indicator packet; the inspected fencing excludes future/incomplete or mismatched history (`core/TradingLoop.js:1020`, `:1051`). Warmup/readiness gates precede entry analysis, while protective exits remain separately considered (`:1331`, `:1358`). These are source-path observations, not an end-to-end proof of every market-data producer or indicator formula.

`_gatherData` passes the captured packet to `FeatureExtractor.extract`, uses `superTrendDirection` for trend, and attaches the same feature record to every qualifying named candle pattern (`core/TradingLoop.js:1984`, `:1991`, `:1995`, `:2014`). Numeric SuperTrend price is not the trend input here. The indicator DTO emits ATR percent, flat MACD fields, Bollinger percent-form position and direction strings (`core/indicators/IndicatorEngine.js:418`; `core/dto/IndicatorSnapshotDTO.js`).

| Ordered coordinate | Actual mechanism | Meaning and limits |
|---|---|---|
| `rsiNormalized` | Existing normalized value or RSI / 100 | Indicator value, not success probability. |
| `trendStrength` | Direction label maps to configured 0.85 / 0.15 / 0.5 | Mostly a direction category despite the name “strength.” |
| `volatilityLevel` | Normalized ATR when supplied, otherwise ATR percent / configured ceiling 5 | Per-symbol volatility measure; clamped to [0,1]. |
| `bbPosition` | Nested legacy fraction, or flat `bbPercentB / 100` | Supports the two inspected input conventions. |
| `volumeProfile` | Latest volume / mean of up to 20 candles / ceiling 2; minimum 10 | Includes the latest candle in the reference window. |
| `priceAction` | Absolute body / high-low range | Undefined on a valid zero-range candle. |
| `structureType` | Last close change multiplied by 10, then centered | A price-change transform, not an independently learned structure classifier. |
| `momentumScore` | MACD delta scaled by 1000 and centered | Uses price-unit MACD, with a fixed configured scale. |
| `directionBias` | Prior-trade direction mapping or neutral 0.5 | This main caller supplies no `lastTrade`, so the coordinate is neutral. |

Mechanisms: `core/FeatureExtractor.js:108-149`, `:225-343`; definition/hash: `:61-79`, `:188-196`. Nonfinite/missing measurements return an unavailable record with named fields. A positive valid flat candle with only `priceAction` unavailable retains eight measured coordinates under a different schema (`:152-208`). The actual schema hashes version, coordinate labels, normalization controls and any partial-feature declaration; it does not hash the upstream indicator recipe or trading outcome policy.

`CandlePatternDetector` is a separate deterministic OHLC rule engine. It emits buy/sell/neutral labels and heuristic confidence constants, then sorts by confidence (`core/CandlePatternDetector.js:33-124`, `:139-240`). Its inspected call supplies trend strings `up/down`; some individual candle bonus branches explicitly check `uptrend/bullish` or `downtrend/bearish`. This is a source-contract inventory point, not a quantified effect on all candle strategies; multi-candle implementations were only inventoried, not fully read.

The combined array is named candle patterns plus the neutral memory pattern. If learning observation recording is enabled and mode permits, the loop records each array member separately (`core/TradingLoop.js:2020-2068`). These members share the same feature vector. `UnifiedPatternMemory.recordObservation` counts API calls and uses wall-clock `Date.now`, not the supplied market timestamp (`core/UnifiedPatternMemory.js:287-305`). Therefore `timesSeen` is not a unique-candle, trade, or independent-sample count.

## Bank identity and the five categories

| Category | Source-selected file family | Read/write policy |
|---|---|---|
| Paper stocks | `unified-patterns.paper.stocks.json` | Scoped lookup and current outcomes; persistence controlled by settings. |
| Live stocks | `unified-patterns.live.stocks.json` | Same mechanism, separate mode file and record scope. |
| Paper crypto | `unified-patterns.paper.crypto.json` | Separate asset-class family. |
| Live crypto | `unified-patterns.live.crypto.json` | Separate mode and asset-class family. |
| Backtest harvest | `unified-patterns.backtest.<sanitized-symbol>.json` | Starts without loading learned banks; decision reads disabled; current-run outcome collection allowed; disk saves also require `internals.patternMemory.saveInBacktest`. |

These are path derivations, not claims that those private files exist or contain any records. Source: `core/UnifiedPatternMemory.js:169-197`, `:209-250`, `:264-265`, `:751-756`, `:826-836`.

The record key includes execution mode, broker, account, asset class, symbol and timeframe; then feature schema and the feature signature. Features are rounded to two decimals and hashed to a 12-character MD5 suffix (`core/UnifiedPatternMemory.js:98-105`, `:925-969`; `core/PatternScope.js:24-91`). Class-level files do not imply cross-symbol or cross-account matching. Matching requires same scope, schema and vector length. Direction and strategy are retained on outcomes rather than included in the feature key. That pooling may serve Trey's cross-setup evaluation intent; its results must still describe the population actually measured.

`SessionRouter` locates the single memory owner, verifies its destination and asks it to save/switch/load, with rollback on failure (`core/SessionRouter.js:1033-1105`; `core/UnifiedPatternMemory.js:840-887`). Source support is not paper-rehearsal proof, and this report does not activate SessionRouter.

## Entry, partial fills and completed outcomes

1. Entry records copy pattern features, schema and definition into the trade (`core/OrderExecutor.js:4032`). The later label uses entry measurements, not exit measurements.
2. `StateManager` rejects an already processed fill ID, accumulates realized amounts/fees, and constructs completed-position economics only after no position remainder remains (`core/StateManager.js:238`, `:3617-3628`, `:3829`, `:3992`). The complete record includes net dollars, net percent, direction, strategy, identity and close event time.
3. The long and short paths call `_recordClosedTradePatternOutcome` only when `closeResult.completedTrade` exists (`core/OrderExecutor.js:5082`, `:5714`). It chooses the first valid entry feature record and validates required completed-position fields, including matching trade ID (`:2079-2161`). This is one feature-vector label, not one label per named detector or partial exit.
4. The compatibility adapter stores `pnl` and `pnlPercent` as the canonical net percentage, and separately retains `netPnlDollars` (`core/UnifiedPatternMemory.js:1070-1103`, `:319-390`). Optional legacy direct APIs have a weaker/more permissive contract. No production duplicate caller was established.
5. The mutation returns accepted-in-memory success. Normal persistence runs periodically, on scope change, and during orderly shutdown. Snapshot writing uses a temporary file plus rename and maintains a prior valid-envelope backup (`core/UnifiedPatternMemory.js:254-261`, `:667-798`, `:1237-1250`; `run-empire-v2.js:3933-3935`). A completed accounting record and a durable learned outcome are separate states.

Canonical outcome timestamps are execution-event timestamps. Observation age/maturity uses wall clock. An old set of outcome labels can continue to be associated with fresh observations without receiving new completed trades. There is no automatic label update from a candle alone.

## Lookup, scoring, qualification and pruning

Exact lookup precedes fuzzy search. A stored feature signature may match rounded values rather than the unrounded vector. Fuzzy matching min/max-normalizes each vector, then applies DTW over coordinate positions with configured window 20; both vectors currently have eight or nine heterogeneous coordinates (`core/UnifiedPatternMemory.js:71-96`, `:408-475`, `:571-595`). Fuzzy candidates need at least three nonflat outcomes and the selected confidence still applies `minSamples=10`.

The reported historical score is a 0.9/0.1 blend of an age-weighted win fraction and unweighted win fraction over up to 100 outcomes. Relative outcome recency changes their weights; advancing all ages together cancels out of the ratio, apart from numerical underflow. This is not an absolute confidence-decay-to-neutral rule and not a fitted probability calibrator (`core/UnifiedPatternMemory.js:538-564`). Ten nonflat samples qualify under current provisional settings. Status becomes promoted at score >=0.65, quarantined below 0.35, otherwise neutral. Promotion is a record label, not approval to increase order size.

Sparse records older than 90 days and records unseen for 180 days are pruned. A maximum of 10,000 records is enforced during new-record mutation and periodic pruning. The current status sort uses `0 || 2` for promoted records, so its implementation does not match its stated keep priority (`core/UnifiedPatternMemory.js:601-650`). Neither current record count nor the current bank's proximity to the cap was examined.

## Actual consumers and disconnected interfaces

| Consumer | Actual producer/edge | Authority and present limitation |
|---|---|---|
| EnhancedPatternRecognition | `getConfidence` -> neutral `LearningPattern` / `DTW_MATCH` (`core/EnhancedPatternRecognition.js:175-218`) | `directionAuthority: none`; `confidenceMeaning: outcome_history_score`; no direction instruction. |
| StrategyOrchestrator | Scoped bank lookup -> `buildLearningSnapshot` (`core/StrategyOrchestrator.js:453-517`, `:2237`, `:2263`) | Always `mode: shadow`, `applied:false`, no modifier. Candle strategy filters for directional patterns at `:1709`. |
| Decision ledger | Snapshot attached to strategy records (`core/TradingLoop.js:255-260`; `core/dto/DecisionLedgerSchema.js:14-28`) | Schema encodes shadow-only learning. Presence of an optional PID-shaped field does not prove a PID producer. |
| OrderExecutor sizing | Inline confidence/risk sizing (`core/OrderExecutor.js:3263-3365`) | Runner explicitly sets DynamicPositionSizer to null (`run-empire-v2.js:1077`). No PID getter edge found. |
| TRAIDecisionModule | Scoped learned confidence and optional pattern pack (`core/TRAIDecisionModule.js:224-244`, `:481-518`) | Async observer in TradingLoop; main executeTrade receives null TRAI decision; current mode is passive. Other mode/helper code is not evidence of main-path actuation (`core/TradingLoop.js:1909`, `:2160-2173`; `core/TRAIDecisionModule.js:653`). |
| TRAI core wrappers | `patternMemory` getter plus recall/record/history helpers (`core/trai_core.js:148`, `:734-825`) | Feature flag can remove this view; canonical close recording is a separate path. Several compatibility queries do not supply the new scoped feature contract. |
| Dashboard pattern broadcast | Pattern records + legacy memory properties (`run-empire-v2.js:3404-3515`) | Correct source scope checking; stale property names prevent valid count display; history-score meaning is dropped from outbound pattern fields. |
| PipelineSnapshot | `patternChecker.getMemoryStats` (`core/PipelineSnapshot.js:295`) | Supplies available UPM counters, unlike some legacy display paths. No natural runtime receipt examined. |
| Backtest summary/result | EPR stats (`core/BacktestRunner.js:617`, `:702`) | Some summary names are nonexistent legacy win/loss fields; full stats still contain totalOutcomes. |
| Telemetry report | JSON pattern list (`scripts/telemetry-report.js:162-197`) | Legacy `occurrences` field disagrees with UPM `timesSeen`. Script was not run and private input was not opened. |
| PerformanceAnalyzer | Each exit's `completeTradeResult` (`core/OrderExecutor.js:5088`, `:5813`) | Per-exit gross price percentages, not canonical completed-position net economics. No `analysisData.patternEvaluation` is passed, so its pattern-performance branch is inactive here. It is not the UPM bank. |
| PatternBasedExitModel | Constructed, entry startTracking and exit stopTracking (`run-empire-v2.js:714`; `core/OrderExecutor.js:4312`, `:4581`, `:5273`, `:5808`) | No evaluateExit caller found. Optional inventory, not a requirement to activate learned exits. |
| PIDController | ConfigLoader settings -> three feedback loops | No active constructor, `onTradeClose`, or output getter caller found. No live self-tuning demonstrated. |
| DynamicPositionSizer | Optional standalone sizing API, including half-Kelly and pattern multiplier | Disconnected by runner; learned lookup omits required featureSchema. Not current production sizing. |

## Other implementations and what “ML” means here

| Implementation | Inventory classification | Evidence and limits |
|---|---|---|
| `core/PatternMemoryBank.js` | Alternate bank, no active external constructor found | Entire 1,181 lines read. Different scope/key, validation, persistence and restore contracts; it is not the singleton used by the runner. Its more detailed record checks do not protect UPM. |
| `core/PatternQualityScoring.js` | Orphan heuristic scorer | Entire 209 lines read; depends on legacy `patternMemory.memory` view and hand-written weights. |
| `core/EMACalibrator.js` | CLI/in-sample search helper | Entire 211 lines read; evaluates future five-bar reactions to historical EMA touches and selects periods on those data. No production caller established. That offline label use is not proof of live lookahead. |
| `core/MemoryManager.js` | Generic bounded buffers | Entire 254 lines read; not learned-pattern persistence; no active external caller found in the bounded inventory. |
| `core/AdaptiveTimeframeSelector.js` | Orphan heuristic ranking | Entire 256 lines read; manually weighted indicators, time hysteresis and preset exits. No training or active runner dispatch edge established. |
| `core/TradeIntelligenceEngine.js` | Orphan decision-tree evaluator | Entry and pattern-bank consumer read; calls optional `getPerformance(signature)`, not UPM's actual API. Other decision branches unexamined. |
| `core/MarketRegimeDetector.js` | Alternate implementation, inventory only | File/name and caller search; body not read. No active constructor found. Do not attribute its algorithm to current trading. |
| `core/RegimeDetector.js` | Active deterministic regime heuristic | Entire 311 lines read. Normalized slope, directional dominance, volatility and configured classification thresholds; no fitted model or statistical change detector. |
| PerformanceDashboardIntegration / PerformanceValidator / PerformanceVisualizer | Related optional reporting family | Filename/method/caller inventory only; bodies not audited. No current constructor edge established. |
| `trai_brain/memory_store.js` | Conversation retrieval and JSONL storage | Entire 243 lines read. Keyword/recency retrieval, not embedding similarity or model training. `readRecent` reads the file before limiting records. |
| `core/trai_core.js` | Optional query/LLM and response-memory orchestration | Selected entry/retrieval/commit/learning paths read. “Learning” stores text and selected generated responses in journal/category files; it does not update model weights. No such data was opened. |
| `core/persistent_llm_client.js` | Current provider abstraction | Inspected provider call path is HTTP-oriented; not evidence that the legacy Python models are the active provider. No paid call was made. |
| `trai_brain/inference.py`, `inference_server.py` | Legacy pretrained-model inference entry points | Full files read: loading/generation (and optional embedding model in server). No training routine or current JS process-launch edge found. Model binaries and training data were not accessed. |
| `trai_brain/data_ingestion.py` | Conversation data preparation | Entry/output portions read; writes categorized JSON/index material. Interior parsers not fully read; no claim of exhaustive training-pipeline audit. |

## Harvest packs are a separate artifact contract

`tools/harvest-pattern-pack.js` consumes accepted matrix reports or completed-position aggregates, groups them, and writes research output under `harvest/<report-base>/pattern-pack.json` plus a provenance receipt. `tools/matrix-sweep.js:1107` invokes this path. It does not install that pack into the configured runtime path `./data/pattern-pack.json`.

Current harvest keys include strategy, day, session, hold bucket, confidence tier and exit type. Grouping spans report variants without treating report configuration or symbol as a group dimension; a reportPath dedupe does not deduplicate the same underlying market event across sweep variants (`tools/harvest-pattern-pack.js:82-117`, `:149-242`, `:317-403`). The source records provenance in the companion receipt, which is useful, but the runtime loader does not enforce it.

Runtime `TRAIPatternIntegration` extracts direction, UTC/fixed-offset time buckets, `confTier`, optional hold duration and price bucket. Its schema lacks mandatory harvested `strategy`, `confidenceTier` and `exitType`; `_matchesDimensions` requires equality for all dimensions (`core/TRAIPatternIntegration.js:148-212`). The producer/consumer also disagree on confidence units, session rules, hold names and boundaries. Realized hold duration/exit type are post-outcome attributes; they cannot simply be inserted into an entry query from its unknown future.

Backtest learned reads remain disabled in UPM and the TRAI pack lane. A future evaluation of learned influence needs a separately authorized experimental policy; it must not silently change the canonical harvest-only backtest rule.

See `REPORT.md` for findings, counterevidence, acceptance proposals and primary research; `COVERAGE.md` and `SOURCE-READS.json` for exact reviewed ranges, hashes and omissions. This map establishes inspected source reachability, not running-state correctness, calibration, profitability or customer delivery.
