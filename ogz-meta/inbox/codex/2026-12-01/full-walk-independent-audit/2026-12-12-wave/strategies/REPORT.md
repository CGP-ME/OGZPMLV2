# Independent strategy and decision research — initial packet

Date: 2026-12-12. Researcher: Astra A, gpt-6-astra/max. Scope: every registered strategy, its inputs/state/scoring/settings/exit policy, and the selected intent through execution-plan and trade ownership. This is research, not a fix, calibration, replay or deployment.

The strategy system has sixteen native registrations and a substantial shared decision/receipt pipeline. It preserves a winner's named exit contract, explicitly separates ranking score from bounded public confidence, checks native candle scope/cutoff, and carries entry configuration into a frozen exit policy. The most consequential verified gaps are BreakRetest's event accounting, lost limit-order intent, and configured exit conditions whose indicator inputs are absent. Several session strategies also interpret their session windows from incomplete or unsuitable candle coverage.

All strategy implementations and the full orchestrator and exit manager were read. ARCHITECTURE.md maps the lifecycle; COVERAGE.md enumerates all sixteen strategies, controls, scores and exit families. SOURCE-MANIFEST.json contains actual file hashes, line counts and read intervals, including partial supporting-file coverage. Reading a range is not a claim that the module was executed.

## Authority, independence and source identity

The parent verified completion of the full alignment/cold-start phase before releasing technical work. The direct walk source is ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md, read in full: Part A is Trey's direct wording; Part B is Fable's interpretation. Current rulings override older historical guidance. The relevant requirements are independent strategy entries/exits, native multi-timeframe evidence, one position per ticker, honest contributor receipts, customer selectability, new-decision hot settings and existing-trade policy ownership. This packet does not treat a generic textbook strategy definition as an additional user requirement.

Initial source baseline was 61399b21b0f70b26c462f5d3b5158f81d2b1bc2a on codex/archive-legacy-env, with inherited tracked modifications. The parent then committed only dispatch/documentation as dd34597f3977ec7d073f4d1399bf7b6828af66e7; that is the freshly verified HEAD. Conclusions are pinned to the actual working-tree hashes, not an assertion that all sources equal either commit.

Tracked dirty identities at the final source check were CHANGELOG.md; config/settings.json; core/OrderExecutor.js; core/StateManager.js; foundation/ConfigLoader.js; ogzprime-ssl-server.js; test/mercury-astra-challenger.test.js; test/session-router-fail-safe.test.js; test/trade-replay-capture-contract.test.js; trai_brain/mercury-bridge/react-loop.js. All nine inherited production/test/config/harness file hashes remained unchanged. CHANGELOG is parent-owned; its inherited body was preserved by the parent while adding delivery documentation. No tracked file was changed by this researcher.

No prior or peer research report was opened. Governing alignment and the bounded current changelog contained historical claims, treated only as leads. One source-reference search inadvertently printed matching lines from pine-transpiler/TRANSPILER-STATUS.md, including a former readiness claim and a refusal summary. This limited exposure was immediately disclosed to the parent; neither claim was adopted. The current import/runtime behavior was then checked directly in PineFeatureScanner, PineRuntime and the wrapper. The initial packet is frozen before comparison.

The enormous changelog was not read in full: alignment coverage was lines 1–121 of the then-current 14,635-line file. Missing legacy startup paths and unavailable live Claude memory were documented at the parent-verified alignment checkpoint; current doctrine and bounded available context supplied the applicable rules. The exported memory ZIP was inspected in place, never extracted. No technical conclusion below relies on stale memory.

## Actual diagnostic and its limits

Exactly one authorized diagnostic was executed, after the parent released the shared isolation slot:

~~~text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-12-wave/strategies/fixtures/strategy-state-probe.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/2026-12-12-wave/strategies/fixtures/strategy-state-probe.cjs
~~~

It exited with code 0; the tool reported 0.483 seconds. The launcher announced a disposable source snapshot excluding host runtime, credentials and network. The parent measured the source snapshot at 17,241,065 bytes. BREAK-RETEST-PROBE.json retains the complete output, exact command and exit metadata. The fixture uses synthetic valid OHLC, current settings and only the BreakAndRetest module. Its normal public update first produces a session_high level of 100 and session_low of 99 from thirty synthetic bars; it does not read market history or a learned bank.

The first breakout is both breakBar=2 and retestBar=2; the battle list contains 2 entries but 1 distinct candle. The next distinct candle emits buy with confidence=0.58, battleCandles=3 and defendingWicks=2. A separate valid-candle sequence sets a fixture-local minimumDefendingWicks=999 to isolate the flag alternative: close=102 exceeds priorFlagHigh=101.2, but storedFlagHigh becomes the current high of 102.2 and the result is neutral. This proves the state transitions and comparison, not a production fill, trade loss, win rate or calibrated parameter.

No failed diagnostic attempt occurred. A read-only JSON inspection initially encountered a string comment node while enumerating launch profiles; it was corrected to enumerate only object nodes. A later read used an incorrect IndicatorEngine path and was repeated against the correct core/indicators/IndicatorEngine.js path. These were data-reading commands, not trading-module probes. No second behavioral probe, replay, history acquisition, dependency install or broker/API/Mercury call occurred.

## Findings

Priorities describe expected consequence and repair urgency; they are not live incident counts. “Source confirmed” means a reachable producer/consumer mechanism in this working tree. Only S01/S02 have the additional isolated behavioral evidence above. No finding claims paper-runtime or customer-visible proof.

### S01 — [P1] BreakRetest turns the breakout bar into an immediate retest and counts it twice

**Trigger and evidence.** A valid bullish break has open below the level and close above it. update calls _detectBreak and then _detectRetest on the same candle (modules/BreakAndRetest.js:115-129). The retest test accepts low<=level+zone, which that breakout naturally satisfies; _detectRetest seeds candles:[candle] (:343-350), after which update pushes it again (:128-130). The bearish path is symmetric. Normal session extrema from _updateKeyLevels can supply this trigger; no manually inserted production state is necessary. The isolated receipt reproduces it through that producer.

**Consequence and counterevidence.** minBattleCandles=3 is met after only 2 distinct candles, duplicated wicks increase score/confirmation, and the intended “break then return” chronology is bypassed. Geometry/ATR/NTZ/global gates can still reject the eventual entry; this is not proof every such proposal executes.

**Root-cause proposal and acceptance.** Make phase transitions consume an event once and require an actual later return event for retest. Define whether the retest candle counts as the first battle bar, then insert it once. Accept with both-direction synthetic sequences proving one unique candle per count, no same-event break/retest, exact 3/15 boundary behavior, and unchanged legitimate later retests. Fix the producers instead of adding an invariant throw.

### S02 — [P2] BreakRetest's flag-break alternative cannot be true for valid OHLC

**Trigger and evidence.** update appends the current candle before _readBattleZone. That method first expands flagHigh/flagLow over every stored candle (:393-397), then requires close>flagHigh (:409) or close<flagLow (:471). For valid OHLC the current close cannot exceed the just-included current high or fall below its low. S01's duplication is not required for this impossibility.

**Consequence and counterevidence.** The advertised alternative confirmation is unreachable; only the defending/rejection-wick alternative can satisfy this part of entry. The diagnostic's 999-wick control isolates it, while the earlier case proves the strategy can still fire through the wick path. Therefore the conclusion is not merely “no signal appeared.”

**Root-cause proposal and acceptance.** Compare the candidate close against a range from preceding battle candles, then advance the range after the decision. Specify whether wick evidence includes the confirmation candle. Accept with valid long/short closes beyond the prior boundary, wick counts below their threshold, a normal strong/engulfing confirmation, and negative controls that remain inside the prior flag.

### S03 — [P1] Strategy entry price/type instructions are discarded before execution

**Trigger and evidence.** An eligible ORB FVG emits orderType/limitPrice and an exitContractHint based on that desired entry. The wrapper retains those values (core/StrategyOrchestrator.js:1873-1881), but the selected output (:2865-2912), TradingLoop handoff (core/TradingLoop.js:1871-1913) and entry plan (core/OrderExecutor.js:2672-2722) omit the order intent. Direct broker submission specifies type:'market' (:97); webhook construction likewise chooses market (:933); simulation fills immediately (:3838-3863). LiquiditySweep also emits next_candle_open or limit_order at modules/LiquiditySweepDetector.js:482-489, but its wrapper carries only signalData/levels.

**Consequence and counterevidence.** ORB can enter before retracement to its FVG limit, at a different risk distance, with percentages calculated around an unfilled desired price. LiquiditySweep's next-open/limit semantics are also not honored. Downstream risk gates and order failure handling still exist; no broker event was exercised. Ordinary strategies intending market orders are unaffected by the missing limit instruction.

**Root-cause proposal and acceptance.** Define one explicit entry-intent contract covering order kind, price basis, validity/cancellation and strategy ownership. Carry it through winner, entry plan, router and simulator, then anchor the exit policy to the actual accepted/fill semantics. Do not silently rename the strategy a market entry. Accept with an untouched limit that remains pending, touch/cancel/expiry outcomes, both directions, exact order requests and journal/exit geometry consistency. Any new pending-order lifecycle requires separate authorized implementation and isolated verification.

### S04 — [P1] The configured EMA reversal exit never receives EMA9

**Trigger and evidence.** A new EMASMACrossover trade has invalidationConditions=['ema_cross_reversal'] (config/settings.json:1793). That consumer requires entry and current ema9/ema20, and breaks without triggering if any are null (core/ExitContractManager.js:484-506). The configured indicator engine computes periods 20/50/200 only (config/settings.json:30-34; core/indicators/IndicatorEngine.js:559-582) and exports ema9 as null (:430). OrderExecutor saves those indicators on the trade (:4151,4427). The strategy's own EMA9 calculations remain in signalData; they are not substituted into the exit indicators.

**Consequence and counterevidence.** A reversal of the EMA pair can fail to trigger the strategy's selected invalidation exit, leaving stop/target/trail/time controls to act later. Those other exits are still present. A manually changed indicator configuration including 9 can make this specific field available, but does not prove the intended period/seed/freeze contract is consistent.

**Root-cause proposal and acceptance.** Give the reversal exit an explicit producer for its entry and current EMA periods, using a consistent definition and frozen period ownership. Do not assume adding a dashboard EMA fixes the strategy contract. Accept with long and short entry-to-reversal sequences through the actual snapshot→trade→exit path, including subsequent hot indicator-period changes that must not silently remove the existing trade's required inputs.

### S05 — [P2] Regime invalidation reads a field the decision/exit producers do not populate

**Trigger and evidence.** RSI2MeanReversion currently selects regime_change, and MarketRegime also declares it (config/settings.json:2290,2877). The exit checks trade.entryIndicators.regime versus indicators.regime (core/ExitContractManager.js:509-515). The canonical DTO/snapshot has no regime field (core/dto/IndicatorSnapshotDTO.js:11-52; IndicatorEngine.js:426-459). TradingLoop derives regime separately (:2080-2098), while _gatherData only adds volatility/trend to indicators (:1988-1991). The executor stores regimeAtEntry separately (:4175,4451); the consumer does not read that field. The trade-frame exit snapshot path likewise does not create indicators.regime (:1083-1130).

**Consequence and counterevidence.** An active RSI2 trade cannot exit from this configured condition when the market regime changes. Its RSI/stop/TP/trail/time exits remain. MarketRegime is disabled and additionally affected by S08.

**Root-cause proposal and acceptance.** Transport a typed entry regime and a current regime computed on the trade's defined timeframe to the invalidation consumer, preserving definition/config identity. Accept with the normal entry producer and both unchanged/changed regime cases, demonstrating that a setting update does not retroactively reinterpret the stored entry regime without an explicit policy.

### S06 — [P2] LiquiditySweep builds its own daily history and cannot warm from the retained native history

**Trigger and evidence.** After module construction/restart, the wrapper feeds only the latest decision candle (StrategyOrchestrator.js:1598-1616). The detector combines these bars into local UTC-day OHLC (:278-301) and requires atrPeriod+1 completed days, currently 15, to produce daily ATR (:497-507). Missing daily ATR marks the session done (:329-332). The orchestrator history-request interface declares only SmartMoneySweep (:907-915); CandleProcessor's historical hydration does not populate this scoped detector's daily array.

**Consequence and counterevidence.** A fully hydrated native 1d buffer does not make this strategy ready. Early sessions after restart are skipped, and later “daily” levels depend on the observation/session stream seen since startup. This also conflicts with the current native-candle ownership rule. The missing-ATR gate correctly prevents fabricated-ATR trades; it is not itself the defect. Long uninterrupted observation can eventually make the local accumulator ready.

**Root-cause proposal and acceptance.** Give the strategy an explicit broker-native daily/history requirement and a cutoff/scope-checked input; remove the redundant daily candle producer. Accept with a fresh module plus sufficient native completed 1d history, then absent/partial/wrong-account/future history cases yielding precise unavailable receipts. Preserve the configured 14-day ATR definition and document session boundaries; do not acquire broad history as part of this research.

### S07 — [P2, session policy gap] LiquiditySweep's fixed UTC clock differs from an exchange-open clock

**Trigger and evidence.** The current controls are sessionOpenHour=14/sessionOpenMinute=30. The detector compares exact getUTCHours/getUTCMinutes (:219-243) and has no IANA-zone/session-calendar interpretation. This corresponds to 09:30 Eastern in standard time and 10:30 during daylight time. In contrast, ORB and the RTH strategies use America/New_York. NYSE's official core-session definition is 09:30–16:00 Eastern. [NYSE trading information](https://www.nyse.com/trade/trading-information).

**Consequence and counterevidence.** If LiquiditySweep is meant to trade the U.S. opening manipulation window, its current fixed clock selects a later window for part of the year, and exact-match/coarse or missing opening bars can prevent startup altogether. A deliberately fixed 14:30 UTC strategy is a valid custom choice; the code does implement that choice. This packet therefore does not silently redefine the strategy's intended session.

**Root-cause proposal and acceptance.** Resolve the intended clock contract explicitly. If exchange-open behavior is selected, use configured zone/calendar boundaries and honest opening coverage. If fixed UTC is intentional, expose that distinction accurately. Accept with winter/summer dates, missing opening bars and all selected native frames. Calendar changes and trade-value calibration remain separate.

### S08 — [P2] Enabling MarketRegime cannot produce its directional vote

**Trigger and evidence.** A customer enables pipeline.enableMarketRegime through the existing control (ConfigLoader.js:3142-3162). The actual RegimeDetector emits trending_up or trending_down (:217,228), but the inline strategy only recognizes names containing bull/uptrend/accumulation or bear/downtrend/distribution (StrategyOrchestrator.js:1748-1752). Neither actual directional name matches. Ranging/volatile also intentionally produce no vote.

**Consequence and counterevidence.** The enabled strategy returns null for every ordinary regime name. Current canonical profiles disable it, so this is a selectable-path defect rather than proof it blocked the stopped process. The shared regime boosts do consume the detector separately and are not disabled by this string mismatch.

**Root-cause proposal and acceptance.** Share a canonical regime enum/mapping between producer and consumers. Accept by feeding real detector outputs through the registered strategy for trending_up/down, range, volatility and unknown, with valid confidence/trend inputs; show enable/disable receipts.

### S09 — [P2] ORB can finalize a nominal fifteen-minute range without fifteen-minute coverage

**Trigger and evidence.** The first observed candle whose start time falls inside 09:30–09:45 initializes the range; no requirement says it starts at 09:30. Every candle with a start label inside the window contributes its entire high/low (OpeningRangeBreakout.js:239-244,289-327). A later out-of-window start finalizes it, without inspecting candle end or missing intervals. Thus starting at 09:40 can produce a five-minute partial range; a native candle beginning 09:30 but ending after 09:45 can supply price action outside the declared window. A coarse frame with no start inside the window can remain waiting all session.

**Consequence and counterevidence.** Breakout/FVG conditions depend on a range whose coverage may not match the configured strategy. This is not an information leak from a future unclosed candle: the system's closed-bar fence still operates. The defect is assigning the closed candle's full interval to a smaller named opening window. Fully covered 1m/5m/15m sessions are the working case.

**Root-cause proposal and acceptance.** Define the opening-range input interval using timestamp and end-time plus coverage, and obtain an allowed broker-native reference frame that can represent it; otherwise report unavailable with reason. Preserve customer selection rather than silently dropping frames. Accept late-start, gap, coarse-overlap, exact-boundary and ordinary complete-window cases before any breakout can be eligible.

### S10 — [P2] SmartMoneySweep's thirty-minute IVB starts at first observed cash bar and overcounts coarse frames

**Trigger and evidence.** On the first in-cash candle for a new date, _updateIVB initializes count=1, leaves unlocked, and returns (:525-534). Only a subsequent candle increments and checks round(ivbMinutes/tfMinutes) (:537-546). With ivbMinutes=30 and a 30m-or-larger frame, the needed count is 1 or 0 but at least two bars enter the range. The history-ready guard runs before this state update (:186-190), so late readiness starts an IVB from a later cash bar rather than the actual session open.

**Consequence and counterevidence.** The IVB levels/direction can represent sixty minutes or more, or a midday range, while contributing to the seven-condition score as an initial 30-minute feature. Smaller frames observed continuously from the open can match the configured count. Native profile-history readiness is a correct control but does not prove IVB-window readiness.

**Root-cause proposal and acceptance.** Derive the range from explicit session-open boundaries and interval coverage, with an appropriate native reference frame or honest unavailable outcome. Accept one complete 30m window, ordinary 1m/5m sequences, 1h/4h incompatibility, late readiness, gaps and next-session reset. Do not fix it merely by changing one counter while retaining ambiguous coverage.

### S11 — [P2, conditional control path] Zero ATR bypasses an enabled positive minimum

**Trigger and evidence.** The gate runs only when filterATRpct>0 (core/StrategyOrchestrator.js:2410); zero instead gets passed:null/reason atr_zero (:2447-2456) and remains eligible. The control accepts atrPeriod=1 (foundation/ConfigLoader.js:2924-2938). The actual Wilder update then reduces to current true range (core/indicators/IndicatorEngine.js:615-644), so a flat current bar at the previous close produces zero shared ATR while older history can still support an EMA alignment candidate. The current positive atrMinPercent is 0.4. EMA's alignment path votes from its MA history and returns neutral confidence multipliers when ATR is unusable; it does not reject the candidate (modules/EMASMACrossoverSignal.js:253-312,472-480).

**Consequence and counterevidence.** The configured volatility minimum is not applied to its smallest valid measurement, so an otherwise eligible candidate can proceed in that condition. This is a conditional settings path, not a reproduced trade under the default ATR14 configuration. Wilder ATR14 normally decays toward zero after prior movement; that is a reason not to claim ordinary historical flat bars automatically reproduce this path. Missing ATR has additional downstream guards and is not equivalent to this zero case.

**Root-cause proposal and acceptance.** Treat finite zero as a measurement to compare against the configured floor; keep unavailable-data policy separate. Accept zero and small-positive ATR under both zero and positive floors through a valid strategy candidate and final entry contract, including the default indicator producer. No diagnostic for this finding was executed.

### S12 — [P2] Shared VolumeProfile turns zero or absent volume into artificial volume

**Trigger and evidence.** core/VolumeProfile.js:240 uses v(cd)||1. CandleHelper returns zero when volume is missing (core/CandleHelper.js:52-57), and the indicator DTO permits zero volume (core/dto/IndicatorSnapshotDTO.js:42-44). The resulting invented unit is distributed over bins and produces POC/value-area state (core/VolumeProfile.js:248-301,341-364), which the orchestrator can use to adjust candidate rank (core/StrategyOrchestrator.js:2582-2638).

**Consequence and counterevidence.** Zero-volume input can produce apparently observed acceptance levels and affect candidate selection. Nonzero volume is also a documented OHLC-bin heuristic, not transaction-level volume-at-price; using that approximation is a separate design choice. Positive-volume normal inputs do not exercise the substitution, and no real feed incident was inspected.

**Root-cause proposal and acceptance.** Preserve observed zero, distinguish unavailable volume, and publish profile availability/coverage instead of assigning synthetic volume. Decide explicitly whether a separately named price-density feature is desired; do not silently reinterpret it as traded volume. Accept all-zero, mixed-zero and missing-volume candles with valid prices, proving no fabricated volume reaches rank adjustments.

### S13 — [P2, customer-control gap] OGZTPO exposes vote controls without a live vote consumer

**Trigger and evidence.** ConfigLoader exposes voteWeight, confluenceBonusStrength and per-mode voteMultiplier with vote-evaluation effects (:3635,3642,3649). They are consumed by OgzTpoIntegration.getVotes (:439-478). The current orchestrator consumes update's signal and strength instead (:1783-1833). Scoped source search of core/modules/run-empire-v2 found no getVotes caller.

**Consequence and counterevidence.** Saving these controls does not change the current entry scoring path, although the settings panel can confirm persistence. Their declared effect is specifically a vote path, so this is an ineffective customer surface/alternate-path gap, not evidence that live strengthConfidenceMultiplier is broken. That multiplier does affect the strategy.

**Root-cause proposal and acceptance.** Establish whether these controls belong to a supported alternate surface or should have a named role in current scoring. Preserve user selectability with honest effect/availability labeling; do not invent new score multipliers as a research fix. Accept a control-to-consumer test demonstrating the promised effect or an explicit inactive-path indication, while unrelated signal/exit controls remain effective.

## Working controls and counterevidence

* Closed-bar identity and revision fences exist in the actual runner path; native MTF scope/end-time filtering prevents simply selecting future/current-forming higher-frame bars.
* Stateful disabled strategies continue observing under ordinary valid entry configuration, avoiding a blanket assumption that toggling off destroys observation history.
* Native profile history has explicit required/available/qualified counts for SmartMoneySweep. The source does not replace insufficient native data with a convenient fixed buffer.
* Contract confidence and geometry failures retain rejected candidates; missing strategy inputs and exceptions have unavailable records. These are meaningful controls despite incomplete no-signal explanations.
* Uncapped selection score is preserved; public confidence is bounded separately. Reported selection basis and pending potential-upside comparison are explicit.
* Entry plans preserve ticker, direction, scope, quantity unit, notional, selected strategy, exit contract and policy hash/configuration. The inherited OrderExecutor contains pre-await reservations and capacity checks; its bytes were preserved.
* Existing trades own stored contracts/profit-management settings. Current settings are not silently used to fill missing legacy managed-stop policy.
* ATR-to-percent conversion before contract volatility adjustment is present. That suspected unit issue was disproved by reading the exact producer.
* MADynamicSR's slope is deliberately hard-coded as a required directional condition in its profile construction; its trendGate JSON declaration is not an exposed toggle. The research does not propose removing it merely because an old flag exists.
* Global directionFilter=both is distinct from selectable per-strategy long-only configurations. It does not authorize inventing short rules for intrinsically long-only RSI.

## Unresolved policy and observation gaps

**Tie resolution.** After equal uncapped score and confirmed higher frames, candidate order still selects the winner and pendingTieBreaker says potential_upside (StrategyOrchestrator.js:2675-2706). Part A asks for upside as the remaining comparison. No agreed, calibrated cross-strategy estimator was found; inventing one would exceed research scope. Preserve the explicit unresolved receipt, define the estimator/units and verify a stable tie fixture before implementation.

**Signal consumption versus actual trade.** ORB and LiquiditySweep are consumed before shared floors/competition; SmartMoneySweep marks its sweep consumed before returning a candidate; NoWick and BreakRetest also advance/reset on local signal production. A competing winner or downstream rejection can therefore end a setup without a trade. This is source-confirmed behavior, but whether a one-shot setup should retry is strategy policy, not an automatic universal bug. A producer→selected→accepted→filled lifecycle should be chosen per strategy and tested without causing duplicate orders.

**State scope.** Most retained strategy modules use symbol/frame keys and survive account/session changes; NoWick has a dedicated reset. The stopped SessionRouter-disabled state limits current activation claims. Cross-account/session carryover needs an explicit epoch policy and controlled rehearsal before claiming isolation across those transitions.

**No-signal explanations.** A null result loses strategy-specific reasons before persisted autopsy/display. Filtered candidates are richer, while the battleground fills absent strategies with zero. A customer cannot reliably distinguish “disabled,” “warming,” “unavailable,” “no setup” and “filtered” from that chart alone. Existing diagnostics and SmartMoneySweep history receipts provide partial evidence, not a complete explanation across all sixteen registered strategies.

**Unused or alternate declarations.** SmartMoneySweep.maxHoldBars=60 is assigned but never transported; actual max hold is 900 minutes. MADynamicSR.patternPersistBars=15 is assigned but unused, and its 1-2-3 helper is uncalled. OGZTPO.adaptive is normalized but no adaptive behavior consumes it. The generic imported-strategy API exists without a live registration/import customer path. These are documented omissions; no dormant feature was enabled.

**Profile comparability.** Paper/production EMA alignment mode differs from backtest event-only mode, and several backtest profiles have different venue-guard inputs. Sharing a code pipeline is not enough to compare outcomes without recording effective profile identity. This research made no performance comparison.

**Exit data and prices.** New proposals use captured closed-bar inputs; exit-only processing uses the trade timeframe and latest mark/history. That can be an intentional managed-exit choice, but it differs from all exits being close-confirmed signals. Percent contracts made from structural signal levels also move in absolute price when execution differs from the proposal price; S03 is the clearest order-intent case. A separate fill/structural-anchor policy is needed before asserting exact absolute-level preservation.

## External mechanism checks

Only primary technical documentation or original-author research was used for conclusions. No source supplies proof that these strategies are profitable in this bot.

* TradingView's strategy documentation distinguishes market and price-constrained limit orders and explains its default next-tick fill model. This supports treating lost ORB limit intent as a semantic change; it does not require OGZPrime to copy all Pine emulator behavior. [TradingView strategy order semantics](https://www.tradingview.com/pine-script-docs/concepts/strategies/#limit-orders).
* TradingView documents Wilder-style RSI through RMA gains/losses and configurable periods/thresholds. OGZPrime's RSI5/RSI2 choices are custom strategy controls, not bugs merely because 14 is common. [TradingView RSI](https://www.tradingview.com/support/solutions/43000502338-relative-strength-index-rsi/).
* TradingView describes true range and supports multiple smoothing choices, with RMA as its default. The bot's simple ATR helper and separate Wilder helper should be named and compared consistently; choosing SMA is not automatically wrong. ATR percent is ATR/price×100, matching the orchestrator's contract conversion. [TradingView ATR](https://www.tradingview.com/support/solutions/43000501823-average-true-range-atr/), [ATR percent definition](https://www.tradingview.com/support/solutions/43000734653-how-are-adr-and-atr-calculated/).
* TradingView's CVD documentation distinguishes intrabar estimated volume delta and tick-based calculation. SmartMoneySweep signs the whole decision candle's volume by price direction, so it is a coarser custom proxy, not evidence of actual aggressive buying/selling volume. No primary evidence establishes equivalence to that feed. [TradingView CVD](https://www.tradingview.com/support/solutions/43000725058-cumulative-volume-delta/).
* The original TSM authors describe own past 12-month excess returns across 58 futures/forwards. OGZPrime's 100-bar/SMA200/ATR-exit strategy belongs to the family but is not a replication of that horizon/universe. Published findings do not validate its intraday stocks/crypto settings. [Moskowitz, Ooi and Pedersen — Time Series Momentum](https://www.aqr.com/insights/research/journal-article/time-series-momentum).

EMA/MASR/BreakRetest/ORB/SMS/NoWick/PropSafe/EMATrendRetest/CandlePattern/MarketRegime/OGZTPO combine familiar ingredients with project-specific scoring and conditions. No inspected primary source establishes an exact named published specification for those complete combinations. Comments crediting personalities, “institutional” behavior, return records or fixed win probabilities were not treated as proof.

## Parent-owned follow-through

The observability catalog should record the source-proven candidate/filtered/selection/configuration/frozen-exit surfaces and the missing null-result distinctions, with source versus isolated versus runtime/customer proof kept separate. The provisional-values register should use the exact owners/values in COVERAGE.md, preserving neutral entry-confirmation defaults and score-versus-probability separation. Neither shared document was edited by this researcher.

Any remediation should be scoped as its own producer/consumer change with acceptance evidence and the current independent Mercury pre-commit process. No production fix, candidate staging, Mercury call, commit or push was performed here. The parent owns documentation delivery. No PM2 operation occurred; the bot remains stopped and this packet does not authorize activation.
