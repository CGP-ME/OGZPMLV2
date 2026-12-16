Independent review of LIMIT entry intent — candidate v5, 2026-12-16.

**Disposition: no remaining actionable defect found for the reviewed LIMIT contract in this exact candidate, within the source and isolated boundaries below.** The v4 paper-mode and wind-down caller omissions are corrected. The connected symbol-queue cancellation boundary is also covered by an exact caller-method receipt. This is not a whole-bot verdict, real broker acceptance proof, proof of actual position/exit persistence, or runtime activation approval.

Question: “How can the selected LIMIT entry behave differently from its declared venue order through native submission or paper/replay settlement, or cost money in production?”

Base `0ecb0459b3522d1e2a6bc832bc014eb2969047f2`; candidate `bb0f0418bb33e2db5ca38ea0690a61e3dbbbedd9`. The nine-file diff contains 357 additions and 37 removals. Only SessionRouter, TradingLoop and the runner differ from v4 `6dc176856405d5d1c4a9509546b6c52435997b3d`. The complete three-file delta was read, along with the actual construction, candle capture, queues, entry guards, scheduled cancellation and alternative backtest caller. Source identity is independently captured from `git show` in [review-source-identity.json](review-source-identity.json), with exact sizes, blobs and SHA256 values for all 18 supporting files.

| Changed caller source | SHA256 |
| --- | --- |
| `core/SessionRouter.js` | `6aaedf145ebcb95869a38028877cb038787eb355afc53bc10a6d32411dbb05ff` |
| `core/TradingLoop.js` | `c2f421e187e1b7ebdf84fdd29fb72a3940a26d7ae458c0525bdd8ea00d9bb022` |
| `run-empire-v2.js` | `da05cc78b7a7a08cffa375d29341ccebeb36671416a6217372a4ac35790ea48a` |

Executor is byte-identical to independently probed v4: blob `60fe9044450add871a8844dd19ae1fe82577403e`, SHA256 `25d3a5a60cdda7e5f84388e22e344b574c4cbd416754887487634999f3df03cd`. Its native submission, price planning, saved lifetime and order-worker changes therefore retain their previous exact-source review coverage. No author fixture, report or result was read to form this verdict.

The actual mode producer now passes `resolvedConfig.config.mode.paperTrading` to TradingLoop at `run-empire-v2.js:1399`. The probe evaluates the complete actual constructor context expressions for both Executor and TradingLoop, rather than injecting an unwired flag. In paper mode both contexts receive `true`; backtest and live cases retain their actual respective flags.

The accepted-order candle now enters reconciliation inside TradingLoop's existing symbol queue, before its entry-eligibility check (`core/TradingLoop.js:1063–1085`). Runner no longer discards that candle at the earlier analysis gate (`run-empire-v2.js:3261–3277`). The moved guard still calls the same runner/SessionRouter entry owner and returns the same blocked-entry result. Independent execution guards remain in runner `executeTrade` at lines 3344–3357 and Executor at line 3241. Thus receiving evidence for an existing order does not grant a new entry during wind-down.

Force-flatten now awaits `tradingLoop.waitForPendingOperations()` before reading and canceling accepted orders (`core/SessionRouter.js:576–596`). That existing queue drain at `core/TradingLoop.js:1006–1009` covers a captured candle held behind earlier symbol work. The order worker's separate FIFO remains unchanged from the v4 receipt. Runner source captures completed input before asynchronous dispatch at `run-empire-v2.js:960–1007`; the fixture changes the live frame after capture to check that the queued operation uses its original candle.

The [focused exact-source fixture](fixtures/wind-down-caller-v5.cjs) and [complete log](wind-down-caller-v5.log.gz) establish these eight outcomes:

| Case | Observed outcome at the tested boundary |
| --- | --- |
| Actual paper constructor, normal cycle | Morning resting buy LIMIT receives one 10-share fill at 95 from the eligible later candle. |
| Actual paper constructor, soft-stop phase | The same accepted order fills once; new-entry analysis returns the existing SessionRouter block. |
| Eligible touching candle queued behind busy symbol work, then force-flatten | Before release: no cancel write, no close read, one pending order. After release: original captured candle fills once before the close callback reads that fill. |
| Non-touching candle queued before force-flatten | Before release: same wait. After release: candle produces no fill, then the order is canceled and close callback sees no position recorder row. |
| Entry gate changes while the candle waits | Earlier accepted-order evidence still settles; the later analysis gate sees current force-flatten state and blocks a new entry. |
| Cancellation precedes a later candle | No later fill. This is a call-order control, not a scheduled-clock rehearsal. |
| Actual backtest constructor | Backtest flag supplies the same accepted-order settlement route and original candle event time. |
| Actual live constructor, no order | No simulated fill is created; wind-down still blocks entry. This case only checks mode/gate behavior, not live submission or an actual native fill. |

The three busy-symbol cases explicitly verify that the order worker has not yet received the candle when force-flatten starts. No cancellation flag or close read occurs while the prior symbol operation is held. For the touching cases the recorded sequence is `symbol_hold_started`, `force_flatten_requested`, `symbol_hold_released`, `accounting_fill`, `force_close_read`, `force_flatten_completed`. For the non-touching case, `cancel_requested` follows release and precedes the close read. Every case finishes with zero pending orders, zero order workers and zero symbol queues. These observations prove call and evidence ordering under the stated fixture boundaries, not a real liquidation.

The caller probe uses exact methods parsed from immutable source via Acorn, with SHA256 checks before invocation. StateManager order-progress methods and the existing MarketCalendar/FeeModel modules are real. Locking and state transaction writes are in-memory fixture implementations. `_completeTradeExecution` is an explicit accounting recorder that calls the real order-progress writer; `_forceCloseSourceTradesThroughExecution` is an explicit close recorder. Transition metadata methods are fixture boundaries. The normal analysis cases use one candle of history and exit at the real warmup branch after settlement. The recorder deliberately does not expose synthetic positions to TradingLoop's separate exit subsystem. Consequently this probe does **not** verify real StateManager active-position persistence, actual exit execution, a full strategy selection, saved disk recovery, or a complete runner/backtest lifecycle. Those need their own receipts; they are not implied by the table or trace names.

The first v5 fixture run exited 1 after an eligible fill because its synthetic `getTradesBySymbol` implementation exposed the recording row to real `_analyze`, which correctly invoked the unprovided `_checkExitsOnly` method. The exact failed [fixture](fixtures/wind-down-caller-v5-fixture-boundary-failed.cjs) and [log](wind-down-caller-v5-fixture-boundary-failed.log.gz) are preserved. The correction separates that recorder from the untested exit subsystem, matching the v4 caller fixture's declared accounting boundary. No production source was altered to resolve this failure. The final receipt retains the limitation rather than claiming exit verification.

The prior reports remain part of this review's history and scope:

- [v3 review](../final-v3/README.md) covers the complete original eight-file diff, native request construction, supported venue price rules, LIMIT selection/planning and DAY/GTC simulator boundaries. Its direct cancellation counterexample remains preserved, but its scheduled caller reachability statement must be read with [the explicit caller qualification](../final-v3/CALLER-QUALIFICATION.md).
- [v4 review](../final-v4/README.md) preserves the direct-order-worker correction receipt, actual mode-construction counterexample and wind-down gate counterexample. Those two caller findings are resolved by this v5 source and receipt. The old findings are not silently deleted.
- The broad v3 and direct-worker v4 receipts are not relabelled as new v5 runs. Native code and the v4 Executor are byte-identical here. The v5 rerun focuses the changed callers and symbol queue.

Additional source examination confirmed BacktestRunner supplies captured decision input at `core/BacktestRunner.js:499–525` and awaits normal cycles before exhausted-symbol cancellation at lines 539–550, with the current runner bindings at `run-empire-v2.js:3582–3598`. A source search found the production TradingLoop construction in the runner and its actual calls through that runner; no missing `ctx.runner` producer was found for the relocated guard. The existing per-venue execution boundary, explicit webhook LIMIT refusal, price increments, saved lifetime, native partial-fill truth and simulator limits are unchanged by v5. No broader runtime, liquidity, buying-power or profitability conclusion is drawn.

Remaining limits include actual broker acceptance/fills, live deployment and environment, full position/exit ledger effects, real disk restart, a complete native-stream replay through final accounting, and market microstructure. The OHLC simulator's assigned full quantity is not proof of queue priority, liquidity or real partial fills. This review found no further actionable defect in the one declared LIMIT contract after examining those named boundaries; it does not certify every trading behavior.

The corrected helper exited 0. All 887 lines / 25,699 bytes were read in two complete ranges (1–450 and 451–887); SHA256 `0b37e6f68660d4eedf03b6a664ffa6383091ab1c20390e006af88331d0d9dd64`. All fixture/source/failure hashes are in the identity manifest. Both runs used the mandatory isolation launcher and the parent's serial slot, released immediately after completion:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/limit-entry-independent-review/final-v5/fixtures/pinned-callers-v5.json --fixture ogz-meta/inbox/codex/2026-12-16/limit-entry-independent-review/final-v5/fixtures/wind-down-caller-v5.cjs -- node ogz-meta/inbox/codex/2026-12-16/limit-entry-independent-review/final-v5/fixtures/wind-down-caller-v5.cjs
```

No production source, shared documentation, index, commit, branch, PM2, environment, settings or runtime state was changed by this reviewer. No provider or broker calls occurred. Branch remained `codex/archive-legacy-env`; inherited dirty work was preserved. Parent owns delivery and any separately authorized activation.


Delivery archive note: complete large source pins and logs are retained losslessly as `.gz` files. Original names, sizes and SHA256 values in this report describe the decompressed bytes. Before reproducing a historical command, decompress its named JSON fixture back to that original path; the isolation launcher itself does not accept `.gz` fixture arguments. The parent entry packet records the archive manifest.
