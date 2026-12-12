# Parent handoff: observability and provisional controls

2026-12-12, independent learning research. This is supporting material for the parent to reconcile into Trey's existing observability catalog and provisional-values register. It does not replace either shared document, change a value, authorize instrumentation, or assert calibrated trading performance. Source identities/ranges are in `SOURCE-READS.json`; exact finding evidence and limits are in `REPORT.md`.

## Observable capabilities and limits

| Operator question | Producer -> consumer / inspection surface | Established evidence | Remaining limit / proposed catalog wording |
|---|---|---|---|
| What feature definition did the entry use? | `FeatureExtractor.js:188-211` -> entry patterns `OrderExecutor.js:4032` -> completed outcome adapter `:2133` | Source: schema, labels and definition retained with entry vector. | Upstream indicator recipe and outcome-policy identity are not fully included. No persisted private entry/outcome was inspected. |
| Does a flat candle invent a body ratio? | `FeatureExtractor.js:165-208` -> schema-scoped lookup | Source: valid flat candle can retain eight measured coordinates under separate schema. | Not an end-to-end market replay; all other measurements must be available. |
| Is this historical pattern from my account/symbol/timeframe/mode? | `PatternScope.js` + `UnifiedPatternMemory.js:925-969` -> scoped lookup | Source plus L1 negative account/timeframe/schema controls. | Five file families are source-derived; actual private file population unexamined. |
| Is the score resemblance, historical success, or a trade instruction? | `EnhancedPatternRecognition.js:175-218`, `StrategyOrchestrator.js:453-517` -> ledger/broadcast/card | Source: neutral historical-score record and shadow-only strategy snapshot; L1 demonstrates perfect DTW similarity across differing labels. | Broadcast drops confidence meaning/authority metadata. No natural browser delivery proof; do not present score as calibrated win probability. |
| How many independent observations/outcomes support the score? | `TradingLoop.js:2014-2068` -> UPM counters -> `PatternMaturity.js` | Source: observations count detector calls; outcome counts have separate denominators. L1: ten wins plus ten flats yields 20 outcomes, ten nonflat trades, raw rate 1 and score 0.5. | Counts do not establish independence. Maturity is count/wall-time heuristic, not statistical confidence. |
| Was a complete position learned once, including fees and partials? | `StateManager.js:238`, `:3829`, `:3992` -> `OrderExecutor.js:2094-2161`, `:5082`, `:5714` | Source: canonical labels use complete net economics; duplicate fills rejected. | No full runner diagnostic or natural trade receipt. Direct UPM API lacks event-ID idempotency; that alone is not production duplication. |
| Is the latest outcome durably saved? | UPM acceptance `:390` -> timer `:260` -> save `:667` / cleanup `:1237` | Source: periodic and orderly-shutdown persistence; failed save has structured result. | Current health lacks a durable watermark/failure acknowledgment; timer ignores save result. No write-failure/crash experiment. |
| Did a promoted pattern survive cap enforcement? | UPM status `:506` -> prune comparator `:631` | L1: promoted record removed before neutral at synthetic cap one. | Actual cap 10,000; actual bank size/evictions not inspected. |
| Are dashboard bank counts and historical-score labels accurate? | UPM `getStats` -> runner `:3439`, EPR -> runner `:3452` -> pattern card | Source: stale property names and dropped score semantics; PipelineSnapshot uses current stats API. | Contract evidence only; do not claim a current observed browser failure. |
| Are harvested patterns installed and usable? | `harvest-pattern-pack.js` -> research pack -> `TRAIPatternIntegration.js` | Source: no automatic runtime promotion; producer/runtime dimensions disagree. | No deployed pack inspected, no install or round-trip diagnostic. |
| Is PID currently changing size, regime boosts or exits? | `PIDController.js` APIs -> bounded caller search | Source: no active caller found; runner DPS is null; main learned snapshot is shadow. | `pid.enabled:true` is a setting, not evidence of active adaptation. Learned exits remain optional under current user policy. |
| Is conversation memory training the trading model? | `memory_store.js` / `trai_core.js` -> retrieval and text persistence; Python inference scripts | Source: keyword/recency retrieval and generated-text storage; pretrained inference, no training established. | No private memory/model files or provider call inspected; generated text is not verified market evidence. |
| Do named candle heuristics receive the expected trend direction? | IndicatorEngine `:887-906` -> TradingLoop `:1991` -> CandlePatternDetector `:148`, `:170`, `:209`, `:230` | Source: up/down producer versus legacy alias consumers; conditional confidence arithmetic in L-11. | No fresh diagnostic or observed missed trade; bonus/threshold values are not calibrated by this research. |

All rows distinguish source, isolated synthetic, paper-runtime and customer-visible proof. Only the specific L1 rows have isolated method execution; none has natural paper or customer-visible proof from this task.

## Exact inspected provisional values

Values below are current working-file values at the recorded hashes. “Descriptor” means source metadata exists for a control; it does not establish that a browser renders or successfully changes it. None is a recommended profitable value.

| Owner / exact control | Value | Effect / surface | Outstanding evidence |
|---|---|---|---|
| `config/settings.json:1580` `patternMemory.minSamples` | 10 nonflat outcomes | Exact/fuzzy qualification and status; customer descriptor `ConfigLoader.js:2809`. | Independent sample definition and uncertainty/calibration. |
| `patternMemory.successThreshold`, `failureThreshold` | 0.65 / 0.35 | Promoted/quarantined labels and learned score branches; descriptors `:2810-2811`. | Outcome target, flat policy, net expectancy and out-of-sample evidence. |
| `patternMemory.maxAgeDays` | 90 days | Sparse-age retention; descriptor `:2812`. Unseen multiplier below yields 180 days. | Retention usefulness, evidence loss and storage behavior. |
| `patternMemory.decayHalflifeDays` | 30 days | Relative outcome-age weighting; descriptor `:2813`. | Not absolute confidence decay; drift behavior unvalidated. |
| `patternMemory.recentResultCount` | 100 outcomes | Window used by score, retained labels; descriptor `:2814`. | Dependence, market regime coverage and stable uncertainty. |
| `patternMemory.unweightedResultWeight` | 0.1 | Blends unweighted recent rate with weighted rate; descriptor `:2815`. | No empirical smoothing calibration. |
| `patternMemory.maxPatterns` | 10,000 | Runtime cap and retention; descriptor `:2816`. | Comparator defect precedes policy calibration; actual bank size unknown. |
| `patternMemory.dtwThreshold` | 0.62 | Fuzzy-match acceptance; descriptor `:2817`. | Representation validity must be resolved before threshold calibration. |
| `patternMemory.querySimilarityThreshold` | 0.8 | Compatibility similarity-query API. | No main-path use established for this separate helper threshold. |
| `patternMemory.persistToDisk`, `saveIntervalMs` | true / 300,000 ms | Timer persistence; settings changes refresh schedule at runner `:1112`. | Durable handoff/recovery and failure visibility; no disk fault test. |
| `config/internals.json:1245` `patternMemory.saveInBacktest` | false | Prevents bank disk writes in backtest; learned reads disabled independently. | Policy is harvest-only, not a calibration candidate. |
| `internals.patternMemory.matching.dtwWindow`, `dtwMinimumTrades`, `distanceScale` | 20 / 3 / 1.8 | Fuzzy warp/candidate/similarity mechanics. | Window covers the short scalar vector; no justification for cross-label warping. |
| `matching.compatQualitySamples`, `similarityLimitDefault` | 10 / 5 | Compatibility helper quality/top-match caps. | Actual caller-specific usefulness not established. |
| `internals.patternMemory.retention.sparseTradeCutoff`, `unseenAgeMultiplier` | 3 / 2 | Sparse record and unseen-age pruning. | Retention acceptance and intended population. |
| `config/settings.json:127` `featureExtraction.volumeMinimumCandles`, `volumeLookback`, `volumeRatioCeiling` | 10 / 20 / 2 | Volume measurement availability/window/scale; descriptors `ConfigLoader.js:2875-2877`. | Input quality and appropriate scale across intended populations. |
| `featureExtraction.volatilityPercentCeiling`, `changeMultiplier`, `macdDeltaRange` | 5 / 10 / 1000 | Normalization; descriptors `:2878-2883`; changes future feature schema. | Saturation/cross-price behavior and upstream recipe provenance. |
| Feature internal mappings used in inspected extraction | bullish 0.85; bearish 0.15; neutral 0.5; long 0.75; short 0.25 | Categorical coordinate values; current main caller supplies no previous trade. | Meaning is categorical, not probability; no model-fit evidence. |
| `PatternMaturity.js:51-57` | New <=1; Forming <=5; Mature age >=30 min; Stale unseen >15 min | Display labels from observation count/wall time. | Not independently completed support; no calibration established. |
| `config/settings.json:6` `confidence.candlePatternMinConfidence` | 0.7 | Filters named candle detections in TradingLoop. | Configured trend bonus currently misses actual direction vocabulary; threshold usefulness uncalibrated. |
| `config/internals.json:2767`, `:2779` single/engulfing `trendBonus` | 0.15 each | Reversal-pattern confidence bonus when aliases match. | Fix vocabulary without changing magnitude; no tuning claim. |
| `config/settings.json:135-142` performance analysis | minimum 20; edge lookback 50; decay threshold 0.3; entry/exit/pattern weights 0.4/0.4/0.2; recommendation interval 50; quality alert 70 | Heuristic per-exit analysis; customer descriptors `ConfigLoader.js:2818-2825`. | Current input is per-exit gross percentage, not UPM completed net result; no calibrated significance/drift proof. |
| `config/settings.json:4071-4085` TRAI policy | enabled true; passive; weight 0.2; unknown threshold 0.1 and penalty 0.9; autonomous weight 0.7; minConf 0.08; maxConf 0.95; legacy samples 100; pack path `./data/pattern-pack.json` | Optional advisor/mode branches; main path async/passive and null execution decision. | Mode configuration is not proof of actuation. Pack contract and confidence meaning unresolved. |

PID settings are all at `config/settings.json:1682-1710`; source identities and actual read ranges are recorded in `SOURCE-READS.json`, and the following table contains the inspected values. No active constructor or actuator caller was found, and no dedicated customer PID descriptor was established in the bounded search. Generic settings UI behavior remains unexamined.

| PID control group | Exact values | Current effect / outstanding evidence |
|---|---|---|
| Enable/cadence | enabled true; warmup 50 trades; update every 10; window 20 | Dormant settings. Define unique completed event, sample clock, reset and scope before wiring. |
| Position | Kp 0.3; Ki 0.05; Kd 0.1; target 0.005; output 0.3–2; integral cap 5; rate limit 0.1 | Measured slope is cumulative dollars per trade index; target units/plant/actuator stability not established. |
| Regime | Kp 0.02; Ki 0.005; Kd 0.01; target 0; output 0.5–1.5; integral cap 3; rate limit 0.1 | StrategyName input contract differs from canonical strategy field; no active effect. |
| Trail | Kp 0.15; Ki 0.03; Kd 0.05; target MFE ratio 0.6; output 1–3.5; integral cap 2; rate limit 0.1 | Missing canonical MFE/exit-reason contract; optional learned exit behavior is not selected for activation. |

Alternate PatternMemoryBank controls (`config/settings.json:1592-1602`) must remain separately labeled: minimum samples 10; success/failure 0.65/0.35; age 7,776,000,000 ms; promotion samples 30; quarantine samples 15; promotion win rate 0.55 and average R 0.15; quarantine win rate 0.45; cap 10,000. These do not govern the active UPM status logic merely because they share the settings section.

Optional PatternBasedExitModel fallback controls (`config/internals.json:2740-2752`) are likewise not current exit authority: target fallback 0.015, average gain fallback 0.01, target win-rate fallback 0.5, target min/max 0.005/0.05; stop fallback 0.02, drawdown fallback 0.015, stop win-rate fallback 0.5, drawdown buffer 1.2, stop min/max 0.01/0.05. No evaluateExit caller was found. They are recorded for inventory and future policy review, not recommended or authorized to drive intratrade exits.

`features.enableLearning` has the explicit descriptor effect `next_pattern_observation_and_trai_memory_operation` (`foundation/ConfigLoader.js:2808`). Canonical completed-outcome recording has separate TEST-mode protection and does not use this as a blanket off-switch. The descriptor's narrower semantics must be preserved in customer wording; this research does not silently redefine it.

The parent should reconcile these entries with existing IDs and avoid duplicates. Values unexamined in inactive modules, full candle confidence geometry, harvest defaults and other strategy risk/exit settings are not exhaustively inventoried here. Any additional value promotion should use its current owner and actual consumer, not import an illustrative paper value or a historical example.
