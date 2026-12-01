# Matrix and component coverage inventory — investigator B

This inventory describes the complete discovered launch/matrix surfaces and participating component boundaries. **Implemented** means a current source route exists. **Exercised** means this investigation ran the named route with synthetic data. **Inactive** means current configuration/callers prevent participation. **Unsupported** means the tool cannot express the requirement or explicitly rejects it. **Unverified** means execution/causal behavior was not established. These words are not interchangeable with pass/fail.

`CONFIG-INVENTORY.json` preserves the complete selected canonical configuration sections, including every matrix/preset value, launch profile, tuning profile, fee profile and participant setting. It was parsed from current settings/internals, not copied from a historical narrative. Raw source hashes are in `SOURCE-MANIFEST.json`. Source paths below are relative to `/opt/ogzprime/OGZPMLV2`.

**Execution surfaces.**

| Surface | Implemented behavior and current participation | Exercised / limitation |
|---|---|---|
| `run-empire-v2.js` + `core/BacktestRunner.js` | Native file replay; one descriptor identity and candle file; actual candle/strategy/decision/execution/state modules. | Five runner executions: 360-row ordinary competition, malformed 3-row input, two 360-row PropSafe solo inputs, one Python-controlled 360-row EMA solo cell. |
| `tools/matrix-sweep.js` | Cartesian stop/tier/confidence phases and phase-specific parameters; all cells force one strategy via soloFilter. Default five named strategies; `--all-strategies` adds ten exploratory. One frame comes from the one data file; timeframe is a recorded label, not a multi-frame axis. | NoWick conf CLI rejection executed. Whole grid not run. Paired native control-consumption experiment used the same descriptor stop field, not the JS matrix generator. |
| `tools/parallel-backtest.js` | Named preset lists for baseline/ATR/size/tiers/RSI/solo/geometry/gauntlet; native workers. Can retain ordinary competition when the profile has all strategies and no solo override. | Entire source inspected; orchestration not executed. Full is a concatenation of selected presets, not all dimensions. |
| `tools/backtest-matrix.py` | Explicit confidence × ATR × one supported stop-control unit; optional multiple selected strategies; serial/bounded parallel isolated workers; source drift guard and requested/resolved/frozen-policy receipts. | Actual `run_cell` executed for EMA; native strategy registration and report consumers exercised. Full `execute_matrix` orchestration and drift-failure path not executed. |
| `tools/single-backtest.js` | Explicit data/solo/direction/tuning/fee/output; native process exit propagation. Shared data/backtest directory and `freshStart:false`. | Source only. It is an individual cell launcher, not general competition/matrix acceptance. |
| `tools/grid-search-confidence.js` | Six global confidence values from internals: .05,.10,.15,.20,.25,.30; native runner; console/report summary extraction. | Source only. Contract floors can dominate the changed global floor. Not a complete entry-policy matrix. |
| `tools/weekend-campaign-gauntlet.js` | Current defaults current-eval and trey-spec profiles, seven stocks TSLA/SPY/QQQ/NVDA/RIOT/MARA/COIN, all fifteen named strategies, phase conf, fee ttp_real. Smoke native workers; source parity prerequisite; matrix tasks and integrity consumers. | Source only. Defaults imply 2×7×15 = 210 strategy/profile/symbol tasks before per-task grid expansion. No provider/data/journal access or actual campaign performed. |
| `tools/strategy-lab.js` | Reads integrity-approved reports, computes best/median/positive configuration metrics and follow-up classifications. Explicit unseen-data requirement remains. | Source only. In-sample repeated cells are not an independent held-out performance result. |
| `backtest/backtest-api.js` | Standalone API executable with cached candles and its own long-only strategy/account loop; can listen on a port. | Whole source inspected; not started; no current deployment claim. Separate logic does not satisfy native-code requirement. |
| `backtest/OptimizedBacktestEngine.js` | Own loop and feature-combination sweep, distinct from production strategy/orchestration/state. Basic 5×3×3×3×3×3 = 1215 grid, optional extra feature dimensions; CLI slices first 500. | Source only. Some nominal extras do not affect signal calculation. Not a valid substitute for native matrix. |
| `public/command-center.html` | File-based trade/matrix CSV import and charts, not native execution submission. | Exact native CSV export/parser boundary exercised; ISO date import fails. Browser rendering unverified. |

**JS Cartesian matrix (`tools/matrix-sweep.js:279-310,334-379,444-521`).** Current declared values below are configuration evidence, not newly proposed sweep values. Stop values are displayed positive percentage-point magnitudes; worker overrides negate them. Tier targets are fractional price moves; confidence is 0..1.

| Phase | Exact axes | Declared cells per admitted strategy |
|---|---|---:|
| full | Stops [.5,.75,1,1.25,1.5,1.75,2,2.25,2.5,3,3.5,4,5]; tiers tight(.005,.01,.015), default(.007,.01,.015), wide(.01,.015,.02), ultra-wide(.015,.02,.03); confidence [.3,.4,.5,.55,.6,.65,.7,.75]. | 13×4×8 = 416 |
| quick | Stops [.5,.8,1.5]; first three full tier presets; confidence [.4,.55,.7]. | 3×3×3 = 27 |
| exits | Stops [.3,.5,.8,1,1.5,2,2.5,3]; all increasing triples from [.005,.0075,.01,.0125,.015,.0175,.02,.0225,.025,.0275]; confidence [.6]. | 8×120 = 960 |
| conf, ordinary strategy | Locked stop, existing tiers; confidence [.25,.30,.35,.40,.45,.50,.55,.60,.65,.70,.75,.80]; MTF minReadyTimeframes [2,3]. | 12×2 = 24 |
| conf, PropSafeEMAPullback | Ordinary conf axes × pullbackLookbackBars [3,5,8]. | 72 |
| conf, NoWickImbalance | Ordinary conf axes × entryMode [tap,rejection] × targetRR [1,1.5,2]. | 144 intended; generator rejects targetRR prefix before workers |
| conf, SmartMoneySweep | Ordinary conf axes × minConditionsGate [0,1,2,3] × confidenceMode [tiered,continuous]. | 192 |
| conf, OpeningRangeBreakout | Ordinary conf axes × orDurationMinutes [5,15,30] × orMinWidthAtr [0,.5,1]. | 216 |

Default set is RSI, EMASMACrossover, MADynamicSR, LiquiditySweep, SmartMoneySweep. Added exploratory set is OGZTPO, OpeningRangeBreakout, CandlePattern, NoWickImbalance, BreakRetest, DonchianBreakout, PropSafeEMAPullback, EMATrendRetest, RSI2MeanReversion, TimeSeriesMomentum. MarketRegime is not in either JS matrix strategy list and is disabled in current launch profiles.

Exit phases skip current `useStructuralExits:true`: LiquiditySweep, SmartMoneySweep, BreakRetest, OpeningRangeBreakout, NoWickImbalance, DonchianBreakout. Thus default exit phases admit 3 strategies (1248 full / 81 quick / 2880 exits declared cells); all-strategies exit phases admit 9 (3744 / 243 / 8640). These are generator/configuration counts, not completed or behaviorally distinct cells. Conf default declares 288 cells; all-strategies declares 888 combinations in the configuration, but current NoWick prefix rejection prevents treating that as an executable complete run. These counts assume current lists, one dataset/timeframe and no additional selection changes.

Every JS matrix cell sets `strategies.soloFilter:[strategy]`; all-strategies means a collection of isolated strategies, not their normal competition. A confidence change alters global `minTradeConfidence` but not every contract's earlier floor. MTF readiness changes do not supply missing data streams. Generic stopLossPercent is superseded for several strategy owners. Tier sweeps enable the selected strategy's tiers and change only first three base targets; tier fractions, final target, market/volatility/confidence scaling, contract TP precedence and stock share rounding can change effective exits. Full ultra-wide tier3 .03 can exceed current-eval final .025; source does not validate the complete four-target ordering in PolicyBuilder. No executed tier sweep establishes intended behavior for such combinations. This is a conditional matrix-design risk, with the smallest correction being explicit full-policy constraints and effective target receipts, not invented replacement values.

**Parallel preset inventory (`tools/parallel-backtest.js`, canonical `tooling.parallelBacktest`).**

| Preset | Exact implemented changes / cell count | Coverage status |
|---|---|---|
| real | 9: baseline; ATR off/.15/.25; maximum size .03/.05/.07; tiers (.01,.015,.02) or (.015,.025,.04). | Implemented, source only. Competition depends on chosen profile/solo option. |
| atr | 8: off; enabled minimum ATR percent .10,.15,.20,.25,.30,.35,.40. | Implemented; threshold source may be contract override before global. No causal pair executed here. |
| sizing | 6: `positionSizing.maxPositionSize` .02,.03,.04,.05,.07,.10. | Changes a cap, not the base risk or a fixed allocation. Other caps/rounding can dominate. Values are current research configuration, not approval to exceed operator policy. |
| tiers | 5 first-three-target triples: (.005,.008,.012),(.007,.01,.015),(.01,.015,.02),(.015,.02,.03),(.02,.03,.05). Enables all 16 strategy tier configurations. | Implemented; effective targets and fractional stock closure unverified. Final target is inherited. |
| strategySweep | 15 isolated strategy names listed above. | Implemented. MarketRegime absent. No all-strategy competition equivalence from this preset. |
| rsi | buyBelow [25,30,35,40] × exitAbove [45,50,55,60], spread ≥10; 15 pairs. | Implemented; source only. RSI indicator units are 0..100. |
| exitGeometry, Donchian | 4: current; atrStopMult 1.2/1.6/2. | Actual owner path, unexercised. |
| exitGeometry, TimeSeriesMomentum | 4: current; minReturn .004/.006/.01. | Entry-return threshold, despite preset name; does not sweep stop geometry. |
| exitGeometry, RSI2 | 3: current; percent SL/TP/trail/activation/maxHold = (-.6,1,.4,.6,120) or (-.8,1.4,.5,.7,180). | Actual owner paths; unexercised preset. |
| exitGeometry, PropSafe and EMA retest | 3 each: current; ATRmult/RR/trailActivationR/trailDistanceR/maxHold = (.8,2,1,.7,120) or (1,2.6,1.2,.8,180). | Actual geometry owner paths; generic-percent no-op pair executed separately for PropSafe. |
| gauntlet | 15 strategies × ATR [0,.1,.15,.2,.25,.3,.35,.4] = 120; zero means filter off. | Implemented isolated strategies; not executed. |
| full | Concatenates real9 + atr8 + sizing6 + tiers5 = 28. | Not Cartesian, contains repeated setting cases and omits RSI/solo/geometry/gauntlet presets. |

**Python matrix (`tools/backtest-matrix.py:26-34,56-124,125-241,297-430,531-710`).** Plan explicitly provides baseProfile, one broker/asset/symbol/frame identity, selected strategy list, fee profile, confidence values, ATR percentage minima and stop values/paths/unit. It has no hardcoded search values; the actual Cartesian product is the submitted lists. It can select multiple enabled strategies for ordinary competition if every selected stop owner is supported with the same declared unit. It requires exactly one symbol and native declared frame; supported string vocabulary includes 5sec plus 1m/5m/15m/30m/1h/4h/1d. Accepting a frame string does not prove provider-native 5sec support; this audit exercised only 15m stocks.

Supported stop ownership: percent for EMASMACrossover, MADynamicSR, CandlePattern, MarketRegime, RSI and RSI2MeanReversion; ATR multiple for DonchianBreakout, PropSafeEMAPullback, EMATrendRetest and TimeSeriesMomentum; ATR buffer for BreakRetest and NoWickImbalance; percent buffer for OpeningRangeBreakout. LiquiditySweep, SmartMoneySweep and OGZTPO have no supported stop axis. Percent axis rejects structural/ATR replacement/global ATR contract mode; stop-field timeframe overrides are rejected instead of pretending the sweep controls them. Each selected strategy gets global and contract/timeframe confidence/ATR floors. Base profile mode is changed to backtest, session static, confirmLive false; enable toggles remain inherited and native registration is checked.

Only one EMA cell was executed: confidence .5, ATR .4, percent stop -.8, ttp_real. Actual resolved receipt and all eight frozen policies contained those values; native closes used stop_loss. The tool's own consumer status was `partially_verified`, with no mismatches and `compatible_trigger_unverified` stop checks because an alternate volatility-adjusted stop remained possible. We did not relabel that as complete consumption verification. The three-axis tool does not include tier grids, sizing, all strategy entry controls, MTF inputs, all current stop owners or the complete normal strategy set. It is a useful bounded experiment, not the whole requested matrix.

**Profile and fee dimensions.**

| Canonical selection | Important resolved changes | Status |
|---|---|---|
| paper / production | Both currently mode paper, EMA eventsOnly false/confirm0/warmup10, ordinary enabled strategy competition, MTF enabled, scheduled session. Production enables TTP venue guards/reconciliation; paper does not. | Source compared. Neither runtime was inspected. |
| backtest-all | Static stock session, EMA eventsOnly true/confirm1/warmup200, all currently enabled strategies except MarketRegime; ordinary competition, TTP off. | Exercised directly without a tuning profile in v1/v2. |
| backtest-masr / backtest-rsi | Only designated strategy enabled and selected. | Implemented; not executed here. |
| current-eval tuning | backtest-all; dynamic sizing, base .01/max .05/absolute .15; ATR .15; tiers .007/.01/.015/.025, fractions .3/.3/.2; slippage .0005. | JS default tuning, 119 explicit overrides; native direct tests did not silently assume this profile. |
| ttp-5k-max tuning | Starting $5000, maxPosition .10/absolute1, stock-share min2, maxNotional5000, consistency/risk coefficients, ATR .4, per-share-minimum fees, same tier targets. | 129 overrides; name does not override operator sizing law or enable all live venue guards. Unexecuted. |
| trey-spec tuning | Starting5000/max .10/absolute1; stock constraints; minCandlesEMA200; trend gate enabled min .25; global ATR contracts stop/trail2 and activation1R; BE scaleout enabled .25; tiers disabled; ATR .4; per-share fees. | 72 overrides; materially changes policy and supersedes generic percent stop controls. Unexecuted. Historical name is not acceptance evidence. |
| legacy-wide tuning | backtest-all, current-eval size settings; tiers .02/.04/.06/.10, fractions .3/.3/.2, slippage .0005. | 117 overrides; unexecuted. |
| ttp_real fee | Stocks only; max(.005 × shares, .75) per filled order, slippage .0005; percent fees0. | Executed PropSafe pair, EMA cell and synthetic partial consumer. Whole closes verified, partial overcharge observed. |
| zero fee | Stocks only; percent/commission0, **slippage still .0005**. | Ordinary competition and malformed input runs. Not frictionless. |
| crypto fee | Current named fee profiles both restrict asset class to stocks. | Python plan may name crypto, but current named fee selection does not furnish an applicable crypto profile. Unsupported with present profiles; no fabricated fee assumptions. |

**Strategy component inventory.** All current registration and selection adapters were inspected in `core/StrategyOrchestrator.js:1530-2440`; entry behavior and geometry producer excerpts are pinned separately where followed. “No observed close” does not mean strategy failed or was disabled; this synthetic signal stream was not designed to satisfy every strategy.

| Strategy | Producer / exit owner | Current matrix status | Observed native closes |
|---|---|---|---:|
| RSI | Orchestrator RSI adapter; configured percent contract | JS baseline/full/conf; Python percent; RSI-specific parallel entry/exit levels | 0 |
| EMASMACrossover | Per-frame EMA crossover; percent contract, profile events/warmup/confirmation | JS/Python/parallel; profile difference requires explicit parity receipt | 6 competition + 8 Python solo; one additional terminal |
| MADynamicSR | Per-frame MA support/resistance; percent contract | JS/Python/parallel | 2 competition |
| LiquiditySweep | Sweep adapter with structural signal geometry | JS conf only; Python stop unsupported; parallel solo/gauntlet | 0 |
| SmartMoneySweep | Native sweep/VP/IVB classification; structural signal exits | JS conf minConditions/confidenceMode; Python stop unsupported | 2 competition |
| OGZTPO | Native TPO signal and levels | JS full/conf admitted by current flag, but signal levels may replace generic stop; Python stop unsupported | 0 |
| OpeningRangeBreakout | Session/FVG module; stop buffer percent + RR; limit hint | JS conf OR duration/width; Python buffer owner; F12 intent gap | 0 |
| CandlePattern | Enhanced pattern checker / learned confidence; configured percent exits | JS/Python; learned-bank rule unresolved | 0 |
| NoWickImbalance | Scoped level/entry mode; structural stop + ATR buffer/RR | JS conf currently rejected; Python ATR buffer | 0 |
| BreakRetest | `modules/BreakAndRetest.js`; structural level + ATR buffer | JS conf; Python ATR buffer | 0 |
| DonchianBreakout | Prior channel breakout, ATR stop hint, channel trail/partial | JS conf only; Python/parallel ATR owner | 0 |
| PropSafeEMAPullback | EMA pullback + ATR/R geometry | JS generic stop ineffective; conf pullback lookback; Python/parallel ATR owner | 2 competition + 3 each paired solo |
| EMATrendRetest | EMA retest/slope + ATR/R geometry | JS generic stop replaced; Python/parallel ATR owner | 1 competition |
| RSI2MeanReversion | RSI2/SMA mean reversion; configured percent + RSI invalidation | JS/Python/parallel geometry | 5 competition |
| TimeSeriesMomentum | Return/SMA trend; ATR stop/trail, TP/maxHold off according to contract | JS generic stop replaced; Python ATR; parallel minReturn | 0 |
| MarketRegime | Regime adapter with percent contract | Current pipeline disabled; absent JS strategy list; Python owner exists but registration rejects disabled selection | Inactive, 0 |

**Requested → resolved → consuming behavior → recorded evidence.**

| Setting/component | Actual consumer | Recorded evidence and verification boundary |
|---|---|---|
| Global confidence 0..1 | `TradingLoop.js:1405,1597`; `OrderExecutor.js:3262`; contract floors first at `StrategyOrchestrator.js:2353-2380` | Attribution separates contract gate, base confidence, ranking and public confidence. Python cell freezes selected floors; JS low-global plateaus are possible. |
| ATR minimum percent | Orchestrator computes ATR/price×100 and uses contract override or global threshold | Winner attribution includes actual ATR, threshold and source. Python selected-floor overlay observed; broader threshold-response pair unverified. |
| Regime/VP/MTF ranking | `StrategyOrchestrator.js:2530-2840,1195-1279` | Separate ranking-score contributors and MTF snapshot. Regime/VP route participates; external VP insufficiency warning present; MTF unavailable in single-frame runs. |
| Agreeing strategies / sizing | Orchestrator counts agreeing qualified candidates → configured multipliers → `OrderExecutor.js:2578-2698,3287-3321` | Trade quantities/economics and signalBreakdown recorded. Base size/cap clipping, min2 stock-share refusals observed. Aggregate account concurrency unverified. |
| Strategy entry controls | Entry module config providers / per-frame cached modules | Native module path exists; only signals described in strategy table closed. No blanket claim that every knob changes behavior. |
| Strategy-owned exit geometry | Signal hint → ECM merges strategy/frame and volatility → PolicyBuilder freezes → actual checkers | PropSafe no-op pair; EMA frozen -.8 observed. Every geometry combination and invalidation case remains unverified. |
| TP/BE/partial/tier/trail | Frozen profit policy → ProfitExitPlanner/ECM → intent/order/state | Stop, TP and trailing closes observed; no replay partial closes; synthetic partial fee boundary verified. Tier targets are fractional price moves; contract SL/TP are percentage points. |
| Historical clock | Bar open t and end etime; replay uses normalized t, MTF fence etime; ordinary exit context historical time | Historical ordinary entry/exit times correct for supplied bar labels. No generic global wall-clock virtualization; terminal ledger wrong and metadata policy builtAt/run IDs remain wall time. No intra-bar event-order model. |
| One trade per asset | TradingLoop activeTrades + OrderExecutor pendingEntries reservation before await + StateManager admission | One-symbol intervals including terminal were nonoverlapping. No cross-frame/cross-asset concurrency proof; source guards should be retained. |
| Fees and accounting | FeeModel / StateManager / Recorder | Whole-close fees correct in tested ttp case; terminal divergence and partial-entry-minimum duplication documented. Drawdown is based on realized Recorder balance, not full marked account equity. |
| Pattern learning | Features enableLearning true; Enhanced/Unified memory; TRAI pattern pack | Backtest reads are not disabled by saveInBacktest false. Empty sandbox bank only; no real banks used. Isolated harvest tested; output schema/integrity defects observed. |
| PID | Settings enabled, standalone exported module | No runtime caller identified by scoped production searches; inactive wiring, not verified dynamic adaptation. |
| ML / TRAI | Enhanced learned-pattern methods; configured passive TRAI async observer | No standalone trained inference owner identified on inspected runtime path. TRAI external provider unavailable; errors preserved, no fabricated responses or execution authority inferred. |
| Dataset provenance | Filename identity; optional campaign data parity source/feed/session/timestamp metadata and same-window comparison | Native ingestion weaker than Python; actual source checks forbidden here. Data parity compares close/time coverage and volume summary; it is not full OHLC execution parity or mandatory journal-fill proof. |
| Submission/display/harvest | CLI workers → report/CSV → campaign/lab/command-center/harvester | Exact CSV failure and pack-consumer failure executed. Campaign source inspected but not run; no published result verified. |

No complete matrix acceptance is claimed. A future complete acceptance must inventory every requested dimension, prove the effective owner and record both changed and dominated settings; use ordinary competition as well as isolated strategies; replay supplied native frames/assets with one declared clock; reconcile all lifecycle and terminal economics; preserve no-bank-consumption and five-category harvest separation; and name unavailable external components. Values absent from current configuration remain operator questions.
