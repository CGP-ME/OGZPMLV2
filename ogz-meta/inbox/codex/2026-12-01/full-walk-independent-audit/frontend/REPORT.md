# Independent frontend and customer-surface research

The retained source does not yet establish a coherent customer launch path. It contains a real operator dashboard, authenticated settings transport and scoped journal/replay machinery, alongside incomplete purchase fulfillment, shared operator authorization, misleading proof/status displays, dropped controls and retained screens that only simulate their stated actions. Those are different failure classes; a working page load or WebSocket connection cannot establish that the customer experience is ready.

This is read-only research completed independently before reading prior topic reports, historical architecture narratives or peer findings. It covers the whole discovered topic, not one repair. No production file was changed, no backtester repair was attempted, and no application, service, browser, provider, broker, payment, PM2 operation or real account/state/journal/bank was accessed. Only the research folder was written. Parent coordination owns subsequent review and delivery.

**Evidence and scope.** The inventory contains 45 retained HTML paths, 76 tracked public JavaScript files and 28 stylesheet paths, plus the dashboard service, all eight server helpers, checkout service, retained backtest API and adjacent producers/consumers. Enumeration is not full inspection. COVERAGE.md explicitly identifies targeted source reads, visible-copy review, interface census, generated-library exclusions and unexamined portions. ARCHITECTURE.md maps entry points, ownership, contracts and persistence. Source hashes, HEAD comparison and read ranges accompany this report. Source proof, isolated VM behavior and live proof remain separate; live proof is absent.

The actual branch is `codex/archive-legacy-env`. Initial HEAD was `2ceedbb48fc375e7a2e26d17b847ba2e97c908a6`; it advanced during the shared-workspace research. Initial alignment, subsequent observation HEADs, inherited dirty paths and final identities are preserved separately. The dashboard service, StateManager, ConfigLoader, OrderExecutor and TradingLoop observations include inherited dirty source. Findings describe those pinned bytes, not an assertion about a committed or running version.

**Launch-relevant ordering.** Before presenting this as a hosted customer product, resolve the shared authorization/audience model, purchase-to-access ownership, unguarded service routes, dropped trading controls and false proof/status assertions. Then reconcile account/asset/timeframe scope, CSV correctness, stop/replay interruption handling and retained public screens. This ordering is a proposed repair sequence, not implementation authorization. If the intended product is strictly a private, single-operator installation, the tenant boundary changes, but false success, proof, logout and control behavior still need resolution.

## Findings

### F01 — A shared operator session is not a customer/account authorization boundary

**Trigger and consequence.** If multiple customers or account viewers share this dashboard service and obtain its operator session, the source has no principal/role boundary restricting what each may read or control. Settings, reports, bot state and cached frames are sent across the authenticated dashboard audience. The header's account selector does not make that safe.

**Evidence.** `server/dashboard-session-auth.js:45-60` stores session expiry, not customer/account roles. Server WS authentication is at `ogzprime-ssl-server.js:1901-1974`; settings requests fan to bots at :2101 and results to dashboards at :2142; journal requests fan at :2167; bot frames broadcast at :2186-2214. The cached state is shared (:1243). `public/js/panels/header-strip.js:559-583` creates a Default account selector and emits a local change event, without a server account authorization exchange. OpenPositions replaces its position map from incoming state (:922-930), so multiple owning bots also need explicit display partitioning.

**Counterevidence and limit.** The server stamps bot owner identity and targeted settings/stop commands use it. Cookie-only browser authentication cannot identify as a bot. Those are real routing safeguards; they do not bind a dashboard session to an owner. Actual hosted tenant deployment is unverified.

**Root repair.** Define whether this is an operator console or a customer service. For the latter, bind session identity, roles, entitlement and permitted broker/account/owner scopes at the server; authorize requests and filter responses/caches before delivery. Keep public demonstration separate from operator authority.

### F02 — Logout clears the cookie but does not revoke the session

**Trigger and consequence.** After logout, a copied session cookie still authenticates until expiry; an already authenticated WebSocket has no logout-driven revocation. A user can reasonably believe access ended when only their current browser cookie was cleared.

**Evidence.** `server/dashboard-session-auth.js:104-113` emits an expired cookie without deleting the session Map. The actual logout route at `ogzprime-ssl-server.js:253` calls only that operation. The synthetic source-fragment probe confirmed a copied cookie remains accepted immediately after `{ok:true}` logout.

**Counterevidence.** Sessions expire; tickets are short-lived and single-use; timing-safe secret comparison and Secure/HttpOnly/SameSite cookie attributes exist. The probe also confirmed expiry and ticket replay rejection. No real cookie was inspected.

**Root repair.** Revoke the stored session, invalidate its tickets, and close or deauthorize its sockets; make request/frame authorization consult revocation/expiry consistently.

### F03 — Several data/AI routes bypass dashboard authorization

**Trigger and consequence.** If the Express service is publicly reachable with these routes and providers are configured, an unauthenticated requester can invoke LLM/news/market work. A requester who knows an identifier can ask the trade-summary route to locate ledger facts without a customer/account access decision. This creates service-cost and data-disclosure exposure; the actual external ingress and provider billing were not tested.

**Evidence.** `ogzprime-ssl-server.js:335-354` forwards chat bodies; :505-633 performs analysis and accepts a maximum-token input; :647 onward handles search; :826,961,1009,1159 expose contextual routes. The trade-summary path at :1064-1155 scans by trade/order identifier (:1090), then summarizes; no session/account guard encloses these route definitions. No ledger contents were read in this research.

**Counterevidence.** Search has symbol/schema constraints and treats news as untrusted input; some provider failures return unavailable/503. These reduce other risks but do not authorize the caller.

**Root repair.** Establish explicit public versus authenticated route policy, validate customer/account ownership before reading private records, and enforce resource bounds at the owning service. Preserve public-only data endpoints only where intentionally defined.

### F04 — Pause/resume and older execution commands can be dropped while the UI reports action

**Trigger and consequence.** In current v2, Command Palette pause/resume sends a command and shows an optimistic notification. The intervening relay does not forward that command to the bot or reject it, so the operator can believe trading paused while execution continues.

**Evidence.** `public/js/command-palette.js:431-457` sends `type:'command'` with pause/resume; :720 does not make the feedback depend on `Socket.send()` success. The complete server callback at `ogzprime-ssl-server.js:1864-2244` has no forwarding branch for this command. `core/WebSocketManager.js:327-359` contains the intended bot-side handler, which is unreachable through that missing hop. A synthetic actual-callback probe showed no bot delivery and no rejection, while `get_settings` forwarded correctly. The older operator module also sends `execute_trade` / `update_stop_loss` / quick commands (`public/js/operator/trade-manager.js:48,61,137`) absent from the relay contract.

**Counterevidence.** Selected-asset changes deliberately stay display-only; the settings route really reaches the owning bot. Not every loaded legacy operator button exists in v2's DOM; the pause palette does.

**Root repair.** Define one authorized, owner-scoped command contract with a correlated applied/rejected receipt, then wire producer, relay and consumer together or remove unsupported controls. Do not equate successful socket enqueue with applied trading behavior.

### F05 — Several retained screens simulate customer operations without making them real

**Trigger and consequence.** Direct navigation to retained customer/launcher screens can show running status, start/stop success or “all positions closed” without sending an execution command. The old filename does not prevent static serving.

**Evidence.** `public/customer-control-panel.html:446,459` starts with fixed balance/running status; :610-624 logs start/stop/emergency claims, with no emergency-close request. The mockup emergency action at `public/customer-gui-mockup.html:305` is an alert. `public/launcher.html:178-240` uses timers and canned status/backup/live-launch logs; its dashboard link points to a missing file. Main static serving is at `ogzprime-ssl-server.js:320`. In contrast, untracked `public/settings.html` calls absent `/api/settings`; its decoded template :835 explicitly says “No backend — layout preview” and :875-897 disables unavailable fields. It is not the working configuration panel.

**Counterevidence.** `dashboard-mockup-v1.html:1141` explicitly labels static placeholder data, and `practicingGUItrading.html:99,234` identifies a fake-money tutorial. Those honest demonstrations should not be counted as false execution proof.

**Root repair.** Choose the canonical launch surfaces. Remove retained operational-looking screens from the public route set or visibly mark simulations and disable operational success claims. Implement real customer workflows only against authorized backend receipts.

### F06 — Stop edits and replay requests can remain pending indefinitely

**Trigger and consequence.** A sent stop edit whose receipt is lost leaves the control disabled without a time-bounded unknown-outcome state. A lost replay reply similarly leaves loading unresolved. Retrying blindly would be unsafe because the write may have applied.

**Evidence.** `public/js/panels/open-positions.js:619-641,804-829` sets pending after validating owner/scope/trade/revision and only handles send failure or later result. No receipt timeout/disconnect reconciliation clears that request. The relay's pending-stop mapping likewise has no response TTL in the inspected callback. Replay request state at `public/js/panels/trade-replay.js:778-800` lacks a timeout/disconnect completion path.

**Counterevidence.** The actual stop owner in inherited-dirty `core/StateManager.js:3054-3190` validates scope/revision, uses a lock and idempotency receipt, rejects exit-pending trades and persists before reporting success. `configuration-settings.js:537-551` already distinguishes a timed-out save as an unknown result and preserves the draft.

**Root repair.** Extend that explicit unknown-outcome/reconciliation contract to stop edits and replay. Re-query authoritative revision/status before another stop mutation. Preserve the distinction between a software stop effective at next exit evaluation and a broker-native protective order.

### F07 — Checkout does not establish paid customer access or fulfillment

**Trigger and consequence.** A visitor can open the static success page and see an active-subscription/check-email promise without verified checkout or provisioned credentials. A successful Stripe session creation alone does not grant access in this retained source.

**Evidence.** `public/stripe-checkout.js:67-106` creates a subscription checkout; :109 retrieves status. `public/success.html:24-25` asserts success without calling status. No webhook, entitlement/license provisioner, customer account creation or fulfillment handoff was found in the current server/browser route census. Runtime tier helpers do exist: `core/FeatureFlagManager.js:64-72` takes tier and access policy from ConfigLoader; `TierFeatureFlags.js:17-25` builds a local compatibility view. Neither inspected path connects a paid customer identity to that tier. Pricing's Starter button (`pricing.html:76`) has no corresponding configured tier in the inspected price map (`config/settings.json:3899-3902`), while checkout :77 accepts a client price ID or mapped tier. Pricing :47-52 promises a free first month; the checkout configuration is seven trial days (:3888-3912).

**Counterevidence and limits.** There is a real Stripe SDK checkout path and status endpoint; they were not called. An external fulfillment workflow could exist and is explicitly unverified. Same-origin checkout routing depends on an unexamined reverse proxy to the separate PM2-declared service.

**Root repair.** Define SKU/tier and trial truth in one owner, verify signed payment lifecycle events, persist entitlement with idempotent fulfillment, issue appropriately scoped access, and render success only from verified customer/session state. Confirm cancellation and support flows as part of that contract.

### F08 — Website lead completion is not dashboard authentication

**Trigger and consequence.** The main lead form sends information to an external Make endpoint, saves a local lead marker and redirects to v2. A fresh visitor has not thereby received a session or viewing entitlement, so the advertised dashboard/demo journey reaches an authentication boundary.

**Evidence.** `public/index.html:264-271` performs the lead/redirect flow. `public/js/websocket.js:237-274,375` requires the session ticket bootstrap and stops on missing authorization. The lead flow does not call the session route or a customer provisioner.

**Counterevidence.** The socket correctly fails closed; supervisor-recovery provides a sign-in route. This is not an assertion that no operator sign-in page exists.

**Root repair.** Decide whether this is a public read-only demo, a paid customer dashboard or private operator sign-in, then give that journey its own server-enforced access contract. Do not distribute the shared operator token as a demo credential.

### F09 — Retained payment/distribution pages promise activation/downloads without fulfillment

**Trigger and consequence.** Retained payment and distribution screens can present subscription activation or download progress while only calling placeholders, timers or missing routes.

**Evidence.** `public/distribution-portal.html:695-878` uses placeholder payment setup, hardcoded user/license state, calls absent `/api/stripe/customer` and `/api/stripe/create-subscription`, and simulates download progress (:793-830). `public/payment-portal.html:582` fixes a BTC quote; :599 offers an activation confirmation without payment verification; :653 references missing PHP checkout; :682-685 shows success and redirects to `/dashboard`, which the examined main service does not implement. No payment or wallet interaction was performed.

**Counterevidence.** The separate checkout service is a distinct real implementation; these retained screens do not establish that it fulfills their contracts. Proxy rewrites and external automation are unexamined.

**Root repair.** Retire these surfaces from public navigation/serving or integrate one verified checkout, entitlement and artifact-delivery workflow. Never acknowledge activation based only on a button, local timer or transport success.

### F10 — Null or zero equity can leave the old positive balance displayed

**Trigger and consequence.** When an open position lacks a valid mark, StateManager explicitly emits unavailable equity. The header retains its previous positive balance instead of showing unavailable; a legitimate zero balance also fails to replace it. An operator can see stale wealth during the very condition requiring attention.

**Evidence.** `core/StateManager.js:4934-4991` returns null equity/P&L with `pnlStatus:'unpriced'`. `public/js/panels/header-strip.js:804-860` converts equity to a number and returns for values <=0 (:810), leaving prior DOM state. The synthetic exact-function check established 100 → null → zero all continuing to display 100. `risk-gauge.js:418` similarly accepts only positive values; its baseline keys (:35-38) are browser-wide rather than account-scoped.

**Counterevidence.** `equity-curve.js:164-213` recognizes unpriced/null data and avoids inventing a value. Its zero handling and other panels still need coherent semantics. No actual balances were read.

**Root repair.** Propagate validity, timestamp and account scope to every monetary consumer; distinguish valid zero from unavailable and stale. Clear or visibly mark unavailable displays, and partition persisted baselines by account/session provenance.

### F11 — “All guardrails armed” can survive stale or paused runtime state

**Trigger and consequence.** After any prior `state_update` frame, System Health can display all guardrails armed even with stale router data or a producer-reported pause/halt. This gives a safety assurance not derived from the actual protection state.

**Evidence.** `public/js/panels/system-health.js:701-735` sets armed when `lastStateUpdateAt > 0` unless `recoveryMode` is true; :399-405 renders the all-guardrails message. Current `StateManager.js:5001-5034` supplies pause reason, symbol entry halts, broker verification and equity integrity, but not that legacy recoveryMode field. The isolated function check produced router STALE and riskPosture armed together. The legacy bot light in `public/js/core.js:188-226` can also turn green from ordinary price frames; this is not a blanket claim about v2's separate header status.

**Counterevidence.** The health module tracks broker/router freshness and has unavailable states. The bug is how it derives the strong guardrail claim, not absence of every health signal.

**Root repair.** Emit an authoritative protection-state contract with scope and freshness, render each known/unknown protection separately, and never infer armed status from “a snapshot once arrived.”

### F12 — Auxiliary panels do not consistently follow the selected asset/timeframe

**Trigger and consequence.** Switching assets can leave reasons/readouts following the wrong selection; unrelated symbol frames can replace indicators. The countdown can remain 15m while the current chart uses another timeframe.

**Evidence.** Watchlist emits `{symbol,broker}` (`watchlist-strip.js:719-744`). `live-readouts.js:664` stringifies that object and :596-629 accepts indicator frames without symbol/timeframe filtering. ChainOfThought :682 expects `ticker`. The exact-function probe reproduced `[object Object]`, unrelated RSI 77 and ignored ChainOfThought selection. `candle-countdown.js:41-45` reads old `timeframeSelector`, absent in v2; ChartPanel creates `cp-timeframeSelector` (:773). SessionPhase reads old `assetSelector` (:121), so its static stock calendar is not a reliable crypto/selected-session indicator. SizePreview and ConfidenceHeatbar also consume broadly scoped frames; their displayed estimates are not execution receipts.

**Counterevidence.** ChartPanel (:198,2110), selected analytics (:195), position scope checks and depth/CVD unavailable handling are stronger. NewsTicker's mismatched immediate event handler can later catch up through its current-selector poll. These limitations are consumer-specific.

**Root repair.** Define one typed selection/scope event and require consumers to match owner/account/symbol/timeframe as appropriate. Derive clocks/calendar from the selected market/timeframe contract, not old DOM IDs.

### F13 — Missing history can be converted into a fabricated RSI in TRAI context

**Trigger and consequence.** When fetched candle history is below warmup, the service chooses an RSI value from percentage-change buckets and labels it RSI(14) within real market context. TRAI and snapshot consumers can therefore receive an invented technical indicator as if measured.

**Evidence.** `ogzprime-ssl-server.js:455-501` computes real RSI with sufficient history (:464-467), but :471-473 substitutes configured RSI values from price change. The response includes that `rsi` at :489 and market source at :497; the analysis prompt at :527-534 calls the data real and RSI(14).

**Counterevidence.** EMA/ATR can remain null/N/A, and the sufficiently warmed path uses PineTALib. No provider or LLM call was executed; the finding is a reachable source branch, not an observed live response.

**Root repair.** Preserve indicator unavailable/warmup status and candle provenance through the API and prompt. Supply measured indicators only after their required samples exist.

### F14 — Public proof can display verification for failed or missing evidence

**Trigger and consequence.** The dynamic proof renderer shows positive checkmarks and verification text even when a required gate failed or is absent; web health can replace the evidence timestamp with a fresh value. The separate static proof page has unconditional verified labels.

**Evidence.** `public/proof/index.html:182-237` fetches health/gates, overwrites the time (:195), looks for 4C/4D without evaluating their status, fills “Verified” on missing detail (:233) and always emits checkmarks (:237). The synthetic renderer check supplied failed 4C plus absent 4D and obtained five green checks. JSON failure with health success can still report operational (:279). `public/proof.html:50-82` makes static verified assertions. The current writer uses PROC/WS/STATE/EXCH/RISK identifiers (`scripts/generate-live-proof.js:277-295`), not that renderer's 4C/4D expectation; its STATE test is file existence (:141) and its WS check is HTTP health (:97). `publish-gates-proof.sh` copies the selected source without validating these meanings.

**Counterevidence.** The writer explicitly marks unavailable RISK evidence rather than fabricating that test. Public datasets were not read; this does not claim a particular currently published trade or gate is false.

**Root repair.** Give writer and reader one versioned schema with evidence-specific status, identity, freshness and scope. Missing, failed or stale evidence must remain visibly unverified; service liveness cannot certify order handling or restart integrity. Validate publication inputs before public replacement.

### F15 — Track-record aggregation mishandles interleaved account samples and zero balance

**Trigger and consequence.** With multiple accounts whose equity samples occur at different timestamps, the app sums only coincident samples rather than carrying each account's last valid balance. Aggregate equity can become a sequence of individual account balances. A current balance of zero is replaced with the start balance.

**Evidence.** `public/proof/track-record/app.js:67-125` loads account series, skips failed accounts (:80), and groups only exact timestamps (:117); :251 uses `current_balance || start`. Synthetic accounts yielded `[100,200,110,210]` ending at 210 while combined ending equity was 320; zero rendered start 100/P&L zero. Periodic refresh errors at :553 are swallowed, leaving old content without a new failure indication.

**Counterevidence.** The page has an explicit preview banner (:528) and hides unsupported execution modes. Actual public account JSON and the canonical external publishing process were not examined, so occurrence in current published data is unknown.

**Root repair.** Specify account coverage and valuation time alignment, then aggregate valid marked balances consistently. Handle zero explicitly; expose missing account/refresh state and retain source mode/provenance with every number.

### F16 — Command Center CSV parsing and HTML rendering can corrupt or interpret imported data

**Trigger and consequence.** A normal quoted CSV field containing a comma shifts columns. Imported strategy/date/reason text is inserted as HTML, so untrusted CSV content can create markup in the page. Generic/TradingView conversions also fill financial fields with assumed values, which can look like measured backtest output.

**Evidence.** `public/command-center.html:200` splits commas without CSV quoting; :522,642,647 feed unescaped values into HTML at :696. The inert synthetic `<b>` marker reached the HTML sink, and a quoted `alpha,beta` displaced netPnl to `beta`. This proves markup interpretation potential, not browser script execution. TradingView conversion (:368-408) synthesizes confidence 75, start balance 10000 and zero fees; generic missing P&L becomes zero (:411). MT4 detection lacks a dedicated normalization branch. localStorage restore JSON at :734 can abort on malformed data; save failures at :183 are silent; FileReader has no corresponding error handler.

**Counterevidence.** The page is a local CSV viewer; no current HTTP backtest submission was found. No hostile file or real trade data was loaded.

**Root repair.** Use a real CSV parser, explicit format/unit/provenance schemas and missing-field states. Render imported strings as text, validate before calculating, and report storage/file failures. Separate derived estimates from observed values.

### F17 — CSV journal export produces a server path rather than a customer download

**Trigger and consequence.** Clicking journal export can report a filesystem path on the server without delivering a file the browser can save. The response itself does not implement a download.

**Evidence.** `core/TradeJournalBridge.js:1708-1726` creates properly quoted CSV and writes an export file, returning its path. `public/trade-journal.html:789` alerts that path. No corresponding authenticated download route exists in the examined main HTTP route inventory.

**Counterevidence.** The bridge scopes reports to broker/account/mode and rejects missing runtime journal scope (:527-558). Replay raw-data download uses a browser Blob (`trade-replay.html:772`) and does have a delivery mechanism. Actual journal files were not inspected or created.

**Root repair.** Return a scoped authenticated download response or stream/Blob payload, correlated to the requester and source snapshot. Keep server paths private and expire export artifacts under explicit ownership.

### F18 — Retained legal and launch-monitor scripts are physically incomplete

**Trigger and consequence.** The legal page's script cannot parse, so its tab navigation is unavailable; the launch-monitor page's script ends inside a function declaration, so its intended monitor cannot initialize.

**Evidence.** `public/legal.html:535-559` ends in a truncated event-listener string. `public/tailscale.html:676-907` ends after `function createHeartbeatBox(index)` without a body. The isolated compile-only scan reproduced these parse errors. The orphan `ogzp-core-mind.js:4` also has an illegal top-level return when loaded as a classic script.

**Counterevidence and limits.** A fourth syntax-scan match in the reference additions document was a regex false positive inside a comment and is excluded from this defect claim. Other units compiling does not prove browser initialization. The large legacy CSS/HTML bodies were not rendered.

**Root repair.** Restore complete intended source and verify the actual browser entry path; decide whether the monitor/commentary pages belong in the launch route set before maintaining them. Keep substantive legal content review separate from this source parse failure.

### F19 — Public copy and policies contradict implemented or neighboring flows

**Trigger and consequence.** Customers encounter inconsistent trial periods, unfilled policy text, or guarantees stronger than the implementation. This undermines informed purchase/use even when the source page itself loads.

**Evidence.** Pricing promises a first month while checkout uses seven days (F07); legal.html retains `[DATE]` placeholders (:318,361) and cookie/refund/EULA placeholders (:513-529), while legal-final supplies different completed terms. Features :95 says nothing can override an exit after entry although the current authorized per-trade operator-stop path exists. Features :269-270 advertises account-data/license semantics that the retained customer provisioning code does not establish. Proof marketing at proof.html :52 claims automatically published events beyond what the inspected renderer/writer validates.

**Counterevidence and limits.** This is copy-to-source reconciliation, not a legal opinion, profitability evaluation or verification of every broker/Pine/strategy claim. Learn pages were reviewed as visible text, not checked against external regulatory or financial sources.

**Root repair.** Establish canonical product/tier/trial/support/privacy terms, tie technical claims to specific verified behavior, and remove placeholders or unsupported guarantees before publication. Route legal substance to a qualified owner rather than guessing.

### F20 — Session trade widgets can be mistaken for complete account history or remaining positions

**Trigger and consequence.** Trade Log, Strategy Leaderboard and position-close animation use different event/counting rules. A partial close can temporarily remove a symbol's position row before authoritative state restores it, and page-session statistics are not reconciled account performance.

**Evidence.** `public/js/panels/trade-log.js:17,108-152` counts finite-P&L events after page start, caps rows and has no persisted replay/deduplication contract. `strategy-leaderboard.js:299-325` excludes zero-P&L events while Trade Log counts them. `open-positions.js:877-919` removes positions on SELL/COVER symbol events; the current partial-close broadcast (`core/OrderExecutor.js:5535-5588`) includes positionEffect but the removal path does not preserve remaining quantity from it. A later bot-state update rebuilds the position map (:922-930).

**Counterevidence.** Trade Log explicitly says session; the journal/live-report system is the proper persisted source. This report does not assert a permanent lost position or prove that every deployed trade event has this shape.

**Root repair.** Render partial/full close and deduplicated execution identity consistently, keep open quantity until an authoritative position update confirms closure, and label session/event summaries separately from broker/account performance.

### F21 — The retained backtest API has no customer job isolation if activated

**Trigger and consequence.** If the standalone retained backtest service is exposed for customers, its run/optimization routes accept jobs without authentication or per-customer ownership, and all connected WebSocket clients receive job progress/results. A customer-facing activation would therefore expose shared results and uncontrolled job admission.

**Evidence.** `backtest/backtest-api.js:30-60` installs CORS/body parsers and an unauthenticated WS broadcaster; :395-445 accepts run/optimization requests into shared in-memory maps; :562 onward returns job results; :762-781 accepts all WS connections. No request principal, per-customer job scope or bounded admission layer exists in the examined route portion. The worker can load/fetch history (:74-75); no such operation was executed here.

**Counterevidence and limits.** This service is not declared in the examined ecosystem file, and no current retained browser page was found submitting to it. Command Center is a local CSV viewer. This is a conditional activation boundary, not a claim that the endpoint is presently public or that the backtest engine was validated. Engine logic at 221-389 and real results remain deliberately unexamined.

**Root repair.** Before wiring a customer UI, establish the intended API owner, authenticated job namespace, bounded worker admission, isolated input/output contract and requester-only progress/result delivery. Backtester repairs remain separately unauthorized.

## Working paths that should be preserved

The current control-panel/settings path is materially more complete than the retained preview screens. `public/control-panel.html:74-100` handles server login/logout and connection state. `configuration-settings.js` receives owner-specific schema/view data, sends request identity and revision/hash (:543), rejects ambiguous save state, uses a 15-second unknown-outcome timeout (:537), preserves drafts on disconnect (:551) and handles late receipts (:436). Inherited-dirty `foundation/ConfigLoader.js:4209-4410` validates the allowlist, types/bounds/cross-field rules, revision, disk hash and profile; it writes atomically (:4392) before updating cache (:4398). `run-empire-v2.js:1089-1113` handles application notification. This proves the inspected settings plumbing, not the correctness of every editable field's downstream effect or real disk behavior.

The session/ticket design has Secure/HttpOnly/SameSite cookies, timing-safe shared-token comparison, expiration and ticket single-use. Main dashboard HTML responses use no-store and the current source does not embed the long-lived WS secret. The limited public credential-shape scan found no JWT-shaped string; this is not a general secret scan or credential-validity test. A reference dashboard's token-like slot is literally redacted and was not reported as a live credential.

Current chart/history and selected analytics have useful symbol/timeframe guards. Native indicator calculations use real sample windows; depth/CVD can remain unavailable. Settings and stop producers perform revision and scope checks. Journal/report generation validates account/broker/mode, replay rejects ambiguous/unavailable records and invalid candles, and standalone replay supports a real browser Blob download. GateMeter validates frame shape and rejects malformed gate events; `TradingLoop.js:818-853` emits explicit boolean gate results rather than filling missing results as pass. These are source-level counterexamples to any claim that all data or controls are fake.

## Limits and completion boundary

This topic is mapped across its current and retained source families. It is not a line-by-line certification of every public asset or of the trading engine. COVERAGE.md lists each HTML/JS path and its actual inspection level. No browser visual/accessibility/mobile test, public HTTP/WS test, provider/API behavior, DNS/TLS/reverse-proxy/CDN/CSP check, customer signup, checkout, cancellation, email/license delivery, real chart/feed replay, production stop change, session refresh under actual deployment, or PM2 observation occurred. Stylesheets and media were inventoried, not visually evaluated. Generated design-system internals, all legacy overlay mathematics, every settings field consumer, full backtest engine logic and real proof/journal/account datasets remain unexamined.

The isolated checks exercised six source behaviors, one selected-panel contract fixture and a classic-script compile scan, using only synthetic data under test-isolated.py. These are focused observations, not a test-suite or launch-readiness pass. The original six-behavior receipt retained stdout but not a separate exit-code field; additional checks returned exit 0 but were also not saved as raw stdout files. Successful probes were not rerun merely to inflate verification. PROBES.md preserves these limits and the syntax false positive.

No repair, Mercury provider call, staging, commit, push, deployment or production activation is included. Exact source/report identities are frozen before any permitted historical/peer comparison. The parent can now review this complete topic map, prioritize repairs and determine which launch claims require authorized live evidence.
