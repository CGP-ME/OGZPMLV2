# Current sizing-to-position architecture

Independent source map for the 2026-12-11 wave, frozen with REPORT.md. Source identity and actual read ranges are in [SOURCE-MANIFEST.json](SOURCE-MANIFEST.json). This map describes working source, including inherited dirty changes, rather than claiming the running process uses those bytes. Full claims, contrary evidence and limits are in [REPORT.md](REPORT.md).

## Entry points and active route classification

| Entry point | Actual caller and configuration | Classification |
| --- | --- | --- |
| Live candle ingestion into simulated paper execution | Runner handles scoped market events, updates per-symbol mark, captures the closed-candle decision input and calls `runTradingCycle` → `analyzeAndTrade`; `run-empire-v2.js:930–1024,3276–3310`, `core/TradingLoop.js:971–1075,1250–1350`. | Current supported startup mode. `launchProfiles.defaultProfile=paper`; both `paper` and `production` profiles have `mode=paper`. The production-named profile enables additional venue rules; its name does not make fills real. |
| Historical execution | ConfigLoader validates a typed historical descriptor, establishes instrument/profile/path identity and applies tuning profile → fee profile → typed overrides; `foundation/ConfigLoader.js:940–1020`. BacktestRunner ingests each timestamp's batch, captures decision inputs and runs symbol decisions sequentially; `core/BacktestRunner.js:291–335,490–550`. | Current supported mode. Shares the runner, TradingLoop and OrderExecutor; simulated fill branch. No full replay was executed here. |
| Direct broker submission | OrderExecutor chooses this branch when neither paper nor backtest nor webhook; persists client-ID intent, submits through OrderRouter, and reconciles cumulative execution evidence. Runner builds Alpaca/Kraken adapters and OrderRouter at `run-empire-v2.js:760–875`. | Retained conditional code. Current ConfigLoader only permits `paper`/`backtest` (`414–451`), deriving live flag from that mode (`1191–1203`). Synthetic context exercised actual methods, not a canonical live launch. |
| Webhook submission | Live execution mode plus enabled WebhookOrderAdapter; `core/OrderExecutor.js:1171–1173,3508–3540,3738–3838`. | Conditional code, currently disabled. Separate acknowledgment semantics and no direct-broker entry ledger. F2 applies if this route is later activated. |
| Standalone sizing/tracking classes | Runtime search shows `dynamicPositionSizer = null` at `run-empire-v2.js:1077`; no production caller for standalone PositionSizer was found in runner/core/modules/brokers/foundation. PositionTracker is constructed, but active entry completion calls StateManager directly. | File names/comments are not entry authority. Search receipt: [source-routing-search.txt](receipts/source-routing-search.txt). No deletion or implementation inference follows from this inventory. |

```mermaid
flowchart TD
    A[Closed candle and scoped snapshot] --> B[TradingLoop per-symbol queue]
    B --> C[Exit check and asset occupancy]
    C --> D[StrategyOrchestrator candidates]
    D --> E[Selected strategy, confidence, sizing factors, exit contract]
    E --> F[Runner executeTrade]
    F --> G[Executor claims asset before await]
    G --> H[Equity, available capital, caps, units and plan]
    H --> I[Pending reservation and pre-order gate]
    I --> J{Execution route}
    J -->|paper/backtest| K[Immediate simulated fill]
    J -->|conditional direct broker| L[Persist intent then submit once]
    L --> M[Read cumulative order evidence]
    M --> N[Validate identity and apply new fill delta]
    J -->|conditional webhook| O[HTTP acceptance path]
    K --> P[StateManager position mutation]
    N --> P
    O --> P
    P --> Q[Persist position and execution progress]
    Q --> R[Journal receipt and operator surfaces]
```

The webhook arrow to position is the F2 mismatch; it does not mean its acknowledgment proves a fill. ORB's limit instruction is lost between candidate/selected output and the common plan (F1).

## Strategy inputs and common handoff

All strategy registration wrappers were read at `core/StrategyOrchestrator.js:1454–2132`. This establishes each entry contract and immediate input owner; it is not a mathematical audit of every underlying strategy module.

| Candidate | Immediate input/producer | Handoff facts relevant to sizing/order |
| --- | --- | --- |
| EMASMACrossover | Scoped candle history and technical module; EMA/MTF context and Fibonacci additions | Module direction/confidence, trigger/crossover data, common exit-contract and confirmation processing |
| MADynamicSR | Scoped history/module with moving-average support/resistance and MTF context | Own direction/confidence, technical contributions, common sizing processing |
| LiquiditySweep | Scoped raw candles/module and Fibonacci contribution | Own signal and confidence; common sizing processing |
| BreakRetest | Scoped strategy module | Its candidate direction/confidence and contract belong to BreakRetest |
| RSI | Scoped RSI strategy module | RSI candidate direction/confidence; common confirmation/contract processing |
| CandlePattern | Highest-confidence current directional technical pattern | A real strategy candidate; this is distinct from historical learned-pattern win/loss weighting |
| MarketRegime | Regime trend/direction | Registered candidate, but disabled in the inspected canonical launch profiles |
| OGZTPO | Scoped bars and TPO strength/levels | Confidence calculation and strategy-provided exit levels; common entry-size factors |
| OpeningRangeBreakout | Scoped latest bar through actual ORB/FVG state machine | Candidate contains LIMIT/limitPrice and exit percentages; selected output loses entry type/price; signal consumed before downstream execution |
| SmartMoneySweep | Scoped native history/readiness and strategy module | Module candidate confidence and its contract; common sizing processing |
| NoWickImbalance | Scoped module evaluation | Module candidate direction/confidence and common contract |
| DonchianBreakout | Scoped strategy context and current module config | Candidate plus strategy-specific exit/structure fields |
| PropSafeEMAPullback | Scoped strategy context and current module config | Candidate and strategy-owned contract |
| EMATrendRetest | Scoped strategy context and current module config | Candidate and strategy-owned contract |
| RSI2MeanReversion | Scoped strategy context and current module config | Candidate and strategy-owned contract |
| TimeSeriesMomentum | Scoped strategy context and current module config | Candidate and strategy-specific contract fields |

The common path bounds public confidence, filters candidates using minimum confidence and required inputs/contract, records ranking contributors, and selects an eligible winner. Ranking ties use confirmation count and existing order; no independent upside optimization was verified. Regime/MTF/technical confidence contributions can change the winning score. The public winner confidence is the bounded ranking score, not a calibrated probability (`StrategyOrchestrator.js:2220–2328,2465–2516,2664–2782`).

The strategy's higher-timeframe entry-confirmation receipt records eligible/unavailable checks, confirmed count, score bonus and size multiplier. It only considers larger configured timeframes; frozen decision input supplies the candle/indicator context (`1348–1401`; snapshot construction `TradingLoop.js:1020–1075`). Combined size multiplier is:

`same-direction confluence bucket × regime position multiplier × winning strategy entry-confirmation multiplier`.

Current confluence buckets are 1, 1.5, 2, 2.5; volatile/dead position factors are 0.6/0.5 and otherwise one. Entry-confirmation size is policy base plus confirmed-count times policy bonus. ORB's current confirmation policy is explicitly provisional, requires zero additional confirmations, has score/size bonuses zero and base size one. The exact selected factors are carried in `sizingContributors` (`StrategyOrchestrator.js:2754–2774`).

The learned-pattern snapshot records historical confidence/wins/losses but explicitly says shadow, `applied:false`, impact none and no applied modifier (`453–511`). Those statistics do not currently scale the order. DynamicPositionSizer is not wired, and RiskManager's position multiplier returns null (`core/RiskManager.js:1–125`). These statements concern the traced path, not the statistical quality of the technical strategy signals.

## Capital, allocation and units

Let `E` be StateManager equity and `A` be its available capital. Equity is starting equity plus realized and unrealized P&L, using each open trade's symbol mark when available. Marks reject older observations. The method also has supplied-price/entry-price fallbacks; normal multi-symbol mark coverage was not replayed across missing-feed situations (`StateManager.js:780–910,980–1024`).

`A = max(0, E - open-position entry notional - unfilled durable-entry reservation)`.

This is the local book's allocation budget. It is not proof of a broker's current cash, buying power, borrow availability or margin requirement. Long and short position reservations use positive notional. The book cap measures cost/reservation exposure, not marked gross exposure or a portfolio stop-loss/VaR calculation. Account/broker identity tagging does not by itself establish account-specific financing rules.

The common executor performs these steps synchronously before awaiting the pre-order gate (`OrderExecutor.js:3255–3471`):

1. Reject unavailable capital or invalid/nonpositive confidence; normalize confidence above one as a percentage and apply the configured trade minimum.
2. With dynamic sizing enabled, compute `c = clamp(0.5, 2.5, 0.5 + (confidence - 0.5) × 4)`. With it disabled, `c=1`.
3. Start from base equity fraction `b=0.01`; cap `b*c` first by max-position percentage and absolute percentage; multiply by equity. This is the executor's base dollars.
4. Multiply by the orchestrator's combined strategy/confluence/regime multiplier to obtain requested dollars.
5. Cap the final budget by the minimum of requested dollars, `E × 0.075`, `A × 0.05`, `A`, and the remaining aggregate reservation budget.
6. Remaining aggregate budget is `max(0, E × 0.25 - (E-A) - undurablePendingPlans)`. Despite its name, `openExposureUsd = E-A` includes durable unfilled reservations. The separate pending-map sum includes only assets not already represented by a position or unsettled broker intent, avoiding double count.
7. Convert budget to quantity using budget price. Paper/backtest budget price includes adverse slippage (`price × 1.0005` for a buy, `price × 0.9995` for a short); live broker planning does not preapply simulated slippage.
8. Stock/ETF units are shares. Current enabled share range floors to whole shares, caps by the entry budget, configured position maximum and `$5,000` notional, and refuses if the resulting maximum cannot meet minimum two shares. `maxShares=0` means no extra numerical-share ceiling. Conditional venue rules can add stop-risk/profit-consistency bounds. Planned notional is recomputed as actual planned quantity times budget price.

The applicable code is `OrderExecutor.js:2421–2725`. Fee estimate is recorded separately; it is not an extra reserved amount in this budget calculation. The current selected fee model is zero, so this diagnostic does not establish behavior at material nonzero fee/financing costs.

Historical descriptors may select different tuning/fee profiles; no profile name implies the global current values. ConfigLoader applies typed profile overlays and preserves source/config receipts (`940–1020`). [Configuration extract](receipts/configuration-source-extract.json) lists exact relevant values and distinctions, including the production-named paper profile's enabled TTP rules.

## Occupancy, scope and sequencing

TradingLoop serializes work per symbol, checks exits before entries and declines an entry for an already occupied asset (`TradingLoop.js:971–1075,1520–1765`). Executor independently claims the normalized asset in `pendingEntries` before its first await (`OrderExecutor.js:3053–3077`). An existing trade in either direction blocks a new entry; there is no opposite-strategy bypass (`1775–1855`). Occupancy counts the union of positions, unsettled entry orders and in-progress asset entries; current max is three (`56–66,3230`). This is one trade per asset, not one trade per strategy or timeframe.

The entry plan fixes symbol, broker, account/source, asset class, execution mode, timeframe, strategy, exit contract, config receipt and frozen policy before asynchronous submission. Routing requires matching execution ownership and evidence capability; OrderRouter does not silently route an unknown symbol through another adapter (`OrderExecutor.js:635–680,2610–2725`; `OrderRouter.js:1–260`). Session epoch/transition data is carried into the execution handoff. The runner can block during a failed-safe session transition (`run-empire-v2.js:3368–3394`). Full transition-store recovery was not exercised.

An accepted plan receives its pending-dollar reservation before awaiting the pre-order gate; a rejection exits without order side effects, and `finally` releases the local entry claim. A direct broker intent assumes durable reservation ownership before the local claim clears. The fixture deliberately reordered distinct-symbol gates and raced a same-symbol request; it did not merely execute a sequential happy path.

## Order construction, execution facts and adapters

Paper/backtest executes the entire planned amount immediately at simulated adverse slippage (`OrderExecutor.js:3840–3871`). It has no exchange queue/volume/partial-fill model in that branch. This is a model assumption; it becomes an entry-contract defect when applied to ORB's explicitly limited price.

Direct broker flow (`OrderExecutor.js:69–299`):

1. Create UUID client identity, plan, scope, requested quantity and applied progress; persist it before making the external request.
2. Submit once through the ownership-checked OrderRouter. A submission error/ambiguous response leads to lookup of that client identity, not blind resubmission.
3. Reconcile through one worker per client intent. Before applying a snapshot, check client/order/broker/account/symbol/side identity, requested cap, nondecreasing cumulative quantity/notional, coherent terminal status and unsupported replacement behavior.
4. Zero fills create no position. For a valid increase, compute quantity/notional deltas and incremental average fill price; compute cumulative configured fee then its increment. This is where F4 separates reported broker fee from accounting fee.
5. Apply the position and order's cumulative progress in one StateManager update, persist the execution/journal receipt, and settle terminal orders only after actual fills have been recorded. Duplicate reads have no new delta; regressing/invalid evidence retains unresolved ownership and traces a reason.
6. Cancellation request is persisted before checking an existing worker. After cancel acknowledgment the worker fetches a fresh order snapshot; acknowledgment alone is not final fill truth. An exit request while entry remains unsettled first requests entry cancellation and requires a later decision pass (`3053–3147`).

| Adapter | Exact relevant source behavior | Limit of this research |
| --- | --- | --- |
| Alpaca | `brokers/AlpacaAdapter.js:487–657` sends quantity string/client ID, uses native order status and cumulative filled quantity × average fill price, looks up by order or client ID; order endpoint marks fees not supplied. | No provider calls. Actual availability, shorting, fractional/tick restrictions and account fees remain unverified. |
| Kraken | `brokers/KrakenIBrokerAdapter.js:175–295`; `kraken_adapter_simple.js:498–586,820–933` map order identity, native cumulative volume/cost/fee, search open/closed orders by client identity, floor quantity to pair lot precision and reject below minimum. | No exchange metadata or real fills fetched. Precision reduction can leave reservation conservative until terminal settlement. Cost-minimum/provider rejection and fee-currency semantics were not executed. |
| Webhook | Full `core/WebhookOrderAdapter.js:1–236`; request is HTTP transport with sent/dry-run/unknown outcome. Its entry completion does not share the durable broker ledger. | Synthetic HTTP 202 demonstrated F2. No external provider acknowledgment/fill contract verified. |

OrderExecutor labels non-stock/ETF quantities as base units. That alone does not establish a correct futures contract multiplier, forex quote conversion or margin calculation. No such provider path was validated.

## Filled position, restart and receipts

StateManager owns mutation. It validates execution scope, strategy/exit ownership and explicit quantity units before first open; initial entry fee, stop/profit state and position identity are saved with the trade. An entry increment preserves the same trade, aggregates quantity/notional and recomputes VWAP. It increments trade count only on the first fill (`StateManager.js:1289–1596`). Its original decision ledger and stop fields are retained, yielding F3's stale final-size explanation.

Order progress, position mutation and durable receipt queue are updated together. State save uses atomic write behavior, and load reconstructs/validates positions and broker order ownership, with quarantine for invalid state (`1113–1210,4308–4683`). Save/load was executed on synthetic state after a partial fill. Complete process-kill/power-loss and I/O-failure recovery were not tested. In-memory gate reservations disappear on restart before any submission; durable intents are the recovery authority after submission starts.

TradeJournalBridge records ENTRY/ENTRY_FILL from source trade facts and scoped configuration bundles (`TradeJournalBridge.js:206–274,445–518,580–675,715–790`). TradeJournal updates cumulative size/price/fees but retains prior decision ledger structure (`TradeJournal.js:715–850`). Direct-broker queued receipts can be retried before new reads. Journal-failure injection was not performed.

Fixed percentage-stop evaluation derives P&L from current cumulative entry price (`ExitContractManager.js:329–368`, `exit/StopLossChecker.js:27–68`). `currentStop` only directly drives the profit-stop check when trailing/breakeven is active (`ExitContractManager.js:676–703`). This prevents treating a stale initial numeric stop as sufficient evidence of a fixed-stop failure; full active-trailing/unfinished-entry interaction is reserved for comparison.

## Inspection and control surfaces

| Operator question | Producer → consumer | Established proof and limitation |
| --- | --- | --- |
| Why these dollars/shares? | `ORDER_PLAN` and trade receipt → TraceSpine; plan/position → decision ledger and journal | Source plus isolated emitted receipts. Shows budgets, factors, quantities, scope/config/policy identity. F3 limits final cumulative ledger values. |
| What capital is already committed? | StateManager positions and unsettled orders plus executor pending map → next entry plan | Source plus reordered-gate/partial-fill probes. No operator dashboard displaying every pending dollar was verified. |
| Accepted, pending, canceled or filled? | Broker intent/reconcile evidence and trace reasons → persisted order progress, state and journal | Direct route proven with synthetic events; webhook entry violates the distinction; paper is simulated. |
| Which strategy owns this trade? | Winner/exit contract/frozen policy → StateManager → journal/dashboard projection | Source plus isolated position receipts. State projection includes strategy/stop/scope (`StateManager.js:4942–5018`), not all raw fill/evidence fields. |
| Can I change the allocation? | ConfigLoader `EDITABLE_SETTINGS` → WebSocketManager settings handlers → authenticated server relay → settings panel | Source only. Owner/revision/hash save checks exist. Max-total-exposure currently missing from allowlist/view; no live save/browser proof. |

Relevant settings surface source: `foundation/ConfigLoader.js:2978–3006,3254–3278,3358–3383,4294–4385,4460–4505`; `core/WebSocketManager.js:136–157`; `ogzprime-ssl-server.js:2101–2162`; `public/js/panels/configuration-settings.js:23–60,347–382,510–546`. These mechanisms permit inspection of defined facts; they do not establish calibrated parameter values or account-specific economics.
