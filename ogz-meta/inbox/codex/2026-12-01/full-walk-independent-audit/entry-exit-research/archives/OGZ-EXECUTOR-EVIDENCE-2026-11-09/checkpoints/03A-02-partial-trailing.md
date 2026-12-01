# 03A continuation — partial, trailing, and execution handoff

Static working-source review only; source identity inherited from parent: HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5 plus dirty files. No runtime, tests, imports, broker/API/DB/model, private state, settings or repository writes. This and 03A-01 are the only artifacts written. This is bounded path coverage, not whole-repository audit. No standalone workflow skill created: assignment restricts writes to these checkpoints.

## Coverage added
- core/ExitContractManager.js 731–1111 (with checkpoint 01: entire file).
- core/ProfitExitPlanner.js 1–338, core/exit/{StopLossChecker 1–86, MaxHoldChecker 1–55, TakeProfitChecker 1–38, BreakEvenManager 1–90, DynamicTrailingStop 1–261, TrailingStopChecker 1–89}. Backup explicitly not read.
- core/StrategyOrchestrator.js 487–576, 2930–3109; exact searches locating buildAtrContractOverrides/normalizeExitContractHint and createExitContract. Hint normalization body at 708 remains unread.
- core/TradingLoop.js 145–170, 850–994, 990–1219, 1380–1579, 1730–1934, 2088–2152. Exact searches located handoffs and confirmed no PolicyBuilder/buildForTrade/DynamicTrailingStop/TrailingStopChecker references in this file.
- core/OrderExecutor.js locator searches ONLY; no executor bodies reviewed or fill/accounting guarantees inferred.

## Strategy -> policy ownership
Orchestrator picks qualified[0] (2957–2960); hints outrank structural overrides (2983–3000). ATR contract overrides, if enabled and valid, subsequently overwrite SL/trailing/activation from ATR/price in percent-form (487–513, 3021–3037). Calls ECM with winner strategy, bounded confidence, winner timeframe and percent volatility (3038–3042). Fanout independently creates each contract from that entry's structural overrides (3043–3069), rather than reusing all main winner overrides. ECM generic timeframe fallback only applies absent strategy-specific contract; signal overrides then volatility widening then normalization (984–1094). This is metadata stamping, not Object.freeze on the mutable exitContract.

PolicyBuilder separately freezes a normalized policy; parent confirmed entryPlan owns both contract and frozenExitPolicy. Exact builder call locator is OrderExecutor.js:2357; entry worker owns that body/storage. We did not duplicate it. Mutable trade.exitContract controls fixed SL/time/invalidation/channel/percent/ATR trail settings, while frozenExitPolicy.contract controls profit-planner TP/partial and entry ATR period. Thus two representations are consumed; the word 'frozen' does not apply to every live state field.

## Principal intent mismatch: partial is price-triggered, not risk-covered net realization
User intent supplied in assignment: fees-aware half exit only when realized amount covers remaining stop risk, then structure-aware remainder trail. Historical optional intent file not read and not treated as current implementation.

ProfitExitPlanner 177–224 instead:
1. Enabled contract.partialExit wins over profitManagement.beScaleOut; disabled contract partial can still fall through to enabled legacy beScaleOut.
2. Requires beScaleOutState.status === 'idle'; fraction zero declines.
3. Trigger uses absolute frozen SL percent /100 times triggerR, or one_to_one_r, or fixedPercentTrigger /100.
4. Current gross price return >= trigger emits exit_partial with configured fraction of CURRENT remaining quantity. It does not require fraction 0.5.
5. No fees, realized dollars, current stop distance, or remaining-stop-risk comparison is read anywhere in this planner. Frozen fees exist but are not consumed by partial planning. `remainderTrail` is merely copied into intent.evidence here; ECM trail selection never reads it.

This establishes a decision-layer mismatch, NOT a claim that executor never applies further validation or remainder changes. At gross 1R with half size the mathematical rationale ignores fees; no numerical example computed or runtime result invented.

Planner precedence (314–333): validate -> suppress if pending lifecycle submitted/accepted/partial_fill -> full contract TP -> partial -> first eligible tier -> none. So TP can beat a simultaneous partial trigger. Pending suppression covers planner profit exits only, not earlier ECM stop/time/invalidation exits. Snapshot absence returns before managed stop updates (ECM 398–407, 910–975); malformed present snapshot/state can throw (planner 98–143). Intent is frozen, carries intentId, expectedTradeRevision, expectedRemainingQuantity, stateKey/tierIndex, policyHash evidence (67–80); planner does NOT mark scaleout/tier complete. Once-only behavior depends on downstream state status updates; it is not proven merely by emitting an intent. Tier allocations use frozen adjusted targets and open_tier_weight by default; last tier closes all remaining (226–311).

## Actual stops, time, invalidation and trail
- StopLossChecker 27–68: operatorStop replaces fixed SL check only; structural stopType skips percentage SL; other stop types use contract SL and BreakEvenManager observation. No account drawdown/circuit-breaker code in this checker despite ECM stale comment. ATR stopType is not recalculated here.
- MaxHoldChecker 30–49: off disables; otherwise elapsed minutes >= contract limit exits regardless of profitability. 'session' gets same minutes comparison here, not a session-close lookup. FeeModel determines winner/loser label only; FeeModel body not read.
- TakeProfitChecker 18–34: off or null target disables; otherwise percent threshold. PolicyBuilder normalizes atrMultiple target to null (200–203), and this checker does not calculate an ATR TP. Whether upstream converts that mode before freezing remains entry-boundary unknown.
- Invalidation and channel trail coverage is in checkpoint 01. `useStructuralExits` is validated/snapshotted, but no conditional branch in the completely read ECM/checker/planner bodies consumes it to select a different engine. `stopType` and `trailType` actually select paths.
- ECM 737–860 owns dynamic managed trail on this path, not the standalone DynamicTrailingStop class. Requires frozen trail enabled and current gross profit at activation; percent uses contract trailingActivation/trailingStopPercent; ATR uses frozen atrPeriod, current history ATR, contract trailAtrMult or frozen atrMultiplier. It widens for direction-supporting trend/RSI, tightens for current-profit ratchet, nearest structure, and round-number proximity, clamps min/max distance, and ratchets currentStop only favorably from high/low watermark. Channel trail bypasses this updater. Round-number increments remain a live ConfigLoader read (821), not frozen policy data.
- TradingLoop 1046–1074 and 2088–2120 supplies trade-timeframe indicators/history plus nearest Fib/support/resistance by absolute distance. No directional structure-side filtering occurs there. ECM tightening reacts to proximity, not relocating stop exactly onto a structural level.
- ECM 862–907 separately activates BE at frozen triggerPercent, uses frozen trail.feeBufferPercent, requires candidate stop beyond price correctly, and only improves stop. It does not require a partial fill. BreakEvenManager 25–50 only observes breakevenActive and exposes fee-buffer percent; no activation mutation. Its display helper 82–86 computes entry*(1-buffer) regardless of direction; that helper is not called by ECM path reviewed.
- Standalone DynamicTrailingStop 187–231 computes peak-profit trail with fee floor; TrailingStopChecker has separate legacy logic. Neither is imported/called by fully read ECM nor referenced by TradingLoop searches. Do not credit their fee floor to ECM implementation. Other callers not searched, so neither is declared globally dead.

## Before fill vs after fill
BE/trailing stop updates and MFE/MAE/high-low watermarks happen on market evaluation BEFORE execution; no rollback on failed order is shown in TradingLoop. Managed stop updates happen only after planner yields no exit, and crossing the newly tightened stop is checked on a subsequent evaluation, not immediately rerun in the same call. These are risk-state changes, not fill facts.

No reviewed decision code decrements remainingOrderQuantity, books realized PnL, changes beScaleOutState/tierStates to filled, releases reservations, or records learning. Those are exact executor/state-manager boundary unknowns. 'Committed state' in BreakEvenManager's header must not be paraphrased as broker-fill-confirmed.

## TradingLoop ownership and handoff
An additional owner PRECEDES ECM: enabled stock TTP consistency cap (867–965). It compares gross sizeUsd price-move dollars against configured profitTargetDollars*maxPositionProfitRatio, then constructs full close action/tradeId without partial intent. Disabled eval/TTP bypasses; malformed enabled config throws. Actual settings not inspected.

Both candle and exit-only paths serialize by symbol (977–1043), enumerate symbol trades, obtain each trade's timeframe context, run TTP then updateMaxProfit then ECM. Price prefers stateManager last price over frame marketData (1046–1059); live hold clock Date.now versus backtest marketData.timestamp. Exit-only passes resolved priceSource; candle path passes marketData.priceSource even when selected price came from state-last-price (1507): provenance-label inconsistency in this handoff.

First triggered trade becomes SELL for long / COVER for short, retains tradeId, exitReason, exitFraction and exitIntent, traceId/signalId. One selected exit per invocation (exit-only returns 1191; candle breaks 1550). A failed resolved execution still doesn't cause the loop to attempt other trades in that invocation.

Historical recovered direction-filter lead CONFIRMED at current 1388–1429: direction refusal returns before candle exit iteration 1466. Separate exit-only method does not pass through that direction gate. This does NOT prove all exits are blocked or timer scheduling works.

Exit-only handoff 1190 awaits ctx.executeTrade then returns without inspecting its resolved result; consistency branch does same at1124. Candle handoff1872–1908 sends selected exit price/indicators/timeframe, and logs boolean success (missing -> false), reason, orderAccepted/stateMutationSucceeded. These are observed return fields, not new application of fill state. It still passes current candle confidenceData/patterns/orchestrator alongside exit decision; executor handling remains unread. Outer execution guard before1730 and intervening candle entry path1580–1729 were not read; no exhaustive claim about all pre-handoff vetoes.

## Exact remaining seams for parent / next owner (locators, NOT reviewed behavior)
- OrderExecutor.js:2357 PolicyBuilder.buildForTrade; entry worker owns build/storage/fill alignment.
- OrderExecutor.js:2790 executeTrade; 3291/3311 reserveExitSlot; 3465–3466 markExitSlotAccepted; 3409 reconcileBrokerFlat; 1113/5554 releaseExitSlot. Need actual exit-plan quantity/fraction basis, pending intent/revision fencing, rejected/unfilled/partial-fill handling, and atomic state application. No inference from names alone.
- OrderExecutor.js:1846 _recordClosedTradePatternOutcome; long call4814 and short5431; TrAI recordTradeOutcome4952/5471. Need StateManager completion/partial accounting call boundaries and accepted-learning distinction. Search for closePosition/applyExit produced no locator in this bounded query; completion helper name unknown, not evidence absent.
- Runner ctx.executeTrade binding and scheduling/backtestMode wiring remain parent integration boundary. FeeModel fee calculation, standalone trailing callers, all pre-exit candle early returns, structural producer hints708 onward remain unread.

Outcome: decision-side ownership and mutating lifecycle traced to ctx.executeTrade boundary; net-risk-covered half requirement NOT established by current planner; downstream realized accounting/learning intentionally unverified. No permission/tool failures encountered.
