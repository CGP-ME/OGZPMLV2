# Poke findings reconciled with the current source

Recorded December 2, 2026 UTC. Trey supplied the text preserved below while requesting a backtester finish plan. It is an external review lead, not an instruction to edit production code. This reconciliation uses `469dea940ed11eda892405f2fd3a86f57935caed` plus the preserved working changes on `codex/archive-legacy-env`. [Source identities](POKE-SOURCE-IDENTITY.json) distinguish current files from historical audit inputs.

## Verification boundary

The parent inspected the relevant current functions, configuration values, prior reports and source manifests. No trading module was imported; no test, replay, browser session, broker request, paid-model review or runtime operation was performed. Historical isolated diagnostics are identified as historical. This is not independent verification of the entire research collection, a new behavior-verification result, or approval of the nineteen inherited source changes. Poke's broader claims about halt-code completeness and score formulas have not received an exhaustive re-audit here.

## 1. CSV parsing and financial meaning

**The naive comma-split description is stale.** `public/command-center.html:210–274` now parses quoted cells with a state machine; a comma inside a quoted cell is retained. The relevant delivered repair is `f4f92ee6cdd515f8bec2ef5ba63de33e9d2b3b56` (`fix(backtest): preserve quoted CSV result cells`). The earlier CSV packet pins a different page hash. Do not implement that same parser repair again.

**Numeric conversion still needs repair.** The Matrix reader uses `Number(value) || 0` for monetary and count fields at `public/command-center.html:342–352`; its parameter and profit-factor readers have separate handling. A retained cell containing `1,234.50` still converts to `NaN` and then zero in those fields. Invalid numbers can therefore appear as valid zero results even though cell parsing is fixed. `Infinity` is truthy and survives this expression; it is not converted to zero. The native reader also uses these conversions at `:421–423`, including an alternate-P&L fallback when the first value is zero. Its percent field is indeed `net_pnl_percent` at `:422`.

**Row counts and position counts are different.** The native reader creates one object per row at `public/command-center.html:409–459`; `trade_number` is used as an ID value, not as a deduplication key. It retains `trade_id` and `is_partial_close`, but `buildMetrics` computes winners and `totalTrades` from the row array at `:543,584–585`. The native recorder accepts exit-handler records (`core/BacktestRecorder.js:155–159`) and exports entry and exit timestamps on each result row (`:426–431`). The prior [CSV assessment](../backtester-csv-money-contract/PARENT-ASSESSMENT.md) exercised four close outcomes belonging to two positions. This supports a close-event-versus-completed-position counting issue; it does not establish that the current native export contains separate entry rows. Poke's entry-plus-exit doubling scenario depends on the supplied export format.

**Plan consequence:** preserve the delivered parser. Verify the supported native/Matrix monetary producers and readers together, preserve legitimate zero, expose invalid/missing/non-finite values, and distinguish close events from completed positions. Do not infer an arbitrary third-party CSV's units or grouping, or silently strip punctuation to make money plausible. The existing generic-import money contract remains unresolved and is not accepted by the narrower native/Matrix proof.

## 2. Evaluation venue rules and sizing

**The crypto volume-cap defect is conditional and present in source.** `_checkTtpVolumeCap` lacks the venue exclusion used by market-time rules and rejects `quantityUnit !== 'shares'` at `core/EvalRuleEngine.js:495–524`. A crypto order with base-asset quantity can reach that rejection when the outer evaluator, TTP rules and volume cap are enabled. The outer `check` returns early when its evaluator or TTP configuration is disabled (`:22–28`). Current canonical paper and `backtest-all` profile values have `ttp.enabled:false`; production has `ttp.enabled:true`. The nested volume cap is enabled in all three. These are source configuration observations, not a fresh measurement of a running process. Coherent crypto metadata is excluded by the market-time helper (`:220–240`); that helper gives a declared stock session precedence over other metadata, so conflicting scope values are not covered by a blanket exclusion claim.

**The sizing values are confirmed, with different denominators.** `config/settings.json:1607–1609` contains a 1% base, 5% maximum and 25% aggregate exposure; `:3176` contains the 7.5% absolute cap. `core/OrderExecutor.js:2599–2614` limits the requested size by both the absolute cap based on equity and the 5% maximum based on available balance, as well as remaining exposure and available funds. Thus the current 5% limit can prevent a 7.5% boosted allocation. These source values alone do not prove that the 1% base is an unauthorized policy or that every trade should be exactly 5%. The earlier [S01 diagnostic](../sizing/REPORT.md) remains historical evidence, not a new test of current working source.

**Plan consequence:** record the actual consumed sizing values and their effects in the replay. Keep the crypto-rule defect open for the enabled crypto route; do not call it the demonstrated blocker of the current stock baseline. Resolve intended sizing policy with Trey before changing it.

## 3. Partial exits and completed-position records

**The faulty projection is present; account-total loss is not established by this claim.** The current exit path computes P&L for the current fill at `core/StateManager.js:3670–3674`. On final close it writes that fill's values to the decision-ledger outcome and completed-trade record at `:3746–3769`. Separately, it adds the current exit result to accumulated account P&L at `:3852–3853`. A final exit leg is therefore being represented in a completed-position record without summing the position's earlier exits.

The existing [accounting parent review](../accounting/PARENT-REVIEW.md) reports a synthetic position whose state/journal net result was **+$48**, while its completed-trade row carried the final leg's **-$20 gross P&L**. That historical diagnostic is evidence of inconsistent meanings across records, not evidence that $68 disappeared from the account or that earlier journal events were deleted. The current source pattern still matches the narrow projection finding; the full diagnostic has not been rerun on the current working file.

**Plan consequence:** reproduce this specific discrepancy on the agreed build, then correct the producer of whole-position outcomes and its necessary consumers. Reconcile allocated entry fees, every exit fee, remaining quantity, gross and net results with the account and raw execution records. Do not rewrite account accumulation that is already correct merely to make one output match another. Review the related readers before claiming that the financial reporting path is complete.

## 4. Research source identity and verification

**Both `136f761` and `c62d1cd` identify immutable commits.** The former resolves to `136f7617907dd9deebda53e71f2af2cc749430b4`, the initial full-topic dispatch documentation; the latter to `c62d1cd556c5dec054f458ee6eb7bc3f8ef59fd3`, the later generic-CSV failure record. Neither name alone identifies all working bytes used by every audit.

The decisions, sizing and accounting manifests record a release HEAD and working-file hashes; some also record later metadata/HEAD changes. The CSV packet independently pins its page hash. Current `EvalRuleEngine` and `StrategyOrchestrator` hashes match their first-wave pins, while `OrderExecutor`, `StateManager`, settings and the CSV page differ from relevant earlier pins. The accompanying identity receipt records these comparisons. Later changes require claim-by-claim reconciliation; a moving HEAD alone neither invalidates all old findings nor verifies them on today's build.

The research's disclosed synthetic execution and imperfect blinding remain limitations. This targeted source check does not upgrade the whole bundle to independently verified research. Preserve original freezes and diagnostics alongside the current assessment.

## 5. Strategy selection and tie-breaks

**The specified tie-break is not implemented in the inspected selector.** The orchestrator has sixteen registration sites, which does not prove sixteen active or behavior-verified strategies. It sorts by `rankingScore` (`core/StrategyOrchestrator.js:2603,2702,2777`), chooses `qualified[0]` (`:2823–2824`), and explicitly describes equal-score selection as existing candidate order (`:2833–2834`). Same-direction confluence is counted after selection and used in sizing (`:2875–2884`), not as the requested confluence-then-upside tie-break.

**Plan consequence:** preserve truthful current selection receipts in the backtester. The unresolved Stop 3 policy belongs in the subsequent controlled comparison; do not implement a new confidence/confluence/upside formula as an unannounced prerequisite to replay acceptance.

## Resulting execution proposal

The [finish plan](PLAN.md) now incorporates these findings. Settle the intended working build first, then obtain a bounded complete trade and reproduce the known financial-record discrepancy. Correct only demonstrated execution/accounting/result blockers through their real producers and consumers. Prove repeatability and an approved parameter comparison, then show matching native/Matrix results in the existing page. Do not repeat the delivered quote parser, start another full-year run to obtain a first complete trade, or expand this into a wholesale research or strategy rewrite. Implementation remains paused for agreement on this plan.

## Poke text supplied by Trey — preserved verbatim

```text
OGZPMLV2 Full Audit Verification - Complete Technical Breakdown

1. CSV Money-Contract in command-center.html (VERIFIED & CONFIRMED DEFECTS)
- Quoted numbers: parseCSV does a naive split on commas, then strips outer quotes. Any number with a thousands separator like "1,234.50" gets split across two cells and breaks. Audit is 100% correct here.
- Trade row counts: each CSV row is pushed as an independent trade keyed on trade_number. If an export outputs separate entry and exit events on different rows, it counts them as double the trades.
- Infinity & zero conversions: matrix format does Number(x) || 0, flattening non-numerics or bad parses to $0.00.
- Nuance: field name is net_pnl_percent rather than return_pct in the OGZPrime parser path.

2. Stop 4 Sizing & EvalRuleEngine (PARTIALLY CONFIRMED)
- Venue scoping: EvalRuleEngine properly skips market-time and stock session checks for crypto (kraken / assetClass crypto).
- Real crypto defect caught: in _checkTtpVolumeCap, venue is NOT checked. If volumeCap.enabled is true, any order without quantityUnit == 'shares' fails with non_share_quantity. Because crypto maps to quantityUnit 'base', it gets blocked by the stock volume cap if enabled.
- Sizing ceilings: S01 (5% effective ceiling versus 7.5% absolute cap, 1% base) needs line confirmation against config.

3. Stop 5/6/7 Accounting & Exits in StateManager.js (STRUCTURAL CONFIRMATION)
- Symbol-scoped halt machinery and authorized codes match the audit's architecture.
- Exit lifecycle tracking (tierStates, beScaleOutState, filledQuantity) exists, but the exact arithmetic flaw on multiple partial exits (the +45 vs -5 / +48 vs -20 scenario where earlier partial PnL/fees get clobbered or miscalculated on final close) lives in the latter methods of StateManager.js (around lines 3700+).

4. Audit Bundle Health & Target Tree (CRITICAL DISTINCTION)
- The audit reports themselves explicitly document that they are based on synthetic isolated tests and acknowledge imperfect blinding (e.g. reading historical findings in MEMORY.md).
- Commit reference: the audit documents point to release HEAD 136f761 and subsequent commits rather than an immutable c62d1cd, meaning the working tree advanced during the audit runs.

5. StrategyOrchestrator & Tiebreak
- 16 strategy registrations and score pipeline formulas.
- Tiebreak sequence (confidence -> confluence -> upside) needs targeted walk verification.
```
