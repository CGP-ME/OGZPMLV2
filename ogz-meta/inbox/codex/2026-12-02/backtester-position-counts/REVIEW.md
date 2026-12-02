**Verdict: no material defect established in the reviewed completed-position population change.** This is a bounded **source-only** conclusion for candidate tree `d1fc5926d01fd1c57afd04d514f92c9771903d3e` against base commit `ca0ac40a8cde9abee98c8627c9a627412376e18a` (base tree `5e009dbf9004c4973ca400b4b83d8cd409885aa1`).

I reused the accepted full alignment and verified governing identities. I read all nine relevant changes and traced their actual producers and consumers. My earlier dependency trace and extensive prior backtester work are disclosed exposure; this was an independent source review, not a blind first encounter. No author outcomes were read.

The source supports the following behavior. All line references below refer to the pinned candidate:

- **One completed position contributes one performance observation.** The shared collector groups exits by scope and trade ID, requires consistent entry quantity, price, direction and strategy, and requires an explicit final close whose accumulated quantity reconciles. Partial-only groups remain pending; invalid groups produce errors. Completed results sum every recorded exit’s gross P&L, net P&L and allocated fees. [position-results.js:6](/opt/ogzprime/OGZPMLV2/public/js/position-results.js:6), [position-results.js:43](/opt/ogzprime/OGZPMLV2/public/js/position-results.js:43), [position-results.js:62](/opt/ogzprime/OGZPMLV2/public/js/position-results.js:62).

- **The native exit producers supply those facts.** Both long and short paths retain the original position identity and entry quantity, record the actual closed quantity, carry the execution-owned fee amounts, and set the partial/full flag from the executed exit plan. The simulated native entry path creates a new order identity; the cumulative entry-price/quantity mutation I inspected is conditional on broker-execution evidence. I did not establish a native replay path that changes those entry facts between the recorded exits of one position. [OrderExecutor.js:4685](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4685), [OrderExecutor.js:5302](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5302), [OrderExecutor.js:3769](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3769), [StateManager.js:1458](/opt/ogzprime/OGZPMLV2/core/StateManager.js:1458).

- **Performance population and account accounting remain separate.** Recorder winners, losers, break-even results, averages, expectancy, streaks and strategy statistics use completed positions. P&L, fees, balance, drawdown and exit-reason accounting retain the exit-event population. Runner preserves `report.trades`, publishes a separate exit-event count, and cannot report execution complete while collector errors or pending positions remain. [BacktestRecorder.js:568](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js:568), [BacktestRecorder.js:609](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js:609), [BacktestRunner.js:558](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:558), [BacktestRunner.js:724](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:724).

- **The changed downstream consumers use the corrected population.** Campaign integrity reconciles both summary and metric counts against the collector. JS Matrix builds dimensions from completed positions; Strategy Lab groups them before merging worker evidence and applying its sample gate. Python Matrix replaces its former raw-row-count comparison with final-close counting while retaining completed-run admission. [campaign-integrity.js:402](/opt/ogzprime/OGZPMLV2/tools/campaign-integrity.js:402), [matrix-sweep.js:843](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:843), [strategy-lab.js:311](/opt/ogzprime/OGZPMLV2/tools/strategy-lab.js:311), [backtest-matrix.py:356](/opt/ogzprime/OGZPMLV2/tools/backtest-matrix.py:356).

- **CSV analysis and harvest preserve the distinction.** Native CSV imports use the same collector for performance and analysis while retaining event rows for equity, fees and exit breakdowns. Pending positions are visible. Raw-report harvest refuses publication on reconciliation errors or pending positions; Matrix auto-harvest receives the newly corrected accepted aggregates. [command-center.html:498](/opt/ogzprime/OGZPMLV2/public/command-center.html:498), [command-center.html:586](/opt/ogzprime/OGZPMLV2/public/command-center.html:586), [harvest-pattern-pack.js:149](/opt/ogzprime/OGZPMLV2/tools/harvest-pattern-pack.js:149), [matrix-sweep.js:1102](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:1102).

Source identity is fixed by the candidate tree. Its nine changed blobs are:

| File | Git blob |
|---|---|
| `core/BacktestRecorder.js` | `483b411c6e3e7c87d4cda7168d26e183a0432a19` |
| `core/BacktestRunner.js` | `ba109627c60bcfe63a89574f4989930893258fe4` |
| `public/command-center.html` | `196b5b59b7b731e06db1dec44d28afd392441e0f` |
| `public/js/position-results.js` | `4d0481254b47bd241112eeed1f5c8a1c34f5a110` |
| `tools/backtest-matrix.py` | `c8179501765a48e90c680b46f456dda1b48b6460` |
| `tools/campaign-integrity.js` | `9c46b1bc96082ee0fc27e18dde632b00b4e1afef` |
| `tools/harvest-pattern-pack.js` | `1bb072ed60f44769fc7ee177018560a0f09a7032` |
| `tools/matrix-sweep.js` | `964424ec3b434b9f9bba2670c0a6deff1c9912bc` |
| `tools/strategy-lab.js` | `1032f3c877ec264200417142a075d561f59bce64` |

**Verification limits:** I ran no tests, imports, trading probes, browser checks or provider calls, and made no filesystem, index or runtime changes. I read only the permitted verification manifest’s identity data. Its SHA-256 is `4a0754352ec23f4f73d8f99fbbc998319fbedf161f419d081050c6b5a71e6515`. All nine repair-file hashes match it, but all **19 inherited modified files differ from the candidate**, including OrderExecutor, StateManager, TradingLoop, ConfigLoader and both configuration files. Execution receipts from that snapshot therefore do not establish execution of the exact candidate dependencies.

This conclusion does not establish migration of previously saved browser results or truthful population semantics for old, preaggregated manual-harvest inputs. Those paths retain stored metrics/aggregates without reconstructing them from exit evidence. It also does not establish generalized live-broker incremental-fill support. No reachable introduced defect was demonstrated within the reviewed native producer-to-consumer boundary.
