# Startup recovery: preserve the original owner and execution authority

Date: 2026-11-30. Baseline: `078e83edc38015e0cab58f7945c9324ee17829f2` on `codex/archive-legacy-env`, with 20 preserved inherited tracked modifications. Research by an explicitly dispatched Astra Max; synthesis and source checks by the parent. Current working-tree references are identified in `source-manifest.json`.

This is static source research, not an executed failure or runtime acceptance. No broker requests, state/bank reads, trading-module imports, tests, provider calls or runtime operations occurred in this lane. The pending startup-policy question is unanswered. This report does not authorize managing real exposure from a paper boot.

## Finding

The runner reaches original-order reconciliation only after SessionRouter admits and activates a session. The admission checks can reject the exact saved exposure that needs reconciliation. Moving the existing reconciler earlier is incomplete: its owner lookup depends on routes not yet registered, and its reconciliation can issue a broker cancellation. Observation, accounting for confirmed execution, and permission to mutate real orders must be distinct.

Keep this integration in the existing runner, SessionRouter, OrderRouter, OrderExecutor and StateManager. Do not create a recovery daemon, another order store, or a generic adapter to conceal mismatched ownership.

## Exact startup ordering

1. Runner calls `SessionRouter.start()` (`run-empire-v2.js:2002`). SessionRouter refuses transition history requiring recovery (`core/SessionRouter.js:293`, `:870`).
2. Initial activation fetches the target broker's positions, open orders and balance, then applies admission checks. Crypto ordering is at `core/SessionRouter.js:1841`; stocks use the same sequence at `:1908-1944`.
3. Only after reconciliation succeeds are symbol routes registered, active scope installed and OHLC handling attached.
4. Runner connects the admitted broker, calls `reconcileBrokerOrders()` (`run-empire-v2.js:2097-2098`), then reconciles persisted exit intents. Hydration, journal startup and the ordinary exit monitor follow.
5. If admission fails, runner sets `isRunning=false`, clears its broker pointer, emits a startup hold and returns (`run-empire-v2.js:2035-2053`). Process-alive status does not prove position exits continue.

At `core/SessionRouter.js:1424-1454`, any open broker order blocks activation in every execution mode; broker positions block non-paper execution. Existing local paper trades are admitted only through the narrow same-session restoration check at `:1369-1408`: prior matching scope, committed transition intents, paper/simulated trades, configured symbols/frames and no pending exit intent. A preexisting local live trade fails that check.

Two dependencies prevent simply reordering a call:

- `core/OrderRouter.js:219` resolves an original order's adapter from its registered symbol route. Before route registration that owner is not available through the current lookup.
- Startup observes the selected session's target broker. A saved order owned by the other broker does not become reconciled by activating a new session.

Transition recovery is a separate concern. `core/session-router/TransitionStore.js:437,557` can refuse acquisition for recovery-required history, corruption or a stale lock. An order fill does not prove that a prior pattern handoff, subscription or route change completed. Existing pause recovery only clears a matching SessionRouter wind-down pause (`core/SessionRouter.js:569`); retain that cause ownership.

## Paper boot does not establish authority over saved real orders

Ordinary paper decisions produce local `SIM_` executions. They do not submit those decisions to Alpaca's paper trading account. `core/OrderExecutor.js:3119-3121,3806-3843` chooses simulation from current runtime paper/backtest flags, even where an exit plan carries a stored trade with a different execution mode.

StateManager loads and merges persisted state, including original broker orders, while preserving saved trade scope (`core/StateManager.js:4326,4373,4472`). Restarting in paper does not erase or convert that ownership.

The broker accounts are distinct:

- Alpaca's adapter selects a paper/live endpoint and reads account identity (`brokers/AlpacaAdapter.js:49`). Alpaca documents distinct domains and credentials for paper and live accounts. Today's paper account cannot reconcile yesterday's live order by substitution. [Alpaca authentication](https://docs.alpaca.markets/us/docs/authentication).
- Kraken uses authenticated account APIs even while the bot simulates ordinary decisions. Its identity comes from `GetApiKeyInfo` (`brokers/KrakenIBrokerAdapter.js:136`); SessionRouter labels its broker snapshot as live (`core/SessionRouter.js:1350`).

The original-order reconciler is not read-only:

| Step | Evidence |
| --- | --- |
| Called after startup and by the monitor without a boot-mode gate | `run-empire-v2.js:2097`, `:2594` |
| Enumerates saved orders | `core/OrderExecutor.js:112`; no saved-versus-current execution-mode comparison |
| Validates execution identity and quantities | `core/OrderExecutor.js:153`; broker/account/order/client reference/symbol/side are checked, but current execution authority is not |
| May cancel a nonterminal original order | `core/OrderExecutor.js:265-277`; durable `cancelRequested` invokes `cancelExecutionOrder`, then rereads original execution to capture a cancellation race |

Visible open orders normally block initial activation before this cancellation branch is reached. This report does not claim that a paper restart was observed canceling a real order. Moving this method before admission would make that mutation branch newly reachable during recovery, so it cannot be treated as an observation-only operation.

## A conditional mode-crossing failure already reachable in source

The following path does not require a preexisting local live position. Its prerequisites are that transition startup checks pass, the selected crypto session registers the saved symbol, and OrderRouter verifies that the authenticated Kraken broker/account matches the durable order owner. A stocks startup, recovery-required transition or mismatched account instead follows its hold/refusal path:

1. A real Kraken entry has a durable original-order record, but its fill has not yet become a local active trade when the process stops.
2. The broker order finishes filling before restart, leaving an empty open-order snapshot.
3. Paper startup sees no local active trade requiring the paper restoration check. Its admission logic does not block broker positions (`core/SessionRouter.js:1424-1449`). RiskManager's paper comparison is explicitly report-only/non-comparable (`core/RiskManager.js:31-59`).
4. Post-activation reconciliation reads the original order and reconstructs the saved live trade with its original entry scope (`core/OrderExecutor.js:4136`).
5. A subsequent ordinary strategy exit chooses simulation using the new paper runtime flags (`core/OrderExecutor.js:3806`). Runner's wrapper restricts entries, not all exits (`run-empire-v2.js:3395`), and exit coordination does not add a mode/account admission check (`core/ExitContractManager.js:329`).

The consequence is a possible local simulated close of exposure that still exists at the real broker. This is a source-supported conditional failure path, not a fresh reproduction or claim about the current account. Existing local live trades take a different path: the paper restoration check rejects them at `core/SessionRouter.js:1400-1405`.

A related receipt producer at `core/OrderExecutor.js:4801` derives `simulated` from current runtime flags even for confirmed broker exits recovered from saved context. Execution classification should come from that execution's original route and evidence.

## Preserve known ownership; do not invent it

The pushed repair already saves the original client reference, broker/account, requested quantity, execution context and fee configuration before dispatch (`core/OrderExecutor.js:56`). It tracks applied cumulative execution and pending receipts (`:203`). Reuse that foundation instead of resubmitting an order after a lost reply.

| Evidence | Proposed treatment |
| --- | --- |
| Durable original order plus matching broker/account/venue/order identity and valid cumulative execution | Account only newly confirmed execution through the existing owner, retaining strategy and policy. Broker mutation still requires execution authority. |
| Saved active trade with intact scope and consistent execution history | Resume its own exits only when management authority and account evidence are established. |
| Valid same-session simulated paper trade | Retain the existing paper restoration contract. It is not a broker position. |
| Manual/external exposure, missing order identity, wrong account, ambiguous history or inconsistent quantity | Preserve it as unclaimed and make the evidence gap visible. Do not manufacture strategy ownership or automatically close it. |
| Legacy pending exit without original-order proof | Preserve the reservation/reconciliation requirement. An empty open-order list does not prove a fill, cancellation or permission to retry. |

Kraken's `getPositions()` currently converts positive non-fiat `Balance` holdings to long positions (`kraken_adapter_simple.js:425`). It does not supply strategy, entry price or original-order ownership and is not a complete margin-position query. Kraken documents [Balance](https://docs.kraken.com/api-reference/account-data/get-account-balance) separately from [OpenPositions](https://docs.kraken.com/api-reference/account-data/get-open-positions). Do not treat that holdings snapshot as exhaustive account-exposure proof.

Official APIs provide original-order lookup: [Alpaca client order ID](https://docs.alpaca.markets/us/reference/getorderbyclientorderid), [Kraken QueryOrders](https://docs.kraken.com/api-reference/account-data/query-orders-info), and [Kraken closed orders](https://docs.kraken.com/api-reference/account-data/get-closed-orders). Kraken's current history documentation marks offset pagination deprecated in favor of cursors; this is a compatibility/proof consideration, not evidence that current offset requests fail. Cancellation remains a separate mutation; preserve the original-order reread after an accepted cancellation request. [Alpaca cancellation](https://docs.alpaca.markets/us/reference/deleteorderbyorderid-1), [Kraken cancellation](https://docs.kraken.com/api-reference/trading/cancel-order).

## Minimal integration proposal

- **SessionRouter:** observe saved ownership and transition status before admission while entries remain frozen. Use existing broker references for the actual saved owner, including an inactive session. Supply an owner-bound read path without first declaring that broker the active execution route.
- **OrderExecutor/OrderRouter:** separate observation/accounting from cancel/submit/replace/flatten authority. Accounting for a confirmed real fill must not make its position eligible for simulated closing.
- **StateManager:** retain durable progress, receipts and reservations. Unresolved original entry ownership must reserve its ticker across restart and across simulation/broker paths. The native-only pending check at `core/OrderExecutor.js:3083` does not establish that mixed-mode protection.
- **SessionRouter admission and exits:** classify matched, unmatched and unauthorized exposure explicitly. Account/transition identity failures remain account/session barriers; proven symbol-specific problems should not prevent another eligible position's authorized exits. Resume the original frozen strategy policy and remaining quantity, never today's generic substitute.

Fourth Shape does not authorize trading an unknown/manual position. External uncertainty requires visible evidence and the narrow appropriate hold. Flattening requires proven ownership and permission to execute on that account. Order reconciliation must not clear unrelated manual pauses or incomplete transition causes.

## The pending operator decision

What should a paper boot do with **known preexisting real exposure**?

1. Observe and preserve it until an explicit real-management action.
2. Continue the original real position's management under separately explicit authority while new entries remain paper.
3. Require a return to the original real mode before managing it.

Observation alone does not place new strategy exits at the real broker. Continuing management requires real closing orders; cancellation of an outstanding entry is also a real mutation. A restart across a session boundary additionally needs an agreed old-owner management/wind-down rule. The earlier broad startup question must not be interpreted as implicit consent to any of these consequences. No policy was selected in this research.

## Atomic work and proof

| Unit | Coherent scope |
| --- | --- |
| Execution ownership across modes | OrderExecutor/OrderRouter authority, classification of actual execution, and durable same-ticker reservation across execution paths. Prove a paper boot without separate real-management authority cannot cancel a saved real order, and cannot simulate-close a saved real trade. |
| Pre-activation original-order observation | Existing runner/SessionRouter ordering and saved-owner reads before active route registration. Prove fresh startup actually reaches reconciliation while entry freeze remains effective. |
| Policy-specific restoration | After the operator decision, admit eligible positions to original exits and complete only the matching transition cause; preserve unrelated holds and healthy-symbol exits. |

Run focused production-method scenarios through the required isolated launcher using synthetic state and a mock broker in separate processes. Process A stops at controlled boundaries; fresh process B starts from the persisted evidence. Cover pre-dispatch identity, lost accepted response, fill before local accounting, accounting before receipt delivery, cancellation racing a fill, and repeated recovery. Require zero resubmissions, no duplicated quantity/notional/fee, preserved strategy/policy and correct remaining position.

Add wrong-account/broker/mode, inactive-session owner, changed Alpaca account, manual exposure, ambiguous history, multiple history pages, stale/corrupt transition state and legacy exit cases. Observation-only startup must issue zero broker mutations. An unresolved ticker must remain reserved while an independently eligible position can still receive its strategy exit. These are proposed proof cases; none ran in this research.

## Delivery distinction

HEAD's `foundation/ConfigLoader.js:413` accepts live/paper/backtest launch values; working `:415` accepts paper/backtest only. Both source versions currently configure the production and paper profiles as paper. HEAD's older OrderExecutor guard prevents opposite-direction hedges; working `:1767` blocks any existing same-ticker trade and `:3023` adds a before-await reservation. That in-memory reservation does not survive restart.

Those stronger protections are inherited, uncommitted work. This report neither delivers nor removes them. The startup ordering and mode issue exist in HEAD as well as the working tree; runner, SessionRouter, TransitionStore, OrderRouter, RiskManager and broker adapters match HEAD. Pushed fill-accounting code, inherited work, and running-process state remain three distinct things.
