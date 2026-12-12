# Coverage and explicit omissions

2026-12-12, initial independent learning packet. This inventory concerns technical source reads after task release. Alignment was separately completed and parent-verified in the conversation; this is not a second alignment packet and does not claim the enormous historical CHANGELOG was read in full.

Every table range below was actually read, including retrieval of ranges whose earlier output was truncated or lost at a context boundary. Repeated ranges are merged for clarity. `SOURCE-READS.json` preserves individual read entries and complete file hashes. A full-file label means every line of that file was read, not that every behavior was executed or independently proved. Whole-file hashes identify bytes even for a partial read; they do not turn an unread range into reviewed evidence.

The map covers feature/readiness boundaries, exact/fuzzy identity, observations and completed outcomes, scope/version/units, persistence/restore/prune, five bank categories, harvest/runtime pack contracts, active/optional/alternate/orphan consumers, PID, heuristic statistics, conversation memory, pretrained inference and reporting. It is a whole-topic implementation map with the omissions stated below, not an exhaustive whole-repository audit.

Technical coverage: **55 files, 15383 unique lines, 27 full files**. Reviewed source hashes unchanged at freeze preparation: **True**.

| File | Actual reviewed lines | Coverage | SHA-256 prefix |
|---|---|---|---|
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-12-wave/README.md` | 1-124 | 124/124 (full) | `cc6e67a3250979e2` |
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-12-wave/learning/ASSIGNMENT.md` | 1-38 | 38/38 (full) | `2ec450225c29bc20` |
| `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md` | 1-266 | 266/266 (full) | `31b446954c1c80be` |
| `core/EnhancedPatternRecognition.js` | 1-548 | 548/548 (full) | `fdfa10975e8c3012` |
| `core/FeatureExtractor.js` | 1-361 | 361/361 (full) | `8a547b317527309e` |
| `core/UnifiedPatternMemory.js` | 1-1267 | 1267/1267 (full) | `8628483c813d3c12` |
| `core/PatternScope.js` | 1-93 | 93/93 (full) | `872a2a74cb4ad108` |
| `core/PatternMaturity.js` | 1-95 | 95/95 (full) | `4900b8a6e23206d3` |
| `core/PIDController.js` | 1-378 | 378/378 (full) | `0547d70f57b72b1a` |
| `core/DynamicPositionSizer.js` | 1-387 | 387/387 (full) | `14f5141e872b2ff7` |
| `core/TradingLoop.js` | 252-270, 304-375, 725-775, 1005-1054, 1266-1435, 1885-1924, 1930-2105, 2140-2230 | 669/2317 (partial) | `b4c0a12592dba501` |
| `core/StrategyOrchestrator.js` | 380-560, 1700-1775, 2210-2290 | 338/2980 (partial) | `dc3b9f9d723ad8db` |
| `core/OrderExecutor.js` | 436-460, 2020-2210, 3250-3365, 4000-4105, 4300-4335, 4570-4605, 4645-4790, 4920-4975, 5037-5095, 5205-5275, 5330-5405, 5620-5665, 5705-5725, 5740-5830 | 1076/5890 (partial) | `20a6206ae7a9cd1d` |
| `core/StateManager.js` | 180-265, 3590-3650, 3800-4005 | 353/5198 (partial) | `f401ef19dc7637fc` |
| `core/trai_core.js` | 45-326, 411-493, 592-825 | 599/1089 (partial) | `c8fdc877805e0ae9` |
| `core/TRAIDecisionModule.js` | 1-95, 185-350, 480-687, 908-982, 1080-1135 | 600/1159 (partial) | `0a288f0ee0273cac` |
| `scripts/test-isolated.py` | 1-114 | 114/114 (full) | `e8c670179485432d` |
| `test/pattern-memory-scope.test.js` | 1-105 | 105/1060 (partial) | `4bad646c965a349f` |
| `config/settings.json` | 1-10, 117-145, 1579-1720, 3946-4056, 4067-4185 | 411/4185 (partial) | `8c3500dfd3b6eb19` |
| `config/internals.json` | 130-169, 1202-1295, 2659-2675, 2740-2784 | 196/2943 (partial) | `6a98f4cfdeca4a26` |
| `test/helpers/require-isolation.cjs` | 1-17 | 17/17 (full) | `00d1527890e1658f` |
| `core/PatternQualityScoring.js` | 1-209 | 209/209 (full) | `7aef5d7033cc2f24` |
| `core/EMACalibrator.js` | 1-211 | 211/211 (full) | `d78e50e80a376053` |
| `core/CandleHelper.js` | 1-104 | 104/104 (full) | `33195306d283e2d0` |
| `core/ContractValidator.js` | 1-55 | 55/374 (partial) | `d18f2e5f7cfae85f` |
| `core/TraceSpine.js` | 1-55 | 55/335 (partial) | `c8bfd002d3225ea5` |
| `run-empire-v2.js` | 635-661, 702-722, 1068-1083, 1100-1122, 1450-1485, 3404-3515, 3560-3600, 3840-3874, 3920-3946 | 338/4019 (partial) | `ed07be9a56a21823` |
| `core/TRAIPatternIntegration.js` | 1-243 | 243/243 (full) | `899dd389c58c6cc5` |
| `core/PatternMemoryBank.js` | 1-1181 | 1181/1181 (full) | `02a9d1c60dce0b27` |
| `core/PatternBasedExitModel.js` | 1-529 | 529/529 (full) | `ab3976d2905f489c` |
| `core/SessionRouter.js` | 1010-1105 | 96/2032 (partial) | `75c6285df4c9db67` |
| `tools/harvest-pattern-pack.js` | 1-414 | 414/414 (full) | `859a2ae5defc16e1` |
| `core/BacktestRecorder.js` | 1-30, 345-480 | 166/814 (partial) | `9495406b3788429c` |
| `core/MemoryManager.js` | 1-254 | 254/254 (full) | `8a0e4790b85c378e` |
| `trai_brain/memory_store.js` | 1-243 | 243/243 (full) | `6516ce04653475b4` |
| `trai_brain/inference.py` | 1-61 | 61/61 (full) | `a148987be5b7e635` |
| `trai_brain/inference_server.py` | 1-211 | 211/211 (full) | `623a882151e84ce4` |
| `trai_brain/data_ingestion.py` | 1-82, 733-867 | 217/867 (partial) | `609a5c33e1c56d0b` |
| `core/indicators/IndicatorEngine.js` | 35-90, 173-220, 418-475, 860-910 | 213/1726 (partial) | `6888556b86b41ccc` |
| `core/dto/IndicatorSnapshotDTO.js` | 1-85 | 85/85 (full) | `77e2e0d313aedff1` |
| `core/PipelineSnapshot.js` | 295-305, 355-372 | 29/492 (partial) | `138d289b9b45129b` |
| `public/js/panels/pattern-card.js` | 600-652, 956-1017 | 115/1195 (partial) | `46c17424f943e691` |
| `tools/matrix-sweep.js` | 1082-1130 | 49/1368 (partial) | `b536bde7515e9655` |
| `foundation/ConfigLoader.js` | 1168-1347, 2585-2605, 2802-2825, 2860-2893, 4550-4570 | 280/4758 (partial) | `adfce7759c6ad0b7` |
| `core/BacktestRunner.js` | 611-635 | 25/864 (partial) | `3cb05658952b689b` |
| `core/persistent_llm_client.js` | 149-241 | 93/828 (partial) | `fe775717cd694890` |
| `scripts/telemetry-report.js` | 150-197 | 48/197 (partial) | `b99716e7f489b801` |
| `core/dto/DecisionLedgerSchema.js` | 1-258 | 258/258 (full) | `88beaa66a0e36a13` |
| `public/js/core.js` | 250-281 | 32/361 (partial) | `0470d22842d84762` |
| `public/js/panels/live-readouts.js` | 640-664 | 25/825 (partial) | `e88bdcf1ffbe6b05` |
| `core/PerformanceAnalyzer.js` | 55-120, 177-302, 703-840, 967-1016, 1018-1083 | 446/1175 (partial) | `c7c39eca75304124` |
| `core/TradeIntelligenceEngine.js` | 1-190, 859-920 | 252/1378 (partial) | `29d9e341738cf900` |
| `core/AdaptiveTimeframeSelector.js` | 1-256 | 256/256 (full) | `bf899c9e1ab9a29c` |
| `core/CandlePatternDetector.js` | 1-244 | 244/599 (partial) | `ccabedf2e3f2f744` |
| `core/RegimeDetector.js` | 1-311 | 311/311 (full) | `f719e946821e818f` |

## Search coverage and limits

`CONSUMER-SEARCH.txt` preserves the exact bounded `rg` argv, exit status and 178 matching stdout lines (21,016-byte receipt). The entire 185-line receipt was read. It searched active source roots and named runner entry points for learning/PID implementations and consumers, excluding the documentation/history/report piles. Subsequent focused file/method/caller searches resolved producer and consumer relationships; they are reflected in the explicit source ranges above. No broad scan of cognition-history or copied source archives was performed. A narrow indicator-directory grep also matched a `.pipeline-backup` file; those old-code matches were not used as evidence.

One earlier broad method/caller output was truncated; only its retrieved bounded follow-ups are relied on. A late consumer grep incidentally returned seven old audit question strings; they were disclosed to the parent and excluded from findings. No question answers, older research reports, Hermes responses or peer findings were opened. Parent review corrected a helper name to `_matchesDimensions` and recovered this researcher's own original diagnostic output; those are citation/capture corrections, not new peer conclusions.

No external constructor/getter caller found means no caller was found within this bounded textual inventory and inspected construction paths. It does not prove that an external application cannot dynamically import a module, or that every build variant has been covered. Comments saying a class is called do not establish a real edge.

## Unexamined or unproved areas

- Private learned banks, journals, trade/account state, broker holdings, credentials, provider responses, actual conversation memories and model binaries were deliberately not opened. Existing bank size, corruption, restored contents, training-data quality and current private outcomes remain unknown.
- No PM2 operation or process activation; no production runner, backtest replay, gauntlet, dependency install or paid API/Mercury call. No natural paper trading, browser/WebSocket delivery, performance/profitability, calibration or strategy-level acceptance proof.
- IndicatorEngine was read at the configuration refresh, DTO and SuperTrend production boundaries used here. Its complete indicator/warmup/history implementation and every upstream broker/data producer were not audited. L1 synthetic indicators were not generated end-to-end from its candles by IndicatorEngine.
- TradingLoop, StrategyOrchestrator, OrderExecutor, StateManager, ConfigLoader, runner, SessionRouter and BacktestRecorder were read at the mapped learning/consumer boundaries, not in full. Entire position accounting, order execution, strategy exits, risk controls, configuration descriptors and session transitions are outside this lane's exhaustive coverage.
- CandlePatternDetector entry/single-candle/engulfing paths were read; multi-candle/structure bodies were inventoried by signatures/confidence/direction matches only. Full geometry correctness and candle input-producer validity were not proved.
- TradeIntelligenceEngine entry and pattern-bank consumer were read; the other decision-tree branches were not. MarketRegimeDetector was inventoried but its body was not read. PerformanceDashboardIntegration, PerformanceValidator and PerformanceVisualizer bodies were not read. No active constructor edge was found for those optional families.
- PerformanceAnalyzer entry, counting, pattern-history, edge metrics, summaries and persistence helpers were inspected; not every quality/recommendation branch. Per-exit input semantics are source-proven, but full runtime analyzer output and its optional reporting family were not exercised.
- PatternMemoryBank, PatternQualityScoring, DynamicPositionSizer, PIDController, PatternBasedExitModel, EMACalibrator and AdaptiveTimeframeSelector were read fully, but their optional APIs were not executed. Dormant concerns are not reported as observed production losses.
- `trai_core`, TRAIDecisionModule and PersistentLLMClient were read at the selected learning/query/provider/consumer boundaries only. Python inference.py and inference_server.py were read fully; inference_server_gguf and mock/alternate servers were not read. Data-ingestion interior parsers (lines 83-732) were not exhaustively read. No claim of a complete model-training ecosystem audit.
- Harvest source was read fully, but no matrix report, dataset, deployed pack or historical output was opened. Group dependence and future-information risks are contract findings, not measured backtest overfitting or a deployed leakage incident.
- The test file `test/pattern-memory-scope.test.js` was read only for the recorded 105 lines; its suite was not run. No existing test result is claimed as fresh verification. Only the approved L1 fixture ran.
- Customer metadata descriptors were inspected; generic settings pages and successful customer edits were not. Missing dedicated PID descriptor in a bounded search is not proof no generic UI could expose that object.
- No filesystem fault, restart/recovery, power-loss, outbox/idempotent replay, large-bank performance or concurrency experiment was performed. The launcher elapsed time is not a measured memory or maximum latency bound.
- Canonical backtest learned-read separation was tested only at the UPM synthetic method level; full runner behavior is source-traced. No bank-influenced backtest policy was introduced.

## Primary-source reading coverage

External sources were read for concrete mechanism/evaluation questions, not to validate the bot. The report cites the supporting original/official URLs beside claims. No entire-paper claim is made where only the relevant text was retrieved.

| Source | Actual focus read / used | Limit |
|---|---|---|
| Guo et al., PMLR 2017 | Abstract and definition of calibration on official proceedings page | Neural-network findings do not validate the heuristic OGZ score. |
| scikit-learn calibration documentation | Reliability diagrams and Brier/log-loss interpretation | An evaluation method, not evidence that current scores are probabilities. |
| scikit-learn TimeSeriesSplit documentation | Chronological split/gap API and examples, equally spaced caveat | Gap alone does not prove event/label independence. |
| NIST binomial confidence limits | Wilson/exact-binomial interval guidance | Binomial/dependence assumptions unestablished for repeated trading events. |
| Gama et al., author-hosted accepted concept-drift survey | Definition/introduction and prequential test-then-train/window/fading discussion | No full-paper replication or drift-detection result for OGZ. |
| Ratanamahatana/Keogh author-hosted DTW paper | Time-series alignment discussion | Comparing scalar feature coordinates is this report's code-based inference. |
| Bailey et al., author-hosted backtest-overfitting paper | Multiple-testing/selection discussion | Does not measure this bot's overfit probability or choose an evaluation algorithm here. |
| Åström/Murray author-hosted PID chapter draft | Saturation/anti-windup and sampling-period discussion | No gains, stability model or trading policy calibration. |

## Execution/capture evidence

L1 was one successful isolated invocation, exit 0, chunk 619703, 0.534088649 seconds. `L1-original-tool-result.json` is the exact recovered tool result. `L1-capture-comparison.json` identifies the sole parsed-result difference in the manually transcribed `L1-attempt-1.txt`: an added `matching.featureDefinition.normalization.signatureQuantizationSteps` field. The mistaken transcript is retained unchanged. Both original and comparison were fully read before freeze.

The original result still contains the fixture's late-mode qualification: flat/duplicate rawStats were queried after synthetic mode switched to backtest; their earlier score objects were captured before that switch. All claims use the appropriate captured fields. Matching arithmetic is not evidence of a naturally occurring indicator combination; duplicate direct calls are not proof of production duplicate outcomes. No repeat was run.
