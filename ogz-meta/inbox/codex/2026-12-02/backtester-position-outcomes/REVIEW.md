# Independent Astra review — completed-position outcomes

Reviewer: `/root/backtester_independent_a`, fully aligned with fresh governing-hash checks; previous backtester author/reviewer exposure disclosed. Source-only review under Trey's standing clean-Astra exception to Mercury. No Mercury call or panel vote is claimed. The parent read the complete answer before delivery.

Question: after partial exits and a final close, how does completed-position profit/loss reporting fail or cost me money in production? Evidence context: candidate `7ec6e1313eb0a7b84997a9bfe4a0b1e726edb6ca`, base `413e658a70d395fb784e8748ba4e508315b17cfc`; StateManager, CandleProcessor and header-strip. No author results, proposed diagnosis or desired verdict were supplied in the review assignment.

## Complete returned review

**Verdict: `no_break_found` in the scoped source review.** I found no reachable defect introduced by candidate tree `7ec6e1313eb0a7b84997a9bfe4a0b1e726edb6ca` in the completed-position outcome, win-rate producer, or changed header consumer. The candidate corrects the reviewed source paths to include prior partial exits and the entry and exit fees.

Base: `413e658a70d395fb784e8748ba4e508315b17cfc`, tree `e7399af178ff29b92248164bda5500f9e00dfd29`. Exactly the three assigned files differ. References below are line numbers in the pinned candidate.

The source supports these distinctions:

- **Account arithmetic remains per fill.** `core/StateManager.js:1350` establishes the entry fee and deducts it from `realizedPnL` at line 1559. Each applied exit adds only that fill's gross P&L minus its exit fee at lines 3752 and 3936. The new completed-position total is not added to account P&L again. The existing `state.totalPnL` remains a gross accumulator; dashboard account P&L is derived from equity minus initial balance at lines 5061–5064.
- **Completed-position outcomes include all applied exits.** The new accumulator begins at position creation, is preserved on partial fills, and sums closed quantity, entry cost represented by those exits, gross P&L and exit fees. See `core/StateManager.js:200`, lines 1416, 3753–3755 and 3884–3894. Finalization at lines 238–251 calculates: `net = accumulated gross P&L − stored entry fee − accumulated exit fees`. That result populates the final `closedTrades` record and decision-ledger outcome at lines 3829–3868.
- **The actual long and short execution callers supply the fee facts.** `core/OrderExecutor.js:4773` passes the long exit fee to `applyFill`; the short path does the same at line 5383. The candidate aggregates those amounts without recalculating commissions or repeating an order minimum. Broker entry increments preserve the existing accumulator and add the new entry fee at `core/StateManager.js:1464`. Duplicate-fill and quantity checks precede accumulation.
- **Gross, net and percentage fields remain distinguishable.** Completed `closedTrades.pnl` now contains whole-position net dollars. The decision ledger retains `pnlDollars`/`pnlPercent` as whole-position gross values alongside explicit net values and fee totals. Percentage denominators use the accumulated entry notional. The ledger writer (`core/DecisionLedgerLogger.js:72`) preserves these fields.

For an arithmetic illustration, a position with a `$50` gross partial gain, a `$20` gross final loss, a `$0.75` entry fee and two `$0.75` exit fees has a **`$27.75` net gain**. The base's final closed-position record represented only the final leg; the candidate's formula represents the complete position. This is a source-derived illustration, not an executed trade receipt.

Historical uncertainty is handled explicitly. `core/StateManager.js:208` reconstructs older active trades only from usable recorded exit legs whose total quantity agrees with the position's already-closed quantity. Otherwise the completed outcome is unavailable with null financial fields. Existing legacy closed records are not retroactively repaired.

`core/StateManager.js:747` computes wins and losses from complete, finite net outcomes. Break-even positions count as neither winners nor losers but remain in the closed-position denominator. If any closed outcome is unknown, aggregate win statistics are unavailable. `core/CandleProcessor.js:1162` uses that same calculation. The header handler (`public/js/panels/header-strip.js:824`) preserves null instead of converting it to zero; its rendering branch at line 636 displays `--` when the required statistics are unavailable.

**The native report still has a separate population.** `core/BacktestRunner.js:558` derives its existing report metrics from `BacktestRecorder` exit rows. This candidate does not convert those rows or their win-rate denominator into completed positions. Its corrected whole-position surfaces are the state's closed records, decision-ledger outcomes and the reviewed dashboard statistics. Those should not be presented as interchangeable reporting populations.

Exact changed-source identities:

| File | Candidate blob | Candidate SHA-256 |
| --- | --- | --- |
| `core/StateManager.js` | `62468e32e5675e59aa3de43869095c41a844f259` | `3dfa449c965baa5cd16f59d1891a72ff8565e77260aacac922a3b2b5ac823e92` |
| `core/CandleProcessor.js` | `9ad09d1891bfae6e63e1d7a4a2e3c64cbe513beb` | `a815a3d1c0b5e1b755a138c555bf397ec8838d2c08c9c2ec15aaa8ea169cb7db` |
| `public/js/panels/header-strip.js` | `168c8c722b50688bb79ccad0d08b498498a7e01e` | `020013fca272b2a0677bccc64abbeb0aef6dea3c97a7e818a85e60984d934431` |

The inspected OrderExecutor, FeeModel, BacktestRecorder, BacktestRunner, ledger writer/schema and dashboard inclusion dependencies are unchanged from the base.

**Verification gaps:** No native lifecycle, fee-profile combination, restart/reconstruction scenario, persistence failure, WebSocket exchange or browser rendering was executed. Consequently this review supplies no observed report/state reconciliation or runtime acceptance. The legacy `closePosition`/`reducePosition` source paths were inspected, but the established native long/short callers use `applyFill`. Broader account arithmetic, alternate reporting panels and unrelated dirty changes were outside the review.

Operating alignment was reused after fresh governing-hash checks. Previous backtester author/reviewer exposure remains disclosed. A script-reference search also exposed three comment/include lines in the historical `sourcegraph-stop1/working-source/public/unified-dashboard-v2.html` snapshot—lines 897, 901 and 1142; I did not open that snapshot or any author/reviewer results. No files, index, Git objects or runtime were changed, and no probes, tests, provider calls or delegation occurred.

## Parent disposition

Accepted for the scoped logical repair after the executed evidence documented in README/RESULTS. The source-only limitations above remain distinguished from the parent's separate production-method and native-replay observations. No clean-review verdict is substituted for actual behavior proof. Native report exit-row statistics, historical closed-record reconciliation and browser acceptance remain explicit open boundaries.
