# Independent console-setting review

**No new actionable defect found in this focused candidate.** The customer setting reaches the running trace producer through a getter, so an acknowledged save changes subsequent developer-console trace output without restarting the bot. The console flag remains separate from structured dashboard delivery and trace subscribers.

Reviewed source: tree `99b1a4d9f94625a471bf4fce68e9c9e33b402ff4`, against base commit `7fc9d72ebd57ec3c577d481059fc69af80ca42d7` / base tree `7ef0e38993d067c5f44a6c53e4690d566c826f50`. All line references below describe that pinned tree, regardless of subsequent workspace edits.

The complete setting path is connected:

- **Canonical ownership:** [settings.json:4](/opt/ogzprime/OGZPMLV2/config/settings.json:4) owns `observability.evalTraceEnabled`, initially `false`. [ConfigLoader.js:1213](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:1213) merges internal observability constants and explicitly loads this flag from customer settings. The old internal flag is removed. The setting reader records its canonical source and rejects a missing path at lines 1045–1050.
- **Customer control:** [ConfigLoader.js:2673](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:2673) declares a boolean field labeled “Developer console trace detail,” with effect `next_trace_event_customer_audit_unchanged`. The settings view exposes its value, source and editability at lines 4320–4329. The existing dashboard renders it under Runtime through its default section mapping and boolean-switch renderer, then converts the draft into an actual boolean before sending it. Evidence: [configuration-settings.js:52](/opt/ogzprime/OGZPMLV2/public/js/panels/configuration-settings.js:52), lines 215–232 and 494–543.
- **Selected owner and validation:** [ogzprime-ssl-server.js:2094](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:2094) routes a save only to the selected authenticated bot connection. [ConfigLoader.js:4333](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:4333) rejects a missing owner snapshot, descriptor-owned backtest settings, unknown fields, nonboolean values, external disk changes and stale revision/hash requests.
- **Persistence and hot application:** The writer changes the canonical and runtime copies, writes the replacement JSON, then publishes the new cached snapshot at [ConfigLoader.js:4383](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:4383) and lines 4495–4515. [WebSocketManager.js:140](/opt/ogzprime/OGZPMLV2/core/WebSocketManager.js:140) invokes `onSettingsApplied` before sending the receipt. The runner replaces `resolvedConfig` at [run-empire-v2.js:1095](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1095), and its new getter at line 1276 reads that replacement.
- **Producer consumption:** TradingLoop and OrderExecutor retain the runner’s `config` object by reference; CandleProcessor and SessionRouter receive the runner itself. Their relevant constructors do not materialize a stale copy of the getter. The journal bridge also calls TraceSpine with the runner context. Evidence: runner lines 1046, 1318, 1350, 1397 and 1450; [TradingLoop.js:53](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:53); [OrderExecutor.js:38](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:38).
- **Console versus customer trace:** [TraceSpine.js:18](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:18) reads the getter each call. At [TraceSpine.js:356](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:356), only console formatting/output is conditional on that flag; subscribers and dashboard publication remain independent. The separate internal backtest gate remains `false`.

The relevant production failure modes and limits are explicit:

1. **A storage failure prevents changing the setting.** If the atomic settings write fails, the writer returns `settings_save_failed` before publishing the replacement snapshot. Therefore, a customer cannot use this setting to turn existing console detail off while settings storage is unwritable. The UI reports the save as unconfirmed and preserves the draft. This is an existing durable-save requirement, not a new false-success defect. Evidence: ConfigLoader lines 4506–4514; [configuration-settings.js:464](/opt/ogzprime/OGZPMLV2/public/js/panels/configuration-settings.js:464).
2. **A lost receipt can leave the customer uncertain whether the change happened.** The browser explicitly marks the result unknown, keeps the edit and avoids automatically retrying. That correctly distinguishes a transport failure from a rejected save. Evidence: configuration-settings.js lines 530–556.
3. **Enabling detail adds console work and log volume.** The console branch formats every emitted trace it receives; the dashboard buffer limit does not cap console output. I did not measure CPU, latency, disk growth or retention under production load, so I cannot quantify a monetary or performance impact.
4. **This is not a universal logging switch or delivery guarantee.** Empty-context emitters still lack the runner’s flag; ordinary console statements remain outside this control. Dashboard delivery can still skip disconnected or backpressured sockets at TraceSpine lines 319–344. The previously accepted StateManager and autopsy findings remain separate unresolved corrections; this review does not clear them.

The candidate changes exactly four files:

| File | Pinned Git blob |
|---|---|
| `config/settings.json` | `e5990ebea1c8b29303fb3b9cebd2a6a3305e3a07` |
| `config/internals.json` | `6966eb7776717a9f28ee67fc2837da0a82ed4042` |
| `foundation/ConfigLoader.js` | `081e2799df231760991117421c2c6fe65899db2a` |
| `run-empire-v2.js` | `842309de62c2cefaa9b39e53647b4ebe0f0d3f02` |

TraceSpine’s examined blob is `cd11ac6f0687d2b5fee6b91b208607296d899242`, unchanged from the base and the preceding review. The supporting transport, UI, writer and producer-context files were also verified unchanged against this base. Their full blob/SHA-256 manifest is in tool output `1678fc` within [the review transcript](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T21-00-27-01a2765b-5674-7832-9a70-a021edb5f827.jsonl). Truncated relevant reads were recovered before reaching this conclusion.

This was source inspection only. I ran no tests, APIs, paid calls or runtime operations, changed no files, and read no parent fixtures, results, diagnoses or current working-file source versions. No claim is made that the stopped bot has applied this setting or that a browser/runtime rehearsal has succeeded.
