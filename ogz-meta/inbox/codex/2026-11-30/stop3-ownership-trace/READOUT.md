# Stop 3 producer and reconciliation ownership trace

Trey authorized this investigation on November 30, 2026. Production code, configuration, running processes, saved trades and learned banks were not edited. This packet adds an isolated diagnostic and evidence; it does not implement or approve a repair. Stop 3 remains open.

The ordinary strategy-to-trade handoff preserves ownership in the inspected source, the isolated save/reload exercise and four recent natural paper completions. The material gaps are in completed-result production, learning attribution, and reconciliation of uncertain exits. These are specific reachable paths, not a claim that every strategy or historical trade is broken.

## Evidence and source identity

- Branch: `codex/archive-legacy-env`; inspected HEAD: `44a5252c91cda0d60ad56f3541a73ab214f74513`. The checkout contains 20 inherited tracked modifications. They remain outside this delivery.
- [Source manifest](source-manifest.json) pins 19 relevant working files, including inherited edits. All 23 source hashes from the [previous confidence assessment](../../2026-11-29/stop3-confidence-map/READOUT.md) still match. This extends that assessment without relabeling its entire analysis as newly executed.
- [Isolated observations](observations.json), [final complete output](diagnostic-accepted-intent.log) and [fixture](fixtures/observe-ownership.cjs) exercise actual production methods with synthetic facts. The only simulated external service is the broker boundary for the pending-exit case.
- [Paper observations](paper-observations.json) were captured at 03:34:35 Pacific / 11:34:35 UTC on November 30. All four PM2 processes were online; `ogz-prime-v2` retained PID 3605671 and `PROFILE=paper`. This is not a new activation, whole-system certification or proof that every inspected working byte is loaded in PM2.
- The paper snapshot was flat with 1,248 closed records, zero state reconciliation records and the existing COIN candle-data entry halt. The last four completed trades have one journal ENTRY and one EXIT each, consistent strategy/timeframe/scope and entry-policy hash. Three are EMA longs and one is a CandlePattern short. The short closed naturally during this investigation; no order was injected.
- The bounded BTC-USD paper journal window from November 28 00:00 UTC through capture contains 23 trade/scope pairs with exits and no multi-exit pair. Thus the multi-exit defects below are isolated reproductions, not observed defects in that recent paper window. These four paper samples record zero fees; they do not validate fee configuration. Private account values and journal directory names are omitted; row and identifier hashes support correlation.

## Verified ownership chain

| Stage | Producer and consumer | What the trace establishes |
| --- | --- | --- |
| Strategy scores | Strategy modules -> `core/StrategyOrchestrator.js:2823-2838` | Qualified candidates are ranked; the selected candidate retains its strategy name. The earlier confidence assessment remains applicable: scores do not yet share an established probability meaning and exact ties still use candidate order. |
| Winner to entry | `core/StrategyOrchestrator.js:2951-2955,3006-3014` -> `core/TradingLoop.js:1907-1917` | The winner supplies direction, timeframe, confidence and strategy-specific exit contract to execution. |
| Entry plan | `core/OrderExecutor.js:2346-2367,2406-2457` | The entry plan retains the winner's strategy and scope and builds a frozen exit policy. No new policy decision was introduced by this audit. |
| Saved position | `core/OrderExecutor.js:3894-3947,4166-4219` -> `core/StateManager.js:1166-1323` | Long/short entry paths pass identity, strategy, exit contract, policy and quantity into the saved trade. State persists the update; the actual isolated open/save/reload preserved strategy and policy hash. |
| Exit selection | `core/TradingLoop.js:1112-1218` -> `core/ExitContractManager.js:353-367` | Exit-only evaluation uses the stored trade, its timeframe and frozen policy. This confirms the ownership plumbing, not correctness of every strategy's exit formula. |
| Targeted execution | `core/OrderExecutor.js:2462-2489,3287-3353` | An explicitly supplied tradeId that matches no open trade is refused before order dispatch. The intended trade receives a persisted exit reservation. Later warn-and-select branches alone are not proof of a reachable wrong-trade dispatch. |
| Confirmed fill | `core/StateManager.js:3360-3768` | `applyFill` applies the reserved trade's fill, revises its remaining quantity and persists accounting/state. The final-result issue is identified separately below. |
| Journal/reporting | `core/OrderExecutor.js:4691-4701` -> `core/TradeJournal.js:895-950` | The exit row inherits the original entry's strategy, decision ledger, scope and exit contract. It records each fill's allocated fees and net result. |
| Completed notification | `core/TradeJournalBridge.js:1087-1118` | On the terminal exit, the bridge sums journal exit fills into a whole-trade net result for replay and notification. The fixture verifies journal arithmetic directly; it does not execute the complete bridge notification path. |
| Learning feedback | `core/OrderExecutor.js:1831-1890,4827,5455` -> `core/UnifiedPatternMemory.js:1033-1060,315-377` | The current feedback producer uses a different result definition and loses lifecycle/directional identity, as demonstrated below. |

The normal ownership chain is worth preserving. Rebuilding the journal or introducing another trade-control module is not justified by these findings.

## 1. A completed trade has conflicting results in existing consumers

**Producer:** `core/StateManager.js:3566-3585` computes the current fill's gross profit and net result. At the terminal fill, `:3654-3693` writes that last fill's result into both `closedTrades` and the decision ledger's terminal `outcome`. Earlier exit legs and the entry fee are not included in those summary fields. The state accumulator separately adds every fill's net result at `:3753-3763`.

**Consumer and consequence:** `core/CandleProcessor.js:1161-1163` and `core/StateManager.js:4900-4902` classify completed wins/losses from `closedTrades.pnl`. A profitable partial-profit trade followed by a smaller losing final leg can therefore be counted as a losing completed trade, even when the accumulated money and journal fills are correct.

**Actual reproduction:** Ten synthetic shares entered at $100. Five exited at $110 and five at $98, with $1 fee per exit and zero entry fee under the fixture profile. Whole-trade net profit and state realized profit were **$38**. The journal's two net rows were **$49 and -$11**, also totaling **$38**. `closedTrades.pnl` was **-$10**, the final leg's gross loss. This is an outcome producer mismatch, not evidence that the example lost $48 from the account.

**Repair boundary:** Make the existing fill/state producer publish an explicitly completed trade result from all confirmed fills and fees, preserving the original trade identity and ownership. Keep individual fill facts distinct. Use that result consistently for completed-trade receipts and consumers. Do not patch the dashboard to infer missing trade history or give the journal authority to govern execution.

## 2. Learning counts exit legs as trades and treats gross gains as wins

**Producer:** The long exit computes a gross price percentage at `core/OrderExecutor.js:4442`; the short exit does so at `:5062`. Both successful paths call `_recordClosedTradePatternOutcome` (`:4827,5455`) without requiring the position to be fully closed. The helper chooses the first entry pattern with usable features (`:1831-1839`), which need not be the selected strategy's pattern, and forwards gross percentage plus strategy/scope (`:1876-1890`). It omits tradeId, fillId, direction, fees, policy hash and completion status.

**Consumer:** `core/UnifiedPatternMemory.js:1033-1060` passes the legacy percentage as both `pnl` and `pnlPercent`. `:315-377` increments wins/losses once per call from the sign of this value. The key is scope plus features (`:925-927`); strategy is retained in outcome records but is not part of the key. Consequently identical features can pool different strategy results within the same account/symbol/timeframe scope.

**Actual reproductions:** After the first partial exit, five shares remained open but learning already recorded one win. After the terminal exit, the same completed trade contributed one win and one loss. A separate ten-share exit at $100.01 generated **$0.10 gross profit but -$0.90 after the supplied $1 fee**; learning classified it as a win.

**Repair boundary:** Feed learning the confirmed completed outcome and original attribution, with one outcome per trade identity. Preserve partial fills as fill records. The meaning of strategy-specific versus shared contextual pattern statistics needs to be explicit; do not silently credit a feature vector with an unrelated strategy's success. This packet does not inspect, rewrite or certify any real learned bank.

## 3. Learned success is being converted into trade direction

**Producer loss:** `core/PatternScope.js:20-48` scopes patterns by mode, broker, account, asset, symbol and timeframe, without direction. The actual recorded outcome fields at `core/UnifiedPatternMemory.js:352-367` omit direction. Strategy is present on the stored outcome, but direction is not.

**Consumer:** After the configured minimum sample count, `getConfidence` returns decayed win rate (`core/UnifiedPatternMemory.js:395-427`). The compatibility method at `:1107-1129` converts high confidence to `buy`, low confidence to `sell`. That is a direction invented from success rate. `core/EnhancedPatternRecognition.js:437-453` returns it to `core/TradingLoop.js:1992-2016`; the enabled CandlePattern candidate can select it at `core/StrategyOrchestrator.js:1839-1858`.

**Actual reproduction:** Ten synthetic successful short outcomes, supplied through the actual OrderExecutor feedback method, produced an exact-match prediction of **buy, confidence 1**. The stored outcome field list confirms direction was lost. These are feedback-method inputs, not ten fully executed synthetic short trades. No bad live order or extent of historical bank contamination is claimed.

**Repair boundary:** Preserve direction at the outcome producer and use appropriately attributed evidence when scoring a candidate. Success probability and trade direction are different facts. Changing only the buy/sell threshold would leave the producer defect intact. Historical records that lack direction cannot be repaired by guessing it from profit sign.

## 4. Accepted exit recovery releases ownership before proving what happened

**Owner and trigger:** OrderExecutor owns persisted exit-intent recovery. Startup calls it after broker connection (`run-empire-v2.js:2085-2090`, `core/OrderExecutor.js:1293-1340`); an already-pending exit also calls it before retry (`:3300-3319`). If the broker's open-order API is available but contains no matching order, `_reconcilePendingExitIntentForReservation` releases the intent immediately (`:1194-1226`). This branch does not obtain final order status, fills or position truth. An accepted order can be absent from open orders because it filled, not only because it was cancelled or rejected.

**Actual reproduction:** A persisted accepted exit carried a brokerOrderId and a ten-share local remainder. The synthetic broker returned an empty open-order list. The actual reconciliation method released the accepted intent after one order-list read and zero position reads. The trade still held ten local shares and a replacement exit reservation succeeded. This proves permission for another attempt; no broker order was sent by the fixture.

**Potential production consequence:** If the original exit filled at the broker but local fill application was interrupted, another exit attempt can target a position that is already flat or smaller. The live dispatch passes ordinary buy/sell to OrderRouter (`core/OrderExecutor.js:3593-3625`, `core/OrderRouter.js:149-206`); the shown request does not specify reduce-only. Whether a venue rejects an excess exit or creates/reverses exposure depends on its execution semantics and was not tested. No historical prop-evaluation incident is attributed to this path by this packet.

The later broker-flat check at `core/OrderExecutor.js:1463-1514` runs after a confirmed execution, not as proof before releasing the earlier accepted reservation. The webhook route separately declares status unavailable (`:929-943`); the empty-open-order reproduction concerns a broker API route and does not establish webhook recovery correctness.

**Repair boundary and priority:** Resolve the specific persisted broker order's terminal status/fills and reconcile actual remaining position to the saved trade before authorizing another exit. Keep original trade, intent and broker-order identity through that resolution. This is the first repair to scope because it can affect order execution. Do not replace missing broker facts with an empty-list assumption, add a retry timer as proof, or clear all symbol halts.

## 5. Broker-flat cleanup and financial-halt recovery have incomplete ownership

**State-to-recording gap:** A recognized webhook "already flat" response calls `StateManager.reconcileBrokerFlat` (`core/OrderExecutor.js:3407-3418`). The state method removes the active trade and writes a reconciliation record (`core/StateManager.js:1760-1822`). It correctly avoids fabricating a fill or P&L, but the replacement record lacks strategy, account/broker/timeframe scope, exit contract and policy hash. The diagnostic confirms these fields are absent and the separate journal entry remains open immediately after the state operation.

The journal's original ENTRY still preserves ownership; the information is not necessarily lost everywhere. `TradeJournalBridge.start` schedules separate startup reconciliation (`core/TradeJournalBridge.js:474,960-1001`) with account-scoped broker/state proof. `TradeJournal.recordOpenTradeReconciliation` retains the original ledger and does not invent a trade outcome (`core/TradeJournal.js:980-1067`). The production caller census found no immediate reconciliation notification connecting the state cleanup to that reporting path. The fixture did not run startup reconciliation.

**Financial-halt gap:** Producers include `broker_order_reconciliation_required` (`core/OrderExecutor.js:137-170`), `exit_rail_broker_desync` (`:1385-1429`), `exit_monitor_reconciliation_required` (`run-empire-v2.js:2686-2700`), `exit_intent_reconciliation_required` (`core/OrderExecutor.js:1150`) and `direction_integrity_exit_refusal` (`:71-118`). They persist through StateManager's existing halt mechanism (`core/StateManager.js:4030-4059,4339-4363`). Current production `resetSymbolHalt` callers are the candle-data recovery path (`run-empire-v2.js:1823`) and TTP quarantine restoration (`core/TtpCutoffEnforcer.js:881`); neither owns completion of those financial reconciliations. The reviewed path therefore has producers for "operator must reconcile" but no supported financial-recovery completion command. This corroborates the earlier report; no new financial halt was observed in the captured paper state.

**Repair boundary:** Execution/reconciliation must own resolution of its original cause, with broker receipts and a result linked to the original trade. Reporting should receive that result and retain ownership without taking authority over trading. Clearing a financial halt should be the result of verified reconciliation for that cause, not a blind reset button or deletion of saved state. Operator-versus-automatic clearance policy remains a separate decision after the evidence-producing path is specified.

## Verification, delivery and remaining work

The diagnostic ran with the required isolation launcher:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-11-30/stop3-ownership-trace/fixtures/observe-ownership.cjs \
  -- node ogz-meta/inbox/codex/2026-11-30/stop3-ownership-trace/fixtures/observe-ownership.cjs
```

The first run ended at an incorrect fixture assertion against the legacy stats API's nonexistent `totalTrades` field; [its output](diagnostic.log) is retained. The fixture was corrected to use `wins + losses` and synthetic stock scope matching the paper profile. The [next run](diagnostic-final.log) completed. The final run added explicit accepted-order metadata and proved that a replacement reservation succeeds; it also completed. These are diagnostic observations of existing defects, not green tests claiming the bot is fixed. No Jest was added or run. No production method was overridden. All state, journal and learned-bank writes by the fixture were confined to disposable helper storage.

Author review checked current producer/consumer references, all final observations, source hashes, natural paper correlations and the boundaries of each claim. There is no independent panel verdict or paid Mercury call for this non-production investigation. No strategy policy, confidence calibration, broker integration, bank migration, journal rebuild or runtime activation was performed. All production repairs still need scoped authority, actual before/after behavior evidence and the applicable independent review before delivery.

Recommended order is the accepted-exit reconciliation producer first, then one truthful completed-outcome producer and its learning consumers. Keep financial recovery and reporting linked to their original ownership rather than adding another module. Confidence/confluence policy can then be decided using trustworthy, correctly attributed outcomes. The five findings are recorded obligations, not an authorization to implement them as a bundle.
