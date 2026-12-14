**The console-gate change is sound in the examined source paths. I found one existing gap in structured-event delivery: StateManager’s integrity traces do not reach the dashboard because their producers pass an empty context.** That gap exists in both the base and candidate; the candidate does not introduce it.

Review identity:

- Candidate tree: `4ba2afe296f1700aa3e530d30342b02f7a6bfd5c`
- Base commit: `855abab1e0ea9ac41f9c44e8fd3119fac02f4fcd`
- Base tree: `d72fbf4237cf087e6922381bdb2397224e5fe7a7`
- Candidate `core/TraceSpine.js` blob: `1a0b46d13e3b794a1803d8e2a1fa2d6385e16376`
- Candidate `core/TraceSpine.js` SHA-256: `c8aea908b5535f2b8e8df420413422810730cc419b54f81e69303ab9bea58094`

All line references below refer to that pinned candidate, **not the changing working files**.

The verified behavior is:

| Condition | Console trace | In-process subscribers | Dashboard trace |
|---|---|---|---|
| Console enabled | Rendered | Notified when registered | Attempted when socket and buffer guards permit |
| Console disabled; subscriber registered | Suppressed | Notified | Attempted when socket and buffer guards permit |
| Console disabled; no subscribers; open context socket | Suppressed | None | Attempted |
| Console disabled; no subscribers; no open context socket | Suppressed | None | Returns without constructing an event |

This follows directly from `core/TraceSpine.js:315–328`. The change preserves subscriber delivery before console rendering and moves only the console rendering beneath `if (traceEnabled)`. The backtest console opt-in remains enforced by `isTraceEnabled` at lines 18–27.

I followed the normal delivery chain through its actual producers and consumers:

- `foundation/ConfigLoader.js:1213` resolves observability configuration from the internal configuration file. `run-empire-v2.js:1276–1278` supplies its values to the runner configuration.
- The runner supplies that configuration to TradingLoop and OrderExecutor at `run-empire-v2.js:1318,1397`, and refreshes their dashboard sockets at `3318` and `3385`. CandleProcessor receives the runner itself at `1450`.
- Representative reachable producers include `ANALYSIS_START` at `core/TradingLoop.js:1282`, `STRATEGY_DECISION` at `1422`, `DECISION_SKIP` at `1455`, `CANDLE_PROCESSOR_RECEIVED` at `core/CandleProcessor.js:1090`, and execution/refusal events at `core/OrderExecutor.js:3151–3194`.
- `core/TraceSpine.js:222–242` constructs the structured envelope; `278–312` performs the socket, configuration and backpressure checks and sends it.
- The relay forwards bot frames to authenticated dashboard clients at `ogzprime-ssl-server.js:2182–2209`. Browser dispatch occurs at `public/js/websocket.js:443–445`, and live-report registers its `trace_event` consumer at `public/js/panels/live-report.js:1177`, summarizes it at `1019–1120`, and renders it at `1123–1129`.
- Ntfy subscription at `run-empire-v2.js:1127–1136` remains independent of console enablement. The backtest failure collector at `core/BacktestRunner.js:305–309` also remains independent and unsubscribes in `finally` at `859`.

**Finding: existing StateManager integrity events lack a dashboard delivery path.**

A production state write can fail at `core/AtomicWrite.js:27–28`. StateManager converts that failure into a failed save at `core/StateManager.js:4357–4375`; a transaction then enters `_statePersistenceFailureResult` through `1155–1157`. That function emits `STATE_PERSISTENCE_RECONCILIATION_REQUIRED` using `emitTrace({}, …)` at `1063`. Its associated symbol halt likewise emits with `{}` at `2271`.

For those events, `isTraceEnabled({})` is false regardless of the runner’s console setting, and the empty context has no dashboard socket. Without a subscriber, the candidate returns at `core/TraceSpine.js:318`. With the Ntfy subscriber installed, Ntfy can receive the event, but the dashboard send still returns at `279–280`. Ntfy does not relay events to the dashboard.

StateManager does hold the real dashboard socket at `core/StateManager.js:4836`, but these emitters do not supply it or a suitable trace context. Consequently, an open live-report dashboard does not receive these specific structured persistence/halt events. Console error messages and any applicable Ntfy notification still exist; this is **not** a claim that the entire failure is invisible. The missing structured event can delay diagnosis of a persistence failure or halt for an operator watching the dashboard.

::code-comment{title="[P2] Give integrity traces a dashboard delivery context" body="In reviewed tree 4ba2afe296f1700aa3e530d30342b02f7a6bfd5c, a production state-file write failure reaches this emitter through save() and _applyStateUpdatesLocked(), but passing {} makes console tracing disabled and supplies no dashboard socket. TraceSpine therefore either returns immediately when there are no subscribers or notifies Ntfy while still skipping dashboard delivery. The associated DIRECTION_INTEGRITY_SYMBOL_HALT emitter has the same shape. Route these integrity events through a context or subscribed sink that owns the dashboard transport and required configuration, so an open live-report panel can receive the reconciliation event. This defect is also present in the base commit; it is not introduced by the console-gate diff." file="/opt/ogzprime/OGZPMLV2/core/StateManager.js" start=1063 end=1063 priority=2}

The remaining delivery limits are explicit:

- Dashboard delivery remains best effort. A closed socket or excessive buffered data causes a skip; TraceSpine has no replay queue. The relay’s reconnect cache contains `state_update` and `bot_thinking`, not trace events (`ogzprime-ssl-server.js:1243–1246`).
- An open transport is not proof of completed bot identification. WebSocketManager sends authentication at `core/WebSocketManager.js:182–185` and identification only after `auth_success` at `251–258`; the relay requires `clientType === 'bot'`. An event generated in that interval can be sent before the relay is ready to forward it. This is another pre-existing best-effort boundary, not a newly introduced regression.
- I did not test throughput, reconnect timing, browser rendering, notification delivery or runtime activation. Source inspection establishes the routing logic, not delivery observed in production.

I read the complete TraceSpine, NtfyTraceNotifier and AtomicWrite modules and the cited producer, configuration, transport and UI sections. Exact blob IDs and SHA-256 hashes for all 16 examined source files are in tool chunk `444132` of [this lane’s transcript](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T21-00-27-01a2765b-5674-7832-9a70-a021edb5f827.jsonl). All 15 supporting files match the base byte-for-byte; TraceSpine is the differing examined file.

**Disposition:** no new defect found in the console-enablement decoupling; one verified pre-existing producer-to-dashboard defect remains in the reviewed delivery behavior. No tests, APIs, paid calls, mutations or runtime actions were performed.
