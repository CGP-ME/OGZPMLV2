# Independent findings and requirement gaps

Author: `fresh_architecture_b`. Source identity: `source-manifest.json`; graph relationships: `architecture-evidence.json`. Findings concern the examined working-tree bytes, including inherited changes. No production service, customer, provider, real bank or journal was used. The four component observations below come from actual production source executed through the prescribed isolated launcher with explicit mocks. They do not establish whole-bot behavior or profitability.

| ID | Finding | Evidence classification | Practical consequence |
|---|---|---|---|
| B01 | Backtest mode reads an existing learned bank despite disabled persistence | Source + isolated actual UPM methods | Prior harvested knowledge can affect a nominally unlearned historical run |
| B02 | Terminal backtest closes bypass Recorder headline accounting | Source + isolated actual BacktestRunner method | Report can say complete while terminal PnL/trade count is omitted |
| B03 | Current pause/resume commands stop at the relay | Source + isolated actual relay callback with positive control | User requests a trading pause/resume without the bot receiving it |
| B04 | No established surviving crash-flatten authority | Source requirement gap; live exposure unverified | Unexpected loss of bot process does not guarantee liquidation |
| B05 | Current sizing does not implement 5% normal / 7.5% boosted | Current config + producer/consumer source | Capital allocation differs from the stated policy |
| B06 | Equal-ranked candidates use array order, not full tie-break sequence | Source requirement gap | Confluence/upside cannot resolve an equal-rank choice as required |
| B07 | Enabled PID has no connected feedback or output consumers | Bounded caller search + source | Configured PID adaptation does not run on the mapped path |
| B08 | Pattern exit model tracks positions but has no evaluation caller | Bounded caller search + source | Enabled/shadow model does not generate observed shadow evaluations or exit influence |
| B09 | Provider-backed TRAI HTTP handlers lack application authentication | Source; deployment reachability conditional | Reachable callers can invoke configured provider work without dashboard session |
| B10 | OHLCV import becomes fabricated trade statistics in Command Center | Source + isolated actual browser functions | Candle input appears as zero-PnL trades with invented starting balance |
| B11 | Pricing and checkout disagree on starter tier and free period | Current config + source | Starter fails local tier lookup; paid trial request is seven days, not advertised month |
| B12 | Success/entitlement claims lack an inspected fulfillment connection | Source + bounded search; external automation unknown | Page can claim activation/email without verified purchase/provisioning |
| B13 | Public legacy customer controls claim action after only local text updates | Source, static route | Emergency-stop page can say positions closed without any close request |
| B14 | Docker entrypoint names a missing file | Source + exact existence metadata | Standalone image startup cannot execute its configured command |

## B01 — persistence-off does not enforce learned-read isolation

**Trigger.** Run a backtest with a reused `paths.dataDir` containing a valid `unified-patterns.backtest.<symbol>.json` bank whose scope matches the run. This is reachable through the typed descriptor: paths are accepted as explicit strings, and `tools/single-backtest.js` uses a shared `data/backtest` directory. The trigger does not require a real operator bank to be present during this investigation.

**Producer/consumer evidence.** UPM chooses the backtest symbol bucket, then unconditionally calls `_load()` in its constructor. Its `persistToDisk` getter gates writing, not reading. `_loadFromPathOrThrow` reads version-2 bank data into the live pattern map, and `getConfidence` consumes it. EnhancedPatternRecognition calls the memory query; the backtest runner uses production callbacks. [Path and load](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:176), [write-only gate](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:245), [read](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:724), [query](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:395), [CLI directory](/opt/ogzprime/OGZPMLV2/tools/single-backtest.js:111).

**Observed consequence.** The v2 fixture created ten synthetic winning outcomes, serialized only that synthetic bank, then constructed another actual UPM instance in backtest mode with persistence disabled. It loaded one pattern and returned `source=learned_success`, `confidence=1`. This directly violates the explicit no-learned-bank input requirement for that trigger.

**Contrary evidence and limit.** A genuinely empty directory starts empty. Scope identity prevents cross-account/frame matches, and persistence is actually disabled. Nothing here establishes that a real run on this host consumed a real bank, or measures an equity effect. The fixture replaces ConfigLoader with canonical numerical policy plus synthetic identity/path; it does not run the full trading engine.

**Smallest later correction to investigate.** Enforce backtest learned-input prohibition at the memory read boundary and worker input contract while retaining separately scoped harvest outputs. Merely disabling saves or setting a fresh StateManager file is insufficient. No patch is authorized by this report.

## B02 — forced terminal closes are absent from the headline report

**Trigger.** A historical run ends with a valid open position and StateManager reports successful `BACKTEST_END_CLOSE`.

**Evidence and consequence.** The terminal branch directly calls `stateManager.closePosition`, then appends a `windowEndPositions` description. It does not call Recorder or the usual executor completion chain. Headline totalPnL/finalBalance/trade count derive only from `backtestRecorder.trades`. The success condition checks candle errors, state mutation errors, terminal failures and report write success; omitted terminal accounting does not fail it. [Close](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:273), [headline](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:354), [report](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:445), [success](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:552).

**Observed component result.** With one synthetic long at 100, final price 110 and a fake confirmed StateManager close, the actual Runner returned `success=true`, one terminal row and headline `totalPnL=0`, `totalTrades=0`, `finalBalance=10000`. The fake state recorded a 10-unit realized change. This proves the Runner’s omission given a successful close; it does not validate StateManager’s fee/PnL implementation or prove a real whole-run dollar result.

**Contrary evidence.** The terminal row is preserved rather than erased, and failed/unknown-direction closes are reported as incomplete. Ordinary executor closes go through Recorder. A reader can discover the extra row, but a final account-balance headline still excludes it. If intended reporting policy is to censor terminal positions, that policy and the headline label must be explicit rather than describing the position as closed while omitting its financial result.

**Smallest later correction to investigate.** Define one terminal settlement event that reaches the existing accounting, Recorder, fee, learning and report consumers, or explicitly separate strategy-only and final-account accounting. Do not silently add a duplicate synthetic trade to a second ledger.

## B03 — pause/resume has a producer and handler but no transport edge

**Trigger.** An authenticated user invokes the current command-palette pause or resume action over an otherwise working dashboard socket.

**Evidence.** The palette sends `{type:'command', command:'pause_trading'}` or `resume_trading` and reports sending. Bot WebSocketManager implements those commands. The complete relay message callback handles auth, ping/pong, identification, chat, history, settings, stop edits and journal/replay, but has no `command` forwarding branch. [Palette](/opt/ogzprime/OGZPMLV2/public/js/command-palette.js:410), [relay](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:1885), [bot consumer](/opt/ogzprime/OGZPMLV2/core/WebSocketManager.js:327).

**Observed consequence.** The isolated actual relay callback forwarded zero pause/resume messages, returned no command receipt and logged no parse error. The same callback and synthetic authenticated bot forwarded a `get_settings` positive control. This isolates transport omission from disconnected sockets or authentication failure.

**Contrary evidence and boundary.** The bot handlers themselves exist; owner-confirmed settings and stop edits are forwarded. The test starts after authentication and does not test real browser sessions. No actual bot was paused/resumed.

**Smallest later correction to investigate.** Connect authorized command requests to an explicitly identified bot owner and return an application result. Preserve the current distinction between merely sending a message and StateManager confirming a pause. Do not grant a browser unscoped multi-bot authority.

## B04 — unexpected process death has no established flatten owner

**Trigger.** The bot suffers an unexpected fatal failure while it owns nonzero exposure. Paper positions are simulated; a real-money consequence additionally requires an independently reachable live-order deployment or exposure already present. The current canonical launch profiles are paper, and no live position was inspected.

**Evidence.** Uncaught exceptions lead to shutdown. `_performShutdown` stops timers, settles operations, disconnects, persists/cleans resources and exits, with no flatten step. Unhandled rejection handling logs/captures the failure without that shutdown path. The separate supervisor polls PM2/relay health; bot recovery creates an advisory notice and sends notifications, while its socket accepts acknowledgment only. It has no inspected broker liquidator. PM2 is configured to autorestart the bot, which is a separate process-lifecycle action. [Shutdown](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:3868), [handlers](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:4003), [notice](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js:423), [acknowledgment](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js:474), [PM2 policy](/opt/ogzprime/OGZPMLV2/config/internals.json:2703).

**Consequence.** The requested crash-flatten guarantee has no established owner surviving the failure. Restart, logging, notice delivery and startup reconciliation do not prove liquidation. A hard kill cannot be handled by code only in the dead process.

**Contrary evidence.** Native-data outages and session transitions do have scoped flatten/reconciliation paths while the bot remains alive. The supervisor deliberately avoids blindly starting a stopped bot. Broker-native protective orders could alter a real outcome, but none were verified here. Intentional operator stops must remain distinct from crash recovery.

**Smallest later correction to investigate.** Establish the authorized surviving owner, precise crash detection, bot-owned order/position identity and reconciliation/flatten receipt contract, then rehearse separately. This requires operator policy and runtime authorization; the report does not authorize adding blanket liquidation or changing PM2.

## B05 — current allocation differs from the stated sizing rule

**Trigger.** An eligible entry uses the examined default sizing policy.

**Evidence.** Settings contain base `.01`, max position `.05`, aggregate `.25`; absolute cap is `.075`. Dynamic confidence sizing is enabled, and confluence/regime multiplies the resulting request. The final max-position amount is **available balance × .05**, while the absolute cap is **equity × .075**. On a flat account, the former already prevents a 7.5% allocation. [Values](/opt/ogzprime/OGZPMLV2/config/settings.json:1589), [absolute cap](/opt/ogzprime/OGZPMLV2/config/settings.json:3156), [sizing](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3287), [caps](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2600).

**Consequence.** A 1% baseline with multiple continuous multipliers and a 5%-of-available ceiling is not the requested 5% normal/7.5% boosted policy. The 25% aggregate constraint is present and includes pending exposure; it is not the missing part.

**Contrary evidence and limit.** Strategy share-range limits, per-trade limits, insufficient capital and fees can legitimately reduce a requested size. Backtest tuning profiles may override defaults. No particular real fill size is asserted. The requirement still needs a precise definition of qualifying boost and denominator if these are not already resolved by Trey.

**Smallest later correction to investigate.** Reconcile the canonical policy and its consumer denominators as one behavior, retaining aggregate/pending/fill limits. Do not guess new confidence coefficients or simply raise a cap.

## B06 — equal-ranked selection never reaches the full required tie-break

**Trigger.** Two or more candidates meet the selection threshold with equal final ranking scores.

**Evidence.** The winner is `qualified[0]`; equal scores explicitly receive an “existing candidate order” rejection reason. Directional supporting confluence is counted only after winner selection. No potential-upside tie-break exists in the examined selection block. [Winner](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2823), [tie receipt](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2833), [confluence](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2875).

**Consequence.** Registration/order can decide the trade rather than confidence, supporting confluence and then potential upside as required. This is a specific reachable tie, not a claim that every selection is wrong.

**Contrary evidence.** Scores already incorporate named regime/volume/MTF contributions, and those may separate many candidates before the tie. Candidate receipts honestly disclose the order-based choice. “Higher ranking score” also is not independently validated calibrated probability.

**Smallest later correction to investigate.** Define and carry explicit comparable confluence/upside evidence from each candidate producer into the selection comparator. A missing policy definition must go to Trey; no invented upside formula is justified.

## B07 — PID setting does not connect the controller to trading

**Trigger.** Operate with current `pid.enabled=true`, expecting closed outcomes to adapt position, regime or trailing behavior.

**Evidence.** PIDController exposes `onTradeClose`, `getPositionMultiplier`, `getRegimeBoostAdjustment`, `getTrailMultiplier` and a singleton getter. The preserved expanded search across 396 explicit source files finds those API names only in the controller itself. No runner/loop/executor consumer was found. Autoloading the export does not construct the singleton or invoke updates. [Controller](/opt/ogzprime/OGZPMLV2/core/PIDController.js:193), [getters](/opt/ogzprime/OGZPMLV2/core/PIDController.js:291), [setting](/opt/ogzprime/OGZPMLV2/config/settings.json:1666); `expanded-caller-searches.json` contains exact scope/hashes/results.

**Consequence.** The implemented feedback algorithm cannot affect the traced trading path. This is an incomplete requested capability, not proof of unsafe PID mathematics.

**Contrary evidence and limit.** The controller itself is substantive code with warmup and update intervals. Other real learning/matching paths exist. Dynamic/reflection-based calls outside the captured scope are not categorically impossible, but none appears in the actual composed runner/loop/executor path.

**Smallest later correction to investigate.** Establish one scoped completed-outcome producer and explicit, bounded consumers for each intended PID output. Preserve the operator’s policy and strategy ownership; configuration text alone is not wiring.

## B08 — the pattern exit model receives tracking callbacks but is never evaluated

**Trigger.** The enabled `PATTERN_EXIT_MODEL` feature constructs its model and a trade starts/stops tracking.

**Evidence.** The runner constructs PatternBasedExitModel; executor calls `startTracking` and `stopTracking`. The model’s `evaluateExit` function exists, but the expanded caller search has no `.evaluateExit(` call. Actual exits use ExitContractManager/ProfitExitPlanner. [Construction](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:709), [tracking](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4267), [evaluation](/opt/ogzprime/OGZPMLV2/core/PatternBasedExitModel.js:83), [stop](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5225).

**Consequence.** The feature’s enabled/shadow status does not produce shadow evaluations or decision influence on the mapped exit path. The single `activePosition` tracker also is not itself a per-trade multi-asset store; that becomes relevant if evaluation is later connected, not an active wrong-exit claim today.

**Contrary evidence.** Strategy-owned stop/profit/invalidation exits are implemented elsewhere. Shadow mode should not execute trades, but it still needs a connected evaluator to observe hypothetical outcomes. No repair should bypass the frozen strategy policy.

**Smallest later correction to investigate.** Decide the intended observational or policy role, supply immutable per-trade input, and trace the output consumer explicitly. Keep uncalled legacy functions distinct from the production exit planner.

## B09 — HTTP provider spending is outside the session boundary

**Trigger.** A caller can reach the application’s `/api/trai/analyze` (and related provider-backed routes) while provider configuration is usable. The current server binds locally, so internet reachability depends on unexamined reverse-proxy/firewall policy.

**Evidence.** The application installs JSON/static routes and explicit session endpoints, but analyze/search/events/whales handlers do not call session validation. Analyze initializes a client and calls `generateResponse`; whales calls news search and `generateRawResponse`. WebSocket authentication does not cover independent HTTP requests. [Setup](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:80), [analyze](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:505), [search](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:647), [whales](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:1159), [client dispatch](/opt/ogzprime/OGZPMLV2/core/persistent_llm_client.js:187).

**Consequence.** Anyone inside the route’s actual reachability boundary can trigger provider work without an authenticated dashboard session, potentially consuming quota or causing cost/availability pressure. No exploit request or paid call was made.

**Contrary evidence.** WS auth is implemented, the HTTP bind is local, some routes cache results and unavailable providers fail. A reverse proxy could impose independent authentication; that remains unknown. This is an application-boundary finding with conditional deployment exposure, not a claim of observed public abuse.

**Smallest later correction to investigate.** Apply the intended authentication/usage boundary at the provider request entry point and verify the deployed proxy contract. Preserve public static access where intended; do not conflate it with permission to spend provider quota.

## B10 — generic candle imports fabricate report semantics

**Trigger.** Upload an ordinary OHLCV CSV to the Command Center surface that advertises OHLCV support.

**Evidence and observation.** `detectFormat` falls through to generic, `processData` calls `processGeneric`, which labels every row a trade, defaults direction to long/PnL and fees to zero, and starts balance at 10,000. The actual parser and processor returned two losing zero-PnL trades from two synthetic OHLCV bars. No production strategy or execution method was called. [Dispatch](/opt/ogzprime/OGZPMLV2/public/command-center.html:167), [fabricated defaults](/opt/ogzprime/OGZPMLV2/public/command-center.html:324), [UI intake](/opt/ogzprime/OGZPMLV2/public/command-center.html:668).

**Consequence.** The user receives apparently quantitative strategy results without a backtest, trade decisions, fee model or real starting balance. This also leaves the required browser input-to-production-runner workflow unimplemented on this page.

**Contrary evidence.** Specialized recorded-trade and matrix-report imports exist and can be legitimate viewers. The fixture tests the generic OHLCV path, not every parser. The visible route opened by the palette is `/command-center`; this server’s static file is `command-center.html`, and no extensionless mapping was established. Proxy rewrites remain unknown.

**Smallest later correction to investigate.** Separate valid executed-trade/report imports from candle inputs at the producer boundary; reject missing financial identity or connect an explicitly scoped production-run request and receipt. Do not invent results client-side.

## B11 — starter and trial duration disagree across purchase boundaries

**Trigger.** Choose Starter on current pricing, or create a core/pro subscription expecting the advertised free first month.

**Evidence.** Pricing passes a tier to `/create-checkout-session`; the checkout code resolves `priceId || PRICE_MAP[tier]` and rejects absent prices. Current configuration contains core/pro mappings only and `trialDays=7`; marketing says first month free. [Pricing tiers](/opt/ogzprime/OGZPMLV2/public/pricing.html:40), [request](/opt/ogzprime/OGZPMLV2/public/pricing.html:150), [lookup/trial](/opt/ogzprime/OGZPMLV2/public/stripe-checkout.js:72), [configuration](/opt/ogzprime/OGZPMLV2/config/settings.json:3877).

**Consequence.** Starter fails the application’s tier lookup. Core/pro checkout requests a seven-day trial rather than the advertised month. The amount actually charged, Stripe plan validity and proxy route from the public origin to port 3001 were not verified.

**Contrary evidence.** A caller can supply a raw priceId, and external Stripe policy may reject/alter a request. Neither establishes that the advertised Starter button or month promise works.

**Smallest later correction to investigate.** Give the advertised tier catalog and trial policy one canonical producer consumed by pricing and checkout, and verify the exact checkout request/receipt without assuming external billing behavior.

## B12 — static activation claims are not backed by the inspected purchase result

**Trigger.** Navigate to `success.html` directly, or arrive there after checkout.

**Evidence.** The page claims active subscription and emailed credentials but contains no verification call. Checkout exposes create/status operations; the bounded source search found no webhook/session-completed entitlement provisioner, and bot tier policy remains local configuration. Distribution uses simulated user data and disabled download navigation. [Success page](/opt/ogzprime/OGZPMLV2/public/success.html:1), [checkout status](/opt/ogzprime/OGZPMLV2/public/stripe-checkout.js:109), [local policy](/opt/ogzprime/OGZPMLV2/core/FeatureFlagManager.js:59), [distribution](/opt/ogzprime/OGZPMLV2/public/distribution-portal.html:695).

**Consequence.** A page can assert purchase/fulfillment facts without evidence, and this repository’s inspected purchase flow does not establish a working subscription-to-instance/license lifecycle.

**Contrary evidence and limit.** Stripe can create real subscriptions and a status endpoint exists. External webhooks/automation/manual fulfillment may exist outside the examined tree; no absence claim is made about those systems. This is a missing proved connection, not a claim that every customer was unfulfilled.

**Smallest later correction to investigate.** Make activation/download messages consume a verified scoped purchase/entitlement receipt, and identify the actual external or local provisioner and revocation owner. Do not infer payment from navigation.

## B13 — a served legacy emergency stop claims liquidation without a request

**Trigger.** A user opens `/customer-control-panel.html` and confirms Emergency Stop.

**Evidence.** The relay serves public static files. The page’s function only calls `addLog('...All positions closed')`; stop only logs, and start only opens a socket. There is no execution request or application acknowledgment in those functions. The newer settings panel is a different implementation. [Static routing](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:317), [legacy actions](/opt/ogzprime/OGZPMLV2/public/customer-control-panel.html:609).

**Consequence.** The browser announces a safety-critical action that did not happen through that function. If an operator relies on it while exposure exists, exposure remains managed only by other actual code. The application-level route is established; the internet proxy route and actual user use are unverified.

**Contrary evidence.** This is not the current v2 owner-confirmed settings implementation and may be unlinked from primary navigation. Being old or unlinked does not change the direct served page’s behavior. No actual account was closed or tested.

**Smallest later correction to investigate.** Remove the actionable false claim from the served product boundary or route it through an authorized, scoped control and confirmation path. Do not simply make the success toast louder.

## B14 — container launch command is absent from this source tree

**Trigger.** Build/run the repository Dockerfile without mounting an external replacement launcher.

**Evidence.** Dockerfile selects `./launch-ogzprime-tiered.sh`; exact root existence inspection found it absent. Its health probe uses port 3000, whereas the examined canonical relay is configured for local port 3010. The packaging helper separately uses `start-ogzprime.sh`. [Docker](/opt/ogzprime/OGZPMLV2/Dockerfile:49), [current package launcher](/opt/ogzprime/OGZPMLV2/deploy/create-package.sh:45), [relay configuration](/opt/ogzprime/OGZPMLV2/config/settings.json:3850).

**Consequence.** This standalone container cannot execute its selected startup file. Its health assertion is also not coherent with the inspected default listener. No Docker build was run; earlier build/dependency failures could prevent reaching the entrypoint first.

**Contrary evidence.** The PM2/canonical shell path exists. An external orchestrator could override command/ports or mount files; no such deployment was examined. No root `.dockerignore` was present, and `COPY .` is broad, but actual build context contents and any secret inclusion were not inspected or asserted.

**Smallest later correction to investigate.** Align container launch and health ownership with the canonical process/config entrypoint and explicitly define build exclusions. Verify a disposable image only under later authorization; do not restart current services.

## Established safeguards and unresolved boundaries

The current source rejects any already-open asset across directions/strategies/frames, uses pending entry reservations, has native closed-candle/epoch fences, retains frozen trade-owned exits, qualifies cumulative broker fill evidence, preserves unknown submissions, uses scoped journals/replay, and requires matching owner/revision/hash for settings confirmation. Those safeguards are recorded in the map; no finding above should be read as erasing them.

Additional unresolved requirements are deliberately not promoted into proved defects:

- TRAI has a callable read-only toolbox but no established model tool dispatch loop. The main trade path ignores its async opinion for execution and excludes passive decisions from trade-outcome correlation. The intended advisory/tool/learning authority needs a precise operator contract; adding execution authority is not implied.
- Marketing’s news/whale confidence and trading-suspension promises have no established connection from the relay’s information endpoints into the bot’s admission path. The search scope and inspected endpoints support a missing mapped edge, not proof that no external process exists. Public broker breadth likewise exceeds the two session-owned adapters traced deeply; registration/adapter files are not execution acceptance evidence.
- Pattern bank category separation is implemented, but harvest/reconciliation/premium promotion and every real bank’s contents were not examined. Scope correctness is not statistical quality.
- Every strategy’s formula, alternate broker’s fill contract, exchange calendar, network outage sequence, journal recovery combination and full partial-fill lifecycle was not exhaustively exercised.
- A universal exit or new confidence/size formula would be an invented policy. Missing definitions of boost qualification/upside/surviving crash authority must be resolved by Trey before implementation.

No repair, vote, activation, paid review or follow-up investigation is authorized merely by these findings. The frozen submission must be compared before Trey decides the next step.
