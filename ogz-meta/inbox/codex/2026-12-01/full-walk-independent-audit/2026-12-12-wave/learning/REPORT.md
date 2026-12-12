# Independent research: pattern memory, ML and PID

2026-12-12 — Astra researcher B. Initial independent packet, before historical or peer comparison.

The current code collects scoped entry features and completed-position outcomes, but its learned score is advisory in the main strategy path. PID is implemented without an active caller, DynamicPositionSizer is explicitly disconnected, and the optional learned-exit model is tracked without an evaluation caller. None of those facts demonstrates profitable adaptation, calibrated confidence, or a runtime activation. The strongest current defects concern feature matching, cap retention, incomplete learning durability, and the meaning or delivery of reported statistics. A separate active candle-pattern contract mismatch prevents configured trend bonuses from recognizing the actual direction strings.

Several protections already exist and matter: current lookups isolate symbol/account/broker/mode/class/timeframe and feature schema; valid flat candles receive a separate measured-feature schema; completed-position learning uses accumulated net economics rather than individual exit fills; duplicate fills are rejected by the accounting owner; and canonical backtests do not read learned banks. These protections limit several tempting but unsupported defect claims.

## Authority, source identity and proof boundaries

The assignment is `learning/ASSIGNMENT.md`. The direct walk's Part A is user authority; its Part B is Fable interpretation. Later current rulings prevail. In particular, Part A's illustrative historical-success sizing example is not a calibrated multiplier. The parent relayed current user policy during this work: a historical pattern may be evaluated across setups, learned agreement must not originate buy/sell direction, and sizing influence must be explicit/configurable. Trey chose configurable strategy-owned exit variants for later comparison and declined ML-driven intratrade exit selection at that point. Therefore unused learned-exit code is inventory, not an unmet activation requirement.

This report examines working files on `codex/archive-legacy-env`, starting at `61399b21b0f70b26c462f5d3b5158f81d2b1bc2a`. The parent's documentation-only delivery advanced HEAD to `dd34597f3977ec7d073f4d1399bf7b6828af66e7`. Inherited changes in OrderExecutor, StateManager, ConfigLoader and settings are included in the inspected working-file hashes, rather than attributed to the clean committed source. `SOURCE-READS.json` records every reviewed source range and SHA-256; `COVERAGE.md` consolidates those ranges and omissions. Principal source identities are:

| File | SHA-256 |
|---|---|
| `core/UnifiedPatternMemory.js` | `8628483c813d3c12eacea23bda365d2ca32c119b5e0fd986b230706a7d6d717f` |
| `core/FeatureExtractor.js` | `8a547b317527309e7c9fe3eda4428e41b54f9ba8b002bedccd6660f9fd6c2022` |
| `core/EnhancedPatternRecognition.js` | `fdfa10975e8c30124064e9176e9f945e0b08b2f7f3ac367ff474c4f1bef60635` |
| `core/PIDController.js` | `0547d70f57b72b1a6f44ea5562a4d21036c4b31bdd4bb24711e7959ac93213d4` |
| `core/TradingLoop.js` | `b4c0a12592dba50128ea62123936bd22a7b8de7c413b8ae62553fc5465e675f3` |
| `core/StrategyOrchestrator.js` | `dc3b9f9d723ad8db755e46af76e19c408cab1b6b21a767e6dbd5fae5e73b7a97` |
| `core/OrderExecutor.js` — inherited dirty | `20a6206ae7a9cd1da652fb12e232e627413bff045fea1f4a547b8f47f246cdec` |
| `core/StateManager.js` — inherited dirty | `f401ef19dc7637fc3e4338f7b0edf9c65394379f8ff7fc20fbff38f56412febf` |
| `foundation/ConfigLoader.js` — inherited dirty | `adfce7759c6ad0b7a4be7353ff094d340fc933dfd22b8df0d59698545df5499e` |
| `config/settings.json` — inherited dirty | `8c3500dfd3b6eb19b52bc4f1e6dc5278cfe0c6953d54bf3753b1b039fa3b189c` |

“Source” below means a traced mechanism/contract in those inspected files. “L1” means one approved isolated actual-method diagnostic with synthetic configuration, indicator packets and outcomes. There was no production runner execution, replay, historical-bank examination, broker call, paper rehearsal or browser proof. Source absence claims are bounded by the roots and query patterns recorded in `CONSUMER-SEARCH.txt` and the coverage inventory; dynamic external callers cannot be excluded universally.

Required governing documents necessarily exposed earlier technical claims. No earlier technical report, Hermes answer, repair receipt or peer finding was opened before this packet. A late active-source consumer grep incidentally matched seven question strings in `tools/run-audit-revised.js` and `tools/run-audit-revised-part2.js`. I read those matched strings, immediately disclosed them, and did not open the scripts or their answers. Their subjects overlapped scope/close-granularity/dedupe/PID/DPS work already independently traced. Those strings are excluded from evidence. This is disclosed independence with those limits, not a claim of perfect blinding.

## Findings in the actual lifecycle

### L-01 — DTW treats different feature labels as interchangeable sequence positions

**Producer and trigger.** `FeatureExtractor` emits ordered, heterogeneous coordinates such as trend, ATR-derived volatility and relative volume (`core/FeatureExtractor.js:47-79`, `:108-149`). A new query with no exact key can reach `_findDTWMatch` after enough same-scope/schema outcomes exist (`core/UnifiedPatternMemory.js:408-475`, `:571-595`). The matching function min/max-normalizes each vector and permits temporal warping across these coordinate positions (`:71-96`). These positions are different measurements, not successive observations of one measurement.

**Evidence and consequence.** In L1, actual extraction produced A `[0.2,0.85,0.2,0.2,0.5,0.5,0.5,0.5,0.5]` and B `[0.2,0.85,0.85,0.2,0.19999999999999996,0.5,0.5,0.5,0.5]` under the same schema. After ten synthetic winning A outcomes, B received `source:dtw_success`, `similarity:1`, `confidence:1`. B's volatility and volume coordinates differ materially from A's. Thus a perfect match in this metric does not mean coordinate-preserving resemblance. The neutral learning pattern, shadow strategy record and optional TRAI confidence reader can present that borrowed score (`core/EnhancedPatternRecognition.js:175-218`; `core/StrategyOrchestrator.js:453-517`; `core/TRAIDecisionModule.js:497-512`).

**Counterevidence and limit.** Different account, timeframe and schema returned no match; NaN features were rejected. Current learned score does not originate direction or alter main-path size. The diagnostic fed schema-valid synthetic indicators into the real extractor; it did not generate those simultaneous RSI/BB/ATR values with IndicatorEngine from the provided candles. It proves the matching/input contract permits the result, not its market frequency, current-bank prevalence or an actual trade consequence. DTW is appropriate to investigate for actual sequences, but that does not establish it is appropriate across these labeled scalar features. The original DTW paper material describes alignment of time-series positions; the comparison to OGZ's feature vector is this report's inference. [Ratanamahatana and Keogh, author-hosted paper](https://www.cs.ucr.edu/~eamonn/DTW_myths.pdf)

**Cause-level proposal and acceptance.** First define whether the desired object is a labeled state vector or a time sequence. A repair should preserve label correspondence for state vectors, or explicitly construct/version a sequence representation before using sequence warping. Do not select a new profitable distance/threshold here. Acceptance should include actual-producer histories, coordinate swaps and duplicated coordinates, constant/all-flat vectors, eight-versus-nine schema boundaries, quantization boundaries, and negative scope controls. Publish similarity separately from outcome rate and show that main decision authority stays unchanged unless separately authorized. No replacement was implemented.

### L-02 — The cap comparator demotes the highest-priority status

**Producer and trigger.** New observation/outcome records can enforce `maxPatterns` immediately, and the persistence timer also prunes (`core/UnifiedPatternMemory.js:306`, `:389`, `:601-650`). The sort assigns promoted rank 0, then uses `statusOrder[status] || 2` (`:630-631`), replacing valid zero with 2. Neutral rank 1 consequently sorts before promoted.

**Evidence and consequence.** L1 created one promoted record with ten wins and one neutral record with five wins/five losses. Reducing the synthetic cap to one and invoking the actual prune kept the neutral record and removed the promoted record. At a binding real cap, retention can discard a record that the source comment explicitly intends to keep first. This can erase historical evidence regardless of whether its current score affects orders.

**Counterevidence and limit.** The live setting inspected is 10,000, not the diagnostic's cap one. No private bank count was read, so no current eviction or lost production pattern is claimed. Recency is a secondary comparator; this defect is the falsy-zero conversion, not a policy judgment that promoted evidence is always profitable.

**Cause-level proposal and acceptance.** Preserve a known rank of zero; apply a fallback only to absent/unrecognized status. Verify all four statuses, unknown status, equal-rank recency, both new-record callers and timer pruning at the configured cap. Keep retention policy/value selection separate from this comparator correction. No source change was made.

### L-03 — Outcome acceptance and learning health do not establish durable custody

**Producer and trigger.** The accounting owner produces a completed-position record; OrderExecutor records it after successful close handling (`core/OrderExecutor.js:2094-2161`, `:5082`, `:5714`). UPM mutates memory and returns true without persisting the outcome (`core/UnifiedPatternMemory.js:319-390`). Normal saving is on a 300,000 ms timer; that callback ignores `pruneAndSave`'s result (`:254-261`). `save` catches filesystem errors and returns `{success:false}` (`:667-678`). `healthCheck` bases healthy on nonzero pattern/outcome counts, without last durable outcome or failed-save status (`:1045-1055`).

**Consequence and proof.** Source supports a window in which the accounting result exists and the bank acknowledges the label only in memory. Abrupt termination before a successful save can lose that learning increment; a disk-write failure can extend the window while in-memory health remains positive. This is especially relevant to the reported disk emergency, but no actual lost record or write failure was observed and no crash/fault diagnostic was run. A targeted search did not establish a durable learning outbox/reconciliation consumer.

**Counterevidence.** Snapshot replacement uses temporary-file/rename; valid prior-envelope backup is maintained. Scope change saves before switching. Orderly shutdown calls pattern cleanup, and the runner explicitly records unsuccessful cleanup (`core/UnifiedPatternMemory.js:689-798`, `:840-887`, `:1237-1250`; `run-empire-v2.js:3852-3867`, `:3934`). Therefore “never persists” and “all failures are ignored” would be false. Atomic rename also does not, by itself, prove power-loss durability; the writer has no inspected fsync sequence.

**Cause-level proposal and acceptance.** Make completed-position event ownership and durable learning acknowledgment explicit: use the accounting event identity for idempotent handoff/reconciliation, and expose pending versus durable versus failed custody. Decide the permitted learning-degraded trading policy explicitly; do not invent a new risk decision or internal throw. An authorized isolated acceptance experiment should interrupt at each handoff boundary, inject write/rename failures, restart from synthetic snapshots, and show each completed event is learned once after recovery. It must preserve accounting/exits and report degraded learning. This proposal does not authorize any runtime repair or bank rewrite.

### L-04 — Flat outcomes change the score but disappear from the displayed trade denominator

**Producer and trigger.** Canonical net economics can be exactly zero. UPM increments wins only for positive PnL and losses only for negative PnL, then defines `totalTrades`, `winRate` and `avgPnL` using wins+losses. It retains every outcome with `isWin = pnl > 0`; the decay score divides wins by all retained outcomes (`core/UnifiedPatternMemory.js:347-382`, `:506-564`, `:997-1018`).

**Evidence and consequence.** Ten synthetic +1% completed outcomes plus ten zero outcomes gave `totalOutcomes:20`, displayed `totalTrades:10`, `winRate:1`, `avgPnL:1`, but learned score 0.5 and neutral status. A customer or downstream reader can see “100% win rate” next to a 50% score without the denominator explanation. Qualification also counts nonflat outcomes, rather than all completed outcomes.

**Counterevidence and limit.** This does not prove zero should be defined as a loss; a nonflat conditional win rate can be meaningful if labeled. The current source consistently makes flat outcomes nonwins for the score. L1's score was captured before the fixture's later configuration change; its late `rawStats.policy` fields must not be used as paper-bank initialization evidence. No real flat-trade incidence was measured.

**Cause-level proposal and acceptance.** Define and expose completed, winning, losing, flat and retained-window counts separately, together with the denominator for every rate/average. Preserve raw event economics. Acceptance should reconcile all-flat, mixed-flat, fee-neutral, positive and negative outcomes across lookup, status, ledger and dashboard without silently choosing a new trading threshold or flat-outcome policy.

### L-05 — Observation counts and “maturity” can measure detector multiplicity instead of independent evidence

**Producer and trigger.** TradingLoop attaches the same feature record to every named candle detection, appends a memory-pattern record, and calls `recordObservation` for each (`core/TradingLoop.js:2014-2056`). Identity is the same scoped feature key. UPM increments `timesSeen` on every call and uses wall clock (`core/UnifiedPatternMemory.js:287-305`). Maturity prefers `timesSeen`, with count cutoffs 1 and 5 and wall-time aging (`core/PatternMaturity.js:1-95`).

**Consequence and proof.** Multiple qualifying detections on one decision can increment one pattern several times, and those increments feed labels such as Forming/Confirmed/Mature even without new completed outcomes. This is a source-traced counting issue, not the L1 direct-API duplicate-outcome test. Replay speed/wall time can also differ from market-event age. No observed dashboard sequence or market-frequency claim is made.

**Counterevidence.** Completed-position outcome recording chooses one feature record, so detector multiplicity is not proof of duplicate completed labels. Maturity may intentionally be a visual observation label; that requires an explicit definition rather than implying statistical support. Completed outcome counts and wins/losses exist separately.

**Cause-level proposal and acceptance.** Choose an observation identity at the decision/candle/scope level and retain named detector occurrences separately. If multiplicity is intentional, label it as detector occurrences. Use the intended event clock for freshness and show completed support separately. Acceptance should feed one candle with several detector names, repeated delivery of that candle, a new candle, and zero completed trades; the public counts and labels must state exactly what changed.

### L-06 — Feature identity does not include all upstream measurement and label-policy provenance

**Producer and trigger.** Feature schema includes labels and extractor normalization but not indicator periods/formulas (`core/FeatureExtractor.js:61-79`, `:188-196`). IndicatorEngine can rebuild its retained history after settings change (`core/indicators/IndicatorEngine.js:194-205`). Outcome labels also depend on selected strategy/exit/fee policy, while the shared lookup key is scope+feature schema+rounded features. Direction and strategy are outcome metadata, not lookup dimensions (`core/UnifiedPatternMemory.js:363-379`, `:925-969`).

**Consequence and proof.** A changed upstream indicator recipe can produce a differently defined measurement under the same schema. A historical rate can also aggregate different trading policies/setups. Source establishes the missing provenance/compatibility boundary, not a currently contaminated bank. Holding the current normalized labels equal is not proof that the underlying measurement recipe or conditional target is unchanged.

**Counterevidence and policy limit.** Existing mode/class/account/broker/symbol/timeframe/schema separation works and normalization changes do change schema. Trey's cross-setup evaluation policy means strategy/direction pooling is not automatically a defect or a reason to split every bank. The required distinction is “historical outcomes for this population” versus “probability this candidate under this policy wins.” The stored direction field does not make learned agreement a directional signal.

**Cause-level proposal and acceptance.** Carry a documented measurement-recipe identity and label/policy provenance, then define which changes require separation, migration, filtering, or an explicit cross-setup comparison. Preserve provenance even when pooling is intentional. Acceptance should change an upstream period while holding extractor settings fixed, change exit/fee policy, and compare a historical pattern across two setups; show which populations are included and why, without silently purging banks or inventing direction.

### L-07 — Version-2 snapshot acceptance validates the envelope, not learned records

**Producer and trigger.** `_readSnapshotDataOrThrow` accepts JSON with `version===2` and a nonarray object `patterns`, then assigns the contents directly (`core/UnifiedPatternMemory.js:809-823`). The same reader decides whether a primary is acceptable to back up (`:711-723`). It does not validate each record's finite features, scope/schema/key consistency, counters, outcomes or units.

**Consequence and proof.** A syntactically valid but structurally incompatible or damaged version-2 record can enter the active bank instead of triggering the invalid-primary/backup recovery path. Subsequent methods assume row fields and numeric counters. This is source-only restore acceptance evidence. No private bank was inspected, no malformed-bank test was run, and no present corruption is claimed.

**Counterevidence.** Invalid JSON, incompatible envelope version and missing banks have explicit distinct behavior; a backup can recover a bad primary. Write-time canonical inputs have validation. The alternate `PatternMemoryBank` has its own stricter record machinery, but it is not the live singleton and does not protect UPM.

**Cause-level proposal and acceptance.** Validate the persisted record contract and provenance before committing a restored snapshot; make migration/rejection/recovery visible and preserve the original evidence. Acceptance should cover bad primary/good backup, good primary/bad backup, both missing, invalid row with valid envelope, valid legacy schema with explicit migration, and persistence-disabled restore. Do not implement a blanket fallback that converts missing trading evidence into neutral success.

### L-08 — Several reporting consumers read obsolete fields or erase the score's meaning

**Producer and trigger.** UPM's public contract is `getStats` and a cloned `patterns` object; it has no `patternCount` or `memory` property (`core/UnifiedPatternMemory.js:268-272`, `:1026-1042`). Pattern broadcast nevertheless reads those legacy fields (`run-empire-v2.js:3439-3447`). EPR emits `confidenceMeaning:outcome_history_score` and `directionAuthority:none`, but the runner's mapped pattern payload drops those fields (`core/EnhancedPatternRecognition.js:175-218`; `run-empire-v2.js:3452-3480`). The card labels the numeric result “Confidence” (`public/js/panels/pattern-card.js:620-644`, `:1006`). Backtest summary requests legacy `totalWins`, `totalLosses`, `candidates`; EPR stats provide UPM totals instead (`core/BacktestRunner.js:617`; `core/EnhancedPatternRecognition.js:468-480`). Telemetry ranking asks `occurrences`, while UPM records `timesSeen` (`scripts/telemetry-report.js:162-197`).

**Consequence and proof.** Source predicts unavailable/null broadcast counts, false zero legacy summary fields, and ambiguity between resemblance, detector heuristic and historical outcome rate. A scored record can look more informative than its transmitted evidence. These are source-contract findings, not a claim that the public browser currently displayed a specific wrong value.

**Counterevidence.** PipelineSnapshot calls the current EPR stats API, and broadcast scope checks reject invalid/mismatched scope. The decision ledger preserves explicit shadow learning. No global claim that all telemetry is broken is warranted.

**Cause-level proposal and acceptance.** Define one current read model for scoped pattern counts and evidence meaning. Carry score type, sample denominator, lookup source, similarity, feature/bank provenance, freshness and applied/not-applied status to the relevant surfaces. Test an isolated synthetic store through the actual DTO/renderer boundary and then, separately authorized, verify natural WebSocket/browser delivery. An observation catalog should distinguish those proof levels. No instrumentation/UI change was made here.

### L-09 — Harvested pack dimensions do not match the runtime query contract

**Producer and trigger.** The harvester emits dimensions including `strategy`, `confidenceTier` and `exitType` (`tools/harvest-pattern-pack.js:218-242`). The runtime extractor supplies none of those names, using `confTier` and other fields instead; its matcher requires equality for every stored dimension (`core/TRAIPatternIntegration.js:148-212`). If a generated research pack is manually installed into the configured runtime location, those dimensions prevent its intended matching. Day/session/hold bucket conventions also disagree, and runtime tier thresholds 90/75/60 are incompatible with the inspected normalized signal confidence.

**Consequence and proof.** A pack can load while contributing no intended matches. An anti-pattern-only pack also returns early when the positive-pattern array is empty (`core/TRAIPatternIntegration.js:82`). A naive repair that adds the eventual exit type/hold bucket to an entry query would use information unavailable at decision time. Source establishes producer/consumer incompatibility; no private deployed pack was read or installed.

**Counterevidence.** The harvester writes a research artifact and companion provenance receipt, not an automatic live-bank promotion. Current main-path TRAI is an async/passive observer and canonical backtests do not read these learned packs. This is a blocked optional integration contract, not proof of a current order changed by a stale pack.

**Cause-level proposal and acceptance.** Define a versioned entry-time feature contract and separate post-outcome grouping/report dimensions. Validate dimensions, units, time-zone/calendar convention, scope and provenance at pack-load time. Acceptance should round-trip one real harvester output through the runtime matcher, include negative scope/schema and anti-only cases, and prove that only information available at the decision timestamp is queried. Research grouping across multiple report/config variants also needs event-dependence accounting before treating `trades` as independent support.

### L-10 — PID and optional sizing interfaces do not establish active adaptive control

**Producer and consumer map.** `PIDController.onTradeClose` accepts events, computes position/regime/trail outputs and exposes getters (`core/PIDController.js:193-315`). No external constructor, event caller or getter consumer was found in the bounded active-source search. Runner sets DynamicPositionSizer to null, and OrderExecutor performs sizing inline (`run-empire-v2.js:1077`; `core/OrderExecutor.js:3263-3365`). ConfigLoader does expose the `pid` settings through its runtime settings spread; the absence is not a missing config projection. A DTO's optional `pidPositionMultiplier` is not evidence of an actual producer.

**Dormant contract risks, not active losses.** PID's equity slope is cumulative net dollars per trade index, compared with configured target 0.005; there is no equity normalization or elapsed-time term (`core/PIDController.js:266-285`). Regime buckets read `strategyName` while the canonical completed record uses `strategy`; missing net PnL becomes zero. The trail lane requires a specific exit-reason string and MFE fields not established on the canonical completed record. State has no inspected persistence, scope or event-ID dedupe. Integral/output clamps and rate limits do exist, but do not establish controller stability or actuator feedback.

**Consequence, limits and policy.** Saying “PID is enabled and self-tunes live position size” would be unsupported even with `pid.enabled:true`. The direct walk's keep/wire intent warrants an explicit status/remaining-design record, not plugging these outputs into risk without specifying units and authority. Trey's learned-exit clarification means the trail/PBE exit mechanisms remain optional inventory.

**Cause-level proposal and acceptance.** Before authorized wiring, define the controlled quantity, units, event clock, outcome schema, bounded actuator and ownership relative to risk/strategy settings; specify persistence/reset and cross-scope behavior. A future isolated shadow harness should show exact input events, duplicate rejection, missing-data handling, output limits/rate limits, warmup, saturation and recovery without modifying orders. Gains/targets remain provisional. PID literature explains why saturation and sampling interval are part of the controller definition; it does not validate these gains or turn trading returns into a known plant. [Åström and Murray, PID chapter](https://www.cds.caltech.edu/~murray/books/AM05/pdf/fbs-pid_22Jun14.pdf)

### L-11 — Actual candle-direction strings cannot earn the configured reversal trend bonus

**Producer and trigger.** IndicatorEngine's SuperTrend updater emits `up` or `down` (`core/indicators/IndicatorEngine.js:887-906`), the DTO exposes it at `:457`, and TradingLoop passes it as `indicators.trend` to the detector (`core/TradingLoop.js:1991`, `:2005-2009`). Hammer/engulfing bonuses recognize only `downtrend`/`bearish`; shooting-star/bearish-engulfing bonuses recognize only `uptrend`/`bullish` (`core/CandlePatternDetector.js:148`, `:170`, `:209`, `:230`).

**Consequence and proof.** On that actual caller, the configured trend bonus is zero even when the intended opposite trend is present. Both relevant bonuses are 0.15 (`config/internals.json:2767`, `:2779`), and the current candle-pattern inclusion threshold is 0.7 (`config/settings.json:6`; `core/TradingLoop.js:2011-2013`). Conditional arithmetic: a valid engulfing with body ratio 1.5 has base 0.5 + ratio 0.15 = 0.65 and is filtered; recognizing the intended reversal trend would yield 0.80 before the 0.92 cap. This is source arithmetic under that geometry, not an executed diagnostic or an observed missed trade.

**Counterevidence and limit.** The detector still recognizes candle geometry, may exceed threshold through other terms, and other callers could supply recognized aliases. The active learned neutral pattern still does not become directional. This mismatch concerns named candle heuristics; it does not show all pattern recognition is inactive.

**Cause-level proposal and acceptance.** Establish one direction vocabulary at the indicator/detector boundary, preserving neutral/unavailable distinctly. An authorized focused test should pass the real DTO representation through the real gather/detector path for bullish and bearish reversal cases, prove both bonus branches, and verify the existing filtering boundary. Do not change the threshold or bonus magnitude as part of vocabulary repair.

## Other results and falsified suspicions

The direct duplicate API accepted the same synthetic completed ID twice. That establishes no UPM event-level dedupe, which matters for a future retry/outbox design. It does **not** establish a current duplicate producer: StateManager rejects duplicate fill IDs and only emits canonical completed economics after the position closes; OrderExecutor's canonical learning calls are guarded on that complete record. The report therefore does not list “production double learning” as a confirmed defect.

The feature producer supplies `superTrendDirection`, not numeric SuperTrend price. ConfigLoader's runtime spread includes PID. The decision ledger's extra filtered-strategy data does not establish that a forbidden role is parsed through the validated strategy-item enum. These hypotheses were checked and not promoted into findings.

`PerformanceAnalyzer` is a different statistics subsystem: current callers send each exit's gross price-return percentage, including partial exits, without `analysisData.patternEvaluation` (`core/OrderExecutor.js:4696`, `:4728-4751`, `:5088`, `:5317`, `:5347-5366`, `:5813`; `core/PerformanceAnalyzer.js:177-199`, `:242-253`). Its per-pattern branch therefore is not current UPM learning. It stores in-memory histories and uses heuristic edge/quality scores; its “significance” expression is not a demonstrated hypothesis-test p-value (`:755-840`). Explicit save/load helpers preserve a summary/edge state, not the complete training history (`:1018-1075`); no main caller of those helpers was found. Legacy `getWinRate?.()` call sites have no implementation in this class, so they cannot be cited as a verified live percentage. No actual analyzer file or dashboard was opened/run.

The optional `PatternBasedExitModel` is constructed and receives start/stop tracking, but no evaluateExit caller was found. Its dormant contracts include `long/short` tracking versus `buy/sell` comparisons, historical percent-versus-fraction assumptions, and a single active-position slot. These are reasons to review it if separately selected, not reasons to activate it now. `DynamicPositionSizer`'s optional learned lookup lacks featureSchema; alternate PatternMemoryBank/PatternQualityScoring/TradeIntelligence interfaces do not match the live singleton. `ARCHITECTURE.md` identifies these as optional/alternate/orphan instead of treating their comments as real consumers.

TRAI's conversation “learning” stores retrieved/generated text, using keyword/recency retrieval and importance rules. The inspected Python scripts load pretrained models and generate text; no parameter-training path was established. Storing a model's response is not empirical evidence that a market pattern works. Data ingestion can create category files, and current `trai_core` can write selected memory; no real conversation files, model binaries, embeddings, learned banks or private training data were opened.

## Diagnostic L1 and its capture correction

Only this approved command executed production methods, inside the required launcher:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-12-wave/learning/fixtures/pattern-contract-probe.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-12-wave/learning/fixtures/pattern-contract-probe.cjs
```

Parent authorization preceded execution and the parent serialized the launcher slot. Source snapshot selection was measured by the parent as 854 files / 17,241,065 bytes before fixture/runtime allocations. The fixture used synthetic ConfigLoader, isolated `/tmp` paths, disabled persistence and a fixed clock; dependencies were mounted read-only, network/host runtime/credentials/home/private state were excluded. Exit was 0; tool chunk `619703` reported 0.534088649 seconds. This duration is command wall time, not a measured peak memory figure. No failing attempt or rerun occurred.

Synthetic configuration and exact inputs are preserved in `fixtures/pattern-contract-probe.cjs`. The fixture intentionally changed the shared synthetic mode to backtest late. Consequently late `flatOutcomes.rawStats` and `duplicate.rawStats` mode/policy fields describe that later mode. Their score objects were captured beforehand. These late labels are not evidence of how the earlier banks initialized.

**Capture integrity correction:** the first manually retained transcript, `L1-attempt-1.txt`, added `signatureQuantizationSteps` to the printed feature definition, although the original tool result did not contain that field there. This was found during source/hash consistency review before freeze. The parent checked the original public tool result at 12:02:23 UTC and confirmed the vectors and similarity result. The first transcript remains unchanged as evidence of the capture mistake. The extracted original tool-result object in `L1-original-tool-result.json`, plus `L1-capture-comparison.json`, is the authority for runtime output. I read both completely before freeze. The field-by-field comparison found exactly one added field in the parsed result: `matching.featureDefinition.normalization.signatureQuantizationSteps:10`; no other parsed-result difference was found. The reported schema `b60af8e95731b0526f2765859da4c3f7da01edf15aef1342e33b9c2c9d33ff1f` hashes the actual definition without the extra field. No runtime source was changed and no rerun was used to conceal the capture error. The configuration-mode caveat is separate and still applies to the original output.

| L1 question/control | Actual result | Supported conclusion |
|---|---|---|
| Two same-schema different labeled vectors | Fuzzy similarity 1, historical confidence 1 after ten A wins | Matching can lose label correspondence at the actual method boundary. |
| Different account/timeframe/schema | Null lookup | Those tested boundaries reject transfer. |
| NaN feature | Recording false | This malformed input is rejected. |
| Ten wins + ten flats | 20 outcomes; 10 nonflat trades; raw win rate 1; score 0.5 | Rate denominators differ. |
| Duplicate completed ID directly submitted twice | Both calls true; two outcomes | API is non-idempotent; production duplication remains unproved. |
| Promoted plus neutral with cap one | Neutral kept | Falsy-zero retention comparator defect. |
| Backtest bank receives current synthetic outcome | Recording true, learned lookup null | Current-run collection and decision-read separation work in this fixture. |

No synthetic input proves market prevalence, calibration, restored-bank validity, filesystem-failure recovery, full-position caller execution, runtime delivery or PnL effect.

## What primary research supports for a later evaluation

A useful evaluation must first state the target: resemblance, historical nonflat win fraction, expected net return, probability of a candidate's win, or a risk/size recommendation are different quantities. The current field named confidence is not demonstrated as a calibrated probability. Guo et al. define calibration in terms of predictive confidence matching correctness frequency. Their neural-network results do not establish that this heuristic historical rate is calibrated. [Guo et al., PMLR 2017](https://proceedings.mlr.press/v70/guo17a.html)

Reliability plots could compare declared probability bins with realized frequency only after the target and sample population are defined. Brier/log loss also reflect discrimination/uncertainty; a lower aggregate score alone does not isolate better calibration. Any experiment must disclose that distinction and keep a held-out evaluation population. [scikit-learn probability calibration documentation](https://scikit-learn.org/stable/modules/calibration.html)

Ten rows are not automatically ten independent pieces of evidence. Multiple exits from one position, repeated strategy/config runs over the same market event, and overlapping label horizons can be dependent. NIST gives Wilson/exact binomial interval methods for a binomial population; using those mechanically on correlated sweep rows would require assumptions not established here. This report does not choose a prior, interval threshold, promotion count or profitable boost. [NIST, confidence limits for a binomial proportion](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm)

Chronological evaluation should prevent training on future observations and testing on earlier ones. TimeSeriesSplit documents temporal splits and an optional gap, with equally spaced samples required for comparable time coverage. A gap is a tool, not proof that position labels, overlapping features and repeated configuration trials are independent. For OGZ, group identity and event/label availability times must be explicitly audited; this grouping proposal is an inference from the code's event structure. [scikit-learn TimeSeriesSplit](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html)

For online evaluation, predict/test before incorporating that event's outcome. The concept-drift survey discusses this prequential order and window/fading approaches. The current weighted win fraction is a recency-weighting mechanism, not a demonstrated drift detector; simply aging all labels together cancels the common factor. A separate stale-evidence policy and evidence of changing conditional outcomes would be needed before claiming adaptation to drift. [Gama et al., author-hosted accepted survey](https://mpechen.win.tue.nl/publications/pubs/Gama_ACMCS_AdaptationCD_accepted.pdf)

Selecting the best pattern/configuration after many backtests creates selection risk. The backtest-overfitting paper explains the multiple-testing problem; it does not validate this harvester or mandate its proposed method for OGZ. Preserve all attempted configurations, selection rules and failed candidates, then evaluate the frozen selection on untouched chronological data. Counting the same historical event across variants as fresh support would misstate that evidence. [Bailey et al., author-hosted paper](https://www.davidhbailey.com/dhbpapers/backtest-prob.pdf)

A future experiment should therefore first reconcile event identity and durable labels, version the input/target contract, and keep direction/risk authority explicit. It can then freeze a proposal, record all trials, and measure chronological out-of-sample behavior and uncertainty at independent-event granularity. Canonical backtests remain harvest-only under Trey policy. Any experiment that uses a previously learned bank to influence decisions needs a separately authorized research lane, not a hidden change to that rule. None of these proposals installs a new algorithm, tuning value or risk policy.

## Handoff and remaining limits

`ARCHITECTURE.md` maps the lifecycle, alternate implementations and actual consumers. `COVERAGE.md` identifies exact ranges and unexamined bodies. `OBSERVABILITY-VALUES-HANDOFF.md` gives the parent concrete catalog/register updates without editing shared records. `MANIFEST.md` records source/date/why kept and the independent freeze artifacts. Source hashes identify reviewed bytes; they do not identify PM2-loaded code.

No implementation, settings, private evidence, Git state or runtime was mutated by this researcher. Only assigned research files and the approved synthetic fixture/receipt were created. No claim of Mercury review, fresh RAG, paper acceptance, customer-visible proof or profitable calibration is made. The parent owns comparison, shared documentation, review and atomic commit/push delivery. This initial packet must be frozen before any historical/peer comparison is read.
