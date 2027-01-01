# L-01 authoritative owner and affected family

Source: `2c4daab661ef74ac53be27507b1cb92898059354`; exact file hashes are in
[source-identity.json](source-identity.json). This is the bounded source census
for the existing matching question, not a list of new defects.

| Path | Current ownership and evidence boundary |
| --- | --- |
| `core/FeatureExtractor.js:47-79,108-211` | Nine explicitly labeled, separately normalized measurements. The zero-range partial schema retains eight named measurements under a different schema hash. Vector indices are measurement identities, not time steps. |
| `core/UnifiedPatternMemory.js:71-91,584-607` | `_findDTWMatch` renormalizes each vector using its own minimum/maximum and applies time warping across indices. Scope/schema and length checks precede the comparison. The current owner probe executes this path. |
| `core/UnifiedPatternMemory.js:1263-1298` | `findSimilarPatterns` independently repeats the same normalization/distance formula; it is part of the same correction scope. The current owner probe executes this lookup too. |
| `core/UnifiedPatternMemory.js:419-487,1223-1250` | Exact quantized-key lookup takes precedence; non-exact matches supply historical confidence and named source/status. Compatibility evaluation still has no direction authority. Exact quantization is a separate existing contract, not silently changed by the proposed comparison repair. |
| `core/EnhancedPatternRecognition.js:175-218,357-380` | The normal recognition route passes the extractor's schema and values to the authoritative memory. Historical evidence is returned without buy/sell authority. Optional exact fast-path behavior is separate; this task does not activate it. |
| `core/TradingLoop.js:2022-2115` | Ordinary caller ordering matters: analyze current features, then record observations when enabled, then supply patterns onward. A direct memory-to-orchestrator fixture alone does not prove the same fuzzy lookup survives this observation insertion. Consumer execution must distinguish these paths. |
| `core/StrategyOrchestrator.js:455-535,2352,2378` | The selected candidate's feature/schema and existing scope query memory; completed outcomes, direction/strategy selection and configured similarity determine qualified sizing. Existing `learningSizing.enabled=false` remains unchanged. No new ranking/direction authority is proposed. |
| `core/TRAIDecisionModule.js:488-513` | Direct schema-aware query and source-tag consumer; source review identifies it for compatibility if matching names change. No provider dispatch, authentication repair or TRAI activation is authorized or claimed. |
| `core/DynamicPositionSizer.js:200-215` | Standalone query omits a schema; current UPM refuses such decision lookup. The runner sets its dynamicPositionSizer to null at `run-empire-v2.js:1100`. It is not a newly authorized wiring task or evidence of active matching-driven sizing. |
| `foundation/ConfigLoader.js:2889`, canonical configs | Existing customer threshold key/label includes DTW. Canonical threshold is `0.62`, query threshold `0.8`, distance scale `1.8`, and window `20`. Correcting the algorithm requires truthful naming and accounting for the retired window; changing profitable values or enabling learning sizing is not authorized. |

The two owner lookup paths and their existing producer/consumer contracts define
this family. Neither a high similarity by itself nor the existence of a dormant
consumer establishes an active production defect. Trey subsequently approved the
like-for-like coordinate meaning. Correction remains subject to current-source review,
delivery and observed-runtime requirements. No real bank records were loaded into
the probes or rewritten.
