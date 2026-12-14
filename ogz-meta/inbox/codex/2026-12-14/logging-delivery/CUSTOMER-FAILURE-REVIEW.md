**No new filesystem-error disclosure was found in the candidate’s customer publication path. Two existing faults remain in the examined failure sequence: a failed autopsy write can prevent a protective exit, and its failure frames can report the wrong timeframe. Neither fault is introduced by this candidate.**

Exact reviewed identity:

| Source | Identity |
|---|---|
| Candidate tree | `4ddb583419b468b327fe66e4860e6f64d36f3634` |
| Base commit | `96d165efaef3b41d973f24c076753c4e1241c166` |
| Base tree | `a5973da468454e70be7333b58b46792e0a3d76af` |
| `core/TraceSpine.js` blob | `cd11ac6f0687d2b5fee6b91b208607296d899242` |
| `core/TradingLoop.js` blob | `4cfdf8eff67bbff3926652d8e27e6fade389c815` |
| `core/DecisionAutopsyLogger.js` blob | `b94b7181662574c11e024714109930cfa3a29e70` |

Every line reference below is to that candidate tree.

On a primary and fallback write failure, the source publishes this sequence:

| Stage | Actual semantics and customer fields |
|---|---|
| `DECISION_AUTOPSY` | `persisted:false`, `skipped:false`, and now `skipWriteReason:null`. Its `status` is the decision’s intent—`execute`, `skip` or `hold`—not proof that an order executed. Produced at `core/TradingLoop.js:648–665`; status is defined at `442–445`. |
| `DECISION_AUTOPSY_WRITE_FAILED` | The private event retains the underlying message and code. The dashboard projection replaces its fields with the explicit contract: `status:"failed"`, `persisted:false`, a fixed reason plus an allowlisted error code, and `privateDetailsOmitted:true`. See `core/TradingLoop.js:666–676` and `core/TraceSpine.js:270–308`. |
| `DECISION_AUTOPSY_FAILED` | The thrown wrapper has the fixed code `DECISION_AUTOPSY_PERSIST_FAILED`. The customer event therefore reports a fixed processing-failure reason and `persisted:false`, without the original filesystem message. See `core/TradingLoop.js:677–694`. |
| Exit-monitor failure handling, when applicable | The exception then causes `EXIT_MONITOR_SYMBOL_HALT`, followed by `EXIT_MONITOR_SYMBOL_HALT_FAILED` if recording the halt fails. These are produced at `run-empire-v2.js:2632–2705`. The original persistence exception reaching this handler has a fixed message, not the raw filesystem message. |

The first-frame correction matters: projecting only the two explicitly named failure events would still have exposed the filesystem message through the earlier `DECISION_AUTOPSY.skipWriteReason`. The candidate closes that path at `core/TradingLoop.js:656`.

I also checked the alternatives:

- **Primary succeeds:** the writer returns `persisted:true`; no failure frames follow.
- **Primary fails, fallback succeeds:** the writer returns `persisted:true` at `core/DecisionAutopsyLogger.js:64`. The primary path and error are retained in the fallback record, not included in the normal customer trace.
- **Recording is deliberately disabled:** the writer returns `success:true`, `persisted:false`, `skipped:true`, `reason:"disabled"` at lines 35–36. The normal trace preserves that explicit skip reason.
- **An exception occurs while building or serializing the record:** the catch emits `DECISION_AUTOPSY_FAILED`. Unknown or non-allowlisted codes become `null`, with an explicit “error code unavailable” reason. The generic failure projection uses `persisted:null` unless it has the explicit persistence-failure code; it does not invent a successful write.
- The normal event’s `configuration` field is a fingerprint, role, revisions and hashes. I verified its producer at `foundation/ConfigLoader.js:2308–2313,2624–2629`; it is not the full configuration or its source paths.

The relay sends the projected frame without reconstructing private fields (`ogzprime-ssl-server.js:2182–2209`). The live-report consumer recognizes all three autopsy event names, renders their reason and status, and replaces its latest trace on each event (`public/js/panels/live-report.js:43–96,1038–1085,1123–1129`). It does **not** currently display the separate `persisted`, `skipped` or `privateDetailsOmitted` fields. That limits what can be claimed about customer-visible persistence status even though those fields are present on the wire.

**P1, existing: diagnostic persistence failure can prevent a protective exit.**

With autopsy recording enabled, a filesystem condition that prevents both writes makes `writeAutopsy` return failure (`core/DecisionAutopsyLogger.js:51–73`). `_writeDecisionAutopsy` then throws and rethrows `DECISION_AUTOPSY_PERSIST_FAILED` (`core/TradingLoop.js:677–694`).

In the exit-only path, this happens **before** the requested exit reaches `executeTrade`: the autopsy call occupies lines 1223–1235, and execution is at 1236. The consistency-exit path has the same ordering at 1157–1170. The enclosing runner records an entry halt and reconciliation requirement; that handler does not submit the skipped protective exit.

A full disk or unavailable autopsy storage can therefore leave that position open when the exit contract says it should close. Repeated checks encounter the same blocking write failure until storage recovers or another independently functioning protection path intervenes. I am not claiming every broker-side protection is disabled.

::code-comment{title="[P1] Keep failed diagnostic writes from blocking protective exits" body="In tree 4ddb583419b468b327fe66e4860e6f64d36f3634, failure of both autopsy writes throws DECISION_AUTOPSY_PERSIST_FAILED from _writeDecisionAutopsy. This exit-only call occurs before executeTrade at line 1236, so a full disk or inaccessible autopsy storage prevents an otherwise-required exit from being submitted. The runner catches the exception and requests an entry halt/reconciliation, but does not perform the skipped exit. Route the external persistence failure through explicit failure handling that preserves evidence and protection of the existing position. This ordering and throw also exist in the base commit." file="/opt/ogzprime/OGZPMLV2/core/TradingLoop.js" start=1223 end=1235 priority=1}

**P2, existing: the failure frames can change the decision’s timeframe.**

The normal autopsy event explicitly carries `record.timeframe` at `core/TradingLoop.js:653`. Neither subsequent failure emitter carries that timeframe (`667–676`, `686–691`). TraceSpine fills the missing field from `ctx.candleTimeframe` through `readRunnerTraceScope` and `stampTraceScope` (`core/TraceSpine.js:142–150,187–194`).

The context timeframe is initialized from the runner’s configured candle timeframe (`run-empire-v2.js:676–680,1409`). The pinned settings configure that as `15m`, while permitting entry evaluation on `1m`, `5m`, `15m`, `1h` and `4h` (`config/settings.json:177,3859–3864`). The production dispatcher passes the actual frame into the analysis at `run-empire-v2.js:1011–1014`.

Thus, a failed `1m` autopsy can publish its initial event as `1m` and both failure events as `15m`, despite sharing the same trace ID. The customer projection preserves the incorrect stamped timeframe, and live-report displays it at `public/js/panels/live-report.js:1101–1102`. This can send an operator investigating a failed decision record to the wrong timeframe.

::code-comment{title="[P2] Preserve the autopsy timeframe on both failure events" body="The normal DECISION_AUTOPSY frame includes record.timeframe, but this failure frame and DECISION_AUTOPSY_FAILED omit the operation's timeframe. TraceSpine then fills it from ctx.candleTimeframe, which is the configured runner frame. With the pinned configuration, a supported 1m decision can therefore produce a 1m summary followed by 15m failure frames. The dashboard projection preserves that value and the live-report consumer displays it. Pass the explicit operation timeframe through both failure producers so the full sequence keeps one scope. This omission also exists in the base commit." file="/opt/ogzprime/OGZPMLV2/core/TradingLoop.js" start=667 end=670 priority=2}

The publication fix does not alter those existing execution or scope behaviors. I verified that distinction against the base source, including the original throw/rethrow and exit-before-execution ordering.

The examination covered the complete TraceSpine, DecisionAutopsyLogger and OutputPaths modules; the relevant TradingLoop producer and caller paths; runtime dispatch and exit-failure handling; configuration receipt construction; StateManager’s halt entry; and the relay/browser consumers. Exact supporting blob IDs and SHA-256 values are in tool chunks `1ba41a` and `a1fbef` of [this lane’s transcript](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T21-00-27-01a2765b-5674-7832-9a70-a021edb5f827.jsonl).

**Disposition:** `no_break_found` for the candidate’s new raw-error containment; `found_break` for the two existing behaviors above. Runtime delivery, rendering under load, storage-fault execution and deployment remain unverified. No fixtures, parent diagnoses/results, working-file versions, tests, APIs, paid calls, mutations or runtime actions were used.
