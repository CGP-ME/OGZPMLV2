# Independent frontend/customer architecture map

This map was derived from current source before reading historical architecture, earlier topic reports or peers' findings. “Wired” means a retained source entry point or producer/consumer connection exists. No service, browser, provider, broker, customer account or payment was exercised. Exact identities are in SOURCE-MANIFEST-FINAL.json; dirty files are identified separately from HEAD.

## Entry points and ownership

```mermaid
flowchart TD
  M[Website / pricing / learn / legal] --> S[Dashboard Express service]
  M --> LEAD[External Make lead endpoint]
  M --> CO[Separate Stripe checkout service]
  CO --> STRIPE[Stripe API - not called]
  CO --> SU[Static success page]
  M --> DASH[Current v2 dashboard]
  CP[Control panel sign-in] --> AUTH[Shared operator session / WS ticket]
  AUTH --> WS[Dashboard WS relay]
  DASH --> WS
  CP --> WS
  WS --> BOT[Bot WebSocketManager]
  BOT --> CFG[ConfigLoader settings revision / atomic persistence]
  BOT --> SM[StateManager per-trade stop / state]
  BOT --> J[TradeJournalBridge reports / saved replay]
  SM --> WS
  J --> WS
  LOOP[TradingLoop / OrderExecutor / CandleProcessor / DashboardBroadcaster] --> WS
  FEED[Crypto feed and stock adapters] --> WS
  WS --> PANELS[Chart / positions / reports / health / trace panels]
  JOURNAL[Journal / replay pages] --> WS
  SNAP[Snapshot and TRAI widgets] --> API[TRAI / search / context / trade-summary HTTP routes]
  API --> EXT[Configured news / LLM / market services - not called]
  CSV[Command Center CSV viewer] --> STORE[Browser localStorage only]
  BT[Retained backtest HTTP / WS service] --> ENGINE[Backtest engine - outside repair scope]
  PROOF[Proof pages] --> PJSON[Public proof JSON - contents not read]
  WRITER[generate-live-proof / publish-gates-proof] --> PJSON
  TRACK[Track record app] --> TJSON[Public account index / summaries / curves - contents not read]
```

The graph deliberately has no verified checkout-to-customer-provisioning edge. The retained source contains checkout creation and status retrieval, but no found webhook/provisioner/access principal connecting payment to dashboard authorization. An external fulfillment system could exist; it was not inspected.

`ecosystem.config.js:12`, `:31`, `:48`, `:80` declares the dashboard service, checkout service, bot and supervisor. The standalone backtest service is not in this process list. Runtime status, ingress, reverse-proxy routing, TLS, DNS, environment values and actual public exposure are unverified. A local `/create-checkout-session` request from pricing needs ingress routing to the separate checkout service; the dashboard Express application does not implement that route.

## HTTP route and static surface ownership

| Family | Source entry | Consumer / behavior | Scope and evidence boundary |
| --- | --- | --- | --- |
| Website root | ogzprime-ssl-server.js:203,318 | public/index.html; static root at :320 | Marketing content and lead capture; source wired, public delivery unmeasured. |
| Dashboard routes | :184,196,212 | old unified-dashboard; current v2; `unified-dashboard-legacy.html` URL aliases to v2 | The legacy file on disk is not the response for its exact aliased URL. Old original remains an explicit entry. |
| Controls | :198 | public/control-panel.html | Auth UI and revisioned configuration module. |
| Session, ticket, logout | :214,238,253 | shared-token sign-in; same-origin HttpOnly cookie; single-use WS ticket; cookie clearing | In-memory session state; no customer/role identity. |
| Supervisor | :293,301 | supervisor-recovery.js | Status and recovery request bridge; no supervisor action performed. |
| Other static pages | :320 | all retained public files, subject to route overrides and backup filters :317-318 | Reference/mockup names do not themselves block serving. External ingress may add constraints. |
| Journal / replay / snapshot | :323,326,330 | aliases for corresponding HTML files | Journal/replay WS request data; snapshot HTTP TRAI plus TradingView. |
| Ollama chat | :335 | POST `/api/ollama/chat` | Forwards body to configured local service; no session guard at route. |
| TRAI analysis/status/search | :505,635,647 | widgets, snapshot, custom alert/news features | Market/LLM/search producers; unauthenticated route definitions. No provider requests made. |
| Events / regime / session context | :826,961,1009 | news and contextual displays | HTTP data/failure contract inspected; source route has no dashboard session guard. |
| Trade summary | :1064 | replay/summary consumers | Reads ledger in service code, then optional LLM; this research never reads a ledger. Route lacks customer/account authorization. |
| Whales | :1159 | crypto context widget | Source response path only; availability/quality unverified. |
| Health | :1208 | proof page and tooling | Web-service health response, not evidence of order correctness or bot risk controls. |
| WebSocket | :1229,1864-2244 | dashboard/bot frames and commands | Authenticated relay, broad shared audience, selected commands only. |
| Checkout session / status | public/stripe-checkout.js:72,109 | pricing.html and potential status consumer | Separate Express service; status method exists, success page does not call it. |
| Backtest API | backtest/backtest-api.js:395,423,562,606,632,661 | standalone HTTP/WS job/result/preset API | No current retained page found calling this service; process ownership unverified. Execution internals at 221-389 deliberately excluded from this frontend investigation. |

No current main-server route was found for `/api/settings`, `/api/stripe/customer`, `/api/stripe/create-subscription`, `/create_checkout_session.php` or `/dashboard`. The untracked settings layout and retained payment/distribution screens refer to these absent contracts. This is absence from the examined server surface, not a claim that a separate external service cannot implement them.

## Browser boot and modules

Current v2 loads `public/js/core.js` then indicators/WebSocket, operator/utilities and self-registering panels (`public/unified-dashboard-v2.html:1084-1184`). `OGZ.init()` owns module initialization; theme is initialized separately (:1200-1213). Frontend Empire observes module and frame health; it is not a backend execution engine. The canonical current settings panel is a separate control-panel script, not the untracked `/settings.html` layout.

Current panels cover chart and selected-asset analytics; watchlist, pattern/confidence and readouts; positions and stop edits; live report/equity/trade log; gate/trace/TRAI/health; clock/session/size/risk/strategy displays; layout, alerts, speech and visual effects. They are not uniformly scoped: ChartPanel and several analytics consumers enforce symbol/timeframe, while other consumers retain old selector/event shapes. COVERAGE.md records each module's actual inspection depth.

The old unified dashboard uses legacy DOM modules and the same modern socket layer. The reference dashboard carries its own old socket code. The large legacy HTML file is retained but overridden by an exact main-server alias. `module-integrator.js`, `prime-bootstorm.js` and `complete-integration.js` form another retained dynamic-loader chain; no current HTML script reference to those roots was found. Its chart overlays, hardcoded socket, commentary and placeholder leaderboard uploader are not evidence that the v2 launch path uses them.

Marketing pages also load a design-component runtime (`support.js`) and `ds-base.js`, which loads a generated 27,256-line design-system bundle. The runtime fetches and evaluates declared component imports (:1034-1058), fetches sibling components (:1360-1395), loads React with integrity metadata (:1518-1534) and boots at DOM readiness (:1575-1594). Loader/ownership contracts were inspected; the generated framework and every rendering path were not independently audited. No CDN or component fetch occurred in this research.

## WS and producer/consumer contracts

| Producer / request | Relay / owner | Consumers and retained behavior |
| --- | --- | --- |
| Browser session cookie → one-use ticket | session-auth helper; server :1901-1974 | Socket bootstrap fails closed without session; browser cannot identify as bot through the cookie-only path. |
| Bot identification with raw shared token | server assigns owner identity | Owner stamps help route settings and per-trade stop operations; they are not customer access control. |
| `get_settings` / `save_settings` | :2101 onward → WebSocketManager → ConfigLoader | ConfigurationSettings selects owner, carries request/revision/hash, preserves unknown save outcomes and handles late receipts. |
| Per-trade stop command/result | :2151 onward → StateManager:3054-3190 | OpenPositions uses owner/scope/trade/revision; success is effective on next exit evaluation, not proof of a broker-native stop order. |
| `command:pause_trading` / resume | CommandPalette → server callback | Bot WebSocketManager has handlers, but the intervening relay has no command-forward branch. Synthetic relay check confirms drop. |
| Journal/live-report/export/replay requests | :2167 onward → TradeJournalBridge | Bridge scopes persisted inputs by broker/account/mode and validates replay identity; report frames are still broadcast broadly by relay. CSV export result contains a server path. |
| `state_update` | StateManager:4835-5068 directly broadcasts the account snapshot | Full equity, price validity, pause/entry-halt/verification fields; consumers vary in handling null, zero, stale and owner scope. |
| `bot_state` | BotStateFrame:126-172 → WebSocketManager:455-465 | Separate posture/banner frame with mode, reason, next-active time, strategies and brokers; it is not the monetary account snapshot. Stock hours here use weekday/time checks, not a full exchange holiday calendar. |
| `bot_thinking`, gate/signal/trade/pattern/native candles | TradingLoop, OrderExecutor, CandleProcessor, DashboardBroadcaster | Source producer ranges recorded; strategy mathematics and every lifecycle producer are outside this topic. Gate frames require real booleans and identify scope. |
| Public market quote/depth/historical requests | CryptoMarketFeed and stock adapters / server :2027-2083,2254 onward | Read-only selected-asset requests; asset selection does not authorize changing the bot's trading universe. |
| `watchlist:select` | WatchlistStrip emits `{symbol, broker}` at :742 | Chart path handles selected asset; several auxiliary panels expect `ticker` or a raw string and do not follow it. |
| News / TRAI results | HTTP routes → widgets | External-service availability and provider-side schemas unverified. Market-history fallback can manufacture RSI rather than report unavailable. |

All eight retained `server/` helper files were read in full. They normalize market scope, ticker symbols/source frames, pattern fields, stock stream config, stock candles/quotes, crypto depth and event emission. This map does not imply live feed continuity, valid provider credentials or broker correctness.

## Persistence, account scope and provenance

| Location / owner | What persists | Customer isolation / trust boundary |
| --- | --- | --- |
| session-auth helper memory | session IDs and expiry; one-use tickets | Shared operator credential; no customer principal; restart loses sessions; logout does not revoke stored session. |
| ConfigLoader | allowlisted settings, revision/hash, disk atomic write and active runtime cache | Owning bot/profile checked; full per-field runtime effect catalog not verified. No actual file write was exercised. |
| StateManager | operator stop and revision within trade state | Trade/scope/revision/lock checked; real state files never opened. |
| Journal/replay bridge | private journals, saved fills/candles, report export file | Bridge source validates broker/account/mode; broad relay can expose responses to other authenticated dashboards. No records read. |
| Browser storage | CSV runs, theme/layout/rail choices, risk session baseline, milestones, old optional token migration, profile hint | Most keys are origin/browser-scoped, not account-scoped. UI profile is not authorization. CSV and risk baselines can survive sign-out/account change. |
| Lead storage and external Make | marketing lead form then local lead timestamp | Lead completion does not establish a dashboard session or paid entitlement. External storage/processing unexamined. |
| Public proof and track-record JSON | published evidence and account summaries/curves | Datasets intentionally unopened. Renderer/writer contracts tested only with synthetic inputs. Unknown external/canonical track-record publisher. |
| Service-side LLM/news/market | prompts, trade-summary queries, market context | Route auth gaps established in source; provider cost, data retention and deployed ingress not measured. |

## Adjacent feature and profile ownership

`TierFeatureFlags.js` is a compatibility adapter used by the bot; its tier display and flags delegate to `core/FeatureFlagManager.js`, whose tier, feature catalog and tier policy come from ConfigLoader (:64-108). Asset access and scaling are local policy methods (:278-298), not a verified subscription/license service. No payment-to-tier lifecycle edge was found. The full adapter and the manager's operative policy methods were inspected; all downstream strategy enforcement was not.

`TradingProfileManager.js:10-19` is a retired compatibility tombstone rejecting construction. `core/PerformanceDashboardIntegration.js:19-75,174-205` is retained telemetry/visualization integration with runtime profile switching explicitly disabled; the current runtime import census did not establish its activation. Its potential `public/performance` output is a separate generated boundary, not one of the inspected live proof/account datasets. Broker `AuthFailureGuard`, ResilientWebSocket and AssetConfigManager candidates were classified through import/owner searches; their full broker/recovery behavior belongs to the separate runtime/broker topic and is not claimed here.

## Reliability and interpretation

Socket bootstrap handles missing session, one-use tickets, reconnect and frame dispatch; auth success is not evidence that every panel is current. Configuration settings explicitly reports a timed-out save as an unknown outcome and keeps draft/revision context. Journal views expose unavailable/disconnected states and replay refuses invented candles. Other paths can keep stale equity, show armed guardrails from an old snapshot, wait indefinitely for a stop/replay receipt, or report unexecuted controls optimistically. Report findings separate these behaviors instead of applying one blanket “connected” verdict.
