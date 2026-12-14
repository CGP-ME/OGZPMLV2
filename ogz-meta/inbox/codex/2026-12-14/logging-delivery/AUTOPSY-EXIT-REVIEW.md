# Independent autopsy-exit review history

**Verdict: `found_break` — one reachable timeframe-attribution defect remains.** The selected-exit continuation works in the traced source: a failed decision-autopsy write no longer vetoes an already selected long or short exit. The new failure receipt can, however, identify the triggering candle’s timeframe instead of the position being closed.

Reviewed tree `1d7f8dedc9f9ce7e1224cfb6382a5cac381aaf7b`, base `117c60f2442826c679090600dfa7543459b19bf4`. All line references below describe that pinned tree. The two candidate files match the working files:

- `core/TradingLoop.js`: SHA256 `0ca032455410bbac1ead967c283c99bdc11fdd034aa4fbd3d21d841e30e9f9ad`
- `core/TraceSpine.js`: SHA256 `d1271fcb16aaf1b92c3e06e126ad5506f317fc66f5fa3cd8389377ddcb1841db`

::code-comment{title="[P2] Attribute the failure receipt to the selected exit timeframe" body="A candle-driven analysis can select an exit for a position from another timeframe. The autopsy caller still passes analysisTimeframe at line 1784, so record.timeframe here describes the triggering candle, while execution uses selectedExitContext.exitTimeframe at line 1922. For example, a 5m analysis closing a 1m position emits a persistence-failure receipt labelled 5m; the public payload preserves that label and live-report displays it. This affects both SELL and COVER. Resolve the autopsy's timeframe from the selected exit context when an exit is selected, retaining the analysis frame separately if needed. This is an existing producer mismatch propagated into the newly explicit failure field." file="/opt/ogzprime/OGZPMLV2/core/TradingLoop.js" start=672 end=672 priority=2}

The trigger is supported by the current source and configuration. The pinned configuration enables evaluation on `1m`, `5m`, `15m`, `1h`, and `4h`; the runner dispatches a qualifying closed candle using its actual timeframe. [Configured frames](/opt/ogzprime/OGZPMLV2/config/settings.json:3862), [runner dispatch](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1006).

Within candle analysis, TradingLoop examines the symbol’s existing positions, obtains each position’s own exit context, and saves the selected context when an exit is requested. The later autopsy call nevertheless supplies `analysisTimeframe`, while execution explicitly supplies the selected position’s `exitTimeframe`. [Exit selection](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1542), [autopsy caller](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1763), [execution handoff](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1913).

The consequence is inaccurate failure evidence: the diagnostic-write failure and subsequent execution describe different timeframes for the same exit. TraceSpine preserves an explicit supplied timeframe, the public failure payload carries it, and live-report displays it. [Scope preservation](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:187), [public failure fields](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:288), [displayed timeframe](/opt/ogzprime/OGZPMLV2/public/js/panels/live-report.js:1101). I did not find this mismatch changing the submitted order; its demonstrated impact is incorrect attribution during diagnosis and customer inspection.

The execution and failure paths otherwise support the intended behavior:

- **Actual persistence failure is observable.** Autopsy logging is enabled in the pinned configuration. The logger tries the primary file, then the fallback; when both fail, it logs the errors and returns `success: false`, `persisted: false`, and the fallback error code. [Configuration](/opt/ogzprime/OGZPMLV2/config/internals.json:871), [writer](/opt/ogzprime/OGZPMLV2/core/DecisionAutopsyLogger.js:50).
- **Long and short exits receive the exemption.** Existing-position producers choose `SELL` for a long and `COVER` for a short. PositionEffect maps those to `close_long` and `close_short`, and the new branch returns after emitting the failure event for those effects. [Exit producer](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1206), [action mapping](/opt/ogzprime/OGZPMLV2/core/PositionEffect.js:15), [failure handling](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:666). The consistency-cap exit producer uses the same action distinction.
- **New entries retain their existing persistence gate.** The entry producer emits `BUY` or `SELL_SHORT`; neither receives the exemption. A returned persistence failure still becomes `DECISION_AUTOPSY_PERSIST_FAILED` and is rethrown before execution. [Entry producer](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1963), [throw and rethrow](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:683).
- **The exemption reaches the existing executor.** Exit-only callers proceed directly from autopsy handling to `executeTrade`; the candle-driven caller proceeds to its execution handoff. The executor requires a matching existing position, constructs the exit plan from that position’s stored scope, and retains its reservation and order-persistence requirements. [Exit-only handoff](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1231), [position matching and plan](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2709), [exit reservation](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3536).
- **The failure flag has bounded meaning.** The public event reports `persisted: false` and carries `protectiveExitNotBlocked`; private filesystem error text is omitted from that public payload. The flag establishes that this diagnostic failure did not veto the exit. It does not establish broker acceptance, a fill, or successful accounting. [Public failure contract](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:281).

The exit-only path supplies the trade’s `exitTimeframe` correctly. The attribution finding concerns the candle-driven path.

There are material limits to the conclusion. A full disk or broader storage fault may also prevent required execution-state persistence: broker submission still checks `saveBrokerOrder` and returns without sending if that save fails. [Required broker-order persistence](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:85). The failure trace is also not guaranteed durable evidence: console tracing is configurable, and dashboard delivery can be unavailable or skipped under backpressure. The live-report renderer currently displays the failure reason and timeframe; it does not explicitly render the new `protectiveExitNotBlocked` Boolean.

This was a read-only source review. I ran no tests, probes, paid calls, or runtime operations and read no parent fixtures/results. Execution consumers were inspected from the pinned tree; the additional working-copy changes in OrderExecutor and StateManager were outside this review. No actual exit, persistence failure, browser rendering, or broker outcome was demonstrated.

The available session transcript matching this environment’s `CODEX_THREAD_ID` is [rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl).

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>

---

**Verdict: `no_break_found` for the scoped decision-autopsy persistence-failure behavior.** The previously reported timeframe defect is resolved. A returned primary-and-fallback write failure permits an already selected `SELL` or `COVER` to reach the existing execution path, and the failure event now carries the selected position’s exit timeframe. New-entry persistence handling remains unchanged.

Reviewed tree `a3cd8b2625a29e52c3155e551ff0f0981c4e54d6`, base `aefa1bb46b22484e93dcc13af4845a0456e55278`. The candidate changes only TradingLoop and TraceSpine. Their pinned contents match the working files:

- `core/TradingLoop.js`: SHA256 `21cf87a20b67da8a2bac33fcc8c1216c8b5f53968df14f2c536b6031f5e964f2`
- `core/TraceSpine.js`: SHA256 `d1271fcb16aaf1b92c3e06e126ad5506f317fc66f5fa3cd8389377ddcb1841db`

The governing alignment hashes are unchanged. The logger, action mapping, executor, state manager, runner, and dashboard consumer are unchanged from the preceding pinned review; I also reopened the relevant execution and receipt paths from this candidate.

The source supports the conclusion as follows:

- **The failure producer remains explicit.** The logger attempts the primary write and then the fallback. If both fail, it returns `success: false`, `persisted: false`, and an error reason/code. [DecisionAutopsyLogger.js](/opt/ogzprime/OGZPMLV2/core/DecisionAutopsyLogger.js:50).
- **The exemption applies to closes.** Existing-position exit producers select `SELL` for a long and `COVER` for a short. Those actions map to `close_long` and `close_short`; the new failure branch emits its receipt and returns for those effects. [Exit producer](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1206), [action mapping](/opt/ogzprime/OGZPMLV2/core/PositionEffect.js:15), [failure handling](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:666).
- **Entries retain the persistence gate.** The entry producer emits `BUY` or `SELL_SHORT`. Neither satisfies the close-effect condition, so a returned persistence failure still becomes `DECISION_AUTOPSY_PERSIST_FAILED` and is rethrown before execution. [Entry producer](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1963), [failure escalation](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:683).
- **Selected exit timeframe now agrees with execution.** `_getTradeExitContext` obtains the position’s timeframe. Both ordinary and consistency-cap exit selection retain that context. The corrected autopsy call uses `selectedExitContext.exitTimeframe`, matching the existing execution call. Thus a 5m analysis selecting a 1m position’s exit now reports the failure as 1m. [Trade-owned context](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1093), [corrected autopsy call](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1784), [execution handoff](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1913).
- **The existing position still owns execution.** OrderExecutor matches the requested trade by symbol, opening action, and trade ID, then derives the execution scope from that stored position. The diagnostic exemption does not replace that matching or supply a new order plan. [Position matching](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2709), [stored execution scope](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2740).
- **The public failure receipt preserves the corrected timeframe.** TraceSpine preserves explicit scope fields and exposes `persisted: false`, the permitted error code, and `protectiveExitNotBlocked`, while omitting private error details. The live-report consumer reads and displays the supplied timeframe. [Scope handling](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:187), [public receipt](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:281), [display consumer](/opt/ogzprime/OGZPMLV2/public/js/panels/live-report.js:1101).

The exit-only path continues to pass the same trade-owned timeframe to both autopsy handling and execution. [Exit-only handoff](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1231).

There are material limits. `protectiveExitNotBlocked` means this diagnostic write failure did not veto the request; it is not proof of a successful exit. Required exit reservation and broker-order persistence still apply. A storage failure affecting those required records can still prevent submission. [Reservation check](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3536), [required broker-order save](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:85).

Failure-event delivery is also not guaranteed durable evidence: console tracing is configurable, and dashboard delivery can be unavailable or skipped under backpressure. The current live-report renderer displays the failure and timeframe but does not explicitly render the new Boolean. The broader candle-driven autopsy still includes the triggering analysis’s price, indicator, and orchestrator inputs; this verdict does not certify every field of a successfully persisted autopsy as selected-position-frame evidence.

This was a read-only source review. I read no parent fixtures/results and ran no tests, probes, paid calls, source changes, or runtime operations. I did not demonstrate an actual write failure, broker submission, fill, or browser rendering, and I have no remaining actionable inline finding for this scoped behavior.

The available session transcript is [rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T20-18-55-01a27635-506c-7e21-a951-4d866fef5480.jsonl).

<oai-mem-citation>
<citation_entries>
MEMORY.md:90-104|note=[alignment scope and current evidence discipline]
</citation_entries>
<rollout_ids>
01a18f90-beda-7523-acf4-6d12e1beb6d7
</rollout_ids>
</oai-mem-citation>
