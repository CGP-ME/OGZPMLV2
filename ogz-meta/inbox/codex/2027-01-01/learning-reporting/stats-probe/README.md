This is the bounded original Stop 3 L08 reporting-contract probe, dated 2027-01-01. Full prior alignment remained accepted; the current disposition, history-consumption STOP3-HANDOFF and agreed-repair section were refreshed before execution. The work changes only evidence in this directory. No production source, configuration, trading policy, host state, provider, runtime or Git operation was changed or invoked by this lane.

The proposed customer labels are supported: **retained patterns in the active bank**, **cumulative accepted observations in that bank**, and **cumulative recorded outcomes in that bank**. These are different populations. Neither a positive count nor a zero count establishes storage health, successful learning, profitability, future win probability or durable completion of the current write. Active-bank totals include every retained/stored scope in that bank, rather than only the currently displayed symbol/account/timeframe.

| Public field | Actual owner meaning |
| --- | --- |
| `total` | Number of currently retained pattern records. Repeated observations do not necessarily add a record. |
| `learning`, `neutral`, `promoted`, `quarantined` | Current retained records in those statuses. These are not the internal cumulative promotion/quarantine transition counters. |
| `unclassifiedFeatures`, `featureSchemas` | Current retained records without a feature schema, and distinct nonempty schemas among retained records. |
| `totalObservations` | The bank's cumulative accepted `recordObservation` calls. Incremented after capacity handling only when the record remains retained. Repeated observations of the same record count again. |
| `totalOutcomes` | The bank's cumulative accepted `recordOutcome` calls. Includes completed-position and legacy outcome inputs and flat outcomes; not a count of retained outcome rows or independently deduplicated trades. |
| `exactMatches`, `dtwMatches` | Persisted bank query counters for successful `getConfidence` lookup branches, including insufficient-sample matches. Repeated reads count again; compatibility `getPatternStats`/`findSimilarPatterns` reads do not increment them. |
| `decisionReadsEnabled`, `policy` | Whether learned decision reads are enabled for this owner; `learned_decisions` or `backtest_harvest_only`. These do not establish global learning/trading enablement or bank health. |
| EPR `evaluations` | Calls to this checker instance's `evaluatePattern`, incremented before delegation. Not a count of distinct candles, trades or accepted signals. |
| EPR `highConfidenceSignals`, `signalRatio` | Checker-local counters/ratio. The ordinary route increments at its configured score threshold. The optional fast route increments on qualifying exact history even when its returned confidence is zero. This is not signal success or win probability. |
| EPR `tradeResults` | Successful record calls through this checker instance's `recordTradeResult`/`recordPatternResult`. A compatibility observation-only call also increments it. “Records Accepted By This Checker” is the accurate general label. |

Authoritative source: `core/UnifiedPatternMemory.js:205-265,287-312,323-398,416-484,611-656,706-718,760-824,850-895,1059-1075,1103-1154`; `core/EnhancedPatternRecognition.js:146-160,303-329,357-438,447-475`. UPM stores live/paper banks by mode and asset class; backtest banks use a ticker bucket and do not load existing banks for learned decisions. Saved bank counters reload from `data.stats`; missing saved counters default to zero rather than being reconstructed from retained records. Therefore “cumulative” describes the active bank's recorded counters, not an independently reconstructed lifetime history for migrated or externally edited files.

The main fixture ran actual production UPM/EPR with the existing canonical synthetic test configuration. Only the age-prune contrast controlled `Date.now`; no trading controls changed. Ordinary explicit save and fresh-process reload used actual production persistence within the disposable namespace.

| Executed case | Observed result |
| --- | --- |
| Empty bank | Retained records, observations, outcomes and checker counters all zero. Owner `patternCount` and `memory` fields are absent. |
| Populated, two symbols/two timeframes/two feature schemas plus unclassified record | 5 retained records; statuses learning 2 / neutral 1 / promoted 1 / quarantined 1; 5 accepted observations; 124 accepted outcomes; 121 retained outcome rows; checker record counter 103. One flat outcome counted as an outcome without a win or loss. |
| Rejected recording inputs | No count change. |
| Query contrasts | Exact successful and insufficient-data reads produced 2 exact matches; a DTW match produced 1 DTW match. Compatibility reads left both counters unchanged. |
| Ordinary learned analysis | `confidenceMeaning: historical_outcome_score`, `directionAuthority: none`, neutral direction, with the historical score. The current exact token supersedes older archival wording. |
| Optional fast-path contrast | Returned confidence 0 while its local high-confidence counter increased. This is an explicit optional API invocation; this lane did not establish that the current runner selects it. |
| Compatibility observation-only record | Observations increased without outcomes increasing; checker record counter increased. |
| Fresh-process reload after explicit save | Bank totals 5 records / 8 observations / 124 outcomes / 4 exact / 1 DTW survived. Checker evaluations, high-confidence, record count and ratio reset to zero. |
| Same checker switched to another asset bank | New active bank counters were zero; existing checker counters remained 3 evaluations / 2 high-confidence / 104 accepted records. Switching back restored the prior bank counters. |
| Configured age pruning and fresh reload | All retained records/status counts became zero. Cumulative observations 8 and outcomes 124 remained and survived another save/reload. |
| PipelineSnapshot `_getPatternStats` | Actual method returned the entire current EPR statistics DTO unchanged. |

Exact outputs and loaded dependency hashes are in `STATS-RESULT.json`; command and complete stdout/stderr are in `stats-attempt-2.*`. The first attempt and its fixture are retained in `stats-attempt-1.*` / `fixtures/stats-attempt-1.cjs`. Its failure was a probe assumption that the canonical paper profile selected crypto. The actual profile selected stocks. The corrected fixture derives synthetic scopes from the configured bank. This was not a production failure.

The existing BacktestRunner summary error was independently reproduced by executing the **entire pinned `loadHistoricalDataAndBacktest` method**, including actual input admission, native close boundary, summary and saved report. Two synthetic native bars completed in both the empty and populated cases. Actual UPM/EPR held one pattern with 10 wins and 2 losses / 12 outcomes; the baseline console printed zero wins, zero losses, 0.0% win rate and zero candidates because those fields were absent from the DTO. The saved `report.patternMemory` remained correct. This is a current isolated reporting reproduction, not an observed customer incident or full trading replay.

After the coordinator's reporting-only correction, the same cases printed stored patterns 0/1, accepted observations 0/1, recorded outcomes 0/12, promoted patterns 0/1 and checker records 0/12. The owner-contract label clarification was incorporated: `tradeResults` is “Records Accepted By This Checker,” not necessarily outcome records. Baseline source SHA256: `9a9fa736d9204f2e088bdd17ac29f502d9548f7e9066ec59e487c17cc6018df1`. Corrected source SHA256: `00db8483ef5e740cefd7cacbb6cec4cd7570308c1bbc840c064d6db65ed52e7b`. Both source copies are retained beneath `fixtures/`.

`BACKTEST-COMPARISON.json` compares the complete saved report objects from `BACKTEST-BASELINE-FULL.json` and `BACKTEST-AFTER-FULL.json`. Exclusions are exactly `report.timestamp` and `report.summary.duration`; no path exclusions were needed. The only observed differences were timestamps. All remaining report JSON, account/economic values, financial metrics, pattern DTO, configuration receipt, admissions, coverage, failure arrays and zero-trade recorder output were equal. Both method receipts completed successfully with two accepted/processed bars, two decision callbacks, two native-open callbacks and one reconciliation callback. The replay callback behavior and input populations were unchanged; fixture updates added full-report capture, pinned source selection and assertions for the corrected text.

Backtest probe seams are explicit: zero-position StateManager; synthetic context ingestion and no-order decision/open callbacks; inert ledger flush; redirected disposable report directory; a synthetic caller runtime descriptor over the canonical test configuration. UPM/EPR, the complete BacktestRunner method, ReplayClosedCandleBoundary, BacktestRecorder, TraceSpine and AtomicWrite executed from production source. The probe does not establish real fills, a full configured launch, broker connectivity, financial performance or customer visibility. Zero actual recorder trades remained zero in both versions.

Reproduction commands (all commands use the mandatory launcher):

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/stats.cjs -- node ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/stats.cjs

python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/backtest-summary.cjs --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/BacktestRunner.baseline.cjs -- node ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/backtest-summary.cjs baseline

python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/backtest-summary.cjs --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/BacktestRunner.after.cjs -- node ogz-meta/inbox/codex/2027-01-01/learning-reporting/stats-probe/fixtures/backtest-summary.cjs after
```

Executed command receipts preserve the exact fixture hashes for each run. The retained full-report baseline used `fixtures/backtest-summary-baseline-full.cjs` bytes, then the final fixture changed only the after source hash and tightened one after-label assertion. Initial baseline evidence is preserved separately in `BACKTEST-SUMMARY-RESULT.json` and `backtest-summary-attempt-1.*`.

Scope limits: current runner/active browser projection verification belongs to the coordinator and sibling lane, not this producer probe. The prior L08 history guided the bounded check but was not treated as current runtime proof. This lane did not read real banks, change persistence, exercise corrupt-bank recovery, measure durability, calibrate scores, or inspect profitability. The already-known auxiliary `scripts/telemetry-report.js:185-191` still reads `occurrences`, whereas this owner stores `timesSeen`; this is retained as a source-only same-contract observation, not an executed runtime finding or expanded repair assignment. Runtime activation/delivery of the reporting correction is pending outside this lane.
