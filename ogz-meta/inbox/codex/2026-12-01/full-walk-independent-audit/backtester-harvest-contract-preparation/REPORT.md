# Current result-to-harvest contract

**A reachable failed-run admission defect is established by current source.** Matrix excludes failed workers from its measured results, then supplies tags from *all* workers to a harvester that accepts their saved trade arrays without checking completion or the Matrix result. The smallest coherent next repair is to hand the existing harvester the exact accepted worker set. No implementation or execution was performed.

The feature/reader contract is a separate unresolved boundary. Current harvested packs contain outcome-derived dimensions and cannot match the current TRAI extractor. Correcting harvest eligibility must not implicitly enable that reader or change pattern policy.

## Actual callers and eligibility

The bounded tracked-code search covers 300 current code files and is saved in `CALLER-SEARCH.json`. It finds Matrix's auto-harvest call, the standalone harvester CLI, Strategy Lab's independent report-building CLI, and the TRAI pack reader. It does not establish unknown external callers. No previous harvest/learning report or peer conclusion was read.

1. [Matrix worker completion](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:692) reads the tagged native report, retains its evidence, and marks a nonzero/signal exit or missing required report as an error. [tryReadReport](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:803) applies native dataset admission, configuration and coverage checks, requires `summary.executionComplete`, and builds `dimensionAgg` from the report's close rows. [isCleanParsedResult](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:120) requires non-null net P&L and no error, processing-error count or nonzero defined child exit. This is the existing eligibility contract; it is not a Strategy Lab full-integrity verdict.
2. [runMatrix](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:960) selects `parsed` with that predicate. Its saved report contains accepted `results` and separate `failed` entries. However, [auto-harvest](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:1089) derives `runReportTags` from **`results`**, the unfiltered array, then calls `harvest(resultsDir, outputPath, {afterTimestamp: totalStart, reportTags, ...})`. It runs when the configured option is true or `--trai-auto-harvest` enables it; no actual deployment setting was inspected. It runs before [the CLI assigns a failure exit for errored configurations](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:1317).
3. [The harvester](/opt/ogzprime/OGZPMLV2/tools/harvest-pattern-pack.js:57) recursively selects JSON files using path-component tag matching and filesystem modification time. It prefers a nonempty top-level `dimensionAgg`, otherwise accepts any top-level `trades` array. It does not consult execution completion, native admission, coverage, child exit, Matrix eligibility or Lab stamps. Read/parse failures increment a skipped-file counter. A file with neither supported shape is skipped.
4. [Strategy Lab](/opt/ogzprime/OGZPMLV2/tools/strategy-lab.js:259) calls `assertLabIntegrity`, checks fee evidence, follows each accepted Matrix `reportPath`, and uses a canonical-path Set to load each linked worker report once. Unlinked standalone worker input is refused at [line 422](/opt/ogzprime/OGZPMLV2/tools/strategy-lab.js:422). It writes dossier JSON/Markdown at [line 526](/opt/ogzprime/OGZPMLV2/tools/strategy-lab.js:526); it does not invoke the harvester. Dossiers expose `dossiers`, not a top-level worker `trades` array or `dimensionAgg`, so the standalone harvester does not consume a Lab dossier as training observations. There is no source-established requirement that this independent harvest path wait for a Lab verdict.

## Reachable failed and duplicate inputs

The native runner can finish a prefix of valid trades and then encounter a later processing or window-close failure. [The processing catch](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:536) records the error and exits replay; [the retained Recorder trades](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:558) are still included in the report. [executionComplete](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:582) becomes false, but [the report is written](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:747) with those trades and [the run returns exit 1](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:798). Its directory name contains the worker tag ([lines 615–620](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:615)), satisfying the harvester's tag filter. Matrix rejects that worker, yet the current auto-harvest call still selects its tag and counts the retained outcomes. This is a source-proved path, not a claim that such a run occurred during this preparation.

| Input situation | Current harvest consequence |
| --- | --- |
| Accepted worker with closed outcomes | Included by tag/time; raw close rows contribute to counts/P&L. |
| Accepted zero-trade worker | Its empty `trades` array counts as a scanned file and contributes zero observations. |
| Incomplete/rejected worker with retained close outcomes | Can contribute despite exclusion from Matrix `results`. |
| Nonzero/signal child exit after a matching report exists | Matrix marks failure; the saved report can still contribute. |
| Descriptor/spawn failure with no matching report | No observations merely from a failure object. A report tag alone does not create trades. |
| No usable matching files | Writes empty pattern/anti-pattern arrays; the returned counts do not distinguish no eligible workers from successful zero-outcome workers. |
| Same worker report copied to another matching path with eligible mtime | Both files are counted. There is no report identity/content deduplication. No automatic native writer that creates such a duplicate was established; its TRAI re-save overwrites the same path. |
| Multiple distinct grid trials | Each trial contributes. These are separate executions, not duplicate file reuse; collapsing them by equal P&L, trade fields or file hash would invent a new statistical policy. |
| One file with both raw trades and nonempty `dimensionAgg` | Only the aggregate branch contributes; `continue` prevents counting both shapes within that file. |

Matrix builds `dimensionAgg` in each accepted result, but persists it nested in the Matrix report's `results` and `bestPerStrategy`. The harvester only reads a **top-level** aggregate. The native writer emits top-level `trades`, so the normal current auto-harvest route uses raw worker rows; the source comment claiming per-worker aggregate consumption does not describe a demonstrated producer.

Partial and terminal close rows are separate observations. The harvester does not group by `tradeId`, symbol, timeframe, dataset, worker configuration or fees. That is the actual current unit, not proof of independent completed-trade samples. This preparation does not choose a new sample unit or weighting rule.

## Output and reader contract

[buildPatternPack](/opt/ogzprime/OGZPMLV2/tools/harvest-pattern-pack.js:182) emits:

```text
{version: "2.0-harvested", generated, source, totalTrades,
 filters: {minTrades, boostThreshold, penaltyThreshold},
 patterns: [{id, dimensions, confidenceBoost, stats}],
 antiPatterns: [{id, dimensions, confidencePenalty, stats}]}
dimensions = {strategy, session, dayOfWeek, holdBucket, confidenceTier, exitType}
stats = {trades, winRate, avgPnl, source}
```

`totalTrades` is the count of contributed close rows or supplied aggregate counts. Wins require positive net P&L; losses require negative net P&L; zero outcomes still enter the denominator. Existing configured thresholds decide which buckets become patterns/anti-patterns; the writer's existing multiplier formulas are unchanged. IDs omit two aggregation dimensions and truncate labels, so global ID uniqueness is not established; the current reader matches arrays by dimensions, not by an ID uniqueness gate.

[The companion report](/opt/ogzprime/OGZPMLV2/tools/harvest-pattern-pack.js:264) contains `generated,inputDir,scannedFiles,skippedFiles,totalTrades,dimensionCount,rawDimensions`. Neither output currently records the selected worker identities, dataset hashes, per-worker acceptance or configuration lineage. That is a provenance limitation; no absent field alone is presented as a demonstrated runtime failure.

[TRAIPatternIntegration.load](/opt/ogzprime/OGZPMLV2/core/TRAIPatternIntegration.js:37) reads those arrays and metadata without transforming the dimensions. Its extractor supplies `direction,session,dayOfWeek,confTier`, optional `holdBucket`, and `priceBucket`; it **never supplies `strategy`, `confidenceTier` or `exitType`**. [Exact key matching](/opt/ogzprime/OGZPMLV2/core/TRAIPatternIntegration.js:203) therefore cannot match an ordinary six-field native harvested pattern. Also, [an anti-pattern-only pack returns neutral early](/opt/ogzprime/OGZPMLV2/core/TRAIPatternIntegration.js:76). These are concrete reader incompatibilities, but no current automatic promotion of this Matrix output into the configured pack path was found.

| Harvest dimension | Producer timing and current reader mismatch |
| --- | --- |
| `strategy` | Entry strategy survives the close ([long](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4766), [short](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5388)); absent from reader dimensions. |
| `dayOfWeek`, `session` | Recorder derives them from entry time using New York timezone and explicit session boundaries at [line 343](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js:343). Reader uses a fixed UTC-minus-four-hour approximation, different labels/boundaries and UTC weekday unless context overrides them. |
| `confidenceTier` | Recorder categorizes stored entry confidence using fractional cutoffs at [line 383](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js:383). Reader produces the different key `confTier` using percent cutoffs, while [TRAI normalizes signal confidence before evaluation](/opt/ogzprime/OGZPMLV2/core/TRAIDecisionModule.js:194). These meanings are not reconciled. |
| `holdBucket` | Actual exit minus entry duration is supplied at close ([long](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4674), [short](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5299)); it is an outcome feature. Reader optionally buckets an estimate with different labels/cutoffs. |
| `exitType` | Derived from the actual close reason at [line 394](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js:394); unavailable as a known future outcome at entry and absent from reader dimensions. |

ATR/regime/RSI values are captured on the entry decision and copied through the position and close into Recorder fields, but the current six-dimension harvester does not use them. Their presence does not make the outcome-derived dimensions safe entry features. No feature/threshold/strategy amendment is proposed here.

## Isolation and limits

Matrix writes the pack beneath `resultsDir/harvest/<matrix-report-basename>/`, not to a bank or configured runtime pack path. Its workers receive separate `worker-state/<uid>` data/state paths ([Matrix line 625](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:625), [descriptor fields](/opt/ogzprime/OGZPMLV2/tools/backtest-worker-env.js:121)). Strategy Lab only writes its requested output directory. The standalone harvester accepts an explicit arbitrary output path; no protection against an operator deliberately selecting a runtime path is established by this code.

Runtime pack loading is configuration-controlled, and [TRAIDecisionModule disables that integration in backtest mode](/opt/ogzprime/OGZPMLV2/core/TRAIDecisionModule.js:66). [The actual TradingLoop caller](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:2175) is an asynchronous TRAI observer; this report does not infer an execution veto or order change from the pack's confidence multiplier. UnifiedPatternMemory separately disables backtest bank loading/decision reads and uses mode/data-directory storage; PatternMemoryBank separately builds scoped mode paths. The harvester does not call either bank writer. These source boundaries do not establish actual live settings or prove the filesystem has never been manually contaminated.

See `MINIMAL-REPAIR-AND-PROOF.md` for the bounded next correction. No real bank/state/journal/user data was opened, no source imported or helper executed, and no source/configuration, saved output, promotion or git state was changed by this agent. Current inherited dirty sources are pinned explicitly; runtime behavior remains unexecuted.
