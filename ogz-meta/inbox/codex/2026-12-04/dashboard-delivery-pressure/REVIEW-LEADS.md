# Independent dashboard delivery source leads

The source establishes an avoidable bulk-payload producer on the shared dashboard socket. It does not, without serialized-payload and throughput measurements, establish that this producer alone caused the observed backlog or heartbeat timeout. This conclusion was sent to the parent before seeing any candidate or author measurement result.

Source boundary: verified HEAD `706bbf856a6aae32d86f3900afd513addc32e22f` plus the inherited working bytes identified in `history-replay-stall/activation/private/before-source.json`. Relevant inspected files match that retained manifest. StateManager, relay and internals have inherited differences from HEAD; they were inspected as captured working source, not represented as committed versions. Twenty inherited tracked changes remained. No production/config/state/index changes, runtime requests, tests, provider calls or delegation were performed.

**Proved production path:**

1. The runner routes every configured observation frame, including forming-bar revisions, through `handleMarketData` (`run-empire-v2.js:934–999`). CandleProcessor updates the corresponding frame's history and indicator engine before publication (`core/CandleProcessor.js:450–509, 530–573, 1086–1135`). Therefore preserving all native inputs does not require publishing full retained indicator arrays on every revision.
2. CandleProcessor requests an IndicatorEngine render packet on each connected live update (`core/CandleProcessor.js:1139–1142`). `getRenderPacket` copies candles plus line, band, panel and marker arrays (`core/indicators/IndicatorEngine.js:452–510`). Current captured configuration requests up to 200 render points and a separate 50-candle slice.
3. The `price` envelope serializes that full `overlays` object and the 50-candle slice twice, once at top level and once under `data` (`core/CandleProcessor.js:1180–1220`). Its send has no backlog condition. JSON serialization duplicates those object references into separate byte sequences. The existing render packet is also used to obtain a small indicator readout; building the large packet is not evidence that consumers require its arrays.
4. WebSocketManager creates the bot's dashboard socket and shares it with StateManager and other publishers (`core/WebSocketManager.js:166, 265–275`). JSON heartbeat pings use that same socket (`390–433`); the relay parses each message, replies to `ping` (`ogzprime-ssl-server.js:1886–1949`) and serializes/fans bot data out to dashboard clients (`2186–2219`). Neither this live-price send nor the generic relay fanout bounds its queue. A queued JSON ping receives no priority over earlier application messages.
5. TraceSpine uses this same socket, checks its total buffered amount, and skips dashboard trace sends above the configured limit (`core/TraceSpine.js:278–309`). Its warning is once **per context** (`92–100`), so two retained warnings are not a count of all skipped trace events. Local trace logging and subscribers occur before the dashboard send (`315–325`); dashboard delivery and local trace evidence have distinct outcomes.

**Actual consumers and the smallest supported correction:** the relay's current dashboard routes serve `public/unified-dashboard-v2.html`, including legacy aliases (`ogzprime-ssl-server.js:186–212`). That HTML loads the inspected `public/js` modules directly. Core dispatch chooses `d.data || d`, checks selected market ownership, then passes the current candle to Chart (`public/js/core.js:188–218`). Chart updates its own stored bars and computes its display overlays from those bars (`public/js/panels/chart-panel.js:1964–1998`). Bulk chart loading is separately owned by `historical_candles` (`public/js/core.js:310–314`, `chart-panel.js:2108–2161`) and the scoped runner/relay historical request path (`core/WebSocketManager.js:300–307`, `run-empire-v2.js:2463–2572`). No active price consumer read of the transmitted `candles` or `overlays` fields was found in the served modules.

The narrow producer correction supported by that map is to stop attaching unused bulk history/render arrays to repeated live `price` messages in CandleProcessor. The same frame's compact candle, indicator values, symbol, timeframe, timestamps and account readouts must retain their current meanings. Keep the compact top-level and nested fields: live-readouts consumes top-level indicators (`public/js/panels/live-readouts.js:596–619`), while size-preview, risk-gauge and candle-countdown explicitly consume `data` (`size-preview.js:238–250`, `risk-gauge.js:448–452`, `candle-countdown.js:215–233`). Blindly deleting the whole nested envelope would break those consumers. Avoiding render-array construction is a further local simplification only after proving the small indicator DTO remains equal; the engine snapshot already exposes those scalar fields (`IndicatorEngine.js:394–427`). Exact byte contribution should determine whether removing only overlays is sufficient for the first bounded change.

This does not require changing configured native frames, trading histories, indicator state, evaluations, trace vocabulary, trace enablement, explicit history responses, socket ownership, heartbeat deadlines or buffer limits. A new wrapper, generic queue, rate knob or frame suppression is not justified by the evidence inspected here.

**Observed failure and causal limits:** the original saved stderr reports skipped dashboard trace sends at 1,345,647 and 392,419,085 buffered bytes. The contiguous follow-up bot stdout at line 4169 reports no pong for 38 seconds and forces reconnect; native candle traces continue on either side. This proves shared transport pressure and a dashboard interruption, not an IndicatorEngine numerical failure. The retained logs do not record each sent payload's byte length, sender contribution, queue-drain rate, exact ping enqueue/delivery times, relay event-loop delay or browser rendering time. Bulk live-price serialization is a reachable, source-supported amplification mechanism and a plausible major contributor; attributing all 392 MB or the whole timeout to it requires the parent's independent measurement.

Other shared writers remain relevant bounds rather than established causes: StateManager sends a compact scoped state plus supplied `updates/context` on state notifications and its heartbeat (`core/StateManager.js:4807–4867, 5050–5144`), edge analytics publishes scoped divergence changes (`core/DashboardBroadcaster.js:115–136`), and explicit historical requests send bulk history when requested. The retained window does not apportion bytes among them. It does not prove that slowing native market data or loosening heartbeat limits would correct the producer problem.

**Separate inherited display limitation:** live-readouts' price handler has no selected-symbol/timeframe check, unlike Core/Chart. Its indicator cells can therefore follow another emitted native frame. This is not an established cause of the queue and is not cured by reducing payload size. A payload repair must retain attribution rather than claim every dashboard panel already enforces it.

The source identities used for this conclusion are:

| Source | SHA-256 |
| --- | --- |
| Captured source manifest | `61faa792d4c6e834ad0411f47719c2a3fe30fe7ad693e146fb02607beba90c7f` |
| `core/CandleProcessor.js` | `a815a3d1c0b5e1b755a138c555bf397ec8838d2c08c9c2ec15aaa8ea169cb7db` |
| `core/indicators/IndicatorEngine.js` | `8bb8bd856fb96ea87bf3f0b350d2803c4d9db815d13870c1823b9c47418ed340` |
| `core/WebSocketManager.js` | `318df3b733589c19862a36edd4e19189120e780e88ae8b8b8fe1a8777df7e98b` |
| `core/TraceSpine.js` | `c8bfd002d3225ea55599edbd577e5723deb4b93eb36ce84ee0a64623986ec7a5` |
| Inherited `core/StateManager.js` | `4dfea14ea7fe4428f20a33de5ac53680c1086f0c58c682ec87b5a75a430baa3a` |
| Inherited `ogzprime-ssl-server.js` | `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159` |
| `public/js/core.js` | `0470d22842d84762d4c117d8484f817dbd9819d5a6f4e9bbe515570a66942c90` |
| `public/js/panels/chart-panel.js` | `9fdef0b1418f0713af349dad2b8b5cda9bbd927ff521e1f4e6463809134a3ae6` |
| Original log-window manifest | `5b85f1a1c0fc42e8554a7f560a2c9385361b67e4dea516bb56436fc6fce06b0c` |
| Contiguous follow-up manifest | `f03f63fbf05a371bc8553d33b693f3e3661fc21ac5d4527c9b9513e070cd9a4b` |

This is a source-led investigation with named measurement gaps, not runtime acceptance or a candidate verdict. Raw activation evidence remains private.
