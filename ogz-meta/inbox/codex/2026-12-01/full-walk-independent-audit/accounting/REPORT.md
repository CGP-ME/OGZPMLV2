# Independent accounting walk — Stops 5 and 7

**Independent first pass; research only. No production fix or runtime acceptance is claimed.** Findings derive from current source, governing requirements and synthetic isolated observations. Other investigators’ findings, current CHANGELOG investigations and postponed project narratives remained unread before this report was frozen. A late broad filename inventory returned historical inbox pathnames, but no historical contents were opened or used; the independent findings draft already existed. The source manifest records freeze time and exact bytes.

## Result

The order-to-books path is not consistent end to end. Ordinary confirmed-fill state arithmetic and the scoped journal can agree on the correct net result while completed-trade rows, learning, analytics and display disagree about the result and what counts as a completed trade. Backtest terminal closure also bypasses ordinary execution/reporting. These are demonstrated below through production methods.

The broker route has substantial correct acknowledgement machinery: durable client identity precedes submission, acknowledgement alone does not book a fill, cumulative execution evidence is checked, and an unresolved request prevents another exit submission. Those protections do not establish that the separate webhook route, terminal partial tiers, downstream delivery or crash flattening are complete.

This audit does not describe the running bot. No real account, state, journal, learned bank, credentials, process manager, deployed dashboard or provider was inspected. Current canonical configuration permits paper/backtest launches; live broker, webhook and Kraken discrepancies below are explicitly conditional branches, not claims that current paper profiles sent those orders.

## Authority and source identity

The topic is submission/acknowledgement through fills, accounting, partial/full closure, fees/slippage, persistence/recovery and completed facts sent to books, analytics, learning and display. Strategy selection and exit policy were followed to establish callers and inputs, not redesigned.

Trey requires complete receipts and visible trade reasoning ([walk A7](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:40)); broker truth prevails over conflicting books and backtests must share production behavior ([A8](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:52)). Slippage remains and every launch starts in paper ([A23/A25](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:150)). The current dispatch explicitly requires flattening bot-owned exposure after an **unexpected crash**; intentional user stops remain separate ([dispatch:35](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/ALIGNMENT-DISPATCH.md:35)). Older agent-authored Part B does not override it. Public proof must preserve partial/full truth and reject malformed evidence rather than guess (root AGENTS, public proof rules). Historical descriptions are authority context, not proof of implementation.

The parent verified full alignment before releasing the topic. [ALIGNMENT-RECEIPT.md](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/ALIGNMENT-RECEIPT.md) records 72 documents/archive members, 8,329 lines, hashes, recovered ranges, the missing live Claude index and four postponed narratives. No topic work began before release.

Branch: `codex/archive-legacy-env`. Comparison baseline: `136f7617907dd9deebda53e71f2af2cc749430b4`. Parent documentation commits advanced HEAD during research. Final metadata and stable source identities are in [SOURCE-MANIFEST.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/SOURCE-MANIFEST.json). All code lines below refer to the audited working tree. Diagnostics exercised its disposable snapshot, **not a checkout of baseline HEAD**.

Inherited dirt was preserved. Relevant complete diffs were examined for OrderExecutor, StateManager, TradingLoop, ExitContractManager, DecisionLedgerSchema, server and settings. Most reported accounting code is unchanged by those diffs: executor changes principally concern entry admission/sizing; StateManager adds a dashboard stop field; several changes are comments. Fee configuration changes materially alter reachability. ConfigLoader/internals were inspected at recorded boundaries, not read completely. No claim is made that all inherited work was reviewed.

### Configuration reachability

| Boundary | Source/configuration | Implication |
|---|---|---|
| Execution mode | [ConfigLoader:448](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:448) permits paper/backtest; [1188](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:1188) derives mode; [runner:1265](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1265) captures it | No canonical producer activating live mode found. Live probes explicitly override executor context. |
| Working-tree fees | [settings:3634](/opt/ogzprime/OGZPMLV2/config/settings.json:3634): percentage model; zero maker/taker/per-share/minimum/round-trip; slippage 0.0005 | Nonzero-fee probes are conditional tests, not current default-fee observations. |
| Baseline HEAD fees | Per-share/minimum, 0.005/share, minimum 0.75, round-trip 0.005, safety 0.001 | AC06 can affect that baseline. It is distinct from AC07’s percentage-notional trigger. |
| Current fee override | [settings:1534](/opt/ogzprime/OGZPMLV2/config/settings.json:1534): `ttp_real`, per-share/minimum 0.005/0.75 | AC06 remains reachable when this backtest override is selected. |
| TTP cutoff | Production profile is paper with TTP/liquidation enabled ([185](/opt/ogzprime/OGZPMLV2/config/settings.json:185), [209](/opt/ogzprime/OGZPMLV2/config/settings.json:209)); default paper TTP parent disabled ([326](/opt/ogzprime/OGZPMLV2/config/settings.json:326)) | AC14 reaches the production paper profile; default paper with TTP disabled does not. |
| Webhook | [settings:3904](/opt/ogzprime/OGZPMLV2/config/settings.json:3904): disabled, dryRun true; executor requires live | AC12 dormant unless enabled and live context becomes reachable. |
| Public proof | [settings:3916](/opt/ogzprime/OGZPMLV2/config/settings.json:3916): publication disabled | AC16–17 are disabled capability defects. Local proof logging still runs in paper and can fail as AC04 demonstrates. |

## Ownership and coverage

1. TradingLoop supplies execution decisions. OrderExecutor adopts stored exit scope, reserves the exit intent and derives quantity from the remaining position. StateManager is the active position/book owner. PositionTracker is constructed but the executor directly calls StateManager.
2. Paper/backtest synthesize adverse-slippage execution and use entry/exit completion methods. The conditional broker route persists a request/client ID, submits through OrderRouter and its adapter, then reconciles cumulative REST quantity/notional. Only the incremental confirmed delta is booked. Webhook has a separate receipt contract.
3. StateManager.openPosition creates scoped identity, entry context/frozen exit policy and ledger skeleton; incremental entry fills update quantity, average entry price and fee. applyFill verifies identity, reservation, revision, quantity and notional; calculates direction-aware gross and exit-fee net; retains/deletes the position; and persists broker progress with state.
4. TradeJournalBridge/TradeJournal persist scoped closed fills, allocate entry fees and assemble full-close replay. Executor separately invokes BacktestRecorder, proof logger, pattern learning, PerformanceAnalyzer, RiskManager, tradeLogger and dashboard messages. StateManager separately finalizes closedTrades and decision ledger. These projections differ in fields and failure handling.
5. ExitContractManager/ProfitExitPlanner feed normal managed exits. TtpCutoffEnforcer handles liquidation. SessionRouter owns transitions/startup holds. BacktestRunner has a separate terminal closePosition call. Supervisors coordinate health/recovery; no surviving broker-flatten owner was found.
6. CandleProcessor/DashboardBroadcaster publish state; JournalBridge publishes snapshots/replays; server relays; trade-log/live-report consume different definitions. Executor also feeds Telegram/Discord notification displays when fast-backtest suppression is off. Public proof writer reads its global log; track-record app renders its account projections.

**Full reads:** 63 implementation/runner/helper/display files, 52,605 lines. Exact paths, full ranges, working-tree and baseline hashes are in the manifest and full-read appendix. Primary implementations include both broker adapters and underlying Kraken, both journal layers, all accounting methods and consumers, runner, transition/startup/shutdown and supervision. Searches led to full primary reads; names/comments were not evidence. A missing range annotation for the 307-line broker interface was resolved by a fresh full read before freeze.

**Alternate/orphan inventory:** PositionTracker’s wrappers call StateManager ([226](/opt/ogzprime/OGZPMLV2/core/PositionTracker.js:226), [424](/opt/ogzprime/OGZPMLV2/core/PositionTracker.js:424)); no active runner/executor caller of those wrapper methods was found. StateManager.reducePosition has no active caller in the searched production tree; closePosition has BacktestRunner. PnLCalculator is constructed, while active fills use StateManager math; RiskManager actively uses PnLTracker. PatternBasedExitModel is optionally constructed with start/stop tracking wired, but no evaluateExit caller was found, so its apparent single-position tracker is not claimed to control exits. UnifiedPatternMemory is active. `core/PatternMemoryBank.js`, `core/KrakenAdapterV2.js`, `core/PerformanceDashboardIntegration.js` were import/caller censuses only, with no active owner found; their full internals were not audited. `foundation/IBrokerAdapter.js` is outside the active interface chain and unexamined. TradeIntelligenceEngine also has no active caller in the live-source census and was not fully read. Discord daily-summary/milestone/stat-access methods have no active caller in that census; active trade alerts were followed fully. Gate-proof publishing scripts were searched and excluded from trading facts. This is not a whole-repository read claim.

## Behavioral receipts

All diagnostics ran through `scripts/test-isolated.py` with explicit fixtures, synthetic credentials/data and disposable source snapshots. No network request occurred. `.log` files preserve full stdout/stderr, `.json` exact argv/exit status, `-fixture.js` successful input snapshots, and `-results.json` extracted results. The full logs remain the primary receipts.

| Primary receipt, exit 0 | Production methods | Explicit substitutions/limits |
|---|---|---|
| [methods-03.log](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/methods-03.log), [metadata](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/methods-03.json) | StateManager entry/reserve/apply/close/release/equity/dashboard; TradeJournal/Bridge; Recorder; ProfitExitPlanner | Synthetic positions, historical timestamps and supplied fills/journal; disposable 1% percentage config; recorder minimum case separately selects per-share/minimum. Not broker producer proof. |
| [execution-02.log](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/execution-02.log), [metadata](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/execution-02.json) | Executor simulated exits, StateManager, learning bank, PerformanceAnalyzer, recorder/proof logger, Webhook.emit | Preopened position; 1% fees; canonical learning false in disposable config; captured WS; journal returns false; proof append injects ENOSPC; webhook `_post` supplies ack/lost response. No HTTP/browser. |
| [broker-02.log](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/broker-02.log), [metadata](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/broker-02.json) | Executor submit/reconcile/complete, StateManager, analyzer/planner, TtpCutoffEnforcer.enforce | Synthetic live executor context; synthetic router/REST evidence; journal capture returns true; 1% fees; supplied cutoff state and empty broker positions. Not adapter/network proof. |
| [backtest-02.log](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/backtest-02.log), [metadata](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/receipts/backtest-02.json) | Actual BacktestRunner, StateManager terminal close, report/recorder | One candle/preopened position; market-data callback returns accepted:false to isolate terminal action; 1% fees, 0.0005 slippage. Not full strategy replay. No timeout. |

Exact commands from the repository root:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/accounting-methods.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/accounting-methods.js
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/execution-consumers.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/execution-consumers.js
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/broker-boundaries.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/broker-boundaries.js
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/backtest-boundary.js -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/accounting/fixtures/backtest-boundary.js
```

Earlier attempts remain: methods-01 exited 1 from fixture lifecycle `filled` instead of `full_fill`; methods-02 exited 0 before tier cases. broker-01 exited 1 from missing mandatory PerformanceAnalyzer in synthetic context, not a production defect. execution-01 exited 0 but set only context learning and retained a mutable recorder reference; execution-02 sets canonical learning and clones the array. backtest-01 exited 0 in under a second but its Python wrapper carried an unused 60-second timeout, violating the no-backtest-timeout rule. This was disclosed to the parent and identical fixture rerun without timeout as backtest-02. No timeout termination occurred. All exact statuses/full outputs remain preserved.

## Findings

### AC01 — Completed-trade facts contain only the last exit slice

**Trigger/reachability:** An ordinary paper/backtest/broker-confirmed trade closes in multiple fills. This is independent of fee model and present in working tree and baseline code.

**Producer → consumer:** [StateManager:3656](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3656) computes each fill’s gross result; prior legs remain in the ledger at [3678](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3678). On final fill, [3744–3782](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3744) writes closedTrades.pnl/pnlPercent and ledger outcome from that fill only. Outcome net removes that exit fee but does not aggregate previous fills or entry fee. Closed rows omit broker/account/timeframe/scopeKey, although symbol/direction/executionMode survive. Dashboard counts consume these rows ([StateManager:4995](/opt/ogzprime/OGZPMLV2/core/StateManager.js:4995), [CandleProcessor:1161](/opt/ogzprime/OGZPMLV2/core/CandleProcessor.js:1161)); decision reporting consumes ledger outcome ([server:1064](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:1064), [1090](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:1090)).

**Executed:** methods-03 buys 10 at 100, entry fee 10; sells 8 at 110 and 2 at 90, exit fee 1 each. State realized P&L and journal sum both equal **+48**. Final closed row is **−20 / −10%**, and StateManager dashboard calls the one completed trade a loss. execution-02 reproduces via actual executor/slippage: net state **+38.8753**, closed row **−20.09**.

**Contrary evidence:** Position quantity and realized equity are correct for these fills; scoped journal allocates entry fees and retains both legs. This is not a claim that realized account equity loses the first partial profit.

**Correction:** Produce one scoped completed aggregate from stored entry/exit facts, with gross USD, total fees, net USD, weighted return, final quantity and scope. Keep fill results separate. Update final ledger, closedTrades and dashboard/decision consumers together.

**Acceptance:** Unequal multi-leg long/short exits, profitable partial then losing final, gross-positive/net-negative fees, and restart replay. State equity change = journal net sum = completed net = ledger outcome; completed count one; scope preserved.

### AC02 — Historical execution time becomes wall-clock confirmation in final state

**Trigger/source:** Historical fills carry a time unlike the machine clock. Executor supplies eventTimeMs from exitTimestamp ([4809](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4809)); StateManager uses confirmedAtMs for final ledger exit/hold, closedAt and lastTradeTime ([3751](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3751), [3759](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3759), [3773](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3773), [3852](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3852)). Transaction context retains eventTimeMs ([3879](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3879)); the right input exists. Alternate closePosition also uses wall time.

**Executed:** methods-03 supplies historical close 1577977320000 and two-minute hold. State reports 1796090347009 and **218113147009 ms** hold; journal reports two minutes. backtest-02 reaches actual terminal caller and also produces a years-long state hold.

**Consequence/contrary evidence:** Historical audit chronology and holding-time analysis diverge. Confirmation time is valuable and transaction context preserves event time, but the former is not the historical exit. Same baseline/worktree behavior.

**Correction/acceptance:** Preserve separate execution and observation/persistence clocks; use execution time for chronology/duration. Verify historical normal and terminal exits, delayed broker observation and same-time fill ordering: event chronology remains independent of wall clock, observation time remains available.

### AC03 — Terminal canceled partial strands a profit tier; later cancellation changes retry target

**Trigger/source:** Conditional broker order partially fills a managed tier/BE leg and becomes terminal before REST observation. [OrderExecutor:2359](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2359) maps any terminal broker status to full_fill. [StateManager:3786](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3786) clears pending intent while quantity remains; [3811–3836](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3811) leaves tier/BE partial. Terminal release ([executor:257](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:257)) requires the now-missing intent. Planner considers only idle BE/tier state ([187](/opt/ogzprime/OGZPMLV2/core/ProfitExitPlanner.js:187), [278](/opt/ogzprime/OGZPMLV2/core/ProfitExitPlanner.js:278)).

**Executed producer:** broker-02: 10-share position targets 5-share tier; first REST evidence is terminal canceled, 2 filled. State correctly retains 8 shares, clears intent, keeps tier partial at 2/5; planner returns no profit exit at the same profitable price. Other stops/exits are not all disabled: this strands the managed leg.

**Second schedule:** If nonterminal partial is observed first, releaseExitSlot resets status/target while retaining filled quantity ([StateManager:3393](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3393)). methods-03 shows retry recalculating 50% of remaining 8 = **4**, although original unfilled target is **3**. Execution changes with observation schedule.

**Correction:** Separate order terminality, strategy-leg completion and position flatness. Persist stable leg target and accumulated fills across attempts, retry the unfilled target, and make canceled partial legs eligible without losing progress. Apply to BE and tiers.

**Acceptance/limits:** Both observation schedules, cancel race, restart between observations, zero-fill cancel and duplicate evidence must yield identical intended quantities and no resubmit while unresolved. Same baseline/worktree code. Canonical simulation does not generate this broker-cancel schedule; no real broker was called.

### AC04 — State execution and downstream delivery are not one recoverable event

**Trigger/source:** Reporting refusal or disk failure during an ordinary simulated exit. Recorder runs before applyFill ([executor:4711](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4711), [4801](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4801); short [5330](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5330), [5413](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5413)). Nonbroker journal return is ignored after commit ([4899](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4899); entry [4217](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4217)). Proof append follows state commit but precedes learning/performance ([4986](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4986)); actual append is synchronous/unprotected ([logger:634](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:634)).

**Executed:** execution-02 deliberately refuses two journal writes; both exits return success, with no broker outbox for simulated fills. Injected ENOSPC in the actual proof append then closes a third position and writes its state row, but executeTrade returns **success:false, reason:order_exception, orderAccepted:false**. Performance stays at two exits and misses the third executed closure. Journal refusal is a boundary substitution, not a real journal disk fault.

**Additional source evidence:** StateManager finalizes ledger after commit. DecisionLedgerLogger catches/logs append failure ([125](/opt/ogzprime/OGZPMLV2/core/DecisionLedgerLogger.js:125)) without returning failure, so StateManager's catch/trace ([3884](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3884)) does not recover that error. Recorder-before-state permits a row if later state mutation fails; ordering is proved, but a natural failure of that sequence was not observed.

**Contrary evidence:** Broker progress and receipt are atomically committed with state ([StateManager:1206](/opt/ogzprime/OGZPMLV2/core/StateManager.js:1206), [3854](/opt/ogzprime/OGZPMLV2/core/StateManager.js:3854)). Executor receipt retry ([177](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:177)) repairs journal delivery, not all analytics/learning/proof/ledger consumers. A zero-delta reconciliation does not replay completion after state already applied. This broker-fault consequence is source reachability, not an executed broker fault test.

**Correction:** Commit immutable fill/completion events with authoritative state and durable per-consumer delivery status. Make consumers idempotent by scope/trade/fill/event ID. Return execution truth separately from delivery failure; do not describe committed execution as unaccepted or add blind order retry.

**Acceptance:** Inject every sink's refusal/failure before/after state commit, restart and replay. Require exactly-once state/journal/ledger/recorder/learning/display and no resubmission of executed orders, including partials. Same baseline/worktree semantics.

### AC05 — Backtest window-end closure changes state but is omitted from trade totals

**Trigger/source:** Open position at backtest end. [BacktestRunner:275–303](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:275) directly calls StateManager.closePosition at last price. It bypasses executor/slippage, recorder, learning and normal receipt fanout. Report totals come from recorder rows ([354–378](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:354)).

**Executed:** backtest-02 actual runner, one candle/preopened 10 at 100, terminal 110, 1% entry/exit fees, slippage 0.0005: state flat, realized **79**, equity **10079**. Report: **0 trades, P&L 0, finalBalance 10000, executionComplete true**, exit 0. Close is at 110, without ordinary adverse exit slip.

**Contrary evidence:** windowEndPositions explicitly labels closed_at_window_end. That separate list does not reconcile totals or production parity. Probe isolates terminal closure, not strategy performance. No inherited code dependency.

**Correction/acceptance:** Send forced terminal liquidation through common simulated execution/fill/event consumers at historical time. An alternative accounting policy must explicitly reconcile totals. Compare normal decision and terminal closure for the same long/short, including partial remainder: identical quantity/slippage/fees/state/ledger/recorder/summary and zero remaining exposure.

### AC06 — Minimum entry fee is charged again for each recorded exit slice

**Triggering model:** **per_share_minimum with a binding minimum**, one entry/multiple exit orders. Baseline HEAD default and current ttp_real override can reach it; current zero default hides it. This is distinct from AC07.

**Producer → consumer:** BacktestRecorder resolves each slice's entry quantity and recomputes round-trip fees ([170–217](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js:170)); executor supplies each partial/final row. TradeLogger inputs also re-estimate a round trip per slice ([executor:5105](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5105), [5592](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5592)).

**Executed:** methods-03 selects a binding minimum of 1 per order, one entry/two exits. Correct fees **3**, recorded **4**: entry minimum charged twice. Gross 60 becomes recorded net 56 instead of 57. This does not imply host default minimum is 1.

**Contrary evidence:** Linear percentage entry fees distribute when recomputed on slices; this error requires the nonlinear minimum. State/journal can allocate original entry fee. Broker cumulative fee estimation avoids charging minimum again for each observation of one order.

**Correction/acceptance:** Carry original entry-order charge and allocate once across closed quantity; carry exit-order charges separately. Recorder/tradeLogger consume these facts. Test zero, percentage, per-share nonbinding and binding minimum models with 2+ exits; total entry allocation must equal the single charge, including rounding remainder.

### AC07 — Percentage exit fees use wrong notional in alternate close/report paths

**Triggering model:** **Nonzero percentage fee** with exit price different from entry. Current zero default and pure per-share/minimum fees do not change numerically from this notional error.

**Source:** StateManager.closePosition uses closeSize + pnl for both directions ([1709](/opt/ogzprime/OGZPMLV2/core/StateManager.js:1709)); profitable short cover notional is cost minus gross. Active BacktestRunner terminal caller reaches it. reducePosition repeats it ([1943](/opt/ogzprime/OGZPMLV2/core/StateManager.js:1943)), but no active caller found. Executor proof/tradeLogger separately use entry-cost sellValue/shortSize rather than quantity × exit price ([4943](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4943), [4993](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4993), [5105](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5105), [5592](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5592), [5640](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5640)).

**Executed:** methods-03 short 10 at 100, cover 90, 1%: actual notional **900**, correct fee **9**; closePosition uses **1100**, fee **11**, affecting terminal short state net. Proof/tradeLogger variants are source-proven, not separately executed.

**Contrary/correction/acceptance:** Ordinary executor applyFill charges actual quantity × price ([4795](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4795)). Use that verified fill notional in every writer instead of direction-blind P&L or entry cost. Test profitable/losing longs/shorts and unequal partials with nonzero percentage; all projections equal quantity × execution price × rate. No accounting-code dirty dependency; model selection controls reachability.

### AC08 — Broker-supplied fees remain metadata; books charge configured estimate

**Trigger/model/route:** Conditional live broker fill with verified fee different from estimate, under **any** fee model, including zero. Canonical live activation not found. Independent of AC06/07.

**Producer → consumer:** [Executor:230–240](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:230) computes configured cumulative fee and passes its delta; brokerFee is metadata only. Kraken supplies fee ([525](/opt/ogzprime/OGZPMLV2/brokers/KrakenIBrokerAdapter.js:525)); Alpaca normalization supplies null ([625](/opt/ogzprime/OGZPMLV2/brokers/AlpacaAdapter.js:625)). State/journal/proof receive estimate.

**Executed:** broker-02 supplies actual **0.23** fee on 220 notional; selected 1% model charges **2.20**. Actual broker API not exercised.

**Contrary evidence:** feeBasis explicitly labels configured_fee_estimate and metadata preserves broker fee. No claim that Alpaca's null response contains a hidden charge. Estimates help when actual is unavailable, but cannot silently replace available verified costs in broker-truth books.

**Correction/acceptance:** Normalize actual cumulative fee with currency/basis; prefer verified actual, preserve estimate status otherwise, and support durable late adjustment. Test present/absent fee, partial observations, late adjustment and currency conversion requirements without invented rates; all net projections converge without double charge. Same source in baseline/worktree.

### AC09 — Learning treats gross-percentage exit legs as separate trade outcomes

**Trigger/source:** A trade with captured entry features closes in multiple legs. completeTradeResult contains gross slice percentage and dollars ([executor:4682](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4682), [5300](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5300)). Outcome writer runs on every exit ([5035](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5035), [5663](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5663)), through EnhancedPatternRecognition ([540](/opt/ogzprime/OGZPMLV2/core/EnhancedPatternRecognition.js:540)) to UnifiedPatternMemory ([1033](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:1033), [315](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:315)). Bank increments wins/losses and sums unweighted percentages, without completed-event ID deduplication.

**Executed:** execution-02 one net-winning trade (+38.8753) teaches **one win and one loss**, totalPnL approximately **−0.1**. First win is taught while the position remains open. Unequal quantities make percentage summation disagree even before fees. Gross-positive/net-negative outcome is a further source consequence, not a separate executed case.

**Contrary evidence:** Captured features and immutable bank scope are validated; no zero-feature fabrication or bank mixing demonstrated. Secondary TRAI writer requires a correlated pending traiDecision; active TradingLoop calls provide null, and asynchronous last decision is not correlated. No claim of two active writers learning the same close.

**Correction/acceptance:** Feed a scoped completed **net** outcome once after all fills/fees. If fill-level learning is wanted it needs a separately approved model, not existing trade win/loss counters. Reuse AC01 aggregate and AC04 identity. Unequal long/short legs must yield one correct outcome; restart replay idempotent; five bank categories remain separate. Same baseline/worktree behavior.

### AC10 — Canonical learning-off does not stop exit-outcome writes

**Trigger/source:** features.enableLearning=false with eligible entry features. ConfigLoader exposes the switch ([2734](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:2734)); observation-learning branch respects it ([TradingLoop:2023](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:2023)). Executor outcome writer checks test mode, not that flag ([2073](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2073)).

**Executed:** execution-02 changes the canonical disposable settings flag, not just context; receipt confirms Config.get false while real UnifiedPatternMemory records both outcomes. Host config unchanged.

**Correction/acceptance:** Apply the declared learning-write policy at canonical observation/outcome boundaries, distinguishing disabled writes from permitted bank reads. Prove no bank mutation with learning off, exactly one intended outcome with it on, across paper/backtest. This separate configuration-contract correction must not be hidden by test-mode suppression or confused with AC09 semantics. No relevant inherited code change creates it.

### AC11 — Analytics and display disagree about trade count and P&L units

**Producer → consumer:** PerformanceAnalyzer gets completeTradeResult on every exit: pnl is gross percentage. It increments trade counts and sums that field as totalPnL ([177](/opt/ogzprime/OGZPMLV2/core/PerformanceAnalyzer.js:177), [245–253](/opt/ogzprime/OGZPMLV2/core/PerformanceAnalyzer.js:245)). Dashboard trade frames instead send gross USD per exit ([executor:4968](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4968), [5560](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5560)), without fill ID or partial/completed marker. Server relays ([2186](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:2186)); public core routes ([289](/opt/ogzprime/OGZPMLV2/public/js/core.js:289)); trade-log counts every finite-P&L message and sums it ([88](/opt/ogzprime/OGZPMLV2/public/js/panels/trade-log.js:88)).

**Executed:** execution-02 captures **two analyzer trades, totalPnL ≈ −0.1**, and dashboard frames **+79.56 / −20.09 gross USD**, for one trade worth **+38.8753 net USD**. Browser DOM not run. No active execution/sizing authority derived from analyzer total was found, so no direct sizing consequence asserted.

**Journal display:** Snapshot explicitly says all_persisted_closed_fills ([Bridge:1647](/opt/ogzprime/OGZPMLV2/core/TradeJournalBridge.js:1647)); live-report labels “Recent closed trades” ([655](/opt/ogzprime/OGZPMLV2/public/js/panels/live-report.js:655)), renderer omits partial truth ([848](/opt/ogzprime/OGZPMLV2/public/js/panels/live-report.js:848)). Full-close replay inserts aggregate, next snapshot replaces list with fill rows ([965–1006](/opt/ogzprime/OGZPMLV2/public/js/panels/live-report.js:965)). Source-proven display behavior, not browser execution. Journal net math is correct.

**Notification display boundary (source only):** Runner supplies Telegram and Discord consumers ([1360](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1360)). When fast-backtest suppression is off, executor sends gross per-leg P&L without symbol/account/partial identity to notifyTradeClose ([4952](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4952), [5546](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5546)); enabled Telegram renders each as Trade Closed ([159](/opt/ogzprime/OGZPMLV2/utils/telegramNotifier.js:159)). Discord receives the same gross leg result and an unscoped type/price/amount payload ([212](/opt/ogzprime/OGZPMLV2/utils/discordNotifier.js:212)); it cannot identify which symbol/account the alert concerns. Actual delivery requires configured notification credentials, which were not read; no messages were sent. Discord summary win-rate methods were not found wired, so their counter formula is inventoried, not asserted as a current delivered summary.

**Correction/acceptance:** Distinct fill/completed channels, explicit gross/net/USD/percentage and scoped event IDs; honest labels and stable snapshot/replay semantics. Notification payloads must carry symbol, account, direction and partial/completed truth too. Test partial-profit/final-loss and fee-negative gross win through frames and browser: one completed count, correct net, no duplicate replay, partial rows visible. Inherited server changes do not alter this behavior.

### AC12 — Webhook acknowledgement becomes entry execution; ambiguous receipt loses ownership

**Trigger/route:** Enabled nondry webhook in live executor context ([1155](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:1155)); currently dormant. Adapter emits only symbol/quantity/action, discarding supplied clientOrderId ([136](/opt/ogzprime/OGZPMLV2/core/WebhookOrderAdapter.js:136)). HTTP 2xx returns sent=true ([166](/opt/ogzprime/OGZPMLV2/core/WebhookOrderAdapter.js:166)); lost response sent=false ([177](/opt/ogzprime/OGZPMLV2/core/WebhookOrderAdapter.js:177)).

**Executed adapter:** execution-02 substitutes acknowledgement-only 202 and response lost after delivery. Real emit returns true then false; both payloads lack client identity. No HTTP occurred.

**Source consequence:** Executor accepts entry ack, invents ID if absent and continues at planned price/quantity ([3763–3804](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3763), entry state calls [4098](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4098), [4372](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4372)). Failed emit releases attempt without durable lookup contract. Exits are stricter: order ID, terminal status and filled quantity required ([994](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:994)), but not actual fill price; partial can use planned price. Full close requires broker-flat check ([1694](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:1694)), but webhook truth source is unavailable ([1162](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:1162)), so it remains held. That is correct caution but incomplete functionality.

**Correction/acceptance:** Durable client identity and lookup at actual owning venue/account; separate ack/fill/flat; retain ambiguity; no market-data broker surrogate. Test ack-only, lost response, duplicate delivery, partial/full, actual fill price/fee, unavailable ownership. Broker-route protections do not prove webhook correctness. Same baseline/worktree code.

### AC13 — Conditional Kraken short sends an ordinary spot sell

**Trigger/source:** Live Kraken SELL_SHORT; no canonical live activation found. Executor maps action to sell ([575](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:575)); router calls sell ([183](/opt/ogzprime/OGZPMLV2/core/OrderRouter.js:183)); Kraken wrapper forwards ordinary sell ([199](/opt/ogzprime/OGZPMLV2/brokers/KrakenIBrokerAdapter.js:199)); AddOrder payload has pair/type/ordertype/volume and identity but no leverage/reduce-only ([simple adapter:895](/opt/ogzprime/OGZPMLV2/kraken_adapter_simple.js:895)). Position normalization only derives long positions from positive balances ([wrapper:425](/opt/ogzprime/OGZPMLV2/brokers/KrakenIBrokerAdapter.js:425)).

**Primary external semantics:** Kraken [Add Order](https://docs.kraken.com/api-reference/trading/add-order) documents leverage default none and reduce_only default false. Its [spot versus margin explanation](https://support.kraken.com/articles/203325683-differences-in-spot-trading-with-and-without-the-use-of-margin) distinguishes owned-asset sales from margin shorts. Inference from payload plus official semantics: cash sale can reject without owned assets, or sell inventory while bot records a new short; action name alone does not create modeled short exposure.

**Limits/contrary:** No broker request, account permissions, margin eligibility or balances inspected. Paper simulation has direction-aware long/short accounting. This is dormant venue-capability readiness, same baseline/worktree, not proof of a paper short failure.

**Correction/acceptance:** Express supported open/close-short semantics, verified margin capability and signed exposure in order/position contracts. Reject unsupported direction before dispatch with explicit capability; do not silently change Trey's bidirectional requirement or venue. Future authorized rehearsal must prove payload, normalized short, cover cannot create new long, fees and recovery.

### AC14 — Paper TTP cutoff requires real-broker corroboration of simulated exposure

**Trigger/source:** Paper stock position enters enabled liquidation; broker holds no matching real position. Runner enables broker-position reads for stocks in paper, but order management only live ([1388–1406](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1388)). Enforcer reads broker ([93](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js:93)), records missing-position failure and continues ([196](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js:196)) before executeTrade ([220](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js:220)), then quarantines ([286](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js:286), [741](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js:741)).

**Executed:** broker-02 supplies ordinary paper position and empty broker snapshot to actual enforce: **zero exit calls**, position remains, state_trade_open_without_broker_position quarantine persists. Production paper profile enables it; default paper with TTP off does not.

**Contrary/limits:** Confirming real exposure flat is correct, but broker cannot corroborate a simulated position. Fixture supplies cutoff state, not market-calendar proof. No actual broker/runtime. Same runner/enforcer baseline code.

**Correction/acceptance:** Partition simulated/real exposure by immutable execution scope. Close simulations through simulated fills; reconcile real owned positions through actual receipt/flatness. Keep unknown external positions separate. Test paper/flat broker, real owned exposure, manual/unrelated exposure and unavailable truth: correct scoped close/quarantine, no wrong-route order.

### AC15 — Unexpected-crash flattening has no demonstrated surviving owner

**Requirement:** Dispatch:35 requires flattening bot-owned exposure after unexpected crash and paper on boot. Intentional SIGINT/SIGTERM/operator stops are not automatically crashes; no new action on them authorized.

**Source chain:** uncaughtException calls shutdown(1) ([runner:4007](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:4007)). Shutdown clears intervals, stops/settles SessionRouter, disconnects and persists state ([3879–3964](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:3879)); no submit-and-confirm flatten. Hard crash cannot run handler. Complete Supervisor/supervisor-daemon contain health/recovery coordination, not surviving execution ownership; daemon recovery requires operator handling ([243](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js:243), [379–448](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js:379)). Optional external alert hook is unexamined, not proof of a controller.

Startup restores only clean verified same-scope paper state ([SessionRouter:1369–1408](/opt/ogzprime/OGZPMLV2/core/SessionRouter.js:1369)); unresolved real positions/orders prevent activation ([1445](/opt/ogzprime/OGZPMLV2/core/SessionRouter.js:1445)). Runner returns on startup hold ([2035–2053](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:2035)) before executor recovery ([2097](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:2097)) and monitors ([2138](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:2138)). This proves a hold, not automatic flatten.

**Consequence/qualification:** If owned real exposure survives an unexpected failure, examined startup/supervision does not establish flatness. Current canonical paper does not create new real exposure; none was observed. This is a source-proven requirement/ownership gap, not a claim a running account is exposed. Correct fail-closed startup must remain. No relevant inherited changes implement the missing owner.

**Correction/acceptance:** Define surviving crash owner or explicit startup recovery phase with durable ownership, reconcile/cancel/confirmed flatten before paper activation. Distinguish crash intent from intentional stop, preserve manual/unowned positions. Authorized rehearsal must kill between submit/ack/fill/state/consumer milestones, prove owner survival or boot recovery, broker-confirmed flatness/trace, and intentional-stop negative controls. No kill/restart/implementation performed here.

### AC16 — Disabled public-proof projection loses scope, net result and partial truth

**Trigger/source:** Publication later enabled with multiple scopes/partial exits. Local logger already drops broker/account/mode/timeframe/scopeKey and uses wall time ([603–625](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:603)). Account filter checks only date ([427](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:427)); writer labels global stream with configured account ([547](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:547)). Gross exit P&L becomes daily P&L/current_balance ([503](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:503), [540](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:540)), not fee-adjusted result; app displays it ([249](/opt/ogzprime/OGZPMLV2/public/proof/track-record/app.js:249), [460](/opt/ogzprime/OGZPMLV2/public/proof/track-record/app.js:460)).

Malformed/missing partial flags are inferred by order, all but last exit treated partial ([222–231](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:222)), contrary to proof-integrity rule. Separate live-proof summary counts only SELL, omits COVER ([676](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:676)). Source-proven projections, not published-data observations.

**Contrary:** Publication disabled, matching Trey turn-it-off instruction. Track-record writer covers both exit actions and rejects duplicate timestamps ([209](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:209)); account-label/start-balance checks exist ([375](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:375)). They cannot restore discarded scope or validate guessed partial truth.

**Correction/acceptance:** Before enabling, project authoritative scoped net fill/completion facts with event identity/time, reject invalid partial flags without overwriting good output, and cover both directions in both formats. Test two accounts/modes, partial longs/shorts, fees, duplicate timestamps, malformed flags: account isolation, net balance, explicit fill/completed counts, reject without publication. Same baseline/worktree writer; no actual proof data/site read or published.

### AC17 — Public All Accounts curve sums only exact timestamp matches

**Trigger/source:** Two account series trade at different times. Writer emits balance at each account's exit time ([536–544](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:536)). App groups exact timestamps and sums only samples present ([117–124](/opt/ogzprime/OGZPMLV2/public/proof/track-record/app.js:117)); aggregate chart uses it ([492](/opt/ogzprime/OGZPMLV2/public/proof/track-record/app.js:492)), while headline sums each latest balance ([485](/opt/ogzprime/OGZPMLV2/public/proof/track-record/app.js:485)).

**Source-derived example, not browser execution:** Start 100 + 200. First account becomes 110 at t1; second becomes 220 at t2. Curve becomes 110 then 220, instead of total balances 310 then 330. It can invent jumps/drops and disagree with total. No claim that disabled publisher currently has multiple account files.

**Correction/acceptance:** Union timeline carrying each known starting/prior account balance, respecting inception and missing-data status. Test noncoincident trades, no-trade account, simultaneous events and differing inception: final sample equals same-account latest sum; inactive balances do not disappear. Separate display-math correction from AC16; unchanged baseline code.

## Correct behavior, rejected leads and remaining boundaries

- Submit/read deadlines exist ([executor:87](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:87), [209](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:209)), adapters honor owner signals. No missing-timeout finding.
- Client identity precedes send; execution account/side/quantity/notional validated ([153](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:153)). Cancel ack is followed by execution reread ([269–277](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:269)). broker-02 retains reservation during unavailable evidence and repeated exit adds no send. AC03 persists despite these correct protections.
- Tested ordinary applyFill state math and journal entry-fee allocation are correct. Journal full replay aggregates ([Bridge:1094](/opt/ogzprime/OGZPMLV2/core/TradeJournalBridge.js:1094)). Correct journal does not validate every projection.
- RiskManager gets fee-adjusted reconciliation including allocated entry fee ([executor:5066](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:5066)); analytics discrepancy is not claimed as risk-ledger/sizing defect.
- Current executor guards reject same-asset overlap across directions. StateManager direct admission is weaker, but no active alternative entry caller bypass was established. No duplicate-position finding from a direct-method-only possibility.
- Backtests do not instantiate journal bridge ([runner:1367](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1367)); no claim of historical fills polluting live journal.
- Missing own-symbol mark allows getEquity to use another asset's caller price ([StateManager:756](/opt/ogzprime/OGZPMLV2/core/StateManager.js:756)); methods-03 demonstrates synthetic wrong equity. Normal runner sets marks ([938](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:938)); state restores marks ([4359](/opt/ogzprime/OGZPMLV2/core/StateManager.js:4359)). No normal producer of missing mark established without prohibited state inspection. Qualified invariant boundary, not additional current-path finding.
- Incremental entry updates weighted entry price ([StateManager:1395](/opt/ogzprime/OGZPMLV2/core/StateManager.js:1395)) while some initial stop/ledger anchors remain. Frozen-policy versus average-price rebasing requires explicit policy; difference alone is not proven defect.
- Emergency direct routes inventoried: executor desync flatten/halt ([1625](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:1625)) and TTP orphan close ([695](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js:695)). They do not share every normal durable order receipt; TTP verifies final REST flatness. No duplicate execution or successful emergency flatten demonstrated.

**Unexamined:** Real broker matching, capabilities, fee currency/permissions; credentials/runtime environment; real orders/positions/journals/banks/state migration contents; PM2; external alert hook or remote controller; deployed proof/browser/WebSocket session or actual notification transport/credential availability. Network/machine-crash durability and power loss were not exercised. Synthetic disk fault is not host-crash proof. No full historical-market/strategy-admission replay or live rehearsal. Unwired legacy internals, config code outside manifest ranges, frontend loader/layout outside relevant inclusions, strategy/data policy outside Stops 5/7 remain outside full-read coverage.

Acceptance cases above are future requirements, not passed tests. Corrections must follow producer/consumer and Fourth Shape rules: fix internal producers; external faults need detection, scoped recovery, confirmed flatten where required, halt and trace. Proposals authorize no new controller, broker operation, source edit or deployment. Conclusions freeze before comparison; future review agreement is separate from runtime proof.

Only this accounting research directory was written. Production/config bytes, inherited dirt and operator state preserved. No staging/commit/push, provider review or restart by this agent; parent owns documentation delivery.

## Full-read appendix

Generated from the manifest at freeze. Exact SHA-256 values and baseline differences are in SOURCE-MANIFEST.json; these entries are full reads, not search-only coverage.

| Fully read path | Lines |
|---|---:|
| [run-empire-v2.js](/opt/ogzprime/OGZPMLV2/run-empire-v2.js) | 1–4050 |
| [core/OrderExecutor.js](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js) | 1–5835 |
| [core/StateManager.js](/opt/ogzprime/OGZPMLV2/core/StateManager.js) | 1–5114 |
| [core/OrderRouter.js](/opt/ogzprime/OGZPMLV2/core/OrderRouter.js) | 1–663 |
| [core/TradeJournalBridge.js](/opt/ogzprime/OGZPMLV2/core/TradeJournalBridge.js) | 1–1767 |
| [core/TradeJournal.js](/opt/ogzprime/OGZPMLV2/core/TradeJournal.js) | 1–1512 |
| [core/BacktestRecorder.js](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js) | 1–807 |
| [core/BacktestRunner.js](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js) | 1–580 |
| [core/FeeModel.js](/opt/ogzprime/OGZPMLV2/core/FeeModel.js) | 1–174 |
| [core/PnLCalculator.js](/opt/ogzprime/OGZPMLV2/core/PnLCalculator.js) | 1–175 |
| [core/PnLTracker.js](/opt/ogzprime/OGZPMLV2/core/PnLTracker.js) | 1–90 |
| [core/PositionTracker.js](/opt/ogzprime/OGZPMLV2/core/PositionTracker.js) | 1–566 |
| [core/PositionEffect.js](/opt/ogzprime/OGZPMLV2/core/PositionEffect.js) | 1–50 |
| [core/DecisionLedgerLogger.js](/opt/ogzprime/OGZPMLV2/core/DecisionLedgerLogger.js) | 1–134 |
| [core/dto/DecisionLedgerSchema.js](/opt/ogzprime/OGZPMLV2/core/dto/DecisionLedgerSchema.js) | 1–254 |
| [brokers/AlpacaAdapter.js](/opt/ogzprime/OGZPMLV2/brokers/AlpacaAdapter.js) | 1–1364 |
| [brokers/KrakenIBrokerAdapter.js](/opt/ogzprime/OGZPMLV2/brokers/KrakenIBrokerAdapter.js) | 1–586 |
| [brokers/BrokerFactory.js](/opt/ogzprime/OGZPMLV2/brokers/BrokerFactory.js) | 1–65 |
| [brokers/BrokerRegistry.js](/opt/ogzprime/OGZPMLV2/brokers/BrokerRegistry.js) | 1–275 |
| [brokers/IBrokerAdapter.js](/opt/ogzprime/OGZPMLV2/brokers/IBrokerAdapter.js) | 1–307 |
| [core/WebhookOrderAdapter.js](/opt/ogzprime/OGZPMLV2/core/WebhookOrderAdapter.js) | 1–236 |
| [scripts/test-isolated.py](/opt/ogzprime/OGZPMLV2/scripts/test-isolated.py) | 1–114 |
| [core/RiskManager.js](/opt/ogzprime/OGZPMLV2/core/RiskManager.js) | 1–145 |
| [kraken_adapter_simple.js](/opt/ogzprime/OGZPMLV2/kraken_adapter_simple.js) | 1–1480 |
| [core/AtomicWrite.js](/opt/ogzprime/OGZPMLV2/core/AtomicWrite.js) | 1–57 |
| [core/TradeReplayCapture.js](/opt/ogzprime/OGZPMLV2/core/TradeReplayCapture.js) | 1–436 |
| [core/PerformanceAnalyzer.js](/opt/ogzprime/OGZPMLV2/core/PerformanceAnalyzer.js) | 1–1175 |
| [core/DrawdownTracker.js](/opt/ogzprime/OGZPMLV2/core/DrawdownTracker.js) | 1–63 |
| [core/tradeLogger.js](/opt/ogzprime/OGZPMLV2/core/tradeLogger.js) | 1–574 |
| [core/ExitContractManager.js](/opt/ogzprime/OGZPMLV2/core/ExitContractManager.js) | 1–1111 |
| [core/ProfitExitPlanner.js](/opt/ogzprime/OGZPMLV2/core/ProfitExitPlanner.js) | 1–338 |
| [core/exit/StopLossChecker.js](/opt/ogzprime/OGZPMLV2/core/exit/StopLossChecker.js) | 1–86 |
| [core/exit/MaxHoldChecker.js](/opt/ogzprime/OGZPMLV2/core/exit/MaxHoldChecker.js) | 1–55 |
| [core/TradingLoop.js](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js) | 1–2312 |
| [core/SessionRouter.js](/opt/ogzprime/OGZPMLV2/core/SessionRouter.js) | 1–2032 |
| [core/TtpCutoffEnforcer.js](/opt/ogzprime/OGZPMLV2/core/TtpCutoffEnforcer.js) | 1–989 |
| [core/EnhancedPatternRecognition.js](/opt/ogzprime/OGZPMLV2/core/EnhancedPatternRecognition.js) | 1–785 |
| [core/UnifiedPatternMemory.js](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js) | 1–1210 |
| [core/TRAIDecisionModule.js](/opt/ogzprime/OGZPMLV2/core/TRAIDecisionModule.js) | 1–1195 |
| [core/trai_core.js](/opt/ogzprime/OGZPMLV2/core/trai_core.js) | 1–1132 |
| [trai_brain/trai_core.js](/opt/ogzprime/OGZPMLV2/trai_brain/trai_core.js) | 1–9 |
| [ogz-meta/claudito-logger.js](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js) | 1–935 |
| [ogzprime-ssl-server.js](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js) | 1–2393 |
| [scripts/supervisor-daemon.js](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js) | 1–575 |
| [core/DashboardBroadcaster.js](/opt/ogzprime/OGZPMLV2/core/DashboardBroadcaster.js) | 1–197 |
| [core/exit/BreakEvenManager.js](/opt/ogzprime/OGZPMLV2/core/exit/BreakEvenManager.js) | 1–90 |
| [core/exit/TakeProfitChecker.js](/opt/ogzprime/OGZPMLV2/core/exit/TakeProfitChecker.js) | 1–38 |
| [public/js/panels/trade-log.js](/opt/ogzprime/OGZPMLV2/public/js/panels/trade-log.js) | 1–152 |
| [core/PatternBasedExitModel.js](/opt/ogzprime/OGZPMLV2/core/PatternBasedExitModel.js) | 1–529 |
| [core/PolicyBuilder.js](/opt/ogzprime/OGZPMLV2/core/PolicyBuilder.js) | 1–574 |
| [core/dto/ExitContractOwnership.js](/opt/ogzprime/OGZPMLV2/core/dto/ExitContractOwnership.js) | 1–17 |
| [core/dto/FrozenExitPolicy.js](/opt/ogzprime/OGZPMLV2/core/dto/FrozenExitPolicy.js) | 1–70 |
| [public/js/panels/live-report.js](/opt/ogzprime/OGZPMLV2/public/js/panels/live-report.js) | 1–1219 |
| [public/js/panels/trade-replay.js](/opt/ogzprime/OGZPMLV2/public/js/panels/trade-replay.js) | 1–1006 |
| [public/js/core.js](/opt/ogzprime/OGZPMLV2/public/js/core.js) | 1–361 |
| [core/session-router/TransitionStore.js](/opt/ogzprime/OGZPMLV2/core/session-router/TransitionStore.js) | 1–629 |
| [core/Supervisor.js](/opt/ogzprime/OGZPMLV2/core/Supervisor.js) | 1–1066 |
| [core/CandleProcessor.js](/opt/ogzprime/OGZPMLV2/core/CandleProcessor.js) | 1–1266 |
| [core/DataFileInstrument.js](/opt/ogzprime/OGZPMLV2/core/DataFileInstrument.js) | 1–129 |
| [core/OutputPaths.js](/opt/ogzprime/OGZPMLV2/core/OutputPaths.js) | 1–95 |
| [public/proof/track-record/app.js](/opt/ogzprime/OGZPMLV2/public/proof/track-record/app.js) | 1–554 |
| [utils/discordNotifier.js](/opt/ogzprime/OGZPMLV2/utils/discordNotifier.js) | 1–554 |
| [utils/telegramNotifier.js](/opt/ogzprime/OGZPMLV2/utils/telegramNotifier.js) | 1–254 |
