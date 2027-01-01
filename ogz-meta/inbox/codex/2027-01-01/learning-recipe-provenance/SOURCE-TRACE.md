# L-06 current-source custody trace

Source identity: `source-baseline.json`, HEAD `28eeef674b2e6e6c8f18f72102f5355b40179eab`.
This document records source inspection, not a live incident or an executed finding.
The independent isolated execution is retained separately. No production edit is authorized by this trace.

| Question | Existing owner and actual route |
| --- | --- |
| Is the indicator period a supported customer control? | `foundation/ConfigLoader.js:2995-3011` declares `indicators.engine.rsiPeriod` editable and applied by recalculating retained history on the next indicator observation. `core/WebSocketManager.js:140-151` calls the actual Save owner and returns its receipt to the connected dashboard. |
| Does the existing engine consume a changed setting? | `core/indicators/IndicatorEngine.js:194-205` detects a changed settings object, merges the settings and recomputes from retained candles; `getSnapshot()` invokes that refresh at line 419. Execution, not this read, establishes the observed effect. |
| What does the feature identity mean? | `core/FeatureExtractor.js:61-79,188-196` defines labels and normalization, then hashes that definition. Indicator lookback periods are absent. `core/EnhancedPatternRecognition.js:18-25` describes this identity as layout and normalization, so an unchanged schema alone does not prove a false recipe-identity claim. |
| Is all configuration provenance absent? | No. `core/TradingLoop.js:564` records the configuration receipt in decision autopsies. `core/OrderExecutor.js:2917` freezes a configuration receipt with the entry policy; line 3842 emits it in ORDER_PLAN. `foundation/ConfigLoader.js:2671-2676` returns fingerprint, role and revisions/hashes. Those are useful identity receipts; they do not contain the actual indicator-period values. |
| What happens after a customer Save? | `foundation/ConfigLoader.js:4661-4681` distinguishes unchanged saves from new revisions and publishes the new frozen configuration only after writing. `run-empire-v2.js:1118-1141` updates the current source-receipt identity and emits existing configuration proof. `core/RuntimeConfigProof.js:86-176` records selected values and the fingerprint, but not the indicator recipe. |
| Which entry measurements reach learning? | `core/OrderExecutor.js:4473-4479` retains the pattern feature vector, schema and definition. Its completed-outcome path at 2429-2448 forwards the same entry fields to pattern memory. The current close path should not be described as recomputing entry RSI using the close-time settings. |
| What does the learning bank retain and select? | `core/UnifiedPatternMemory.js:977-1006` retains a feature definition per pattern; 358-375 retains outcome identity, economics and strategy/scope without a per-outcome indicator recipe or configuration receipt. Exact/similar queries use scope and feature schema (407-471,572 onward). Completed-evidence selection at 1016-1037 explicitly supports direction/strategy filters, not recipe filters. |
| What does the existing customer explanation promise? | `public/js/panels/pattern-card.js:1009,1050-1057` labels historical outcome scores as historical evidence, not calibrated win probability or buy/sell authority. It does not claim all underlying records used the current indicator period. `core/StrategyOrchestrator.js:455-535` retains separate sizing qualification and the disabled-setting reason. |

## Consequence and scope boundary

A changed indicator value under the same layout identity is not, by itself, a wrong order or proven loss. Existing normalized-history pooling must not be silently replaced by same-recipe matching. Conversely, global configuration hashes do not by themselves provide each retained learned record's measurement recipe. Verify both distinctions against actual supported execution before recommending a change.

No production bank was read. No new persistence, migration, partitioning, calibration or trading policy was selected. No provider, broker, PM2 or actual-browser operation was performed for this trace.
