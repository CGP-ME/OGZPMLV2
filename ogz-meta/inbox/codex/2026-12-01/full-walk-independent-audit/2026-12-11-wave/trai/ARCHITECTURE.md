**Independent TRAI lifecycle map — first research version**

Source baseline: branch `codex/archive-legacy-env`, original HEAD `b5a0e5d936b5da06fe21492626b0f113c06c9fae`, including inherited working-file bytes. Parent advanced HEAD to documentation-only `03c585502445a6541e06b2c666665b052be676aa` during research. [SOURCE-MANIFEST.json](SOURCE-MANIFEST.json) pins the actual files and read ranges. Reachability below is from source; it does not assert a running process loaded these bytes.

```mermaid
flowchart TD
  Loop[TradingLoop scoped strategy evaluation] --> Observer[TRAIDecisionModule async observer]
  Loop --> Decision[Entry and exit decision and risk path]
  Decision --> Orders[OrderExecutor: TRAI argument is null]
  Observer --> Pack[Optional file pattern pack]
  Observer --> Bank[UnifiedPatternMemory scoped confidence read]
  Observer --> Rule[Rule confidence, risk and recommendation]
  Rule --> Border[40–70 percent original confidence]
  Border --> Core[TRAI Core generation]
  Observer --> Record[In-memory history and TRAI JSONL]
  Observer --> Think[bot_thinking display event]
  Chat[Alternate dashboard WebSocket query] --> Runner[runner.handleTraiQuery]
  Runner --> Web[TRAIWebContext]
  Runner --> Query[Core processQuery]
  Query --> Journal[Keyword and recency journal retrieval]
  Query --> Core
  Query --> Learn[Interaction journal and static-brain learning]
  HTTP[Dashboard HTTP analyze and extract routes] --> Data[Polygon snapshot and NewsSearchProvider]
  HTTP --> Client[Product PersistentLLMClient]
  Core --> Client
  Client --> Provider[Configured external model: not called in research]
  HTTP --> UI[Widget, snapshot, TRAI Brain, news ticker]
  Think --> UI
  Narrator[Deterministic TradeNarrator] --> UI
  Tape[CryptoMarketFeed whale trade] --> UI
  Mercury[Engineering Mercury tools and review ledger] -. separate caller and evidence system .-> Client
```

**Entry points and ownership**

| Entry | Actual producer / caller | Processing and terminal consumer | Current source disposition |
|---|---|---|---|
| Trading signal observer | `core/TradingLoop.js:1491–1492,2160–2173`; runner getter `run-empire-v2.js:1457–1479` | `TRAIDecisionModule.processDecision`; rule scoring, optional learned-pattern confidence and pack; borderline explanation from core; JSONL/event/WS output | Reachable when `trai.enabled` and backtest gate permit. Current settings are enabled/passive. No awaiting before order decision; no order authority from its result. |
| Alternate WebSocket chat | Server `ogzprime-ssl-server.js:2008–2027` forwards authenticated `trai_query` to authenticated bots; `core/WebSocketManager.js:359–361`; runner `3659–3762` | Web context + constructed account context → core query/retrieval/generation/interaction learning → `trai_response` | Server and bot route exist. Current widget's send method uses HTTP; its old `connectWebSocket()` is not called. Query/session IDs echo, but server fans responses to all dashboards (`2186–2213`). |
| HTTP analyze | `/api/trai/analyze`, server `505–633`; widget `477`, Brain `882–920`, snapshot `431,489` | Ticker extraction, optional Polygon and news, generated prompt, product client plain response → JSON → text/Markdown display | Current browser callers. Separate dashboard client; no core journal/retrieval/tool invocation. Does not consult bot `trai.enabled`. |
| HTTP status | Server `635–645`; widget startup, Brain `1005–1022`, dashboard core | `getTraiClient()` can initialize/warm model; returns local readiness/stats and requested model | Current callers. A status request is not a provider-free health read on a cold client. |
| HTTP search | Server `647–676` | Explicit NewsSearchProvider → normalized snippets/answer | Exposed API, no current browser consumer found. No generation by this route. |
| HTTP events | Server `826–957`; `public/js/panels/news-ticker.js:535–608` | Search → raw model JSON → bounded validator → cache → HTTP + `news_event` broadcast → ticker and Brain | Current caller and current WS emitter despite comments calling the emitter future. Unconfigured/unavailable/empty/ready states differ explicitly. |
| HTTP regime | Server `961–1005` | Polygon + news → raw model JSON enum/clamp → generic stale cache | Exposed optional route; no current browser consumer found. Separate from the trading engine's regime module. |
| HTTP session-context | Server `1009–1060` | New York weekday/hour classification + news answer/title → generic cache | Exposed optional route. No LLM call in its own method; not SessionRouter's exchange calendar or active session identity. |
| HTTP trade-summary | Server `1064–1155` | Configured file scan by tradeId/orderId → raw model summary JSON → generic cache | Exposed optional route. Current replay UI uses WebSocket replay, not this route. Configured reader path differs from current ledger writer. |
| HTTP whales | Server `1159–1201` | News/filing snippets → raw model extraction → bounded array → generic cache | Exposed optional route. TRAI Brain's displayed whales instead subscribe to `whale_trade`. |
| Ollama proxy | Server `334–347` | Request body forwarded to fixed configured localhost chat URL | Alternate API; no current browser caller found. Separate from configured Mercury product client; not exercised. |
| Backtest summary hook | `core/BacktestRunner.js:798–810` | Conditional `ctx.trai.analyzeBacktestResults` | Current `TRAIDecisionModule` has no such method; no active summary implementation established. |
| Pipeline status | `core/PipelineSnapshot.js:359–369` | Getter presence, pending map count, legacy pattern map size | `active:true` means an advisor object exists, not model-ready or decision/outcome correctness. |

**Trading observer evidence flow**

`TradingLoop._gatherData` uses the decision input's indicators/history and `FeatureExtractor.extract` (`1984–2018`). It assigns raw ATR to `indicators.volatility` and SuperTrend direction to trend. `_patternScope` (`733–759`) binds symbol, timeframe, broker, account and mode using runner scope with conditional config fallback. These are the facts the observer receives; this lane did not audit every upstream strategy or indicator algorithm.

`_runTRAI` sends action, orchestrator confidence, patterns, indicators, price and wall-clock timestamp in **signal**. Its **context** contains scope, volatility/trend/volume/regime, feature record, a balance-based provisional position size and singleton current position. Context does not contain the passed price, strategy winner, source candle event time, signal ID, trade ID or immutable account/decision revision. The generation prompt only uses symbol/action/confidence/RSI/trend/recommendation (`TRAIDecisionModule.js:791–809`); it does not retrieve journal evidence or execute tools for this call. The second argument passed to `generateIntelligentResponse` is an analysis object with `context:'trading_decision'`, not a rich market-context object. The 15-word instruction is prose, not output validation.

Confidence is normalized to 0–1 with invalid-input tracking (`100–121,194–210`). A missing feature record skips the learned-bank lookup (`491–518`). The bank's own `getConfidence` requires enabled decision reads, valid features, normalized scope and feature schema (`UnifiedPatternMemory.js:408–441`); backtest decision reads return null (`264–266`). Other cases use rule heuristics. Mode changes affect the observer's own blend and explanation. Its risk assessment is explicitly opinion-only and veto remains false (`688–749,783–785`).

Actual execution receives **null** for TRAI (`TradingLoop.js:1903–1914`). `OrderExecutor` only stores an explicitly passed, nonpassive, same-symbol/action, age-valid decision (`441–455,4069–4087`). It deliberately refuses the opportunistic `_lastTraiDecision` value. Therefore current observer output does not select direction, size an order, bypass RiskManager or feed the optional pending-decision outcome bridge. The dashboard's separate size-preview does consume this confidence for a hypothetical displayed sizing multiplier; that is not an order input. No recommendation here grants TRAI new authorities.

The optional bridge on close (`OrderExecutor.js:5217–5267,5747–5803`) forwards measured entry feature records and realized outcome fields to `recordTradeOutcome` → core `recordTradeResult`. That core validates nonempty finite entry features, PnL, percentage, hold time, exit reason and strategy, and forwards scope (`trai_core.js:737–796`). It does not call module `updateOutcome`. Module success/failure counters are only changed by `updateOutcome`, for which no production caller was found. Other system learning paths are separate and were not declared broken by this finding.

**Core retrieval, tool and persistence contracts**

| Surface | What it actually does | What this does not establish |
|---|---|---|
| Static brain | Loads category JSON, scores keyword relevance and names the chosen category in a prompt (`trai_core.js:185–258,290–313,436–438`) | Actual matching source passages are not inserted into the model prompt by this category selection. Category name is not a citation. Actual stored category files were not opened. |
| Journal | Append-only JSONL; reads last 1000 entries after reading the whole file; substring keyword score 0.7 plus exponential recency score 0.3; top 5 (`memory_store.js:29–151`) | No embeddings, vector index or engineering Mercury RAG. Account/session filters are absent; retrieved entries omit ID, timestamp and outcome. |
| Read-only toolbox | Four methods: repo search, file open, log tail, bot status (`read_only_tools.js`) | Core lists tool names in structured prompts and exposes `runReadOnlyTool`; no generation dispatch loop calls it. Model prose does not prove tool execution. |
| Tool exclusions | Search/file-open consult canonical repository policy; log tail uses repository-prefix check | `ensureWithinRepo` is string-prefix based, not a realpath boundary; log tail does not call ignore policy. These are latent hardening concerns on an unused automatic dispatch path, not an observed active leak. |
| Chat schema | Chooses chat versus mission/proposal by planning words; prompt requests strict JSON | Core uses cleaned text and does not parse/validate structured answer against the selected schema. HTTP extraction routes separately parse/bound JSON. |
| Interaction learning | Important chat responses append to the journal, enter a queue, and high-importance items can append to category messages and save static-brain JSON (`592–730`) | Not trade-outcome learning or verified facts. A response is normally an object; the high-importance template string can save `[object Object]`. `memory_store`'s static-brain-read-only comment does not describe core's actual writes. |
| Proactive integration | `integrateWithBot`, periodic analysis and monitoring methods exist | No current production caller found. Bot-status tool's provider depends on the unused integration assigning `this.bot`. |
| Research mode | Separate `research_mode.js`, disabled by default, own search/budget bookkeeping | No current production import found; its budgets do not constrain HTTP analyze or observer generation. |

**Model request and response boundary**

Canonical implementation is `core/persistent_llm_client.js`; both `trai_brain` files are re-export shims. Current product configuration selects provider `mercury`, Inception base URL, requested model `mercury-3`, 7750 maximum/minimum tokens, temperature 0.8, 60000 ms request timeout. Credentials were not inspected. Product model availability, billing, applied model and response quality remain unverified.

The client has explicit provider formats for OpenAI-compatible/Mercury, Anthropic and Ollama. Initialization performs warmup and toggles readiness. Plain generation checks readiness, records counters and cleans text. Raw generation preserves text for endpoint JSON parsing. Neither plain nor raw product method retains applied model, finish reason or token usage. Metadata methods in the same file do preserve these fields and reject incomplete termination; current product callers use the other methods. Engineering Mercury uses a different request/tool/review lifecycle even when sharing this file/provider.

The HTTP helper has an inactivity timeout and destroys the timed-out request (`767–805`), but has no caller AbortSignal, total pipeline deadline or explicit response-body cap. News/market fetches have no shared cancellation. Endpoint `_withTimeout` returns after a race but does not abort underlying work. Core's legacy processPool object is monitoring counters, not an enforced four-request queue (`126–134,477–489`). Shutdown marks readiness false and clears local collections/intervals without canceling already-issued requests (`1069–1083`, client `808–813`). No retry policy was found for product inference.

**Recording/display binding**

| Fact | Observer in memory | Observer JSONL | Observer WS | HTTP analyze / UI |
|---|---|---|---|---|
| Decision/signal identity | Millisecond decision ID, original signal/context; no source signal ID | ID plus shared completion-time total counter | No decision ID | No generated request ID; frontend request sequence not enforced |
| Asset/scope | Original signal/context retain scope | symbol/timeframe/broker/assetClass/mode; account omitted | Full required scope; skips incomplete scope | Parsed ticker only; no trading account/timeframe/session |
| Evidence time | Observer dispatch Date.now; input source candle not bound | Logging time | Broadcast time | Fetch time, generally no provider event time |
| Evidence/provenance | Rule result/pattern eval; ordinary LLM failure flag may be lost | Reason summary 200 chars; no model/finish/usage/source evidence bundle | Reasoning and scores; no model/completion/failure metadata | Requested provider/model; booleans searchUsed/marketDataUsed; news URLs/dates lost before prompt |
| Actual order/outcome | History has outcome:null; updateOutcome not called | Recommendations and `intendedOrderParams`; no fill/rejection result | Recommendation only | Answer text; trade-summary optional reader is separate |
| Failure delivery | Console on exceptions | append callback ignores write error | WS errors logged; no per-event durable receipt | Some routes honest failure states; others empty/unknown/old cache indistinguishable from valid result |

TradeNarrator is deterministic formatting, not a model reasoning trace. It receives structured lifecycle events, preserves USER versus ARCHITECT output boundaries, and escapes/sanitizes public-facing text. The Brain consumes USER narrator text; `bot_thinking` only pulses its status. Other dashboard consumers use `bot_thinking` for the winner/confidence HUD, so asynchronous observer messages and synchronous loop messages share a display channel. The core handler (`public/js/core.js:238–250`) does not check the selected symbol or distinguish observer confidence from executed-decision confidence.

The raw Socket invokes registered handlers without a common asset filter (`public/js/websocket.js:443–445`). The separate frontend router records receipt freshness and annotates the symbol, but does not filter these frames to a selected account/asset (`public/js/run-frontend-empire-v2.js:422–478`). The current v2 HTML includes Brain, ticker, narration and live-report scripts (`public/unified-dashboard-v2.html:1124–1145`); the legacy dashboard includes core and bot-intelligence (`public/unified-dashboard.html:3350–3378`). These are source inclusion paths, not proof of which page a live customer loaded.

| Additional display consumer | Retained meaning and limits |
|---|---|
| `chain-of-thought.js:523–552,634–665` | Mixes narrator and bot-thinking messages; retains text/symbol/confidence/level, replaces event time with receipt time, omits account/event identity. Symbol changes add a divider. Text renders with textContent (`446–478`). |
| `live-report.js:947–964,753–778` | Latest thinking message/reasoning/confidence/regime/winner/time replaces state; symbol/account/timeframe/decision ID are not retained in this state. Text uses textContent. Other report scope/trace code is separate and was not fully audited. |
| `bot-intelligence.js:43–60` | Legacy thoughtDisplay inserts analysis into innerHTML. Current HTML contains that element, but core removes it on first narrator event (`core.js:332–340`); exposure depends on event order/element presence. Source only. |
| `size-preview.js:167–170,255–260,278–281` | Normalizes confidence from bot_thinking and changes a hypothetical stance sizing multiplier. Does not submit an order. |
| `confidence-heatbar.js:322–324` | Requires a nonempty strategy_stack; ordinary observer messages are ignored. A useful counterexample to treating every confidence display as affected. |
| `header-strip.js:888–903`, `system-health.js:775–778` | Header BOT pulse responds to thinking; TRAI pulse responds to narrator events. Health records arrival time. These prove event activity, not provider completion/readiness. |
| `celebration.js:363–378`, `ambient-fx.js:238–251` | Optional cosmetic consumers of thinking/narration. Celebration's confidence threshold does not normalize percentage strings; activation/browser effect unverified. Ambient subscription only was traced. |

News ticker REST protects against stale responses after symbol changes (`news-ticker.js:542–604`) and renders text safely (`193–251`). Brain news takes `news_event` and uses raw innerHTML (`trai-brain.js:733–752,602–640`). Brain whale messages currently expect obsolete `size/ticker`; the current producer emits `amount/symbol/source` (`CryptoMarketFeed.js:190–191`; relay `2329`). This is market-feed display, not model extraction from `/api/trai/whales`.

**Alternate and historical code boundaries**

`trai_brain/inference.py`, `inference_server.py`, `inference_server_gguf.py`, `mock_inference_server.py` and `data_ingestion.py` were inventoried by filename and bounded symbol searches only. No current Node product import/spawn was found in searched production roots. Their standalone behavior and model files were not audited or executed. `TradeIntelligenceEngine` likewise has no current production importer found; its opening/export inventory does not establish it as a TRAI order-authority path. A tracked generated design-system `_ds_bundle.js` also contains duplicate TRAI route calls; only matching lines were inventoried, and runtime loading was not established. `trai_brain/mercury-bridge` and `claude-bridge` are engineering infrastructure; no research call, index rebuild or runtime activation was performed.
