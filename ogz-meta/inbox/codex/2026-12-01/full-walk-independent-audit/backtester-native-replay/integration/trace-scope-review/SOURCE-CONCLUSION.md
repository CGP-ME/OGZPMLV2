# Independent source conclusion — execution trace attribution

Status: source conclusion frozen before receipt review. No behavior receipt, author inventory, author repair narrative, new test, module import, provider call or runtime inspection was used for this conclusion.

Candidate tree: `8947b1cf1c716a6304471b78ea53f339d6e58023`.
Prior candidate tree: `3f5b7a6f01a2deec5d5acfa782101f454c8b3a12`.
All source references below are to the candidate tree unless explicitly labeled otherwise. The adjacent byte-exact `source/8947b1cf/` copies provide stable line references independent of the dirty working tree.

The 40 additions of `...executionScope` improve the examined main execution events: they preserve the captured entry scope or the stored position's exit scope instead of allowing TraceSpine to substitute the runner's current timeframe/account. I found no new attribution regression caused by these additions in the paths examined. The diff changes event payloads, without changing the order quantities, price calculations, accounting calls or routing decisions.

The candidate still does not establish complete execution-trace attribution. Two pre-existing paths can emit a different timeframe for the same money-changing action: the post-fill broker reconciliation event inside OrderExecutor, and TradingLoop's return event after consuming an OrderExecutor result. These are source-supported attribution defects, not evidence of incorrect order routing or a demonstrated financial loss. The distinction matters: this patch improves the main events, but it does not make every event describing the action agree.

## Source contract and why the additions work

- TradingLoop resolves the decision frame from its symbol/frame context (`core/TradingLoop.js:1263–1269`) and passes that frame, or the selected exit frame, into execution (`1908–1918`). The runner forwards it without changing it (`run-empire-v2.js:3399–3424`). Native replay actually supplies each selected stream's frame (`core/BacktestRunner.js:479–503`).
- Entry scope uses the explicit frame when obtaining the runner envelope (`core/OrderExecutor.js:616–646`). Exit scope is read from the position (`2720–2737`) and copied into the exit plan (`2792–2818`). `executionScope` then captures those six fields (`3068–3084`).
- The new scope spread precedes event-specific fields; `ORDER_EXECUTE_START` is an example (`3112–3125`). Execution passes the captured context into both the broker and simulated completion paths (`3802–3806`); `_completeTradeExecution` retains it (`3892–3915`). Successful SELL and COVER accounting traces now carry it (`4884–4906`, `5491–5513`), as do the entry and failure branches present in the complete diff.
- TraceSpine's fallback asks for the context's configured `candleTimeframe`, not the individual order's frame (`core/TraceSpine.js:142–184`). Explicit non-empty scope fields win; missing, null or blank fields are filled from the current runner (`187–206`). Its root payload copies those resulting fields (`222–241`). Thus adding the captured non-empty fields corrects the old fallback for those events.
- Trace subscribers receive the resulting payload even when console/dashboard tracing is disabled (`315–320`). When tracing and the WebSocket prerequisites are enabled, the same fields go to the console and dashboard (`278–325`). The Live Report displays the received timeframe, broker, account and mode without comparing them with a position or order (`public/js/panels/live-report.js:1050–1056,1094–1100,1116–1122`). The inspected BacktestRunner subscriber detects unsuccessful `STATE_MUTATION` events and does not filter by scope (`core/BacktestRunner.js:294–309`).

## A1 — post-fill reconciliation can attribute an owned order to the current runner frame

Classification: P2, pre-existing in both trees; relevant remaining failure of the assigned attribution behavior.

Reachable trigger: an owned broker order has a captured timeframe different from the runner's current configured timeframe, and broker evidence reports a new fill. An example is a persisted 15m order reconciled while the runner context is 1m. This is a conditional source path, not a claim that this exact configuration or incident is currently running.

The producer and consumer chain is concrete:

1. The broker route is selected for non-webhook execution outside backtest/paper simulation (`core/OrderExecutor.js:3085–3087,3802–3803`). Submission checks the owner using the captured execution scope, persists that context, and sends using the saved broker/account (`54–87`).
2. Submission invokes reconciliation (`102`), and the existing exit monitor also invokes `reconcileBrokerOrders` (`run-empire-v2.js:2598–2602`). The reconciliation scan's optional filter is by symbol, not timeframe (`core/OrderExecutor.js:110–130`).
3. A positive unapplied broker fill calls `_completeTradeExecution` with `order.context` (`212–245`), then checks the accounted quantity (`246–250`). The candidate's resulting main accounting event carries that stored execution scope.
4. The subsequent `BROKER_EXECUTION_RECONCILED` event supplies symbol and broker-order identifiers, status and quantities, but omits the captured timeframe/broker/account/asset/mode and trace/signal/decision IDs (`278–280`). TraceSpine therefore stamps current runner scope (`core/TraceSpine.js:142–206`). The same completed fill can have a 15m main accounting event followed by a 1m reconciliation event.

Consequence: the trace associates a real fill/accounting confirmation with the wrong analysis frame; if current and stored account scope differ, the omitted fields can likewise receive current scope. The timeframe case alone is enough to establish misleading attribution without assuming an account transition. The omitted correlation IDs also weaken joining the events, although `clientOrderId` and `brokerOrderId` remain available in the raw reconciliation payload. The Live Report currently renders this event as `UNMAPPED_TRACE_EVENT` with the received scope metadata (`public/js/panels/live-report.js:43–91,1018–1034,1091–1100`); it is not silently discarded.

The captured scope still owns the order submission and fill application in the inspected code. This finding establishes a trace defect, not money going to the wrong account. Both the event omission and fallback existed in the prior tree; the candidate did not introduce them.

## A2 — the caller's completion event can contradict the corrected executor events

Classification: P2, pre-existing in both trees; a directly relevant consumer of OrderExecutor's result.

Reachable trigger: a native replay evaluates a configured non-primary frame, reaches execution, and returns normally. For example, the stream's frame is 15m while the runner's configured `candleTimeframe` is 1m. The replay passes `stream.timeframe` into the normal trading cycle (`core/BacktestRunner.js:479–503`), and TradingLoop passes the resolved analysis/exit frame into OrderExecutor (`core/TradingLoop.js:1263–1269,1908–1918`). Both OrderExecutor and TradingLoop received a fixed runner candle frame at construction (`run-empire-v2.js:1354,1435`). This source path does not require live broker access.

OrderExecutor returns the captured broker/account/asset/mode/timeframe (`core/OrderExecutor.js:3898–3915`; the initial execution result wrapper also includes them at `3092–3110`). TradingLoop then emits `EXECUTE_RETURN` with success, IDs and result status but none of that returned scope (`core/TradingLoop.js:1935–1945`). TraceSpine fills it from the configured runner frame. The adjacent `EXECUTE_HANDOFF` also omits execution scope (`1878–1895`). Consequently an operator following a single trace can see the main executor/accounting event labeled 15m while the handoff and normal completion are labeled 1m. These two caller event names are recognized by Live Report (`public/js/panels/live-report.js:63–64`).

Consequence: successful entry/exit attribution can disagree within one trace, undermining investigation of which frame opened or closed a position. The analyzed return handler does not change the completed financial action, and the inspected BacktestRunner failure subscriber does not use this event to determine successful accounting. No loss, duplicated execution or false replay-completeness result is established by this finding.

## Related bounded observations

`EXIT_MIN_SHARE_PROMOTION` is another unchanged helper event that omits the stored scope despite having it locally (`core/OrderExecutor.js:2720–2728,2771–2783`). A whole-share route requesting half of a one-share remainder can promote the planned exit quantity to one (`820–835,2758–2770`); the live webhook branch requests whole-share normalization (`3060–3065`). If the stored and configured frames differ, this quantity-changing planning explanation receives the current frame. That is corroboration of the same producer omission, not proof that a webhook was sent or filled. Its event is also outside the current Live Report vocabulary.

Pending-exit reconciliation helpers also omit scope (`core/OrderExecutor.js:1351–1411,1457–1498`). The startup helper's derived exit plan does not carry the full stored scope (`1502–1519`). These are named coverage observations; I did not turn every omitted field into an additional proven money-changing incident. No new investigation of broker transitions, session policy or exit timing is implied.

## Practical boundary

The patch's captured-scope approach is coherent for the events it changes. To close the demonstrated remaining attribution paths, preserve operation scope at each actual event producer: reconciliation already has `order.context.executionScope`, and TradingLoop already receives scoped execution results. A mutable global context update would be a weaker substitute because reconciliation and ordinary execution can interleave. Helper plans must carry scope from their owning position before a downstream helper can correctly emit it. These are source observations and implementation guidance, not changes made by this review.

No new Trey policy decision is required to state that an event describing an order should identify that order's scope. Whether the parent delivers the narrowly improved main-event patch with explicit residual limitations or includes further attribution work is a delivery/scope decision; this review does not silently broaden the authorized repair.

## Limits, independence and next evidence

- This is a static source conclusion. No runtime, financial-output, WebSocket/browser or fixture behavior has been verified by this investigator for this candidate. Existing behavior receipts are requested only after this freeze.
- The full 333-line comparison diff was read. Selected producer/consumer source ranges, including the complete 335-line TraceSpine, were read; the 5,811-line OrderExecutor and every trace consumer were not read end-to-end. `SOURCE-IDENTITIES.json` and `SOURCE-READS.jsonl` identify exact ranges and byte identities. Saved complete source bytes are evidence copies, not a claim of complete reading.
- An initial 695-line diff with wider context was truncated by tool output. The complete 333-line narrower-context diff recovered every changed hunk. An attempted TraceSpine read through line 337 exceeded its 335-line length; it failed before source display and was corrected to read 181–335 in full. Neither was a source execution or a diagnostic run.
- The returning investigator had earlier alignment, Pine, historical-document collection and native-replay readiness exposure. This is an independent source-first assessment of these two candidate trees, not a claim of a fresh investigator with no project history. No current author inventory/narrative/receipts or peer report was read. During this source pass the parent mentioned two separate replay review topic labels, a single-file entry-frame regression and an observation-only exit timing issue. Their evidence was not supplied or consulted; neither is a finding of this review or a premise of A1/A2.
- Missing/blank captured scope still permits TraceSpine fallback. I have not established a valid newly introduced money-changing path with missing captured scope. I also did not establish a conflicting `scopeKey` on the current envelope producer; an imagined scope-key conflict is not a finding.
- No production/configuration changes, tests, probes, module imports, provider calls, state/credential access, git writes or PM2 operations were performed. Artifacts were written only in the assigned review lane.
- The next step is to request the parent's existing behavior evidence with exact fixture/source identities and complete raw outputs, then assess what it proves and what remains untested. This frozen source conclusion must remain preserved if later evidence changes or narrows it.
