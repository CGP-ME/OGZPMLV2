# 02A admission — bounded source checkpoint

Identity: assigned checkout /opt/ogzprime/OGZPMLV2, parent-reported host ogzprime-prod-001, HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5 plus dirty actual source. Identity inherited, not independently re-run. Static review only: no app/tests/API/private state or broker calls. Governing Doctrine 1–77 and Rulings 1–43 read; hedged coexistence (Doctrine39) versus one-position-per-ticker (Rulings7) remains unresolved authority conflict, not permission to change either behavior.

Read so far: core/TradingLoop.js 1330–1449,1580–1939. This is a partial admission checkpoint saved before expansion.

## Confirmed path and consequences
- Orchestrator confidence must be finite and within 0..100; otherwise TradingLoop throws (1349–1353). Execution comparison variable becomes confidence/100 (1355), while confidenceData.totalConfidence and decision.confidence remain percentage units. lastConfidence is percentage; ledger orchestratorDecision.finalConfidence is fractional (1718,1786). Do not compare these fields without units.
- Config direction filter refuses with trace, autopsy and broadcast then return (1388–1429), before the visible exit-phase heading. This alone does not establish independent exit monitoring stops.
- Admission branch refuses symbol halt, opposite-status failure, ANY already-open symbol trade (`asset_already_open`,1602–1604), then account activeTrades.size >= maxPositions, before building entry. Exact branch prerequisites and opposite helper still pending.
- BUY/SELL_SHORT mapping belongs to `_checkRiskAndBuildDecision` (1917+); nonfinite confidence returns HOLD. Unknown non-HOLD execution action becomes HOLD at1634–1649. Valid action receives positionEffect. Entry decision receives ATR/regime/RSI snapshots (1627–1629).
- HOLD tracing distinguishes hold_direction/below_min_confidence/blockReason; broadcasts and ctx.lastConfidence/lastDirection mutations occur before execution (1655–1722). Thus displayed decision is not a fill.
- Entry handoff stamps traceId, default `${traceId}:signal`, router epoch/transition, configuration receipt, broker/account/symbol/frame scope, strategy/winner attribution, confluence, exit contract and riskGates (1727–1806).
- Fanout only happens after ordinary admission: each entry merges over orchResult, clears nested entryFanout, and clones decision with `:fanout:N` signalId plus group/index/count/trigger metadata. Action/direction/confidence on cloned decision are not overwritten by entry here. Ledger signalId, exitContract and sizingMultiplier are overridden (1808–1842).
- Fanout executions are awaited sequentially (1844–1882). A returned failure is traced but no break appears through1909; subsequent items continue after a resolved failure. Thrown-error behavior outside this range remains unknown. execute_trade missing explicit boolean success is treated false. orderAccepted and stateMutationSucceeded are distinct recorded fields, not proof of fill.

## Leads confirmed/corrected and next anchors
Historical confidence and asset_already_open leads confirmed at current lines above; fanout now1808+. No standalone sizer proven active yet. Next: TradingLoop1560–1580 and1940+, helper definitions for opposite status; bounded OrderExecutor method search to relocate actual sizing and execution plan, ConfigLoader getEntrySizingInput/resolveEntrySizing. Runner executeTrade wiring must be validated by parent or this continuation. Broker submission, fill, downstream balances/state/accounting explicitly unverified and out of scope.
