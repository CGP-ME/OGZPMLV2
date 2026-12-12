# Coverage, limits and operator-register handoff

First independent version, 2026-12-12 UTC. This file describes actual inspection and executed diagnostics. It does not convert source reachability into deployed behavior. The companion `SOURCE-MANIFEST.json` records SHA-256 for every listed file, original unmerged read ranges, and structured configuration fields read. Repeated ranges below are merged only for readability; no omitted lines are counted as read.

## Boundary and baseline

- Original source HEAD: `b5a0e5d936b5da06fe21492626b0f113c06c9fae`; branch `codex/archive-legacy-env`.
- Documentation HEAD subsequently observed: `03c585502445a6541e06b2c666665b052be676aa`. Parent owns this documentation delivery.
- Ten inherited tracked modified paths remain listed in `receipts/baseline-check.json`; the index was empty. Nine original whole-file hashes match the dispatch baseline. `CHANGELOG.md` differs after parent documentation work; the precise observed hash is recorded. This lane did not write that file.
- Inspected production/helper/test source did not drift during the recorded comparison. Working bytes, including inherited modifications, are authoritative; committed base alone is insufficient.
- Only the assigned report/map/coverage/manifest, synthetic fixtures and receipts were written. Required launcher outputs were disposable. No shared register, production file, runtime/config/state, git history/index, real bank/journal or credential was changed by this lane.

## Actual source read coverage

The table includes 50 files: 47 production/config/helper/test sources and three new dispatch documents. It is not a claim to have read every line of large modules. Fully read governing alignment/startup documents were verified by the parent before release and are recorded in the alignment conversation; this is the task-source coverage record, not a replacement alignment packet. No source read truncation remains unrecovered.

| Source | Total lines | Actually read complete ranges or structured fields | Unique lines read |
|---|---:|---|---:|
| `core/ExitContractManager.js` | 1110 | 1–1110 | 1110 |
| `core/TradingLoop.js` | 2317 | 980–1384; 1480–1655; 1984–2120 | 718 |
| `core/ProfitExitPlanner.js` | 338 | 1–338 | 338 |
| `core/PolicyBuilder.js` | 574 | 1–574 | 574 |
| `core/dto/ExitContractOwnership.js` | 17 | 1–17 | 17 |
| `core/dto/FrozenExitPolicy.js` | 70 | 1–70 | 70 |
| `core/OrderExecutor.js` | 5890 | 1–300; 476–590; 990–1065; 1360–1607; 1995–2052; 2090–2163; 2362–2420; 2726–2896; 3053–3210; 3470–4055; 4138–4160; 4414–4437; 4640–5890 | 3143 |
| `core/StateManager.js` | 5198 | 84–255; 578–737; 985–1029; 1113–1596; 1919–2035; 2570–2615; 3110–3998; 4131–4148; 4308–4365; 4840–4878 | 2028 |
| `core/exit/TakeProfitChecker.js` | 38 | 1–38 | 38 |
| `core/exit/MaxHoldChecker.js` | 55 | 1–55 | 55 |
| `scripts/test-isolated.py` | 114 | 1–114 | 114 |
| `core/SessionRouter.js` | 2032 | 1–2032 | 2032 |
| `core/exit/StopLossChecker.js` | 86 | 1–86 | 86 |
| `config/settings.json` | 4185 | Structured fields only: exitContracts, strategies, fees, execution, strategyBehavior, root keys; optional webhookOrders/pipeline/sessionRouting absent | 0 |
| `foundation/ConfigLoader.js` | 4758 | 1120–1143; 2288–2365; 2520–2620; 2650–2740; 3990–4070 | 375 |
| `test/helpers/require-isolation.cjs` | 17 | 1–17 | 17 |
| `test/state-manager-apply-fill-ledger.test.js` | 506 | 1–110 | 110 |
| `core/exit/BreakEvenManager.js` | 90 | 1–90 | 90 |
| `core/FeeModel.js` | 174 | 1–174 | 174 |
| `core/OrderRouter.js` | 663 | 1–430 | 430 |
| `core/RiskManager.js` | 145 | 1–145 | 145 |
| `run-empire-v2.js` | 4019 | 1360–1395; 1625–1748; 1973–2118; 2551–2710; 3836–3995 | 626 |
| `core/TRAIDecisionModule.js` | 1159 | 1080–1159 | 80 |
| `core/TradeJournalBridge.js` | 1767 | 544–610; 732–820; 960–1165; 1590–1685 | 458 |
| `core/TradeJournal.js` | 1512 | 100–210; 354–534; 649–1030; 1280–1512 | 907 |
| `brokers/AlpacaAdapter.js` | 1364 | 434–565; 590–670 | 213 |
| `core/StrategyOrchestrator.js` | 2980 | 377–423; 619–721; 1451–2091; 2770–2895 | 917 |
| `core/WebSocketManager.js` | 527 | 34–155; 260–405 | 268 |
| `modules/DonchianBreakout.js` | 188 | 100–185 | 86 |
| `modules/TimeSeriesMomentum.js` | 176 | 94–173 | 80 |
| `modules/RSIStrategy.js` | 195 | 95–120 | 26 |
| `modules/RSI2MeanReversion.js` | 189 | 141–188 | 48 |
| `modules/PropSafeEMAPullback.js` | 363 | 290–362 | 73 |
| `modules/EMATrendRetest.js` | 346 | 284–346 | 63 |
| `modules/OpeningRangeBreakout.js` | 581 | 442–510 | 69 |
| `modules/NoWickImbalance.js` | 530 | 425–491 | 67 |
| `core/BacktestRunner.js` | 864 | 501–552 | 52 |
| `brokers/KrakenIBrokerAdapter.js` | 586 | 1–40; 140–194; 270–316 | 142 |
| `core/trai_core.js` | 1089 | 745–805 | 61 |
| `core/BacktestRecorder.js` | 814 | 1–315 | 315 |
| `kraken_adapter_simple.js` | 1480 | 425–580 | 156 |
| `core/indicators/IndicatorEngine.js` | 1726 | 418–520 | 103 |
| `core/TtpCutoffEnforcer.js` | 993 | 1–993 | 993 |
| `core/PnLTracker.js` | 90 | 1–90 | 90 |
| `core/PerformanceAnalyzer.js` | 1175 | 177–265 | 89 |
| `public/js/panels/open-positions.js` | 1172 | 1084–1135 | 52 |
| `public/js/panels/live-report.js` | 1226 | 793–850; 945–985 | 99 |
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/ASSIGNMENT.md` | 13 | 1–13 | 13 |
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/README.md` | 47 | 1–47 | 47 |
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/BASELINE.json` | 99 | 1–99 | 99 |

Total unique explicitly ranged source/dispatch lines read: **17956** out of **55647** lines across the manifest. This line metric excludes structured JSON-field inspection, caller-search match lines outside the explicit ranges and mandatory alignment reads; it is a coverage disclosure, not a quality score.

## Executed isolated diagnostics

Both commands ran from `/opt/ogzprime/OGZPMLV2`. No raw host Node/Jest import of a trading module was performed. The required launcher provides a disposable working-source snapshot, separate process/filesystem/network namespaces, no operator environment or credentials, and read-only dependencies. The untracked fixture was the only explicitly added fixture input for each invocation. Synthetic key strings were set inside the isolated fixture solely to satisfy ConfigLoader prerequisites; no adapter connection or external service request was made.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/fixtures/lifecycle-diagnostic.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/fixtures/lifecycle-diagnostic.cjs
```

Final status: **exit 0**. Full stdout/stderr: `receipts/lifecycle-diagnostic.log`. Structured emitted observations: `receipts/lifecycle-diagnostic.json`.

This fixture uses real StateManager `openPosition`, exit reservation, durable broker-order persistence, `applyFill`, OrderExecutor `_reconcileBrokerExecution`/completion, PolicyBuilder, ProfitExitPlanner, ExitContractManager and FeeModel. It seeds a fully owned position and a pending TRAI decision directly; it does not replay the market-data/entry-arbitration path. Broker execution reads are supplied cumulative synthetic evidence. Journal/performance/risk/pattern/TRAI/notification/dashboard sinks are mocks here. Real journal behavior is covered separately below. State writes are only to the disposable sandbox.

| Observation case | Actual result | Limit |
|---|---|---|
| `two_exit_position_long` | State completed −40/−4%; main pattern once −40; TRAI once +30/+10%; two journal and performance callbacks | Zero fees; mocked consumer sinks; seeded owned trade/pending TRAI decision. |
| `two_exit_position_short` | Same whole-position versus TRAI discrepancy for short direction | Same boundaries; no broker shorting capability tested. |
| `partial_then_cancel_single_observation` | 9 remaining, no pending intent, tier partial with target 3/filled 1; planner no new tier exit | Optional tier enabled in fixture; terminal status and first fill arrive together. |
| `partial_then_cancel_separate_observations` | 9 remaining, tier idle/target null/filled 1; next planned amount 2.7 | No new order was sent for that next amount; planner result is the evidence. |
| `one_full_exit_order_two_broker_fills` | Completed −40; TRAI only +30 | Does not require tier/partial-profit features. Broker split execution is synthetic. |
| `trailing_persistence_without_later_transaction` | Memory stop 109.34/MFE 10%; disk still stop 98/MFE 0, bytes unchanged | No process crash executed; target/hold off and trail enabled deliberately. |
| `rejected_exit_retains_position_releases_order` | Position quantity 10 remains; pending null; no durable broker order; success false/rejected | Zero-fill terminal rejection, not a partial rejection history. |
| `unknown_exit_retains_reservation` | Position 10; pending intent and durable order retained; success false/pending true | Synthetic evidence timeout, no actual network. |
| `journal_receipt_retry_does_not_repeat_accounting` | Two delivery attempts, one State completed row before/after, no unsettled order | Journal mock returns false then true; only the delivery retry is real. |
| `post_fill_consumer_exception_retry` | State/journal/main pattern committed; performance/risk/TRAI not delivered; order settles on retry | Performance exception explicitly injected after accounting; not claimed as a normal-input failure. |
| `successful_two_fill_tier` | Target 3 fills 1+2; tier complete, 7 remaining, pending null | Optional tier seeded; useful contrary case for F2. |
| `atr_multiple_target` | Accepted frozen ATR-multiple target has null percent target; planner no profit exit | Unsupported selector seeded, not claimed current live configuration or a measured ATR crossing. |
| `optional_sweep_invalidation` | Broken sweep box plus State-shaped long direction does not invalidate | Optional condition seeded; no complete sweep strategy replay. |

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/fixtures/reconciliation-diagnostic.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/fixtures/reconciliation-diagnostic.cjs
```

Final status: **exit 0**. Full stdout/stderr: `receipts/reconciliation-diagnostic.log`. Structured emitted observations: `receipts/reconciliation-diagnostic.json`.

This fixture uses real SessionRouter reconciliation/admission methods on a prototype object with a mocked adapter and transition-store status/events; real RiskManager, OrderRouter and TtpCutoffEnforcer methods; real TradeJournal writes/rebuild in a temporary sandbox directory; and real ECM invalidation. It does not construct the complete runner or activate routing. The mocked account is `fixture-account`, not a real identity. The seeded simulated-paper restore is intentionally supplied the required prior activated scope and no pending exit.

| Observation case | Actual result | Limit |
|---|---|---|
| `live_restart_existing_owned_exposure` | Activation blocked on one broker position despite a supplied local owned trade | Method-level seeded startup context; not an actual restart or verified restored position. |
| `live_restart_pending_order` | Activation blocked on one broker open order | No actual pending broker order used. |
| `flat_live_activation` | Reconciliation success, RiskManager `baseline_only` | Does not show a later account delta or complete startup activation. |
| `same_session_simulated_paper_restore` | Eligible same-session restore, comparison `non_comparable` to live cash | Prerequisite transition state and scope seeded; tests the exception, not persistence of all prerequisites. |
| `cutoff_orphan_cancel_ack_before_final_execution` | Two sell-10 requests across two passes with one cancel acknowledgement; both not flat | Mock deliberately allows cancel ack before final execution; no real venue over-close is asserted. |
| `journal_multileg_fee_allocation_restart_and_dedup` | Net rows +28.4/−72.4, total −44, reopened balance 9956, two closed fills, no open trade, duplicate returns original | Actual journal local rebuild; does not establish broker fee accuracy, State-process restoration or public replay rendering. |
| `regime_invalidation_requires_missing_transport_field` | Trend-only input does not trigger; explicit bull→bear regime fields trigger | Consumer contract contrast; no complete indicator→entry→exit replay. |

The total is **20 observations**, not twenty end-to-end tests. Some observations are emitted for comparison rather than asserted as intended behavior. Successful process exit means the bounded fixture ran and its explicit assertions passed; it does not mean every observed production behavior is correct.

Initial fixture development receipts remain intact:

- `lifecycle-diagnostic-attempt-1.log`: missing synthetic configuration credentials stopped setup. Credentials were added only as synthetic strings inside the sandbox fixture.
- `lifecycle-diagnostic-initial-success.log` and `lifecycle-diagnostic-expanded-success.log`: earlier successful smaller observation sets, retained rather than overwritten as final proof.
- `reconciliation-diagnostic-attempt-1.log`: exact equality expected −44 while floating-point summation returned −44.00000000000001. The fixture assertion was corrected to a tight numerical tolerance; production arithmetic was not changed.

No broader suite or full replay was launched. Parent explicitly requested freezing the already gathered evidence without another diagnostic pass.

## Coverage by lifecycle boundary

| Boundary | Established | Explicitly unverified |
|---|---|---|
| Winning strategy → owned contract | All sixteen registrations and strategy-specific override/hint producers mapped; frozen policy and owning timeframe followed | Full signal algorithms, live enabled selection and calibration; entry arbitration's one-trade-per-asset gate belongs to the adjacent lane. |
| Owned position → exit check | Candle/exit-only monitor caller, warm-up exit path, owning mark/timeframe, check priority and direction mapped | Every market condition for every strategy; real tick/bar freshness; all backtest early-return paths beyond the inspected bridge. |
| Exit → reservation → broker order | Native durable ownership, repeated/pending exit behavior, owned quantity and account/unit checks traced | Real adapter submission failures, venue rounding, short availability, remote duplicate-client-ID behavior. |
| Cumulative fill → position/accounting | Real seeded long/short multi-leg application and terminal/unknown/rejected cases; journal retry; whole-position accumulator | Entry fill rebase/partial-entry policy interface pending bounded peer comparison; exhaustive numeric limits or filesystem power-loss semantics. |
| Accounting → learning/report | Main pattern versus TRAI payloads, risk/performance callbacks and journal aggregate semantics traced | Real learned-bank writes, model learning effects, full TRAI pending-decision persistence, paid inference, all public export writers. |
| Persistence → recovery | Stop-file mismatch isolated; journal reopen/dedup real; native order durable receipt path static | Killing/restarting runner, complete State restore/migration, corrupted disk recovery, fsync or power loss, all startup gates. |
| Broker reconciliation → switching | Full SessionRouter read, source closes, REST checks, bank handoff target checks, OHLC fencing and transition failure state mapped | A complete stock↔crypto rehearsal; actual account identity/current transition files/bank contents; broker execution during transition. |
| Cutoff/feed failures → symbol halt/clear | Full cutoff code and conditional runner wiring; quantity mismatches/refusals; orphan race isolated; feed recovery mark/flat gates traced | Real cutoff execution, real stale feed recovery, clearance in a running account. |
| Shutdown → remaining exposure | Runner stop/exception paths read where they govern owned exposure | PM2/process supervision, broker-native protection outside mapped route, operator recovery procedures and runtime activation. |
| API/report → customer | Journal→bridge→live-report source flow and display-row-only close method inspected | Authenticated browser session, dashboard delivery/rendering, production websocket connection, whole UI inventory. |

The large modules' unexamined ranges remain visible in the coverage table. Searches for alternate callers were bounded to current runner/core/modules/brokers and relevant public JavaScript. No absence claim extends to every standalone historical script in the repository. No real state, environment file, current balance, order, position or learned bank was opened. The raw settings read identifies source defaults only, not the process's effective configuration.

## Independence and historical exposure

Before release, parent verified the full mandatory governing alignment/startup reads, current Mercury guide/rules/ignore, and 56 exported memory archive members. Historical `claudito_context.md`, full `MASTER-ROLLOUT.md`/`recent-changes.md`, bounded current CHANGELOG context and required memory/governing documents contain earlier architecture/failure assertions. Their exposure was disclosed in the alignment checkpoint; none is used as current evidence in this report. Current source and isolated receipts determine these findings.

The explicitly bounded user-authored walk spans were read during alignment; Part B interpretation and linked historical topic reports were not consumed. The new wave README, baseline and own assignment were read. The collection's historical root README, prior audit report contents and peer conclusions were not read before freeze. Parent messages supplied authorization, baseline ownership, scope and fixture review only, with no peer findings.

A broad filename-discovery command while locating IndicatorEngine surfaced names of historical audit directories/files. Those filenames were not opened or used as technical evidence; subsequent searches were narrowed to current source directories. A failed initial lookup for a nonexistent strategies directory and initial Kraken path uncertainty were resolved from actual caller/import paths, not treated as absence proof. Truncated source chunks were recovered before their ranges were counted complete.

Standing correctness/scope memory was checked during alignment against current doctrine. No stored technical diagnosis was relied on as current. No memory file was written. Source identity and isolation requirements were applied even though no production change was authorized. Mercury is unpaid for this task; no Mercury/API request occurred.

## Observability catalog handoff to parent

This lane's scope permits only its own artifacts. The rows below supply the requested catalog maintenance evidence for the parent to merge into the existing shared catalog; that shared file was not edited here. Date: 2026-12-11–12. None has paper-runtime or customer-visible proof.

| Operator question | Producer → consumer and available inspection surface | Established evidence and remaining limit |
|---|---|---|
| Did an exit request fill, or was it only accepted? | OrderExecutor durable order/evidence → State fill/journal receipt; result `orderAccepted`, `pending`, `stateMutationSucceeded`, broker-order record | Source + isolated rejection/unknown/cumulative cases. Webhook acceptance is separately pending; real broker response not tested. |
| How much is still owned and why is another exit blocked? | State remaining quantity/unit/revision/pending intent → executor and planner | Isolated terminal/unknown/tier receipts show different states. UI rendering of pending intent is not established. |
| What was the entire position's net result? | State accumulator/completed trade and journal rows → main pattern/replay; TRAI separate | Long/short −40 result verified with zero fees; real journal −44 after fees. TRAI first-leg discrepancy must be visible rather than advertised as one consistent learning outcome. |
| Is a displayed win rate counting fills or completed positions? | Journal closed-fill stats → bridge account report → live-report trade labels | Source + real journal example: two fills/50%, one completed losing position. Browser interpretation not tested. |
| Is the current stop durable across a restart? | ECM mutable trade changes → later State save | Isolated disk bytes show older stop until save. A stop visible in memory is not proof of persisted protection. |
| Does the bot manage live exposure after restart? | SessionRouter REST admission → runner startup-return/monitor order | Seeded live exposure blocks admission; source monitor not reached. Current running process/state unexamined. |
| Did cutoff actually make the broker flat? | TTP cancel/positions/close/positions → result/quarantine/trace | Fixture retains `brokerFlatVerified:false`; repeated orphan-order race exists despite honest status. Real cutoff unverified. |
| Does broker cash agree with bot net fills? | Broker/account-scoped flat snapshots + RiskManager net reconciliation fields → report-only delta | First observation baseline-only; paper non-comparable. Live later delta and actual fees unverified; lost callback F8 can create a gap. |
| Did a session switch finish or stop in recovery? | Transition broker intents/events, source/target REST, bank-target check and OHLC epoch fence → activation/fail-safe trace | Full source map; seeded admission cases only. No real transition or stored transition files inspected. |
| Can the customer flatten a position from this panel? | Current websocket command map and panel `closePosition` | Stop edit/pause routes exist; inspected close method removes display only. No broker flatten command established or browser test performed. |

## Provisional-values register handoff to parent

Values below are inspected source configuration, not approved/calibrated profitability settings and not a read of the current runtime environment. Configuration ownership is `config/settings.json` strategy exit contracts, `foundation/ConfigLoader.js` normalization/hot-edit exposure, strategy hint producers and the frozen position policy. Existing positions retain frozen policy except explicit operator stop edits. Strategy hints can override raw percentage values; therefore the table must not be used as a final per-position stop/target report.

| Strategy source contract | Stop % | Target % | Trail distance % | Activation % | Max hold minutes | Important owner/override |
|---|---:|---:|---:|---:|---:|---|
| EMASMACrossover | −0.5 | 1 | 0.8 | 1 | 300 | EMA reversal also selects exit. |
| LiquiditySweep | −2 | 2.5 | 0.5 | 0.7 | 180 | Signal structure levels may override. |
| BreakRetest | −2 | 2.5 | 0.6 | 0.8 | 240 | Signal structure levels may override. |
| RSI | −0.8 | 1 | 0.6 | 0.8 | 240 | Owned RSI period/long threshold. |
| MADynamicSR | −0.8 | 1 | 0.5 | 0.7 | 180 | Current registration uses own contract. |
| CandlePattern | −0.8 | 1 | 0.5 | 0.7 | 150 | Pattern-negated optional implementation absent. |
| MarketRegime | −0.8 | 1 | 0.6 | 0.8 | 360 | Configured regime invalidation has missing data transport. |
| OGZTPO | −2 | 2.5 | 0.6 | 0.8 | 240 | Signal levels may override. |
| OpeningRangeBreakout | −2 | 2.5 | 0.6 | 0.8 | 180 | Entry-relative FVG hint owns actual geometry. |
| SmartMoneySweep | −0.3 | 1.5 | 0.5 | 0.5 | 900 | Signal levels may override. |
| DonchianBreakout | ATR ×2.5 | Off | Channel 10 bars | Strategy mode | Off | Immutable structural/channel modes; frozen entry channel and ATR period. |
| PropSafeEMAPullback | −1.1 | 3.3 | 1.1 | 1.65 | 240 | Signal ATR ×1.5 and reward/risk 3 geometry can replace percentages. |
| EMATrendRetest | −1 | 3 | 1 | 1.5 | 240 | Signal ATR ×1.5 and reward/risk 3 geometry can replace percentages. |
| RSI2MeanReversion | −1 | 1.5 | 0.6 | 0.8 | 240 | RSI2 exit plus currently unwired regime condition. |
| TimeSeriesMomentum | ATR ×2 | Off | ATR ×2 | Strategy mode | Off | Owned return lookback and ATR period; immutable target/hold off. |
| NoWickImbalance | −1.5 | 1.5 | Null | Null | 240 | Swing/ATR-buffer and reward/risk producer supplies actual levels. |
| Default | −2 | 2.5 | 0.6 | 0.8 | 240 | Fallback contract is still frozen on an owned position. |

Additional exact source controls read:

- Every inspected strategy/default `partialExit.enabled=false`; `triggerR=1`, `fraction=0.5`; remainder selector is `atr` except Donchian and NoWick `terrain`. These affect partial sizing/selection only when enabled; the remainder selector lacks a mapped post-fill trail-switch consumer. Hot-edit exposure includes enable/trigger/fraction, not every mode selector.
- Every inspected `profitManagement.tieredExit.enabled=false`, `beScaleOut.enabled=false`, managed `breakEvenStop.enabled=false`; trail is enabled. Volatility adjustment is false. Tier diagnostics explicitly override these selections; no observed behavior establishes a calibrated partial-profit allocation.
- `strategyBehavior.atrContracts.enabled=false`, `stopMultiplier=2`, `trailMultiplier=2`, `trailingActivationR=1`; `trendRegimeGate.enabled=false`. Global ATR override can alter a winner's geometry if enabled; raw values are not evidence of active override.
- Fee model is percent, maker/taker rates 0, minimum/per-share charges 0, slippage 0.0005 and round-trip rate 0; safety buffer 0. These are configured assumptions. Known broker fee evidence is not currently the native State fee authority. Actual settlement matching/calibration is outstanding.
- Raw execution settings identify Alpaca/stocks, TSLA/NVDA/COIN/MARA/RIOT and 15m with live data source. This is source context only; profiles/environment/runtime selection was not inspected and cannot be inferred from it.

Customer surfaces established by source are settings/stop-edit routes and report/position fields, not a verified UI for every selector. ATR-multiple TP and remainder-trail selection should not be advertised as executed customer capabilities based on accepted metadata alone. All numerical effectiveness, drawdown, latency, market-regime performance, broker fee accuracy and suitable user defaults remain uncalibrated in this lane.

## Freeze and delivery boundary

`receipts/FREEZE.json` records SHA-256 for this file, the first report/map, source manifest, both fixtures, structured outputs, logs and baseline receipt. It also records the no-source-drift verification and original/current HEAD. The freeze does not include its own hash recursively; that hash is provided in the parent handoff.

No peer comparison, repair, git staging/commit/push, model review or runtime activation is part of this first version. Parent owns the requested bounded fill-to-owned-position interface comparison, shared-register maintenance and delivery. Any new conclusion after comparison must be recorded separately without silently replacing this independent evidence.
