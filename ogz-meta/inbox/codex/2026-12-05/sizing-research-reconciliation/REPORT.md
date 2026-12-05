# Sizing research reconciled with the current implementation

Verified December 4, 2026, Pacific time (December 5 UTC). Branch `codex/archive-legacy-env`, HEAD `dcc08c2a67767d8c3b8293975666e18042881b09`, with the ten inherited tracked modifications preserved. This is a bounded source and isolated-behavior reconciliation, not a sizing-policy repair or runtime acceptance.

## Existing evidence reused

- The [entry/exit collection](../../2026-12-01/full-walk-independent-audit/entry-exit-research/README.md), delivered in `a4938d26`, preserves the earlier entry/confidence, sizing and strategy-specific exit research. Its faithful collection is not proof that every historical finding remains open.
- The [December 1 sizing report, S01](../../2026-12-01/full-walk-independent-audit/sizing/REPORT.md:61) already reproduced the competing 5% and 7.5% ceilings. Its [authority correction](../../2026-12-01/full-walk-independent-audit/sizing/AUTHORITY-CORRECTION.md) expressly withdraws the claim that a 1% base is inherently wrong: normal allocation is **up to** 5%.
- The [December 4 capital/ownership comparison](../../2026-12-04/inherited-sizing-verification/REPORT.md) already established that `currentBalance` means available capital after reservations, not raw cash. The subtraction used by the planner is not inherently wrong for shorts. Its two identified ownership failures were subsequently repaired in `c2c68726` and `d7756ee3`.
- The [confidence research](../../2026-12-01/full-walk-independent-audit/entry-exit-research/documents/ogz-meta/inbox/codex/2026-11-30/walk-research/CONFIDENCE.md) distinguishes a heuristic strategy score from an empirically calibrated win probability. The [exit research](../../2026-12-01/full-walk-independent-audit/entry-exit-research/documents/ogz-meta/inbox/codex/2026-10-12/exit-research/research.md) distinguishes position allocation from loss risk at the stop. Neither supplies an approved universal boost threshold.

This reconciliation does not rerun the entire historical audit or reopen completed ownership repairs. The remaining S02–S05 and S07–S13 findings require their own current-source disposition before they can be represented as present defects or resolved behavior.

## Current producer and consumer

1. `ConfigLoader.getEntrySizingInput` reads the configured multipliers for one through four agreeing strategies (`foundation/ConfigLoader.js:4229`).
2. The orchestrator counts qualified strategies agreeing with the winner, then multiplies that bucket by the regime position multiplier (`core/StrategyOrchestrator.js:2642`). Regime selection and its position multiplier are at `:2412`. These are not an explicit matched-pattern-history eligibility decision.
3. The executor scales the configured 1% base with its confidence curve, caps the base fraction, and uses account equity for its dollar base (`core/OrderExecutor.js:3289`, `:3323`). The curve is a declared sizing recipe; a score of 100 is not proof of a 100% win rate.
4. `_buildEntryPlan` multiplies that base by the orchestrator multiplier. It applies a 7.5%-of-equity absolute ceiling and a separate 5%-of-available-capital maximum, as well as available-capital and aggregate-budget limits (`core/OrderExecutor.js:2613`).
5. StateManager reserves positive entry capital for both directions and the unfilled portion of saved entry orders (`core/StateManager.js:880`). The planner adds in-flight requests only while they have not become an open position or saved unsettled order (`core/OrderExecutor.js:2619`).

Learned patterns can still influence sizing indirectly: TradingLoop combines memory-derived and detected candle patterns (`core/TradingLoop.js:1977`, `:1999`); `CandlePattern` selects the highest-confidence qualifying pattern (`core/StrategyOrchestrator.js:1633`), which can affect the winner or same-direction agreement count. Pattern evaluation delegates to learned memory (`core/EnhancedPatternRecognition.js:594`). This is distinct from the per-candidate learning snapshot, which remains shadow-only (`core/StrategyOrchestrator.js:453`), and from an explicit decision that qualifies a trade for the boosted ceiling. Backtests disable learned-memory decision reads (`core/UnifiedPatternMemory.js:264`). These source paths do not establish that the stored history is trustworthy or that this fixture exercised that influence.

Consequently, changing the global maximum from 5% to 7.5%, or simply removing its final check, would let the current agreement/regime recipe determine access to larger allocations. It would not implement an independently evidenced pattern-confirmed boost. The direct walk describes dynamic sizing from confidence and previous matching-pattern outcomes at [Part A5](../../../fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:34), then revises the boosted/aggregate allowances at [Part A15](../../../fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:94). Its 80%-history/1.5-times example is not silently installed as an approved statistical eligibility test.

## Fresh behavior receipts

The [fixture](fixtures/current-sizing.cjs) reuses the earlier reproduction's real ConfigLoader, StateManager, ExitContractManager and OrderExecutor methods. It runs only through `scripts/test-isolated.py`, with synthetic credentials inside the disposable namespace. Eleven source/configuration/helper identities are checked before imports; the completion receipt records 26 actually loaded repository files. [RESULTS.json](RESULTS.json) contains the exact inputs, effective settings, plans, configuration receipt and source/log hashes.

Six executor cases reached an explicit fixture gate that captured the real plan and declined dispatch. All six released their request reservation and created no position on the requested asset:

| Input on a $10,000 account, $10 quote | Requested | Maximum from available capital | Long planned notional | Short planned notional |
| --- | ---: | ---: | ---: | ---: |
| 75 score, multiplier 1, no existing commitment | $150 | $500 | $140.07 | $149.925 |
| 100 score, multiplier 2.5, no existing commitment | $625 | $500 | $490.245 | $499.75 |
| Same larger request, $1,000 already committed to another short | $625 | $450 | $440.22 | $449.775 |

The differences between the budget and final notional are the existing whole-share rounding and separately configured 0.05% simulated slippage. These are plans, not fills or strategy-generated signals. The $625 request is an injected instance of the existing multiplier contract; this fixture does not generate the agreeing strategy set or establish boost eligibility.

Eight additional cases use real StateManager methods to seed positions/orders and the actual entry planner to inspect capital:

- A $2,200 long or short leaves $300 of the $2,500 aggregate allowance. Both directions reserve the same positive capital.
- A $2,300 unfilled order leaves $200. A $400 filled position plus $1,900 unfilled remainder also leaves $200; the overlapping in-flight record is not counted again.
- A $2,200 position plus a $200 request that has not yet become an order leaves $100.
- $2,500 already reserved produces a zero-quantity plan with the existing `max_total_exposure` reason.
- A $100 requested stock budget at a $100 quote cannot satisfy the configured two-share minimum. The planner produces zero quantity with `stock_share_range_impossible:min=2:max=0`; it does not enlarge the budget.
- A fractional crypto plan with $50 remaining plans exactly $50.

All fourteen behavior cases completed with their stated assertions. No actual order was submitted. The eight seeded states call the planner directly, so the two zero-quantity cases do not independently exercise the executor's refusal branch. They are not a new partial-fill transport test; earlier lifecycle proof remains separately identified. The crypto case uses a synthetic scope and proves arithmetic, not real-instrument admission. The fixture's first successful run had an overwritten identity-row label; that metadata was corrected and the full bounded probe rerun. Both raw logs remain private and hashed. No production change was made to get either run to complete.

A fully aligned independent Astra first inspected the pinned source without the author's results, then reconciled every retained observation and loaded-source hash against the raw evidence. Its [review](REVIEW.md) found no arithmetic contradiction. The two publication qualifications above preserve indirect pattern influence and distinguish planner results from executor refusals. This review verifies the bounded observations, not a proposed sizing-policy change.

## Disposition and next repair boundary

**Established:** the current sizing and reservation code still reproduces the bounded historical behavior. There is no justification here for replacing the reservation mechanism, adding a wrapper, or repeating the two completed ownership repairs.

**Still open:** S01's competing ceiling remains. The maximum uses remaining available capital while the base and absolute ceiling use account equity. A final 5% ceiling also prevents the higher allowance from being reached. These are observable calculations; they do not by themselves authorize a different boost policy.

The smallest coherent next implementation must make the ordinary and boosted allowance explicit at the existing sizing producers, retain available capital as a separate spending constraint, and preserve the aggregate reservation owner. The evidence that qualifies a boost must accompany that producer decision; the executor must not infer it merely from a multiplier greater than one. This is the repair boundary, not an added controller or an approved new set of thresholds. Exact eligibility based on trustworthy matching-pattern outcomes remains to be resolved before raising the executable ceiling. The current normal-cap denominator also needs an explicit policy choice between account equity and remaining capital before changing actual order amounts.

The scoped investigation is complete. Production/configuration bytes, positions, journals, learned banks and PM2 remain unchanged. The inherited group remains uncommitted, and Stop 4/whole-bot acceptance are not closed by these receipts.
