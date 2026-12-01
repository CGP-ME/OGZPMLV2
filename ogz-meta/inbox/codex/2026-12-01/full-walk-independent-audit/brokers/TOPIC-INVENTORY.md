# Independent broker topic inventory

Initial census, 2026-12-01. No prior technical report was consulted. This is a coverage plan, not a support claim.

- Eleven concrete retained broker adapters under brokers/: Alpaca, Binance, CME, Coinbase, Gemini, Interactive Brokers, Kraken, Oanda, Schwab, Tastyworks, Uphold. Read registry/factory to establish actual registration and advertised capabilities.
- Two IBrokerAdapter definitions: brokers/IBrokerAdapter.js and foundation/IBrokerAdapter.js. Establish inheritance, contract overlap and callers.
- Additional Kraken implementations: kraken_adapter_simple.js and core/KrakenAdapterV2.js. Determine factory/runtime reachability and semantics.
- Separate order/data paths discovered: core/WebhookOrderAdapter.js, core/CryptoMarketFeed.js, server/stock-data-adapter.js, server/kraken-depth-adapter.js; determine direct order authority versus data-only roles.
- Launch/config routing: package.json, ecosystem.config.js, run-empire-v2.js, foundation/ConfigLoader.js, config/settings.json, config/internals.json, core/AssetConfigManager.js.
- Consumers and recovery: core/OrderExecutor.js, core/TradingLoop.js, core/StateManager.js, core/SessionRouter.js, core/session-router/TransitionStore.js, core/AuthFailureGuard.js, core/KillSwitch.js, foundation/MarketCalendar.js. Follow interfaces into adjacent consumers as needed.
- Contract coverage for every retained broker: configured account/mode/customer identity; capabilities; symbol/timeframe/price/quantity units; native streaming/history; order acceptance versus fill; partial fill/cancel/reject/timeout/idempotency; portfolio/reconciliation; error and reconnect behavior; session/calendar/rate-limit semantics; broker swap and extension requirements; supported versus inactive/orphaned routes.

Only current-worktree source evidence is presently authorized. Production behavior is not certified by static reads. No provider, broker, PM2, credential, state, journal or bank reads; no backtester repair. Parent owns delivery. A source range/hash ledger will distinguish full reads from targeted boundary reads. Scope grows through live callers rather than historical architecture descriptions.
