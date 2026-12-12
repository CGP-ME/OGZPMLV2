# Independent map: owned position through reconciliation

Research performed 2026-12-11–12 UTC. First independent version; no peer or prior audit report was read before this map and its companion report were frozen. This is a map of the inspected working-source bytes, not a statement that a running process has loaded them. Source hashes and actual read coverage are in `SOURCE-MANIFEST.json` and `COVERAGE.md`.

Original source baseline: branch `codex/archive-legacy-env`, HEAD `b5a0e5d936b5da06fe21492626b0f113c06c9fae`, with inherited modifications including `OrderExecutor`, `StateManager`, `ConfigLoader` and settings. Parent delivery advanced documentation HEAD to `03c585502445a6541e06b2c666665b052be676aa`. Inspected production bytes did not change during this investigation. No production code, configuration, runtime or real state was changed.

## Lifecycle and ownership

```mermaid
flowchart TD
    S[Winning strategy and owning timeframe] --> P[ExitContractManager and PolicyBuilder]
    P --> O[StateManager owned position and frozen policy]
    O --> T[TradingLoop candle or live exit monitor]
    T --> C[Owning strategy exit checks]
    C --> R[OrderExecutor sizes owned quantity]
    R --> I[StateManager reserves one pending exit]
    I --> N[Native broker durable order worker]
    I --> W[Optional webhook confirmation path]
    I --> B[Simulated paper or backtest fill]
    N --> E[Broker cumulative execution evidence]
    E --> F[StateManager applyFill transaction]
    W --> F
    B --> F
    F --> Q[Remaining owned position or completed position]
    F --> J[Durable journal delivery receipt]
    J --> H[TradeJournal scoped closed fills]
    H --> V[Replay and account report consumers]
    F --> A[Pattern, performance, risk and TRAI consumers]
    Q --> T
    X[Session wind-down and feed recovery] --> R
    Y[TTP cutoff] --> R
    Y --> Z[Broker-only orphan direct close]
    Q --> U[Session boundary REST reconciliation]
    H --> U
    U --> M[Flat-account report and session activation]
```

The graph deliberately shows a separate broker-only cutoff route. It bypasses the durable native order worker. It also separates the durable journal receipt from other post-fill callbacks: they do not have equivalent retry guarantees.

| Stage | Producer and consumer | Identity, units and authority |
|---|---|---|
| Strategy wins | `StrategyOrchestrator.js:2776–2845` selects the winning strategy's contract, levels, hints and timeframe; `ExitContractManager` normalizes it; `PolicyBuilder.js:524–567` freezes and hashes policy | A strategy owns the exit rules for its position. Another strategy's opposite entry signal is not an exit order (`TradingLoop.js:1636–1655`). |
| Position opens | `OrderExecutor.js:4141–4160,4417–4437` hands actual entry quantity, direction, strategy, indicators and contract to `StateManager.openPosition` | State stores broker/account/mode/asset/symbol/timeframe scope, entry and remaining quantity and units, entry fee, frozen policy, revision and exit intent. `StateManager.js:1289–1596` is the ownership boundary. |
| Mark and owning frame | `TradingLoop.js:1083–1119` resolves the position's timeframe, its indicator/history context, and a positive symbol price | The latest stored symbol mark can be newer than the owning indicator bar. Missing usable price prevents the exit check and leaves an observable skip; there is no fabricated price. |
| Exit decision | `TradingLoop.js:1120–1265,1533–1609` calls `ExitContractManager` for owned trades | Direction selects SELL for a long, COVER for a short. Calls carry trade ID, contract intent and exit fraction. Per-symbol queues and pending exit-monitor work prevent ordinary overlapping evaluations. |
| Order sizing | `OrderExecutor.js:2726–2896` finds the requested owned trade and sizes from its remaining broker quantity and quantity unit | A wrong explicit trade ID does not silently select another position. Legacy no-ID requests select the oldest matching owned trade. Exit quantity is not inferred from current notional divided by price. |
| Reservation | `OrderExecutor.js:3560–3627` → `StateManager.js:3194–3425` | One pending exit intent identifies the trade, revision, intended remainder and optional tier/scale-out. Repeated requests cannot normally take the same slot. A mismatched intent cannot release another intent's reservation. |
| Native dispatch | `OrderExecutor.js:69–123` saves client order identity and execution context before requesting the broker | Unknown submission/evidence preserves the existing client order identity. Reconciliation queries that order rather than replacing it with another market order. |
| Native fills | `OrderExecutor.js:166–298` validates cumulative evidence and computes unprocessed quantity/notional deltas | Broker/account/symbol/side must match. Cumulative quantity/notional cannot regress, exceed the order or contradict a fully filled status. The delta notional divided by delta quantity supplies each incremental execution price. |
| Accounting commit | `StateManager.js:3522–3998` applies a validated fill | Filled quantity, fees, remaining position, completed outcome, broker execution progress and journal delivery receipt are persisted together. Fill identity prevents duplicate application. |
| Journal | `OrderExecutor.js:190–214` retries persisted journal receipts; `TradeJournalBridge.js:1009–1152` → `TradeJournal.js:847–1006` | A journal row is a closed fill, potentially a partial close. Entry fees are allocated proportionally. Final replay aggregation combines a position's rows; retry does not apply the State fill twice. |
| Other consumers | `OrderExecutor.js:5081–5267,5714–5803` | Completed-position pattern learning is distinct from per-fill performance/risk/logging and the current first-exit TRAI path. Their facts and durability are not interchangeable. |
| Reconciliation | `SessionRouter.js:1327–1478`, `RiskManager.js:1–145` | Explicit broker REST snapshots and verified account identity gate switching. Flat-account cash change is a report-only comparison against scoped net fill results, not a new trading controller. |

## Strategy-specific exit ownership

All sixteen currently registered strategies were traced through their registration/contract handoff. This does not assert all sixteen are enabled in a live profile. The selectors and producer overrides below are source facts; each signal algorithm was not replayed across market regimes.

| Strategy | Contract producer or override | Management and exit ownership |
|---|---|---|
| EMASMACrossover | `StrategyOrchestrator.js:1451–1518` | Configured percentage stop/target/trail/max hold, plus entry-versus-current EMA9/EMA20 reversal invalidation. |
| MADynamicSR | `StrategyOrchestrator.js:1520–1579` | Current registration intentionally hands off its configured contract rather than old calculated override levels. |
| LiquiditySweep | `StrategyOrchestrator.js:1581–1645` | Signal stop/target levels can override the strategy contract after structure validation. A separately named optional `sweep_invalidated` check is not part of the current default contract. |
| BreakRetest | `StrategyOrchestrator.js:1647–1692` | Signal stop/target levels override its contract; the owned contract still controls remaining management. |
| RSI | `StrategyOrchestrator.js:1694–1703`; `modules/RSIStrategy.js:95–112` | Strategy-specific RSI period and long-exit threshold are included in its exit contract. Exit evaluation can recompute RSI from owning-frame history for that period. |
| CandlePattern | `StrategyOrchestrator.js:1705–1727` | Its configured stop/target/trail/hold contract. The optional `pattern_negated` switch currently contains no pattern-specific implementation. |
| MarketRegime | `StrategyOrchestrator.js:1731–1776` | Its contract includes `regime_change`; the current producer-to-exit transport lacks the required `regime` indicator fields (report F3). |
| OGZTPO | `StrategyOrchestrator.js:1778–1830` | Signal price levels become strategy-owned stop/target overrides. |
| OpeningRangeBreakout | `StrategyOrchestrator.js:1832–1882`; `modules/OpeningRangeBreakout.js:442–508` | Signal hint carries entry-relative FVG geometry and limit-entry intent. This lane followed the exit-policy handoff; entry order-type selection belongs to the adjacent lane. |
| SmartMoneySweep | `StrategyOrchestrator.js:1884–1944` | Signal stop/target overrides remain attached to its own contract. |
| NoWickImbalance | `StrategyOrchestrator.js:1948–1971`; `modules/NoWickImbalance.js:425–487` | Swing geometry plus ATR buffer and reward/risk target produce its levels. Raw settings alone do not describe the resulting trade's stop distance. |
| DonchianBreakout | `StrategyOrchestrator.js:1973–1985`; `modules/DonchianBreakout.js:100–169` | Frozen entry channel bounds and owned ATR settings; structural/channel invalidation and channel trailing. ConfigLoader enforces structural stop, channel trail, target off and hold off. A universal fixed target would change this strategy. |
| PropSafeEMAPullback | `StrategyOrchestrator.js:1987–2008`; `modules/PropSafeEMAPullback.js:290–347` | Signal ATR risk is translated to a percentage stop and reward/risk target, with R-based trailing activation/distance and owned hold/invalidation. |
| EMATrendRetest | `StrategyOrchestrator.js:2011–2033`; `modules/EMATrendRetest.js:284–333` | Its own ATR risk geometry, reward/risk target and trailing settings are transported in the hint. |
| RSI2MeanReversion | `StrategyOrchestrator.js:2035–2057`; `modules/RSI2MeanReversion.js:141–172` | Own RSI2 exit period/threshold plus `regime_change`. RSI-specific long exit has a consumer; regime invalidation has the same transport gap as MarketRegime. |
| TimeSeriesMomentum | `StrategyOrchestrator.js:2059–2077`; `modules/TimeSeriesMomentum.js:94–162` | Frozen lookback and entry trailing-return evidence, ATR initial risk/trailing, return-flip invalidation, target off and hold off. |

`StrategyOrchestrator.js:377–423` has an optional global ATR-contract override. The inspected settings have `strategyBehavior.atrContracts.enabled=false`; enabling it would affect the winner's resulting geometry. It is a configuration policy choice, not evidence that all strategies currently use one exit shape.

`ConfigLoader.js:1120–1143` supplies immutable Donchian/TSM exit-mode fields from internals. Missing those fields in raw `settings.json` is therefore not, by itself, a missing-policy defect. Existing positions use their frozen policy; hot edits generally govern future entries. Manual stop edits are a separate explicit operator field with trade/scope/revision checks (`StateManager.js:3110–3193`), not a rewrite of frozen strategy policy.

## Exit-check order and selectable methods

`ExitContractManager.js:329–430` checks the fixed/operator stop, max hold, strategy invalidation, Donchian channel trail, existing managed stop, profit-planner exit, then trailing/break-even updates. The ordering matters: a valid full stop or invalidation can close a position before a partial profit planner gets another turn.

The current profit planner checks a full contract target, then its scale-out stage, then configured profit tiers; it will not create another profit intent while an exit is pending (`ProfitExitPlanner.js:317–329`). The scale-out stage also consumes enabled contract `partialExit`, deriving its trigger from initial risk times `triggerR` and using the selected fraction (`179–220`). Tier weights are normalized for the currently available tiers. A successful partial tier completion leaves the remaining position and marks that tier complete; incomplete canceled tiers have the timing-dependent behavior in F2.

Trailing and break-even use the frozen policy. ATR trailing resolves the owning period and price history; percentage trailing uses the contract distance. Managed stops only tighten when their conditions are satisfied. Donchian channel trailing bypasses ordinary percentage trailing. The existing selected mode determines which mechanism applies; this report does not choose profitable distances or change a customer's method.

The supported and incomplete method boundaries are:

| Method | Current source status | Current-source selection limit |
|---|---|---|
| Percentage stop/target, max hold, strategy invalidation, percentage/ATR/channel trailing | Executable paths traced in ECM/checkers | Actual applicability depends on strategy contract and signal overrides. |
| Operator stop | State transaction persists it; StopLossChecker gives it explicit precedence | WebSocket command is authenticated/routed elsewhere; this lane traced the command consumer and State edit, not a browser session. |
| Tiered profit exit and break-even scale-out | Real planner/reservation/fill state exists | All inspected strategy tier/BE scale-out settings are disabled. Synthetic diagnostics intentionally enable tier policy. |
| Partial exit at R trigger | Shared scale-out stage consumes contract risk, triggerR and fraction | All inspected `partialExit.enabled` values are false. Selector mechanics are distinct from calibration. |
| ATR-multiple take-profit | PolicyBuilder accepts/freezes the mode and multiplier; planner receives a null percent target | No executable ATR target calculation found on the mapped active exit path (F9). This selector is not exposed by the inspected hot-edit list. |
| Partial remainder trail selector | `remainderTrail` survives policy metadata | No mapped consumer changes the remaining position's trail mode from this selector after a partial close. Existing frozen trailing continues. |
| Pattern-negated invalidation | Empty case in ECM | Not in the inspected default contracts. |
| Sweep invalidation | Tests `direction === 'buy'`, while owned positions carry `long`/`short`; no matching short branch | Optional and absent from inspected defaults; synthetic long with a broken sweep box does not invalidate. |

## Execution, partial fills and interruption

The normal native broker path has three different notions of success: request accepted, execution evidence available, and State accounting committed. An unknown broker response is not a fill. A rejected zero-fill exit leaves the position intact and releases the terminal order; an unknown exit leaves both the position and reservation intact for reconciliation. The isolated fixtures exercise both.

Native execution evidence is cumulative. Reconciliation computes only the newly observed quantity and notional. A single full-exit market order can therefore produce several State and journal fills even when every partial-profit feature is disabled. This is the production trigger for the TRAI inconsistency in F1. Terminal canceled evidence may also include a newly observed partial fill, so order-terminal state must not be confused with position-flat state or tier-complete state (F2).

An exit requested while a native entry order is still pending asks the durable entry worker to cancel/reconcile before a competing close proceeds (`OrderExecutor.js:3053–3210`). A broker cancel acknowledgement alone is not final fill evidence on that path: the worker queries again (`OrderExecutor.js:278–290`). This protection is missing from the separate cutoff orphan route.

The optional webhook route distinguishes an unconfirmed acceptance from accounting completion, and its “no open positions” response reconciles local state without inventing a realized fill. However, its confirmed-fill proof contains quantity/status/order ID but no execution price. The downstream fill currently uses the decision mark (F7). No provider response contract or live webhook execution was tested.

The simulated route applies adverse configured slippage while preserving quantity (`OrderExecutor.js:3840–3871`). BacktestRecorder receives fill data and allocates entry fees (`BacktestRecorder.js:1–315`). This lane did not rerun a historical backtest or audit every export/track-record writer.

## Accounting and consumer map

For a position with original quantity Q, entry price E, entry fee F, and exit legs (q, P, exit fee f), the mapped accounting uses signed price difference for direction, sums all realized legs, and subtracts entry fee once in the completed-position result. Journal rows allocate F × q/Q to each leg. Raw PnL, net PnL, price-return percentage and account-return percentage are different quantities; this code exposes several of them.

| Surface | What it receives | Known limit |
|---|---|---|
| State completed trade | Whole-position accumulated gross/net dollars and percentages, direction, original entry basis and terminal close identity | Its final `exitPrice`/fill ID describe the terminal leg; they are not a full execution history. State accumulator retains the economics of prior legs. |
| Main pattern outcome | One completed-position result through `_recordClosedTradePatternOutcome` | Synthetic sink confirms one net result. The learned-bank implementation and on-disk publication were not opened or exercised here. |
| TRAI outcome | Current exit leg's gross dollars and price return, consuming pending decision on first call | Can learn a win from a losing completed position. Pending-decision durability/repopulation after restart was not independently tested. |
| TradeJournal | Each confirmed closed fill, net fees, partial flag, scope and remaining notional | One position may legitimately create several rows. It must not be represented as several independent completed positions without labeling the metric. |
| Final trade replay bridge | Aggregates all persisted rows for the order at final closure | Replay capture failure markers are visible. Full replay writer and public artifact rendering were not tested. |
| PerformanceAnalyzer | Per-exit callback, including its price-return percentage | Its counts and sum of percentages are not automatically whole-position net performance. |
| RiskManager / PnLTracker | Gross per-fill result plus a separate scoped net `reconciliationPnl` | External flat-account reconciliation uses the latter. In-memory baseline is report-only and starts with `baseline_only`; no account-equity history across restart is established by that first observation. |
| Dashboard live report | Journal/account scope report with `totalTrades`, win rate and recent rows | These currently count closed fills. Backend context says `all_persisted_closed_fills`; UI trade labels do not make that distinction clear (F10). |
| Broker evidence | Alpaca cumulative quantity/average price, Kraken cumulative quantity/cost and available fee evidence | Native accounting uses configured FeeModel estimates. Captured broker fee evidence is not the same as using actual broker fees in the ledger. |

The isolated journal example opens 10 shares at 100 with entry fee 2, sells 3 at 110 with fee 1 and 7 at 90 with fee 1. Rows are +28.4 and −72.4 net, totaling −44. Reload yields no open trade, exactly two closed fills and balance 9,956 from 10,000. The same data has one completed losing position and a fill-based 50% win rate. Those are different metrics, not an arithmetic contradiction.

## Reconciliation, switching and exposure ownership

SessionRouter owns session switching, source wind-down, source flattening, broker REST checks, memory-bank handoff, feed fencing and target activation. It records a broker-intent marker before external side effects and completion afterward. An interrupted side effect leaves recovery required; it does not blindly replay an uncertain broker action (`SessionRouter.js:679–868`).

Its source close uses the normal owned trade ID and SELL/COVER route, then asserts that the local trade was removed (`SessionRouter.js:184–275`). Wind-down applies its soft entry pause and configured warning/force-flatten stages (`381–552`). A failed close leaves the transition blocked. Before activation it requires explicit positions/orders arrays and balance/account identity (`1327–1366`), then checks source and target exposure (`1411–1478`). Only after successful reconciliation and bank handoff does it subscribe/hydrate/fence/activate the next scope (`1577–1827`).

The startup path shares that flat-account guard. Live broker exposure or an open order blocks activation even if a local owned trade exists. `run-empire-v2.js:1973–2024` returns from failed initialization before the later durable order reconciliation and exit monitor (`2068–2109`). This is a safe refusal to activate an unproven account, but it leaves automatic management of restored live exposure unestablished (F6). Same-session simulated paper restore has a narrow exception with matching prior activated scope and no pending exit. The fixture seeds those prerequisite conditions; it does not prove a complete process restart.

The live exit monitor independently starts broker-order reconciliation, awaits cutoff enforcement, and schedules per-symbol exit checks (`run-empire-v2.js:2551–2591`). Failure for one symbol halts that symbol's entries and records manual reconciliation needs (`2632–2706`). It is not proof that an exception flattened that symbol. Healthy symbols can continue. Feed quarantine/recovery likewise requires a usable fresh mark before requesting flatten; without it the owned position remains and the manual-reconciliation trace is retained (`1631–1748`).

The TTP cutoff path is conditional on the actual runner configuration and native live stock routing (`run-empire-v2.js:1360–1395`). It cancels orders, takes broker position snapshots, closes matched local positions through the ordinary executor, and separately submits direct market closes for broker-only orphans. Quantity mismatches and missing broker positions are surfaced rather than converted into fictional local PnL. It verifies broker flatness after attempts and keeps quarantine on failure. The orphan direct close lacks durable order ownership, which permits the modeled cancel-ack/retry race (F5). A successful final flat check clears only the enforcer's own quarantine/halt (`TtpCutoffEnforcer.js:844–899`).

RiskManager's cash check compares a later flat observation with an earlier flat observation for the same broker/account/execution mode and the scoped net fills since that baseline. Paper results are non-comparable to live broker cash. Deposits, withdrawals, broker charges or missing callbacks can therefore appear as differences; the result is explicitly report-only. No new halt or automatic liquidation policy is inferred from it.

Intentional shutdown clears timers, stops routing, waits for tracked work, disconnects and saves State (`run-empire-v2.js:3836–3957`). That path does not itself cancel/flatten every broker exposure. No broker-native protective stop is installed by the mapped normal exit-order path. SIGINT/SIGTERM and uncaught exceptions use shutdown; unhandled promise rejection is logged (`3974–3987`). Abrupt process death can lose in-memory stop/MFE changes until a State save (F4). The policy for managing exposure while this process is down remains an operator decision, not authority to add an automatic broker action.

## Alternate, orphaned and customer command paths

The current websocket command map includes pause/resume, explicit stop edits and settings changes; it has no mapped general broker flatten command (`WebSocketManager.js:70–151,260–365`). `public/js/panels/open-positions.js:1084–1135` contains a `closePosition` method that removes a display row; that method is not evidence of a broker close. Session wind-down, cutoff, feed recovery and strategy exits are the mapped automated close callers.

Targeted caller searches in the current runner/core/modules/brokers tree found no active import of the legacy `DynamicTrailingStop`/`TrailingStopChecker` paths. `PatternBasedExitModel` is optional and has start/stop tracking hooks, but no mapped current exit-decision consumer. PositionTracker/PnLCalculator construction alone is not evidence that their old close/reduce path owns runtime accounting; current mapped execution calls State `applyFill`. These are bounded caller-search conclusions, not a claim that every possible standalone script in the repository was audited.

The production inventory, source coverage, diagnostic boundaries, findings, observability candidates and provisional control values are recorded in the companion files. Current state, current environment selection and actual broker behavior remain unexamined.
