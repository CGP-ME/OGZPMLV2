# Independent review: selected ORB limit-entry execution

Date: 2026-12-16. Reviewer: startup_ownership_repair subagent. Review question: **How can execution of a selected ORB limit-entry instruction fail or cost money in production in this source version?**

The review found two actionable defects. This is **not a clean review** of the candidate. The isolated fixture passed its assertions by reproducing both counterexamples; that successful fixture exit is not a production approval. No author receipts or expected author outcomes were read before investigating and forming these findings.

The immutable source was base `b059a78d04b8181803bc3eae70321157ba934d4b`, candidate tree `6b77c783ce8b18af53a49fc1f74d91c834192df5`. The five-file diff adds 104 lines and removes 14 across StrategyOrchestrator, OrderExecutor, TradingLoop, BacktestRunner, and the runner's backtest binding. All source references below are line numbers in that candidate tree, read through `git show`; concurrent workspace changes are not the reviewed source. The candidate deliberately excludes the separate startup repair and inherited sizing edits.

| Pinned source | SHA256 |
| --- | --- |
| core/OrderExecutor.js | `cccc1b111d42ea4bacd03bd63e9aee58f78563a9a08405786d20d4f032bb7108` |
| brokers/AlpacaAdapter.js | `c42ad3486f914d43c4056461de0659b3d796ba9595aafd10d509c8ede555d78d` |
| modules/FairValueGapDetector.js | `c59c640bbedc6fa1d7ea1ac67c01dfa4e31f0edea957221cdca094a2fe8ee6bd` |

**Finding 1 — P2: a busy reconciliation worker discards the only touching candle.**

Reachable trigger: a saved, unfilled simulated ORB limit exists in paper runtime. The ordinary exit timer launches `reconcileBrokerOrders()` without a candle (`run-empire-v2.js:2565-2569`). That reconciliation owns the order's `brokerOrderWork` entry and awaits receipt/state work. A closed native candle then reaches `TradingLoop._analyze`, which awaits `reconcileBrokerOrders({ symbol, candle: marketData })` (`core/TradingLoop.js:1310-1312`). The loop sees the existing worker and immediately continues (`core/OrderExecutor.js:138`), so the candle is neither processed nor saved nor queued. `core/StateManager.js:1272-1283,4786-4797` establishes that the actual update path is asynchronous and can wait for its mutex; the fixture controls that boundary explicitly.

Consequence: if only that candle touches the limit, the simulation permanently misses the fill. The order continues reserving the ticker and capital and may later fill on another candle with a different time/price, or remain pending. This corrupts paper execution evidence and comparisons with replay; it can also prevent later opportunities on the occupied ticker. A later timer read cannot recover the touch because `_simulatedLimitEvidence` receives only the current call's candle and has no durable broker fill to reread (`core/OrderExecutor.js:241-272,281-286`).

The existing worker-skip and background timer predate the candidate. They were compatible with rereading durable venue order evidence. The candidate newly makes them consume a transient candle as the only source of simulated fill truth, without changing the skip behavior. That new producer/consumer interaction is the defect, rather than the mere existence of the timer.

Reproduction: actual pinned `reconcileBrokerOrders`, `_reconcileBrokerExecution`, `_executionEvidenceIssue`, and `_simulatedLimitEvidence` run unchanged. The fixture supplies an in-memory state store with a controlled first update promise and a named accounting double. A buy limit at $100 for two shares, submitted before the supplied candle, fills two shares/$200 under the serial control. With the no-candle timer worker suspended in its update, the exact same touching candle returns `[]`. After releasing the timer worker and delivering a subsequent non-touching candle plus another timer reconciliation, the order remains `open`, `settled=false`, `appliedQuantity=0`, with zero accounting calls. See `probe.log` and `fixtures/orb-review.cjs`.

Required repair boundary: retain and serialize incoming candle evidence through the existing order worker lifecycle. Waiting or queueing must not lose the event or introduce duplicate fills. A retry must preserve the actual event's native timing and the already saved terminal evidence. No new blanket halt or arbitrary timeout is justified by this internal event-loss producer.

**Finding 2 — P2: a supported ORB midpoint can produce an Alpaca-rejected limit price.**

Reachable trigger: ORB's supported `entryLevel=middle` configuration selects a valid gap whose midpoint is not an allowed equity price increment. `modules/OpeningRangeBreakout.js:128-130` explicitly accepts `middle`; `modules/FairValueGapDetector.js:187-197,217-229` accepts finite positive, correctly ordered levels but does not convert the midpoint into an executable venue price. For gap endpoints $99.99 and $100.02, the valid entry is $100.005.

The selected strategy emits `LIMIT` and this price (`modules/OpeningRangeBreakout.js:491-493`); the wrapper and selected output preserve them (`core/StrategyOrchestrator.js:1873-1882,2865-2873`). The new plan uses the raw value both for sizing and submission (`core/OrderExecutor.js:2713-2716,2728-2730,97`). `OrderRouter.sendOrder` forwards it unchanged (`core/OrderRouter.js:149-183`), and the Alpaca adapter serializes it with `price.toString()` (`brokers/AlpacaAdapter.js:495-508`). The isolated fixture runs the actual pinned FVG level producer and actual Alpaca order method and captures `type: "limit"`, `limit_price: "100.005"`, `time_in_force: "day"`.

Consequence: Alpaca rejects that request instead of accepting the selected entry. The current official [Alpaca placing-orders documentation](https://docs.alpaca.markets/us/docs/orders-at-alpaca), checked during this review, specifies at most two decimals for limit prices at or above $1 and four below $1, with rejection beyond those increments. The adapter handles HTTP 422 as a definite rejection (`brokers/AlpacaAdapter.js:529-532`); the executor settles the saved order as rejected (`core/OrderExecutor.js:107-110`). The ORB wrapper has already consumed the signal (`core/StrategyOrchestrator.js:1870-1871`), so the selected opportunity is lost rather than retried as an executable equivalent. The simulated path accepts the same unquantized numeric limit, creating a paper/live discrepancy.

Scope qualification: the candidate's current `config/settings.json:3592` sets `entryLevel` to `top`. This demonstrated failure is conditional on the explicitly supported `middle` setting; it is not a claim that every current top-level entry fails. No configuration was changed. The fixture captured outgoing request bytes using an HTTP double; it did not contact Alpaca or claim an observed venue rejection. The venue outcome is independently supported by the current official documentation.

Required repair boundary: identify the existing instrument/venue price-precision owner and make the produced limit valid without exceeding the strategy's buy/sell price bound. Keep sizing, saved intent, simulated fills, and real submission consistent. This review does not prescribe an arbitrary rounding policy, replace a limit with a market order, or authorize configuration changes.

**Verified alternatives and coverage.**

- The selected-winner output preserves both fields; it does not borrow an opposing/supporting strategy's limit. The normal live route uses `entryPlan || exitPlan` and passes the entry plan to `_submitBrokerExecution` (`core/OrderExecutor.js:3573,3932`).
- Resting orders already count toward occupied symbols (`core/OrderExecutor.js:55-65`) and reserve their unfilled portion of planned capital (`core/StateManager.js:890-908`). A separate missing-capital-reservation finding is not supported by this candidate.
- The paper/replay path distinguishes orders by explicit `order.simulated === true`; route labels alone do not drive the new evidence producer (`core/OrderExecutor.js:281-283`). Saved terminal simulated evidence is retained as the retry source (`:241-243`).
- Native candle snapshots contain canonical OHLC, broker, symbol, interval start/end, and copied scoped history (`core/TradingLoop.js:1030-1061`). The candidate's bar-start fence rejects bars that began before submission (`core/OrderExecutor.js:257-260`); the reproduction uses a later bar and does not depend on historical look-ahead.
- Webhook transport refuses resting limits before submission because it cannot own their pending/read/cancel lifecycle (`core/OrderExecutor.js:991-997`). That refusal is explicit, not a silent market substitution.
- The replay end path invokes saved-order cancellation before final position close (`core/BacktestRunner.js:416-434`), with the runner binding at `run-empire-v2.js:3618`.

**Verification receipt.**

Parent granted the serial helper slot before execution. Exact command:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/independent-orb-review/fixtures/orb-review.cjs --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/independent-orb-review/fixtures/candidate-sources.json -- node ogz-meta/inbox/codex/2026-12-16/startup-ownership/independent-orb-review/fixtures/orb-review.cjs
```

Exit code **0**. Full output: `probe.log`; fixture: `fixtures/orb-review.cjs`; immutable source bundle: `fixtures/candidate-sources.json`. The fixture verifies every bundled source hash before evaluating the whole unchanged module. Its deliberately narrow doubles are module dependencies, state persistence, final fill accounting, and HTTP. The real reconciliation methods and the real FVG/adapter producers are exercised. This is not an end-to-end StateManager/applyFill/journal test or a real timer/load-frequency measurement. The launcher reports a disposable snapshot with host runtime, credentials, and network excluded.

**Remaining gaps and activation limits.**

No live broker, PM2, external account, operator state, transition journal, recovery hold, runtime configuration, index, stage, commit, or paid Mercury operation was touched. No full runner or customer dashboard proof was performed. No claim is made about exchange queue priority, partial-fill likelihood, liquidity, or calibrated strategy profitability; a full-fill-on-touch simulation is only the implemented model.

The separate startup/session repair is excluded from this candidate and is not certified by this independent review. The candidate's base SessionRouter counts active trades rather than unresolved entry orders at its force-flatten/boundary checks (`core/SessionRouter.js:489-530`). TtpCutoffEnforcer cancellation uses the broker router or returns skipped when management is disabled (`core/TtpCutoffEnforcer.js:587-597`), whereas these simulated pending orders are local. Session handoff/cutoff ownership and expiry therefore remain integration boundaries to prove with the applicable owning repair; this receipt does not turn those unexecuted paths into an additional clean result or claim they were fixed here.

Review completeness: the whole five-file diff and relevant producer, submission, reservation, event, reconciliation, cancellation, and startup/cutoff callers were inspected. Focused synthetic counterexamples were executed for the two findings. The candidate needs correction and another independent review before it can be called clean under the user-authorized Astra substitution for unpaid Mercury. Source review and an atomic commit, if later approved by their evidence gates, do not authorize runtime activation.


Delivery archive note: complete large source pins and logs are retained losslessly as `.gz` files. Original names, sizes and SHA256 values in this report describe the decompressed bytes. Before reproducing a historical command, decompress its named JSON fixture back to that original path; the isolation launcher itself does not accept `.gz` fixture arguments. The parent entry packet records the archive manifest.
