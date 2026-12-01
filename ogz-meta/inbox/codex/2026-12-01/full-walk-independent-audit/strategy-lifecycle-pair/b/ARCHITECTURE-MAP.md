# Independent strategy lifecycle map — investigator B

This map was constructed from the current source before reading peer findings, earlier reports or architectural narratives. Repository paths below are relative to `/opt/ogzprime/OGZPMLV2`. Exact file hashes and actual read ranges are in `SOURCE-READ-RECEIPT.md` and `SOURCE-IDENTITY.json`; these identify the dirty working source, not merely HEAD. This is a source map with bounded method observations, not live-runtime acceptance.

## 1. Inventory and ownership

`core/StrategyOrchestrator.js:1543-2212` registers sixteen built-ins. The isolated canonical `paper` configuration enabled fifteen and disabled `MarketRegime`. All constructors exist independently of that enable flag (`816-919`). Each registration produces a candidate for the same arbitration and execution path; an enabled strategy is not proof of a naturally reachable signal.

| Registered strategy | Entry producer | Local state and important identity |
| --- | --- | --- |
| EMASMACrossover | `modules/EMASMACrossoverSignal.js`; wrapper `StrategyOrchestrator.js:1553-1617` | MA/crossover history, confirmation and entry-event state; scoped strategy instances |
| MADynamicSR | `modules/MADynamicSR.js`; wrapper `1623-1681` | Pullback/MA reaction state and taken flags |
| LiquiditySweep | `modules/LiquiditySweepDetector.js`; wrapper `1686-1740` | Daily candles/ATR, session box, sweep/reversal and consumed signal |
| BreakRetest | `modules/BreakAndRetest.js`; wrapper `1745-1787` | Levels, active break, retest/battle candles and completed setup |
| RSI | Inline evaluator `1791-1836` | Calculated RSI5 and configured SMA200/MTF filters; no separate entry module |
| CandlePattern | Inline evaluator `1839-1860`, upstream `CandlePatternDetector`/`EnhancedPatternRecognition` | Current raw and learned pattern candidates |
| MarketRegime | Inline evaluator `1863-1910`, upstream `core/RegimeDetector.js` | Disabled; consumes a regime vocabulary incompatible with current trend labels |
| OGZTPO | `core/OgzTpoIntegration.js` and `src/indicators/ogzTwoPoleOscillator.js`; wrapper `1915-1965` | Own received candle history, two-pole/lag state and signal timing |
| OpeningRangeBreakout | `modules/OpeningRangeBreakout.js` and `FairValueGapDetector.js`; wrapper `1970-2016` | NY session OR, breakout, FVG and DONE state |
| SmartMoneySweep | `modules/SmartMoneySweep.js`; wrapper `2022-2073` | Profile/IVB/CVD and consumed sweep identities |
| NoWickImbalance | `modules/NoWickImbalance.js`; wrapper `2076-2098` | Pending imbalance levels and twin fanout; explicit session-transition reset |
| DonchianBreakout | `modules/DonchianBreakout.js`; wrapper `2100-2119` | Prior channel from supplied history; frozen entry-channel exit fields |
| PropSafeEMAPullback | `modules/PropSafeEMAPullback.js`; wrapper `2121-2141` | EMA pullback/cross information from supplied history |
| EMATrendRetest | `modules/EMATrendRetest.js`; wrapper `2143-2163` | Candidate retests across configured EMA periods |
| RSI2MeanReversion | `modules/RSI2MeanReversion.js`; wrapper `2165-2183` | RSI2/trend inputs from supplied history |
| TimeSeriesMomentum | `modules/TimeSeriesMomentum.js`; wrapper `2185-2203` | Trailing return/trend inputs; frozen lookback in exit contract |

Scoped stateful instances use symbol and timeframe (`StrategyOrchestrator.js:936-956`), not an account/profile/session identity. The runner explicitly resets NoWick on the session transition (`run-empire-v2.js:1053`); the inspected transition does not establish equivalent resets for the other stateful producers. Whether a particular account transition reuses a pending setup needs a synthetic transition proof. It is not claimed as an observed live leak.

The runner/candle processor also owns separate EMA/MASR/liquidity mirrors (`core/CandleProcessor.js:544-573`). Feeding those mirrors during history hydration does not hydrate the orchestrator-owned strategy instances. This distinction matters for producers that only ingest the newest candle on each evaluation.

## 2. S1 — inputs, snapshots and evaluation

```mermaid
flowchart TD
  A[Closed native candle and symbol/frame identity] --> B[CandleStore / CandleProcessor]
  B --> C[Immutable TradingLoop decision snapshot]
  B --> M[MTF adapters and separate indicator mirrors]
  C --> D[Sixteen registered candidate producers]
  D --> E[Per-strategy gates and confidence adjustments]
  E --> F[Ranking and winning candidate]
  F --> G[Exit contract and shared sizing multiplier]
  G --> H[OrderExecutor reservation and entry plan]
  H --> I[Immediate paper/backtest fill or broker order lifecycle]
  I --> J[StateManager position plus frozen policy]
  J --> K[ExitContractManager / ProfitExitPlanner]
  K --> L[OrderExecutor exit and fill application]
  L --> N[Book / decision ledger / journal / learning]
  E --> O[Candidate and rejection dashboard messages]
  N --> P[Journal bridge and dashboard close/snapshot messages]
```

The actual runner closed-candle handoff is `run-empire-v2.js:943-1037`. `TradingLoop.js:977-1355` captures history, indicators, volume-profile and MTF context before queued per-symbol decisions. Native `1m`, `5m`, `15m`, `1h`, `4h` frames can drive strategy decisions; other retained MTF frames are observations rather than separate demonstrated entry lanes. No local aggregation implementation was substituted for the native feed.

The ordinary candle-history cap is 250 (`config/internals.json:1215`, `CandleStore.js:67`). MTF adapters can retain different capacities; that does not enlarge the history argument given to SmartMoneySweep. REST history hydration (`run-empire-v2.js:1834-1972`) feeds candle processing but does not replay every historical candle through each strategy evaluator. A long supplied history can therefore satisfy a stateless SMA calculation while a stateful strategy remains cold.

Freshness/duplicate protection is distributed: runner decision-candle identity, per-symbol queued work, MTF snapshot identity, and some strategy-local checks. A bar count increment in a local strategy is not proof of a unique completed candle. No natural feed interruption, duplicate broker event or cross-session replay was exercised here.

## 3. S2 — confidence, gates and selection

`StrategyOrchestrator.js:2241-3053` owns candidate selection. Contract minimum confidence is checked before later adjustments (`2353`); strategy-specific MTF, regime, volume profile, generic MTF and volatility handling can subsequently affect eligibility or rank. Public confidence is bounded to 0–1 while ranking can retain an uncapped adjusted score. This is rule-based scoring; no probability calibration or profitability claim was established.

Missing ATR can skip the ATR-based volatility gate (`2537`); this is not proof that every missing-ATR strategy can enter because many producers reject missing ATR themselves. Candidate-specific and shared MTF contributions differ; a single displayed confidence does not expose every rejected prerequisite.

The winner is chosen before final same-direction confluence sizing (`2823-2884`). Equal rank retains input order (`2833`); no potential-upside comparison appears in the selected path. The return object (`3006-3053`) preserves strategy name, confidence, attribution, contract and all-results evidence, but drops winner `orderTypeHint` and `limitPrice` from the executable decision. This loss is demonstrated for ORB.

## 4. S3 — sizing, reservation and entry execution

`TradingLoop.js:1493-1705` checks exits, one-asset occupancy and entry eligibility; it creates decision evidence and calls the shared executor (`1795-1913`). A contrary-direction signal does not itself authorize an unmanaged position flip.

`OrderExecutor.js:3023-3375` owns final entry reservation and sizing. A same-asset reservation is set before the first awaited execution work. The active-position check (`3190`) blocks another position on that asset across strategies/directions/frames; active and pending exposure/count constraints are separate. StateManager reserves capital for unsettled broker orders (`StateManager.js:810-829`). The earlier per-strategy concurrency helper is not the final permission to bypass the asset guard.

The canonical configuration has base position fraction 0.01, configured maximum 0.05, total exposure 0.25 and maximum position count 3. Confidence and confluence multiply the requested size. Final capacity also includes an absolute 7.5%-of-equity cap, a 5%-of-available-capital cap, remaining aggregate exposure and instrument/notional constraints (`OrderExecutor.js:3241-3375`). Those are different bases; the existence of a 7.5% constant does not establish a reachable 7.5% boosted allocation.

The entry plan (`2578-2695`) freezes management policy, fee/config evidence and scope. Paper/backtest execution fills immediately at the chosen market mark with configured slippage (`3806` onward). It does not model a resting ORB limit order. In the broker route, `_submitBrokerExecution` saves client-order identity and intent before sending (`39-111`), but explicitly requests `type: 'market'` at line 84.

Broker acknowledgment is distinct from fill: original order identity is reconciled, cumulative quantities/notional become incremental fills, and pending exposure is retained. Cancellation intent is saved before canceling; the order is read again afterward (`112-287`). Ambiguous absence is not automatically accepted as a flat position (`1427-1573`). These are useful source safeguards; no real broker call, account receipt, rejected order or crash recovery was tested.

An alternate enabled live-webhook route handles entry acceptance differently from confirmed fills (`3569-3805`). It is conditional, not evidence of the active paper launch. Its remote execution contract remains a separate verification gap.

## 5. S4 — position and frozen management policy

`OrderExecutor.js:4051-4495` creates long/short position records with the originating strategy, exit contract, entry indicators, scope and frozen policy. `StateManager.js:1175-1525` validates quantity/scope and debits entry fees; `3444-3912` validates and applies fills with revision, intent and duplicate-fill controls. Broker partial entry fills adjust the existing owned position instead of creating a position for every fill.

`PolicyBuilder.js:1-574` and `ExitContractManager.js:1-1111` are the common management-policy boundary. Producer hints and structural levels can override strategy defaults. Not every strategy uses percent exits: Donchian supplies channel-oriented management with TP/time disabled; TSM supplies ATR/return management; structural producers supply different price geometry. The per-strategy matrix lists these distinctions.

Exit evaluation order is hard stop, time limit, strategy invalidation, channel exit, managed stop, then profit planning (`ExitContractManager.js:367-421`). `ProfitExitPlanner.js:327` checks TP before partial/other profit actions. Current partial-exit, break-even scale-out, break-even-stop and tiered-exit switches are disabled. Their presence in source is not evidence of current staged profit taking.

Frozen trailing coefficients and high/low-water ratcheting are consumed in `ExitContractManager.js:665-858`. A null percent activation can leave a trail inactive; this matters to NoWick. Donchian channel trailing is a separate path. Some inputs still come from live configuration, including round-number increments, and FeeModel has a live-configuration lookup; the freeze is not proof that all future input values are entry-fixed.

An operator can update a scoped stop through the persisted revision path (`StateManager.js:3054-3443`). That does not remove the other contract exit conditions. Emergency/external fault flattening, actual operator control delivery and broker-side protective orders were not exercised.

## 6. S5 — exits, cleanup, recovery and accounting

Exit execution and incremental fill application are in `OrderExecutor.js:4496-5839`. StateManager applies each leg and removes the active position only when the remaining quantity is exhausted. The book accumulates per-fill net realized results. The final decision-ledger headline and closed-trade row, however, are built from the last fill variables (`StateManager.js:3746-3789`), not a whole-trade aggregate. Both legs remain present in the ledger's exits array. The saved synthetic result demonstrates this distinction.

`TradeJournal.js:847-1013` validates the execution identity/quantity/notional, proportionally allocates entry fees to exit legs and retains remaining entry quantity until full close. `TradeJournalBridge.js:1009-1153` separately aggregates the journal legs and only emits the completed-trade notification when fully closed. This is contrary evidence against claiming every output is wrong.

State persistence uses atomic writes (`StateManager.js:4222` onward). Source recovery reads serialized positions, restores lifecycle data and quarantines invalid identity/quantity records (`4296-4655`). No real state file was opened. Persisting a frozen policy object is not the same as demonstrating its immutable behavior after every recovery route. Complete unexpected-crash flattening and startup reconciliation remain external runtime acceptance work, not a result of this source investigation.

## 7. S6 — decision evidence, learning and display

Decision evidence is built before execution (`TradingLoop.js:1795` onward) and appended at close by `DecisionLedgerLogger.js`. Its filesystem-error catch (`125-131`) logs without propagating a failure, so an enclosing catch cannot prove durable ledger completion.

Pattern learning follows `_recordClosedTradePatternOutcome` (`OrderExecutor.js:2077` onward), called after both partial and final exits (`5037`, `5667`). It passes per-fill percent return to the pattern writer. `UnifiedPatternMemory.js:319-381` increments outcomes per call; the boundary test captured two outcomes for one trade. `1122-1158` maps learned confidence to buy/sell/hold thresholds; the relationship between learned win rate and entry direction needs a defined directional contract. No real learned bank was read.

TRAI is an observer in the inspected canonical loop (`TradingLoop.js:1459`, `2157`); the normal execute call supplies no correlated decision (`1913`). Executor outcome linkage requires an explicit correlation rather than the context's last observer result. This does not establish a complete observer-decision-to-outcome training path. Provider/model behavior and the five-bank architecture were not re-audited.

The loop emits `signal_analysis` and `bot_thinking` with enabled-strategy results, rank/confidence/winner and rejection/attribution fields (`2190-2312`). `golden_setup_state` is a generic RSI/EMA/confluence/confidence/regime checklist, not every strategy's setup definition. Current dashboard consumers include `public/js/panels/confidence-heatbar.js:280-358` and `live-report.js:960-1017`; the latter consumes journal snapshots/completed close events. A source-connected panel is not a verified browser display or persisted journal receipt.

## 8. Retained alternate and orphaned paths

`registerStrategy` exists (`StrategyOrchestrator.js:3084`); no production registration caller was found in the searched active JS source. A future plugin can alter inventory, so this is a current caller census, not a universal impossibility claim.

`pine-transpiler/modules/SmartMoneySweep-v4.js` contains a generated strategy and singleton `PineRuntime`; `tools/strategy-parity.js:108-153` invokes it alongside native SMS. `PineStrategyBridge.js` owns a separate simulated-position model. No active bot registration or OrderExecutor handoff was found. The five corpus files with actual strategy declarations were read separately; nineteen other corpus specimens were declaration-classified as indicators/studies. This is not a compiler/runtime conformance audit.

`core/PositionSizer.js` has no demonstrated active caller. DynamicPositionSizer is explicitly disabled in the runner; PID adaptation methods and the alternate `MarketRegimeDetector` class have no active strategy caller found. Their presence cannot be used to claim live adaptive sizing or different active regime vocabulary.

`BacktestRunner.js:305-485` feeds historical candles into production handling and has an end-window forced close through the executor. That forced close is a distinct event from a natural strategy exit. No replay was run and no backtester repair was made.

## Unexamined boundaries

All sixteen registered entry producers, their common arbitration/entry/exit consumers, and retained generated/corpus strategy declarations have explicit coverage in `STRATEGY-MATRIX.md`. Detailed broker-adapter internals, every SessionRouter transition/recovery route, all performance-analysis consumers, complete Pine semantics/compiler correctness, real account state, actual learned-bank content, public browser rendering, broker execution and naturally generated end-to-end trades were not proved. Partial file reads are listed rather than called complete. These limitations prevent any claim that the full walk or live strategy lifecycle has passed.
