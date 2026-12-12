# Independent report: position management, accounting and reconciliation

First independent version, completed 2026-12-12 UTC from research and isolated diagnostics on 2026-12-11–12. Frozen before any peer/prior audit comparison. Parent owns comparison, delivery and any subsequent implementation authorization.

The normal native broker path has durable order ownership and a substantially coherent State/journal accounting boundary. The isolated multi-fill cases preserve the remaining quantity, aggregate the complete position's result, allocate entry fees and avoid duplicate accounting on journal retry. That does not make every consumer agree with the completed result, or establish that live exposure will be managed after restart. The material gaps are described below with their conditional triggers and evidence limits.

## Scope, source identity and proof

This investigation follows an already owned position through strategy-specific management, order/fill outcomes, final accounting, learning/reporting, broker reconciliation and session switching. It does not reopen configuration/bootstrap design, calibrate trading values, select a universal exit policy, implement repairs or add controllers.

Original source baseline was branch `codex/archive-legacy-env`, HEAD `b5a0e5d936b5da06fe21492626b0f113c06c9fae`. The working tree contained ten inherited tracked modifications. The parent subsequently advanced HEAD to the documentation-only commit `03c585502445a6541e06b2c666665b052be676aa`. Actual inspected working-source bytes are pinned individually in `SOURCE-MANIFEST.json`; a commit hash alone would omit the inherited production edits. At the recorded baseline recheck, the index was empty, all inspected source hashes matched, and nine of the ten inherited whole-file hashes matched dispatch. `CHANGELOG.md` was the exception following the parent's documentation work. This lane did not change it.

Primary source identities are:

| File | SHA-256 of inspected working bytes |
|---|---|
| `core/OrderExecutor.js` | `20a6206ae7a9cd1da652fb12e232e627413bff045fea1f4a547b8f47f246cdec` |
| `core/StateManager.js` | `f401ef19dc7637fc3e4338f7b0edf9c65394379f8ff7fc20fbff38f56412febf` |
| `core/ExitContractManager.js` | `e6a6bf6cc69afc08b346c41754c82de9c19e239fcd71a6c25d6d5b8b8ecd64bb` |
| `core/ProfitExitPlanner.js` | `0d51678b5746e5b15811550560a4d6f06834435a94812b70ad25b04fda5f2ef3` |
| `core/PolicyBuilder.js` | `a60fc316131b44d50b6f665f2bc423cc18eaa1e0b391e4ec96e2248ea8afeaa6` |
| `core/SessionRouter.js` | `75c6285df4c9db67f41589d3f3e1da6ee7c6a4e73caa19256d029141a6c8f563` |
| `core/TtpCutoffEnforcer.js` | `f4a7ad5ff859b1d5f058014a0dd7f8987fcf0984728fff093cb74ee0d07b45ac` |
| `core/TradeJournal.js` | `b44734bdbc0db3f415c8a6da94b2472e03fa87f413bd3eeacdb21a79e7c51e97` |
| `core/TradeJournalBridge.js` | `d0018f5a26d42fc3e8c0b58125e815e3c5d9ac435f513d08e7ed66a74570e4e5` |
| `run-empire-v2.js` | `ed07be9a56a21823e9c4bb27c170d229d4414c5c9b320da9f136d9c5a221739e` |

Every additional source citation resolves to the SHA-256 and actual inspected ranges in the manifest. `ARCHITECTURE.md` maps the complete path and all sixteen registered strategy handoffs. `COVERAGE.md` gives the full read record, diagnostic inventory, observed configuration values and remaining limits. `receipts/FREEZE.json` pins this first version and its evidence files.

Three proof levels are kept separate:

- **Source:** a current producer/caller/consumer path was traced. This establishes reachability under its stated configuration, not deployment.
- **Isolated:** real production methods ran through the required disposable isolation launcher with synthetic positions and mocked external boundaries. This establishes that method behavior for those inputs.
- **Live:** no live broker, paper runtime, provider, PM2, real journal/bank, browser or customer-visible verification was performed. There are no live-proof claims here.

## Correct behavior and contrary evidence

| Behavior | Evidence and practical limit |
|---|---|
| Strategy owns the position's exit rules | Winner contract and timeframe flow through `StrategyOrchestrator.js:2776–2845`, frozen policy and State. Donchian and TSM retain channel/ATR/return-based semantics rather than receiving a universal fixed target. All sixteen handoffs are mapped. No profitability claim follows. |
| Exit quantity belongs to the position | `OrderExecutor.js:2726–2896` uses owned remaining quantity/unit and refuses a mismatched explicit trade ID. Native request ownership and one pending exit prevent ordinary duplicate requests. This lane did not re-audit entry arbitration's one-trade-per-asset enforcement. |
| Unknown execution is not treated as a fill | Durable client order/context precedes dispatch; unknown evidence retains the position, broker order and pending exit. Rejected zero-fill evidence releases the order without reducing the position. Both are isolated cases. |
| Broker cumulative fills are applied incrementally | Native reconciliation validates identity and monotonic quantities/notional, computes deltas, and commits State plus broker progress and journal receipt together. The long/short two-leg cases end at net −40 from gross +30 then −70. |
| Whole-position pattern result is available | Main pattern outcome is emitted once from `closeResult.completedTrade` (`OrderExecutor.js:5081–5084` and short counterpart). The synthetic sink receives −40 dollars/−4%, matching State. TRAI is a separate path and is inconsistent (F1). |
| Fees can be allocated correctly across journal legs | Real TradeJournal produces +28.4 and −72.4 after entry fee 2 and two exit fees of 1, reloads to no open trade and balance 9,956, and deduplicates an existing fill. This proves arithmetic and local rebuild for supplied fees, not broker fee fidelity. |
| Journal retry does not repeat State accounting | A first failed journal delivery and successful retry leave one completed State position. This durable guarantee does not extend to all later callbacks (F8). |
| Switching refuses ambiguous exposure | SessionRouter requires explicit broker snapshots and verified scope, blocks on positions/orders, and preserves recovery-required transition evidence after uncertain side effects. Flat live admission and narrow same-session simulated-paper restore succeed in seeded method tests. Automatic live-exposure restart remains absent (F6). |
| Cutoff does not declare false flatness | In the orphan race fixture both passes report `brokerFlatVerified=false` and keep failures. The defect concerns repeated order ownership, not a false flat report (F5). |
| Broker-flat reconciliation can avoid fictional PnL | `StateManager.js:1919–1982` represents local removal after broker-flat evidence as non-financial reconciliation with `verifiedFill:false`, rather than manufacturing a profitable fill. |
| Flat-account PnL comparison is scoped and report-only | RiskManager separates live from simulated scope, uses a baseline before comparing changes, and consumes separate net reconciliation PnL. It is not an authorized automatic halt/flatten controller. |

## Findings

Priority indicates potential consequence when the stated trigger occurs; it does not assert the optional path is selected in the running bot. F6 is a recovery-policy gap with a correct fail-safe refusal, rather than a request to weaken that refusal. F8 is a durability gap demonstrated with an injected interruption, not proof that its injected exception occurs on normal valid input.

| ID | Priority and class | Material conclusion | Proof |
|---|---|---|---|
| F1 | P1, consumer inconsistency | TRAI consumes the first exit leg as the position outcome and can learn a win from an eventual loss. | Source + isolated, both directions; one order with multiple fills also reproduced. |
| F2 | P2, conditional partial-profit lifecycle | Canceled partial-tier handling depends on observation timing; a tier may become stranded or be resized from the remaining position. | Source + isolated, tier settings explicitly enabled. |
| F3 | P2, strategy exit transport | Configured regime invalidation requires entry/current `regime` fields that the mapped indicator transport does not produce. | Source + isolated consumer contrast. |
| F4 | P1, persistence gap | Trailing/MFE changes remain only in memory until another State save. Abrupt death can restore the older stop. | Source + isolated disk-byte comparison. |
| F5 | P1, conditional cutoff order race | Broker-only cutoff liquidation bypasses durable execution ownership and may submit another close before the first cancellation is final. | Source + isolated mock race; real venue outcome unverified. |
| F6 | P1, exposure recovery gap | Restored live positions/orders block initial activation before the normal order worker and exit monitor start. | Source + seeded admission methods, not whole-process restart. |
| F7 | P2, optional webhook economics | Confirmed webhook exits use the decision price without requiring actual fill price/notional. | Source only; selected route/provider semantics unverified. |
| F8 | P2, post-fill delivery gap | State/journal can commit while later performance/risk/TRAI callbacks are lost; native retry does not replay them. | Source + injected callback failure. |
| F9 | P2, latent accepted policy | ATR-multiple target is accepted/frozen but has no mapped executable target calculation. | Source + seeded policy/planner; not a current exposed default. |
| F10 | P2, metric semantics | Journal dashboard trade count/win rate count closed fills rather than completed positions. | Source + real journal aggregate; browser unverified. |

### F1 — TRAI learns from the first exit leg instead of the completed net position

**Trigger and path.** A trade has a pending TRAI decision, and its exit produces more than one fill. This can occur with one ordinary full-exit market order; partial-profit configuration need not be enabled. SELL calls `recordTradeOutcome` with the current leg's `profitLoss`/`pnl`, then unconditionally deletes the pending decision (`OrderExecutor.js:5217–5267`). COVER does the same (`5747–5803`). The call is not conditioned on `closeResult.completedTrade`. `TRAIDecisionModule.js:1103–1128` forwards the outcome, and `trai_core.js:755–795` passes its PnL into pattern memory.

**Isolated observation.** An owned 10-share position at 100 closes 3 shares for +30, then 7 for −70. State and the main completed-position pattern sink receive −40/−4%. TRAI receives only +30/+10%. Both long and short cases reproduce it. A single full exit order with two cumulative broker observations reproduces it without enabling tiered exits. The receipt cases are `two_exit_position_long`, `two_exit_position_short` and `one_full_exit_order_two_broker_fills`.

**Consequence.** The TRAI consumer can record the wrong sign, dollars and return for the decision it is learning from. Even a single fill sends gross rather than the completed net result. Deleting the pending entry also makes a false/skipped learning response non-retryable through that pending map.

**Contrary evidence and limit.** Main completed-position pattern learning already uses the accounting owner's completed result. State's multi-leg arithmetic is correct in these cases. External learning is a recording mock in the diagnostic; no real learned bank or paid model was used. The actual TRAI downstream path was verified statically.

**Required acceptance proof.** For both directions and a single order with multiple fills, every position-level learner must receive exactly one completed net outcome with the original entry basis and correct scope. A rejected/failed learning write must remain distinguishable from a completed delivery. Verify fees and restart/interruption without replaying the State fill or creating a second outcome. Any change must repair this producer/consumer contract rather than mask the first-leg value.

### F2 — Canceled partial-tier behavior changes with broker observation timing

**Trigger and path.** A profit tier requests 3 of 10 shares, fills 1, then is canceled. Native `brokerExecution.terminal` becomes `lifecycleState:'full_fill'` even if the order was canceled below its requested quantity (`OrderExecutor.js:2388–2392`). State can clear the pending intent while leaving the tier `partial`. The worker's terminal release (`267–277`) then finds no pending intent. In a different event order, `releaseExitSlot` resets the tier to idle and clears its target while retaining `filledQuantity` (`StateManager.js:3431–3490`). The planner considers idle tiers and derives their next exit fraction against the current remainder (`ProfitExitPlanner.js:279–329`).

**Isolated observation.** If the first observation already contains canceled status plus one filled share, 9 shares remain, the pending intent is null, the tier is partial with target 3/filled 1, and the next planner result is no exit. If one nonterminal fill is observed first and cancellation arrives separately with no new quantity, the tier becomes idle with target null/filled 1; the planner requests 30% of 9, or 2.7 shares. The original unfinished allocation was 2. These are the two `partial_then_cancel_*` cases.

**Consequence.** Broker polling timing changes the partial-profit policy's economic effect. One path leaves an unfinished tier unavailable; the other recomputes its allocation from a smaller position instead of preserving the original target remainder. Other stop/invalidation exits can still close the position.

**Contrary evidence and limit.** A successful tier receiving 1 then 2 shares marks the tier complete, leaves 7 shares and clears pending correctly (`successful_two_fill_tier`). All inspected tier and scale-out settings are disabled; the fixture deliberately enables tiering. This is not evidence of a currently active live tier strategy. Similar scale-out state has related reset code, but the diagnostic proves tiers specifically.

**Required acceptance proof.** The same fill/cancel history must produce identical final state and next eligible action whether observed together, separately or after restart. Define the strategy's intended remaining allocation explicitly, and preserve completed/unfinished quantities across terminal order states. Cover cancel-with-fill, zero-fill rejection, full tier completion, duplicate evidence and another strategy stop taking precedence. Do not add a new controller or choose a new allocation policy silently.

### F3 — Regime invalidation lacks its required entry/current data

**Trigger and path.** MarketRegime and RSI2 contracts include `regime_change`. ECM requires both `trade.entryIndicators.regime` and `indicators.regime` (`ExitContractManager.js:509–515`). The current IndicatorEngine snapshot's indicator object has no regime (`core/indicators/IndicatorEngine.js:418–475`). TradingLoop adds volatility/trend, but stores detected regime separately as `ctx.marketRegime` (`TradingLoop.js:1984–1991,2080–2094`). OrderExecutor captures the indicator object directly at entry (`4151,4427`), and the exit path uses the owning-frame indicator object (`TradingLoop.js:1083–1119`). No mapped producer carries the required regime values into those two fields.

**Isolated observation.** A production-shaped trend-only entry/current pair does not invalidate. Supplying explicit entry `regime:'bull'` and current `regime:'bear'` triggers the same real ECM method. The consumer branch works when its missing transport contract is supplied.

**Consequence.** The configured regime exit can silently remain inactive while the strategy's other stop, target or hold checks continue. Trend is not interchangeable with regime without an explicit definition.

**Contrary evidence and limit.** The regime detector runs and its separate context value can inform other strategy logic. The defect is the mapped exit data path, not a claim that the detector never computes a regime. The fixture seeds inputs; it is not an end-to-end candle replay or proof of current live strategy selection.

**Required acceptance proof.** Capture the strategy's defined entry regime and current owning-timeframe regime through their actual producers. Demonstrate unchanged-regime hold and changed-regime exit for each selecting strategy, with missing evidence surfaced explicitly. Preserve strategy identity and do not substitute trend labels as a guessed repair.

### F4 — Stop progression and excursion updates are not immediately durable

**Trigger and path.** `getTradesBySymbol` returns the stored mutable trade objects (`StateManager.js:4131–4144`). TradingLoop passes those to `updateMaxProfit` and exit checks. ECM writes max-profit/trailing/break-even fields directly (`ExitContractManager.js:628–675,737–907`). That check has no State transaction/save. State's persisted active-trade snapshot and save path are separate (`StateManager.js:2599–2609,4308–4365`).

**Isolated observation.** With target/hold disabled and trailing enabled, a 100 entry marked at 110 updates the in-memory stop from 98 to 109.34 and max profit from 0 to 10%. The State file bytes are unchanged, retaining stop 98, max profit 0 and trailing inactive. This is `trailing_persistence_without_later_transaction`.

**Consequence.** An abrupt stop between that mutation and a later State save can restore weaker protection and older excursion evidence. Narrow simulated-paper restoration can resume those positions; live startup currently blocks exposed accounts (F6), which changes how this risk manifests there. Concurrent state replacement is another reason to avoid relying on unmanaged mutable references, but no separate race was reproduced.

**Contrary evidence and limit.** A later State transaction may persist the mutated object, and normal shutdown calls `saveState` (`run-empire-v2.js:3933`). This is not proof of inevitable loss on every shutdown. The diagnostic compares actual disposable file bytes; it does not kill a real process or simulate storage failure. Break-even shares the mutation pattern statically; the executed case proves trailing and MFE.

**Required acceptance proof.** Establish one State-owned persistence boundary for accepted stop/excursion changes, preserving monotonic direction-aware protection and trade revision/identity. Demonstrate restore immediately after a stop advance without an unrelated fill/save, including ATR/channel/BE cases where selected. Do not invent a stop or loosen frozen policy to compensate for missing state.

### F5 — TTP broker-only liquidation lacks durable cancellation/fill ownership

**Trigger and path.** Conditional native live stock cutoff enforcement finds a broker position with no local owned trade. `TtpCutoffEnforcer.js:685–716` submits a direct market close through OrderRouter with shares/reason options, without the normal State intent/client-order execution context. On a later pass, `cancelAllOpenOrders` treats the adapter cancellation acknowledgement as cancellation success (`OrderRouter.js:336–414`), then cutoff reads positions and may submit another direct close. It does not obtain the first order's final execution evidence through the durable worker.

**Isolated observation.** A mocked broker retains a 10-share position while a cancel acknowledgement precedes final execution. Two real enforcer passes through real OrderRouter submit two sell-10 requests; the second follows one cancellation acknowledgement. The fixture's broker model leaves both potentially fillable until separate final evidence. Both passes correctly report not flat and retain failures. Case: `cutoff_orphan_cancel_ack_before_final_execution`.

**Consequence.** If a real venue's first close remains executable or its final fill is not yet reflected in the position snapshot, a replacement can over-close/reverse exposure. The emitted direct orders also lack the normal durable reconciliation receipt on interruption. This is a modeled reachable race, not an observed broker over-sell.

**Contrary evidence and limit.** Normal owned exits use durable client-order identity, preserve unknown orders and re-read execution after cancel acknowledgement. The enforcer honestly verifies flatness and maintains quarantine. Its runner activation is conditional (`run-empire-v2.js:1360–1395`); current runtime settings and real broker timing were not inspected. The diagnostic supplies a broker-only position deliberately.

**Required acceptance proof.** Broker-only close attempts need durable identity and final cumulative execution ownership before any replacement action. Exercise delayed cancellation, fill during cancellation, stale position snapshot, unknown submission, restart and repeated cutoff passes; the same source exposure must not create two independently fillable close amounts. Preserve explicit mismatch evidence and operator-approved broker action scope. This report does not authorize a new liquidation controller.

### F6 — Live exposure blocks startup before automatic management is available

**Trigger and path.** Initial SessionRouter activation sees any live broker position or open order. `_reconcileBrokerRestBeforeActivation` rejects it (`SessionRouter.js:1411–1478`). The startup failure path in `run-empire-v2.js:1973–2024` returns before native order reconciliation and exit-monitor startup at `2068–2109`. An existing local trade is not a live-restoration exception. Intentional shutdown also does not flatten all exposures (`3836–3957`).

**Isolated observation.** A broker position plus a supplied local owned trade, and separately a broker open order, both produce `SESSION_BROKER_RECONCILE_FAILED`. Flat live admission succeeds. A specifically seeded prior same-session paper scope with simulated local positions and no pending exit is allowed. These are method-level admission checks with a synthetic transition store.

**Consequence.** A restart after an owned live entry/order can leave the process alive but its normal automatic order/exit management unavailable until an explicit recovery procedure establishes acceptable state. A status process being online is not proof that the position is managed.

**Contrary evidence and policy boundary.** Refusing to switch into an unverified account is correct, and failure evidence remains visible. Weakening the flat-account guard would be unsafe. This finding identifies the unsupported live-restoration lifecycle, not a claim that every exposure should be adopted or flattened automatically. SessionRouter activation may itself be disabled under standing doctrine; actual runtime activation was not inspected.

**Required acceptance proof and unresolved question.** Trey must select the authorized recovery behavior for verified existing exposure: which positions/orders may be restored and managed, which require operator reconciliation, and how source account identity is established. The chosen procedure must prove order status, quantity, account/mode, frozen strategy ownership and exit-monitor availability before admitting new entries. A controlled full restart rehearsal is required after that decision; no such rehearsal occurred here.

### F7 — Webhook fill proof omits execution price while accounting uses the mark

**Trigger and path.** The optional webhook route returns terminal fill status, quantity and order ID. `_extractWebhookFillProof` accepts those fields without price or cumulative notional (`OrderExecutor.js:1011–1059`). The success object retains the surrounding decision `price` (`3826–3835`), and the downstream completion path uses that context price for economics. A broker-flat/full-exit confirmation does not reconstruct an execution price.

**Consequence.** If the actual fill differs from the decision mark, confirmed local PnL, fees based on notional, and downstream learning/reporting can use a fictional execution price even though quantity is correctly reduced. For a 100 decision mark and 95 actual sale, the missing execution evidence matters directly to dollars realized; this example illustrates the source path and was not a provider replay.

**Contrary evidence and limit.** Unconfirmed webhook acceptance remains pending with `stateMutationSucceeded:false`; a “no open positions” response uses non-financial reconciliation rather than a made-up fill. Native broker evidence does supply cumulative notional/quantity and therefore actual incremental prices. No current webhook route enablement, response payload, provider contract or live call was read/tested. This finding is static and conditional.

**Required acceptance proof.** A confirmed economic fill must carry authoritative execution quantity and price/notional, identity and cumulative/dedup semantics through the actual webhook contract. Accepted-but-unpriced outcomes must remain visibly unpriced/unreconciled. Test price improvement/slippage, partials, duplicates and terminal broker-flat responses without inventing accounting data.

### F8 — Post-fill consumer interruption is outside durable retry

**Trigger and path.** State has committed the fill and broker cumulative progress, then a process interruption or later callback failure occurs. Native reconciliation retries journal receipts (`OrderExecutor.js:190–214,216–298`) but sees no new fill delta on retry. Performance and subsequent risk/TRAI callbacks run after State commit (`5081–5267` and short counterpart) without a corresponding persisted delivery record for each consumer.

**Isolated observation.** The fixture injects a throw from `performanceAnalyzer.processTrade` after successful accounting and journal delivery. It then retries the same broker evidence. State contains one +100 completed position, journal and main pattern each received one event, performance/risk/TRAI received none, and the broker order settles. Case: `post_fill_consumer_exception_retry`. The injected exception is an explicit synthetic boundary; it is not evidence that normal PerformanceAnalyzer input throws.

**Consequence.** Accounting can be correct while risk observation and learning/reporting miss the fill. Later flat-account comparison may report unexplained differences because a scoped net fill callback was lost. Process death at the same boundary has the same missing-replay concern, but full restart recovery was not executed.

**Contrary evidence and limit.** Durable journal delivery is already retried and idempotent. Main State accounting is not duplicated in this diagnostic. Some consumers may be intentionally non-authoritative/transient; that policy must be labeled rather than implying they have journal-level guarantees.

**Required acceptance proof.** Identify which consumers require eventual delivery and make their completion/dedup evidence belong to the durable fill lifecycle. Demonstrate interruption at each required boundary, recovery without a new fill delta, exactly-once economic application and clearly labeled best-effort consumers. Do not hide the error with a log-only catch or repeat the financial fill to resend notifications.

### F9 — Accepted ATR-multiple target mode has no mapped target evaluator

**Trigger and path.** A contract selects `tpMode:'atrMultiple'` and a positive `tpAtrMultiple`. PolicyBuilder accepts and freezes that mode while `takeProfitPercent` becomes null (`PolicyBuilder.js:179–203`). The active contract-profit planner and TakeProfitChecker operate on percentage targets; no mapped consumer resolves ATR × multiplier to a target price (`ProfitExitPlanner.js:317–329`; `exit/TakeProfitChecker.js:1–38`).

**Isolated observation.** The fixture freezes mode `atrMultiple` with multiplier 2; its frozen percentage target is null. With a favorable 20% move, the planner returns no profit exit. The fixture does not claim a particular ATR threshold was crossed: the missing calculation is precisely why no such target can be established by this path.

**Consequence.** A syntactically accepted selected policy can behave as target-off while retaining an ATR-target label. Other stops, trailing and hold/invalidation still apply.

**Contrary evidence and limit.** No inspected current default or hot-edit selector exposes this mode; the diagnostic seeds it deliberately. Donchian and TSM intentionally select target-off and are not defects. ATR stop/trail mechanisms do exist. `partialExit.remainderTrail` likewise survives metadata without a mapped post-partial mode change, but was not independently exercised as a full alternate-trail lifecycle.

**Required acceptance proof.** Either the authorized selectable policy must produce its defined ATR target using the owning period/history and frozen policy, or unsupported selection must be identified before a position relies on it. Do not implement a guessed ATR period/anchor or replace intentional target-off strategy behavior.

### F10 — Customer-facing trade statistics currently use closed-fill units

**Trigger and path.** One position closes in several fills. TradeJournal stats count each persisted closed fill as `totalTrades`, wins/losses and today's trades (`TradeJournal.js:150–155,476–534`). Bridge account reports forward those rows; combined context explicitly identifies history as `all_persisted_closed_fills` (`TradeJournalBridge.js:544–569,1643–1647`). The live-report panel displays the count and win rate under trade labels (`public/js/panels/live-report.js:793–839,966–973`).

**Isolated observation.** The real journal's one losing position with +28.4 and −72.4 net legs yields two trades, one win, one loss and 50% win rate, while total net −44 and final balance are correct. Reopening the disposable journal preserves the same fill history. No browser was used.

**Consequence.** A customer may interpret completed-position win rate when observing fill win rate. Partial fill frequency can change the displayed number without changing the economic outcome of the completed position. PerformanceAnalyzer also receives per-leg callbacks, so its trade-count/percentage aggregates should not be substituted for completed-position results without identifying units.

**Contrary evidence and policy boundary.** Fill statistics are legitimate, and the backend context names the fill scope. The journal must continue to retain individual executions. This is a labeling/aggregation contract question, not an instruction to erase partials or require one preferred trading metric.

**Required acceptance proof.** Define and label fill versus completed-position statistics at producer, API and UI boundaries. Show both the row history and chosen aggregate for multi-leg long/short positions, fees, replay reload and partial-only open positions. Verify the rendered customer surface after any approved change; this lane supplies source and isolated evidence only.

## Additional boundaries that must remain visible

**Actual fees versus configured estimates.** Native reconciliation captures broker fee evidence but uses configured FeeModel cumulative estimates for the State fill (`OrderExecutor.js:243–252`). Kraken execution evidence can contain known fee values; Alpaca reports unavailable fee evidence (`kraken_adapter_simple.js:500–530`; `brokers/AlpacaAdapter.js:599–653`). The inspected settings have zero percent/per-share/minimum commissions and 0.0005 slippage. The fee-allocation diagnostic proves arithmetic for supplied fees, not that these assumptions match a real account. Keep `configured_fee_estimate` distinct from broker-settled economics. Calibration and actual account fees remain unverified.

**Manual flattening.** The inspected WebSocket command route supports pause/resume, stop editing and settings, but no general flatten command. The panel method named `closePosition` removes its display row and does not itself submit an order. No customer command should be advertised as a verified broker flatten on that evidence. A full UI/product inventory was not requested or performed.

**Optional invalidations.** `pattern_negated` has an empty branch; `sweep_invalidated` tests `direction === 'buy'` rather than State's `long`/`short` and lacks the matching short branch (`ExitContractManager.js:546–559`). The synthetic long sweep case does not trigger. These switches are absent from the inspected default contracts. They are unsupported optional behavior, not evidence that ordinary current sweep exits lack all protection.

**Runtime liveness is separate from exposure management.** The source routes some symbol failures to entry halts/manual-reconciliation traces, and shutdown saves/disconnects without universally flattening. This report neither authorizes a PM2 restart nor claims a pushed source version is active. It also does not assume broker-native stops protect every position when the process is down.

**Fourth Shape and repair scope.** Any future repair must trace the real producer of an invalid internal state rather than add another defensive throw/default. External broker/network failure needs explicit detection, exposure handling within authorized policy, symbol halt and trace. The report does not supply authority for automatic flattening where user policy is unresolved. One-trade-per-asset and strategy ownership remain constraints, not an excuse to merge different strategy exits into a universal method.

## Verification and remaining work

Two isolated fixtures completed with exit status 0, producing 13 lifecycle observations and 7 reconciliation/journal observations. They are bounded diagnostics using real production methods, not twenty complete integration tests. The exact commands, full logs, initial fixture failures and structured results are retained under `fixtures/` and `receipts/`; `COVERAGE.md` names every mocked boundary and unexamined range. Initial failures were a fixture configuration prerequisite and an overly strict floating-point equality, both corrected only in the fixture and retained in receipts.

No full replay, real state/bank import, broker/provider request, paid model/Mercury call, dependency install, production edit, git mutation, PM2 command or runtime activation occurred in this lane. No additional diagnostics are needed to freeze this evidence. Required future acceptance work depends on the chosen repair/policy and separate authorization; none is represented as completed.

The immediate handoff is the frozen independent map, report, source coverage and receipts. Parent will perform one bounded comparison at the entry-fill/owned-position boundary, maintain the shared observability/provisional registers, and own delivery. Peer comparison may add or change conclusions only through a clearly separated addendum, preserving this first independent version.
