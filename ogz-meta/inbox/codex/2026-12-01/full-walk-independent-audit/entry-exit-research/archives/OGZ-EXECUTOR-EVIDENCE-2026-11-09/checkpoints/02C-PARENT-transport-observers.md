# 02C parent continuation — transport truth and post-open observers

Source-only /opt/ogzprime/OGZPMLV2 working files, last HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5 plus dirty state. No application execution/network/private-state inspection.

## Webhook result now traced to producer

Personally read core/WebhookOrderAdapter.js97–236 completely. emit validates positive quantity/action/symbol, allows buy/sell, optionally throttles entries, dry-run returns sent:false. sent:true means ONLY an HTTP2xx response from _post; no response-body business-success or fill validation occurs here. _post buffers response body, resolves on HTTP response end, rejects on error/timeout. Timeout destroys request. Network/error catch advances throttle clock and returns sent:false with reason, with no explicit unknown-acceptance status. Because parent verified OrderExecutor entry fill-proof always null and sent:true can book planned quantity, current synchronous webhook entry accounting is based on HTTP-level success, not fill evidence. A late remote fill after timeout is not excluded by returned sent:false. No actual vendor receipt queried; source comments citing old live verification are historical only.

Payload is symbol/quantity/action (optional limit price), not the executor's trace/signal/decision identity. The adapter's local log stores payload+response or error in a capped in-memory array; no durable log call in _log188–191. Outgoing-data worker must trace executor wrappers/additional logs before judging overall traceability.

## Post-open consumers

Personally read OrderExecutor4010–4120,4280–4429. After successful openPosition, both long and short emit state-mutation telemetry, await stock-share-range handling, notify Telegram and Discord when not fast backtest, start pattern-exit tracking, broadcast dashboard trade, and write TradingProofLogger entry. These occur AFTER state mutation. Telegram has a Promise catch at callsite; Discord call and pattern startTracking lack equivalent local catch. Actual helper implementations/final outer exception handling govern whether failures propagate; do not infer rollback or delivery from these callsites. Entry tracking payload shown carries price/direction/USD size/patterns/confidence/time but not explicit symbol/frame/account; pattern learning worker must examine actual tracker scope before calling cross-symbol contamination.

## Factory and routing seam

Runner search located createBrokerAdapter import brokers/BrokerFactory at540, adapter construction876–888; BrokerFactory1–65 fully read. It uses BrokerRegistry info.filePath to require exact class and verifies interface methods, not default broker fallback. SessionRouter1621–1665 personally read: registers Alpaca with stockSymbols through broker intent, subscribes evaluation frames, waits for TradingLoop pending operations, then promotes stocks/account scope, hydrates REST and attaches active OHLC callback. This one handoff edge does not certify whole session lifecycle; registry map and single-broker startup are short followups. Saved next SessionRouter owner should not repeat all factory plumbing.

## Negative-search boundary, not global absence claim

Targeted exact runner fill/reconcile search found startup exit-intent reconciliation and session recovery. Static core/*.js search for tradingLoop.ctx.backtestMode/orderFill/trade_updates/filled_qty/filled_avg_price returned SessionRouter and OrderExecutor only. This narrows likely fill consumers but does NOT prove no async entry reconciliation anywhere. BacktestRunner exact search found no tradingLoop/backtestMode setters. Other directory/caller paths remain unreviewed. Preserve narrowness in final findings.

Active workers:03B exit execution/accounting and04A registry/selection under deleg_a32ec348; parent may not add a third. No full section complete yet.
