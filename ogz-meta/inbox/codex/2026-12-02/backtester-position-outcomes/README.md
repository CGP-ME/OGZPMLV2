# Completed-position outcomes: all exit legs and fees

Trey authorized the backtester repairs while Hermes verifies the research. This logical change addresses the finish plan's reproduced difference between account totals and completed-position records. It does not alter strategy selection, sizing, exits, fee rates or account accumulation.

## Failure and repair

StateManager already applied each exit to account P&L. Its completed `closedTrades` row and decision-ledger outcome nevertheless represented only the last exit, and the latter's net amount omitted the entry fee. A profitable position with an earlier partial gain could be recorded as a loss. A small gross winner could be displayed as a winner after commissions made it a net loss.

`StateManager` now initializes position exit totals at entry, updates them alongside each applied exit, preserves them across partial fills and projects the complete position when its last quantity closes. The retained `reducePosition`/`closePosition` producers use the same calculation. Final net dollars equal all gross exit P&L minus the recorded entry fee and every applied exit fee. The existing per-fill account updates are unchanged. The accumulator does not depend on an optional decision ledger.

Older active positions without the new totals are reconstructed only when actual recorded exits account for the already-closed quantity. Missing history produces an explicit unavailable outcome and diagnostic, while the real exit/account result is retained. Old completed records are not silently reinterpreted from their ambiguous `pnl` fields.

The closed-position statistics owner now classifies complete **net** outcomes. CandleProcessor consumes that same calculation. The header preserves unavailable statistics and displays `--`, rather than converting null to a fabricated zero. If a restored history contains old completed records without explicit complete net outcomes, aggregate win statistics will remain unavailable until that history is separately reconciled. This is a visible limitation, not a claim that historical records were repaired. No live activation occurred.

## Actual before/after evidence

The focused fixture invokes the actual production StateManager, FeeModel, TradeJournal and persisted DecisionLedgerLogger in mandatory isolation. It uses declared synthetic fills, not historical returns. Ten shares enter at $100; the long exits are six at $110, two at $105 and two at $90. The short uses the corresponding profitable/loss-making prices in the opposite direction.

| Case | Account/journal net before and after | Old completed row | Correct completed net |
| --- | ---: | ---: | ---: |
| Long, three exits, zero commission | $50 | -$20 | $50 |
| Short, three exits, zero commission | $50 | -$20 | $50 |
| Long or short, three exits, explicit `ttp_real` | $47 | -$20 | $47 |
| $1 gross gain, explicit `ttp_real` | -$0.50 | $1 | -$0.50 |

[RESULTS.json](RESULTS.json) contains six before observations and sixteen after cases: eight cases under each of `zero` and `ttp_real`. Additional cases exercise absent decision ledgers, reconstruction from actual legacy exit records, missing legacy evidence, and retained direct reduce/close methods in both directions. Twelve persisted complete decision outcomes were checked. Unknown-history cases retain the correct account/journal total and zero remaining positions but expose null completed economics. The raw structured fixture outputs are preserved losslessly in the four adjacent `.json.gz` files; complete stdout/stderr remain locally beside them.

[Header behavior](header-result.json) executes the actual old/current handler and render functions with a minimal display target. Old code turned an unavailable outcome into `0%`; the repair displays `--`. This is a function-level display check, not an installed-browser acceptance result.

Two fixture setup errors are retained and explicitly recorded: initially incomplete inert credentials were rejected before money behavior; later the expanded legacy-method case incorrectly reserved a fill slot that its direct API does not consume. Both fixture setups were corrected. Neither was hidden or used as a passing result. No Jest test was added.

## Native replay agreement

The [second bounded native replay](../backtester-working-lifecycle/REPLAY-COMPARISON.json) used the same 4,831 broker-native input rows and ordinary production entrypoint as the first. It completed in 73.62 seconds with launcher/child exit zero, no recorded processing/execution/end-window errors and no reported ending positions. All 38 rows agree across 25 economic fields with the prior run; $10,000 again becomes $10,039.124160000001. Every one of the 38 actual persisted decision outcomes agrees with its reported net amount. This window had no partial exits, so the separate production-method fixtures establish that branch.

The reviewed candidate is `7ec6e1313eb0a7b84997a9bfe4a0b1e726edb6ca`, base `413e658a70d395fb784e8748ba4e508315b17cfc`. The exact executed working build is identified by [852 source hashes](../backtester-working-lifecycle/fixtures/source-manifest-after.json), including nineteen preserved inherited changed paths. The staged candidate excludes those unrelated changes, including the inherited StateManager projection field. Source identity and inherited-work qualification are both necessary; the replay is not falsely labeled a clean-HEAD run.

## Review, scope and remaining acceptance

[Independent Astra source review](REVIEW.md) returned `no_break_found` under Trey's standing Mercury exception. Parent verification supplies the executed receipts; the review itself was source-only. The three production files are StateManager, CandleProcessor and the header consumer. No new trading engine, journal, fallback fee profile or execution throw was added.

The native BacktestRecorder report still counts exit rows, whereas these repaired state/ledger/header surfaces count completed positions. Those populations coincide in this historical window and are not generally interchangeable. The CSV/report population issue and controlled Matrix comparison remain in the finish plan. This change does not certify all dormant legacy accounting, every strategy, online TRAI, live fills, persistence-failure recovery or installed-browser behavior. Existing source-readiness limits remain recorded in the replay packet. No PM2 process, real account, live state, journal or learned bank was modified by this work.
