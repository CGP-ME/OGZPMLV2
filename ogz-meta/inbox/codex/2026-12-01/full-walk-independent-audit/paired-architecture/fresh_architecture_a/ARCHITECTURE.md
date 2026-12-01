# Independent architecture submission — fresh_architecture_a

OGZPrime is implemented as a bot process with its own state and execution authority, a separate HTTP/WebSocket dashboard process, a separate checkout process, and a supervisor process. Historical replay reuses the bot composition and production decision/execution modules, while other shipped backtest and browser tools implement different paths. The browser, model, payment, public proof, and learning surfaces do not all have the same authority or completeness.

This is a source reconstruction of the examined working tree, plus two isolated component observations. It is not a statement about the currently running services, real accounts, deployed website, profitability, or launch readiness. The original assignment, accepted operating receipt, source identity, coverage and exposure disclosures accompany this report. No peer report or comparison was used.

The machine-readable [GRAPH.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/fresh_architecture_a/GRAPH.json) contains 50 nodes and 75 edges. Each edge records its actual source anchors and working-byte SHA-256, producer/consumer process, interface, scope, units, clock, authority, side effect, and evidence level. `source_connected` means the caller exists in source; it does not mean that caller was observed running. Dotted map arrows mark conditional or external paths. Dormant components without an execution edge are described separately. All source hashes and actual read spans are in `source-manifest.json`.

## Process and configuration ownership

The launcher clears inherited environment except the explicitly passed launch profile and invokes the configured PM2 topology. The topology contains dashboard, checkout, bot and supervisor services. The bot boots in paper mode under the examined default configuration. ConfigLoader rejects live startup profiles in its launch-profile resolution; the existence of live broker branches does not prove a current supported live launch. Sources: [launcher](/opt/ogzprime/OGZPMLV2/start-ogzprime.sh:25), [PM2 definitions](/opt/ogzprime/OGZPMLV2/ecosystem.config.js:12), [profile resolution](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:415). Graph E01–E09.

Two canonical JSON files own settings and implementation constants. ConfigLoader reads and validates them, builds role-specific snapshots, fingerprints their sources, and caches one role per process. Environment/dotenv inputs are an allowlisted credential and launch interface, not an unrestricted tuning source. The bot, relay, checkout and supervisor receive different credential subsets; the supervisor has no broker credential role. Backtest descriptors are typed overrides with explicit identity, input, output and state paths. A descriptor's `freshStart` resets state behavior but is not a general filesystem-read prohibition. Sources: [canonical files](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:29), [roles](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:353), [descriptor schema](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:772), [snapshot](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:2244), [cache](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:2498).

The current settings expose a scheduled stock/crypto routing posture, Alpaca stock symbols including TSLA/NVDA/COIN/MARA/RIOT, seven native candle frames, both trade directions, 15 enabled strategies from 16 registered implementations, passive TRAI, PID enabled, and public proof publication disabled. These are source values, not inspected PM2 environment or account state. The selected profile and explicit overrides still determine the resolved worker configuration. The source receipt and per-field settings UI preserve that distinction. Sources: [launch/profile settings](/opt/ogzprime/OGZPMLV2/config/settings.json:302), [learning/sizing](/opt/ogzprime/OGZPMLV2/config/settings.json:1589), [TRAI](/opt/ogzprime/OGZPMLV2/config/settings.json:3817).

ModuleAutoLoader additionally requires modules from `utils` and `core`. Loading a class is not the same as constructing it, and top-level singleton code can have effects during import. That is why absence claims below distinguish an imported module from an active caller. [Loader](/opt/ogzprime/OGZPMLV2/core/ModuleAutoLoader.js:305).

The supervisor has surviving process authority to inspect PM2 and HTTP health, restart the relay, preserve health/escalation events and accept a local recovery acknowledgement. Its bot recovery route is an advisory workflow. It has no discovered broker order owner able to liquidate positions after the bot disappears. PM2 restart capability, a healthy dashboard feed, and a healthy trading process are separate facts. [Supervisor](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js:122), [advisory](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js:309). Graph E10–E11.

## Market facts, session fences and decision inputs

The bot constructs Alpaca and Kraken adapter routes and a SessionRouter. SessionRouter selects the active broker/session using current configuration and market-calendar state, reads REST positions/orders/balance/account identity, and fences callbacks with active session scope and epochs. On a switch it pauses entries, drains pending work, closes the source's tracked trades through the executor, reconciles provider truth, hands off the pattern-bank bucket, changes subscriptions, hydrates native history, then resumes only the pause it owns. Incomplete source/target truth keeps a failed-safe hold. Its transition files and events are a separate durable coordination record. Sources: [construction](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:846), [snapshot](/opt/ogzprime/OGZPMLV2/core/SessionRouter.js:1327), [transition](/opt/ogzprime/OGZPMLV2/core/SessionRouter.js:1702), [store](/opt/ogzprime/OGZPMLV2/core/session-router/TransitionStore.js:202). Graph E12–E15.

Alpaca obtains configured native bars through REST and optional native one-minute streaming. Kraken subscribes to configured native intervals. The runner distinguishes Kraken's forming bar updates from the preceding closed bar, and Alpaca's completed-bar delivery. SymbolTradingContext and CandleStore keep symbol/frame ownership. CandleProcessor normalizes bars, deduplicates or revises stored observations, updates indicators and only advances the native source clock for the appropriate arrival. Boot and liveness REST recovery carry captured broker/session scope; a REST inspection is not silently relabeled as a new native feed arrival. Sources: [Alpaca bars](/opt/ogzprime/OGZPMLV2/brokers/AlpacaAdapter.js:703), [Kraken subscription](/opt/ogzprime/OGZPMLV2/brokers/KrakenIBrokerAdapter.js:363), [closed boundary](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:968), [hydration](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1830), [liveness](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:3097). Graph E16–E19.

IndicatorEngine preserves a checkpoint for revisions of the current candle and rebuilds retained history for older revisions. MultiTimeframeAdapter consumes native frame history and constructs a closed-frame snapshot bounded by the decision instant. Missing warmup inputs can remain unavailable; FeatureExtractor rejects an incomplete nine-feature vector instead of substituting a complete neutral vector. RSI and percent-valued indicators are distinct from normalized feature fractions. This first pass establishes those interfaces, not the numerical correctness of every indicator formula or every retained-history edge case. [Indicator revisions](/opt/ogzprime/OGZPMLV2/core/indicators/IndicatorEngine.js:216), [MTF](/opt/ogzprime/OGZPMLV2/modules/MultiTimeframeAdapter.js:137), [features](/opt/ogzprime/OGZPMLV2/core/FeatureExtractor.js:98).

## Selection, allocation and execution authority

TradingLoop queues work by asset and freezes a symbol/frame analysis context before strategy evaluation. StrategyOrchestrator registers EMA/SMA crossover, dynamic support/resistance, liquidity sweep, break/retest, RSI, candle patterns, market regime, OGZTPO, opening range breakout, SmartMoneySweep, NoWickImbalance, Donchian, PropSafe EMA pullback, EMA trend retest, RSI2 and time-series momentum. Registration and enabled selection are different sets. Stateful instances are keyed by strategy/symbol/frame. Representative leaf reads confirmed that Donchian excludes the current candle from its prior channel and calculates its configured ATR; RSI2 uses its configured RSI and trend periods. The other leaf algorithms were not all read in full. [Orchestrator registration](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:1543), [scoped cache](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:936), [Donchian](/opt/ogzprime/OGZPMLV2/modules/DonchianBreakout.js:102), [RSI2](/opt/ogzprime/OGZPMLV2/modules/RSI2MeanReversion.js:113). Graph E20–E23.

Candidates have bounded public confidence and a separate ranking score modified by configured regime/volume-profile/MTF effects. The first qualified sorted candidate wins. Equal scores retain existing candidate order. Supporting candidates are counted after selection and influence size; an upside tie-breaker was not found in that selection path. The winner's strategy supplies its exit contract and structural hints. The code therefore has strategy ownership and honest selection receipts, while the required secondary/tertiary selection order remains a specific mismatch. [Selection](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2823).

OrderExecutor is the last admission and accounting coordinator. It reserves an asset before asynchronous entry work, checks existing/pending exposure, validates direction/confidence/scope, and builds a quantity plan. Its current base allocation is 1% of equity multiplied by the configured confidence scale, then by orchestrator confluence/regime sizing. The final plan takes the minimum of requested size, the 7.5% equity cap, 5% of available balance, available capital and remaining 25% aggregate exposure, then applies quantity/stock-share constraints. These cap mechanics do not implement a simple normal-5%/boosted-7.5% allocation policy. They also do not justify removing per-trade limits: that policy decision remains Trey's. Sources: [reservation](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3023), [base/confidence](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3287), [budget and units](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2578), [settings](/opt/ogzprime/OGZPMLV2/config/settings.json:1589). Graph E24–E30.

The canonical paper/backtest route simulates fills with configured directional slippage. The live broker route persists client-order identity and context before submission and reconciles unknown receipts instead of blindly submitting another order. OrderRouter requires explicit symbol ownership; provider evidence carries cumulative quantity/notional, terminal status, event/observation time and fee provenance. Kraken can supply broker order fees; Alpaca's evidence explicitly distinguishes unavailable broker fee information. A separate SignalStack webhook adapter exists, currently disabled, with its own acknowledgement and reconciliation limits. HTTP 2xx alone is not broker fill truth. [Live intent](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:56), [simulation/live split](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3806), [router](/opt/ogzprime/OGZPMLV2/core/OrderRouter.js:149), [Kraken evidence](/opt/ogzprime/OGZPMLV2/kraken_adapter_simple.js:500), [webhook](/opt/ogzprime/OGZPMLV2/core/WebhookOrderAdapter.js:97).

PolicyBuilder freezes the winning contract, configuration receipt, fees and MTF entry evidence. ProfitExitPlanner is a pure intent producer: it checks pending exits and then contract TP, break-even scale-out and configured profit tiers. ExitContractManager also checks the applicable strategy stop, invalidation, channel, trail and hold logic. The live exit monitor uses the trade's own symbol/frame. Operator stop edits are absolute price overrides tied to the trade revision; they preserve the original frozen entry policy. There is no universal exit formula asserted by this map. [Policy](/opt/ogzprime/OGZPMLV2/core/PolicyBuilder.js:524), [planner](/opt/ogzprime/OGZPMLV2/core/ProfitExitPlanner.js:314), [stop override](/opt/ogzprime/OGZPMLV2/core/exit/StopLossChecker.js:30). Graph E31–E32.

EvalRuleEngine and TtpCutoffEnforcer are conditional policy owners, not a general always-on account safety service. Their configuration can disable all TTP checks. Enabled paths include market time, earnings, account thresholds and volume caps; stale account-day data is explicitly quarantined and can permit trading to continue. Cutoff reconciliation can close broker stock positions, including scoped orphan positions, only while the bot process survives and its broker-management flag is enabled. RiskManager currently records PnL/drawdown and external balance comparisons; it does not expose a general entry veto. [Eval admission](/opt/ogzprime/OGZPMLV2/core/EvalRuleEngine.js:15), [stale daily anchor](/opt/ogzprime/OGZPMLV2/core/EvalRuleEngine.js:432), [cutoff](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js:41), [risk reporting](/opt/ogzprime/OGZPMLV2/core/RiskManager.js:114). Graph E26, E33, E75.

## State, accounting, recovery and observation

StateManager owns active trades, fill revisions, broker intents, quantity/notional fields, pause/halt state and configuration identity. Fill IDs and trade revisions support idempotent application. Position opening requires explicit direction/strategy/scope/policy; partial closes retain remaining exposure. Persistent state uses an atomic temporary-file rename mechanism; this is not a demonstrated filesystem transaction across state, journals, replay, CSV and learned banks. AtomicWrite itself does not fsync. [State open](/opt/ogzprime/OGZPMLV2/core/StateManager.js:1375), [fill application](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3444), [persistence](/opt/ogzprime/OGZPMLV2/core/StateManager.js:4220), [atomic helper](/opt/ogzprime/OGZPMLV2/core/AtomicWrite.js:1).

TradeJournalBridge partitions bundles by full scope and exposes account-scoped history, equity, breakdown, replay and export messages. TradeJournal validates each exit's direction/quantity/gross result, allocates entry fee to the closed portion, subtracts exit fee, and appends the ledger before mutating its in-memory projection. Missing replay or persistence information is reported as unavailable/retryable rather than invented. Replay captures entry-time indicators and reasoning already recorded by the bot, exit facts, and a separate post-exit closed-candle region. [Exit accounting](/opt/ogzprime/OGZPMLV2/core/TradeJournal.js:847), [scope bundles](/opt/ogzprime/OGZPMLV2/core/TradeJournalBridge.js:527), [replay](/opt/ogzprime/OGZPMLV2/core/TradeReplayCapture.js:217). Graph E34–E35.

BacktestRecorder is another accounting projection with its own balance, configured fee calculations and closed-fill rows. In the examined simulated exit branches, the recorder call precedes StateManager.applyFill. Cross-projection crash or mutation-failure atomicity was not established. The report also has a separate window-end closure path discussed below. Those limits must survive any use of summary metrics.

TraceSpine carries scoped events to subscribers, console and authenticated dashboard delivery. RuntimeAuditSink redacts sensitive fields and records failures, while DecisionLedgerLogger validates and buffers decision records. These are observation paths with explicit failure handling; console fallback or a swallowed observer error does not prove durable evidence. Ntfy/Telegram/Discord and optional Sentry are external notification/diagnostic boundaries. None becomes an order executor merely because it sees an alarm. [Trace](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:315), [audit](/opt/ogzprime/OGZPMLV2/core/RuntimeAuditSink.js:416), [ledger](/opt/ogzprime/OGZPMLV2/core/DecisionLedgerLogger.js:47), [Ntfy](/opt/ogzprime/OGZPMLV2/core/NtfyTraceNotifier.js:123). Graph E36.

External market-data failure handling includes a symbol halt, trace, attempted current-price exit and a manual-reconciliation state when flatness is unconfirmed. The live exit-monitor exception path can halt entries without flattening. Shutdown disconnects and saves; uncaught exceptions call that shutdown path. There is no proved surviving crash-exposure flattener. Intentional SIGINT/SIGTERM and unexpected exceptions have distinct exit codes but do not currently establish the requested difference in liquidation behavior. [Data quarantine](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1678), [exit-monitor fault](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:2661), [shutdown](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:3800), [handlers](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:4007).

## Learning, PID and TRAI

EnhancedPatternRecognition and FeatureExtractor feed UnifiedPatternMemory. Observations and completed outcomes carry mode, broker, account, class, symbol and timeframe. Live/paper storage separates crypto from stocks, while backtest storage uses a ticker bucket. Exact matching and bounded DTW alternatives return learned confidence after a minimum sample count; outcomes govern promotion/quarantine and age decay. A class-level file therefore still contains more narrowly scoped records. [Storage and load](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:176), [observation/outcome](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:283), [scope identity](/opt/ogzprime/OGZPMLV2/core/PatternScope.js:20). Graph E37–E40.

The first isolated experiment created ten winning synthetic outcomes using actual production methods, wrote the resulting synthetic version-2 bank inside the disposable namespace, and constructed a second real UnifiedPatternMemory. Despite backtest mode, `freshStart=true` and persistence disabled, it loaded one pattern and returned learned-success confidence 1. This proves a component read-path mismatch with the ban on backtest learned-bank consumption. It says nothing about any actual operator bank. [Exact receipt](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/fresh_architecture_a/experiment-v1.receipt.json).

Offline harvesting is a different learned artifact. `harvest-pattern-pack` aggregates report dimensions and writes a pack consumed by TRAIPatternIntegration. The producer emits `strategy`, `session`, `dayOfWeek`, `holdBucket`, `confidenceTier`, and `exitType`; the consumer does not extract strategy or exitType and calls its confidence dimension `confTier`. Its all-dimensions matcher therefore rejects the generated format. The second isolated experiment used the real pack builder, loader and evaluator and observed a loaded one-pattern pack producing zero matches and multiplier 1. No methods were mocked. [Producer](/opt/ogzprime/OGZPMLV2/tools/harvest-pattern-pack.js:202), [consumer](/opt/ogzprime/OGZPMLV2/core/TRAIPatternIntegration.js:148), [receipt](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/fresh_architecture_a/harvest-v1.receipt.json). Graph E42, E67–E68.

PIDController implements controllers and lazy singleton access, and current settings enable PID. The caller search found only its own definitions in the canonical bot/module/server/broker/util source scope; the runner explicitly sets DynamicPositionSizer to null. No active feedback edge from outcomes into PID and back into allocation was established. The alternate PatternMemoryBank class likewise has no discovered instantiating caller in that scope; UnifiedPatternMemory is the active class traced. [PID entry](/opt/ogzprime/OGZPMLV2/core/PIDController.js:365), [runner sizer](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1068), [caller receipts](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/fresh_architecture_a/caller-searches.json).

The bot invokes TRAI asynchronously after strategy selection. TRAIDecisionModule computes opinions, reads learned information, may request LLM reasoning, and stores an observer decision. It sets vetoApplied false. The canonical executor handoff does not await or apply that observer result. TRAI core also has text conversation memory and named read-only tools, but the examined query path invokes text generation and the tool dispatcher has no discovered automatic caller. This establishes information and explanation capability, not an autonomous research agent or execution governor. [Observer dispatch](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1460), [opinion only](/opt/ogzprime/OGZPMLV2/core/TRAIDecisionModule.js:289), [query path](/opt/ogzprime/OGZPMLV2/core/trai_core.js:478), [tool dispatcher](/opt/ogzprime/OGZPMLV2/core/trai_core.js:873). Graph E41–E44.

The relay has a separate lazy PersistentLLMClient for HTTP chat and market analysis. News adapters support explicit configured providers; current source includes Alpaca/SEC filings and ARK holdings enrichment, plus market context from external data services. Those sources serve dashboard/reasoning paths. The traced code does not establish a news/whale-to-entry-halt or confidence-feedback edge matching the public marketing claim. Provider health, current data quality and credentials were not inspected. Engineering Mercury is separate from runtime TRAI despite overlapping model terminology; its full usage guide was read for alignment, but no review, index, retrieval or provider was invoked.

## Historical execution and output consumers

Single and parallel CLI controllers build typed descriptors and spawn `run-empire-v2.js`. BacktestRunner feeds validated file candles into the actual CandleProcessor/TradingLoop; OrderExecutor then uses its simulation route. This is substantial production-module reuse. It is not tick-level parity with live markets: file bars, absent higher-frame inputs, simulated latency/fills, unavailable external model services and different side-effect gates remain explicit. Legacy single/parallel workers reuse `data/backtest` for learned storage while giving state/report files unique identities. The newer Python matrix controller starts isolated workers with fresh per-cell storage and captures structured configuration/report receipts. [Worker descriptor](/opt/ogzprime/OGZPMLV2/tools/backtest-worker-env.js:82), [parallel storage](/opt/ogzprime/OGZPMLV2/tools/parallel-backtest.js:359), [production replay](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:212), [matrix isolation](/opt/ogzprime/OGZPMLV2/tools/backtest-matrix.py:356). Graph E59–E64.

At the end of a file, BacktestRunner closes remaining positions directly through StateManager and records them separately in `windowEndPositions`. These closures do not pass through the ordinary executor/recorder pipeline. Headline trade PnL and final balance come from BacktestRecorder, so the headline is not a reconciled liquidation-equity result including those positions. The matrix tool already states that limit in its output schema. This contrary evidence is preserved: the positions are disclosed, not silently absent from all outputs. [Window end](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:276), [report](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:445), [matrix limit](/opt/ogzprime/OGZPMLV2/tools/backtest-matrix.py:562). Graph E65.

The browser Command Center reads uploaded CSV, recognizes formats, calculates charts and has its own TradingView-style SL/TP analysis. It has no observed HTTP or WebSocket submission path to the production backtest controller. Generic OHLC input is not thereby a production run. A separate `backtest/backtest-api.js` provides an optional HTTP server calling its own `runSimpleBacktest`, not the canonical runner, and is absent from the four-service PM2 topology. These paths must remain distinguished in product language and future integration work. [Command Center](/opt/ogzprime/OGZPMLV2/public/command-center.html:262), [alternate API](/opt/ogzprime/OGZPMLV2/backtest/backtest-api.js:395). Graph E66, E69.

Pine tooling has a feature scanner, lexer/parser, AST runtime, TA library and signal bridge. `pine-import` emits a wrapper around a PineRuntime. Unsupported features can be rejected or warned about, and the generated bridge has its own fixed confidence and state model. The generated module is not automatically loaded or registered by the runner/orchestrator in the discovered path. The public drop-in promise therefore exceeds the demonstrated integrated path; no universal Pine semantic compatibility is claimed. [Importer](/opt/ogzprime/OGZPMLV2/pine-transpiler/tools/pine-import.js:38), [runtime](/opt/ogzprime/OGZPMLV2/pine-transpiler/core/PineRuntime.js:871), [custom registration API](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:3084). Graph E70.

## Browser, access, purchase and public claims

The relay serves canonical and V2 dashboards, a control panel and other public pages. Dashboard HTML is delivered without a long-lived WS token and with no-store handling. The browser establishes a cookie session and requests a single-use ticket; the bot authenticates with its server-side secret and gets a distinct bot role. Configuration saves route to a named bot owner with expected source revision/hash. Stop edits route with ownerId, tradeId, scopeKey and expectedTradeRevision. Replay requests carry order and scope identity. These are meaningful existing controls, not merely UI labels. [HTTP session](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:214), [WS roles](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:1913), [settings ownership](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:2101), [stop request](/opt/ogzprime/OGZPMLV2/public/js/panels/open-positions.js:820). Graph E47–E53.

Old trade-manager code contains close/hedge/manual-order messages, but the canonical page hides that manager and comments out its trade controls. Those remnants are classified as dormant, not as a demonstrated live broken button. The supported current stop editor uses a different message contract. Profile switching is explicitly rejected until a runtime owner exists. [Hidden legacy manager](/opt/ogzprime/OGZPMLV2/public/unified-dashboard.html:1824), [commented controls](/opt/ogzprime/OGZPMLV2/public/unified-dashboard.html:3211), [profile refusal](/opt/ogzprime/OGZPMLV2/core/WebSocketManager.js:327).

The dashboard maintains independent public Kraken ticker/trade/book data and separate Alpaca stock reads. Its crypto CVD uses observed trade notional in USD, clears on invalid input/disconnect, and emits unavailable status. Those independent feeds can continue while the bot is unavailable; a moving chart is not trading-loop evidence. Several analytics panes are observational or parked, and not every panel algorithm was reviewed. [Public feed](/opt/ogzprime/OGZPMLV2/core/CryptoMarketFeed.js:163), [relay ownership](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:2252), [stock reads](/opt/ogzprime/OGZPMLV2/server/stock-data-adapter.js:62). Graph E54.

The `/api/trai/analyze` handler does not require the dashboard session/ticket gate and forwards a caller-provided token count to the configured model client. The WebSocket protections do not cover this HTTP route. Public reverse-proxy exposure, provider credentials, billing and upstream limits remain unverified; the unauthenticated service-level call path is visible in source. [HTTP entry](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:505), [provider handoff](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:616). Graph E45–E46.

Pricing sends a tier name to the checkout server, which resolves its configured Stripe price and creates a subscription checkout. The source map has core/pro entries but no starter entry, although Starter has a purchase button. Current configuration supplies seven trial days while marketing promises a month. The success page states activation/email delivery without calling the available checkout-status endpoint. No payment webhook, customer entitlement, license issuer, authenticated download or email-provisioning owner was found in the examined checkout/server/deploy boundaries. External manual automation could exist; it was not inspected. The distribution portal contains placeholder/simulated paths, while a real shell packaging script exists independently. [Checkout](/opt/ogzprime/OGZPMLV2/public/stripe-checkout.js:72), [configured tiers](/opt/ogzprime/OGZPMLV2/config/settings.json:3882), [success page](/opt/ogzprime/OGZPMLV2/public/success.html:24), [portal](/opt/ogzprime/OGZPMLV2/public/distribution-portal.html:800). Graph E55–E58.

BrokerRegistry is a catalog of adapter classes and supported-market declarations. Some catalog entries point to absent implementations, and other available adapters have incomplete methods. The current runner constructs Alpaca/Kraken and current profile switching refuses runtime changes. That is not evidence of eleven interchangeable verified broker/customer routes. Similarly, website statements about generic daily-loss/drawdown halts, a kill switch surviving a stuck process, automatically installed Pine strategies, autonomous TRAI/news intervention and always-on narration require reconciliation with the actual active boundaries. They are product claims, not evidence that those controls exist. [Registry](/opt/ogzprime/OGZPMLV2/brokers/BrokerRegistry.js:256), [profile refusal](/opt/ogzprime/OGZPMLV2/TradingProfileManager.js:1), [public claims](/opt/ogzprime/OGZPMLV2/public/features.html:108).

The bot imports the proof logger from `ogz-meta/claudito-logger.js`; that executable caller was the basis for reading this particular file under the research exception. Its public publication flag is currently false. When enabled, trade records omit full account/mode/frame scope and the public account writer filters by time rather than the recorded execution account. The writer does have label/start-balance/drawdown and duplicate-time checks; those do not supply the missing scope. Public JSON itself and raw proof/journal data were not read. The browser consumes published JSON as an external-to-this-audit artifact. [Proof input](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:601), [proof filtering](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:427), [browser consumer](/opt/ogzprime/OGZPMLV2/public/proof/track-record/app.js:48). Graph E71–E72.

## Deployment and independent operating boundaries

The checked deploy workflow targets `master`, rsyncs source over SSH with exclusions, installs dependencies and invokes the launcher. The selected investigation branch is `codex/archive-legacy-env`; no deploy was performed and no branch was changed. Workflow configuration is not proof of an enabled action, usable secrets, remote code or PM2 activation. CI invokes module/pattern checks and also contains a raw startup probe; that probe is not the research verification path. The actual helper used here creates disposable source and process/network/filesystem isolation and refuses missing support. [Deploy](/opt/ogzprime/OGZPMLV2/.github/workflows/deploy.yml:26), [CI](/opt/ogzprime/OGZPMLV2/.github/workflows/ci.yml:63), [isolation](/opt/ogzprime/OGZPMLV2/scripts/test-isolated.py:1). Graph E73.

External boundaries include PM2/OS, broker REST and WebSocket services, Stripe, model providers/local model servers, Alpaca/SEC/ARK and other market-context sources, notification services, Sentry, browser/CDN assets, public-host proxy/TLS, and any external customer fulfillment. Their source call sites are mapped where examined; availability, credentials, subscriptions and deployed policy are unknown. No network request was used to fill those gaps.

The implemented system has useful source ownership, scope fences, immutable exit policies, broker receipt handling and explicit unavailable states. It also has separate inactive, incomplete or conditional surfaces. The accompanying findings identify particular consequences and required policy reconciliations; they do not authorize changes or declare the rest correct.

## Source-anchored maps

Each edge ID below resolves to its complete interface/evidence row in GRAPH.json. These are component maps, not runtime traces. The standalone `.mmd` files preserve the original maps for comparison.

### Services and access

```mermaid
flowchart LR
  LAUNCH["Launcher and PM2 topology"]
  CONF["Canonical settings and internals"]
  LOAD["ConfigLoader roles and receipts"]
  BOT["Empire bot composition"]
  RELAY["HTTP and WebSocket relay"]
  CHECKOUT["Checkout server"]
  SUP["Supervisor daemon"]
  STATE["StateManager"]
  REPLAY["TradeReplayCapture"]
  LLM["PersistentLLMClient"]
  NEWS["Market and news context"]
  AUTH["Dashboard session and ticket service"]
  UI["Dashboard and control panel"]
  FEED["Independent dashboard data feed"]
  DEPLOY["CI and deploy workflow"]
  LAUNCH -->|"E01 PM2 bot definition"| BOT
  LAUNCH -->|"E02 PM2 dashboard definition"| RELAY
  LAUNCH -->|"E03 PM2 checkout definition"| CHECKOUT
  LAUNCH -->|"E04 PM2 supervisor definition"| SUP
  CONF -->|"E05 canonical file load and fingerprint"| LOAD
  LOAD -->|"E06 role-scoped runtime configuration"| BOT
  LOAD -->|"E07 role-scoped runtime configuration"| RELAY
  LOAD -->|"E08 role-scoped runtime configuration"| CHECKOUT
  LOAD -->|"E09 role-scoped runtime configuration"| SUP
  SUP -->|"E10 health check and bounded restart"| RELAY
  SUP -->|"E11 bot-start recovery advisory"| BOT
  RELAY -->|"E45 HTTP analyze to configured model"| LLM
  RELAY -->|"E46 market/news enrichment"| NEWS
  UI -->|"E47 session then one-use WS ticket"| AUTH
  AUTH -->|"E48 WS authenticate and identify"| RELAY
  BOT -->|"E49 state/trade/receipt broadcast"| RELAY
  RELAY -->|"E50 authenticated data delivery"| UI
  UI -->|"E51 get/save settings routed through owning bot"| LOAD
  UI -->|"E52 update_trade_stop routed through owning bot"| STATE
  UI -->|"E53 request_replay through relay and journal bridge"| REPLAY
  FEED -->|"E54 independent market data events"| RELAY
  DEPLOY -.->|"E73 SSH deployment invokes launcher"| LAUNCH
```

### Execution and state

```mermaid
flowchart LR
  BOT["Empire bot composition"]
  SESSION["SessionRouter and calendar"]
  TRANS["TransitionStore"]
  BROKER["Alpaca and Kraken adapters"]
  ROUTER["OrderRouter"]
  CTX["Symbol and frame contexts"]
  CANDLE["CandleProcessor and CandleStore"]
  IND["IndicatorEngine and MTF adapter"]
  LOOP["TradingLoop"]
  ORCH["StrategyOrchestrator"]
  STRAT["Sixteen registered strategy implementations"]
  POLICY["Exit contracts and PolicyBuilder"]
  EXIT["Exit monitor and ProfitExitPlanner"]
  EXEC["OrderExecutor"]
  EVAL["EvalRuleEngine and TtpCutoffEnforcer"]
  STATE["StateManager"]
  FEE["FeeModel"]
  RISK["PnL and drawdown reporting"]
  JOURNAL["TradeJournalBridge and TradeJournal"]
  REPLAY["TradeReplayCapture"]
  TRACE["Trace, decision ledger, audit and notifications"]
  BOT -->|"E12 construct and start SessionRouter"| SESSION
  SESSION -->|"E13 persist transition and intent"| TRANS
  SESSION -->|"E14 REST snapshots and active subscriptions"| BROKER
  SESSION -->|"E15 force-close bot-owned trades before switching"| EXEC
  BROKER -->|"E16 native OHLC callback"| CTX
  CTX -->|"E17 processNewCandle"| CANDLE
  CANDLE -->|"E18 indicator update and native-frame snapshot"| IND
  CANDLE -->|"E19 closed candle analysis dispatch"| LOOP
  LOOP -->|"E20 evaluate strategy candidates"| ORCH
  ORCH -->|"E21 registered strategy evaluate callbacks"| STRAT
  STRAT -->|"E22 candidate DTO"| ORCH
  ORCH -->|"E23 winning strategy contract"| POLICY
  LOOP -->|"E24 executeTrade with winner receipt"| EXEC
  POLICY -->|"E25 frozenExitPolicy"| EXEC
  EXEC -.->|"E26 pre-order entry gate"| EVAL
  EXEC -->|"E27 reserve, persist intent, apply fill"| STATE
  EXEC -.->|"E28 live provider submit/read"| ROUTER
  ROUTER -.->|"E29 owned adapter request"| BROKER
  EXEC -->|"E30 simulation fee/slippage calculation"| FEE
  STATE -->|"E31 active trade snapshot and current market"| EXIT
  EXIT -->|"E32 exit plan execution"| EXEC
  EXEC -->|"E33 confirmed own-fill result"| RISK
  EXEC -->|"E34 entry/exit facts"| JOURNAL
  JOURNAL -->|"E35 entry/exit context capture"| REPLAY
  BOT -->|"E36 runtime trace/ledger/audit"| TRACE
  EXEC -.->|"E74 conditional webhook execution bridge"| BROKER
  EVAL -.->|"E75 conditional cutoff broker reconciliation"| ROUTER
```

### Learning and explanation

```mermaid
flowchart LR
  LOOP["TradingLoop"]
  EXEC["OrderExecutor"]
  PATTERN["EnhancedPatternRecognition and features"]
  BANK["UnifiedPatternMemory"]
  TRAI["TRAIDecisionModule and TRAI core"]
  PACK["TRAIPatternIntegration"]
  LLM["PersistentLLMClient"]
  TOOLS["TRAI toolbox and conversation store"]
  HARVEST["Pattern pack harvester"]
  LOOP -->|"E37 analyzePatterns with captured indicators"| PATTERN
  PATTERN -->|"E38 recordObservation and scoped confidence"| BANK
  EXEC -->|"E39 record trade outcome"| BANK
  BANK -->|"E40 load existing backtest bank"| BANK
  LOOP -->|"E41 async observer request"| TRAI
  TRAI -->|"E42 harvested pack evaluate"| PACK
  TRAI -.->|"E43 reasoning or query generation"| LLM
  TRAI -.->|"E44 conversation retrieval and explicit toolbox capability"| TOOLS
  HARVEST -->|"E68 version-2 harvested dimension pack"| PACK
```

### Historical execution and results

```mermaid
flowchart LR
  LOAD["ConfigLoader roles and receipts"]
  BOT["Empire bot composition"]
  CANDLE["CandleProcessor and CandleStore"]
  LOOP["TradingLoop"]
  EXEC["OrderExecutor"]
  STATE["StateManager"]
  BT["BacktestRunner"]
  DESC["Backtest CLI and descriptors"]
  REC["BacktestRecorder and output paths"]
  CC["Command Center"]
  HARVEST["Pattern pack harvester"]
  ALTBT["Standalone backtest API"]
  DESC -->|"E59 typed backtest run descriptor"| LOAD
  DESC -->|"E60 spawn same runner"| BOT
  BOT -->|"E61 file-backed backtest route"| BT
  BT -->|"E62 feed actual production processor"| CANDLE
  BT -->|"E63 invoke actual production analysis"| LOOP
  EXEC -->|"E64 closed simulation fill record"| REC
  BT -->|"E65 end-window direct close"| STATE
  REC -->|"E66 CSV upload analysis"| CC
  REC -->|"E67 report trade/dimension aggregation"| HARVEST
  ALTBT -.->|"E69 runSimpleBacktest HTTP path"| ALTBT
```

### Product and publication

```mermaid
flowchart LR
  CHECKOUT["Checkout server"]
  EXEC["OrderExecutor"]
  PUBLIC["Marketing, pricing and success pages"]
  STRIPE["Stripe subscription service"]
  DIST["Distribution portal and package script"]
  PINE["Pine import and AST runtime"]
  PROOF["Public proof writer and app"]
  PUBLIC -->|"E55 tier checkout POST"| CHECKOUT
  CHECKOUT -.->|"E56 create subscription checkout"| STRIPE
  STRIPE -.->|"E57 redirect to success URL"| PUBLIC
  PUBLIC -.->|"E58 package/download presentation"| DIST
  PINE -.->|"E70 generate wrapper and evaluate AST"| PINE
  EXEC -.->|"E71 optional public proof log/publication"| PROOF
  PROOF -->|"E72 static track-record data fetch"| PUBLIC
```
