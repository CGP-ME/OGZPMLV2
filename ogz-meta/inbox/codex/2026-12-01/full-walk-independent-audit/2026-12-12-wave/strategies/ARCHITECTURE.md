# Strategy and decision lifecycle — independent source map

Date: 2026-12-12. Researcher: Astra A, gpt-6-astra/max. This map describes the actual working-tree sources recorded in SOURCE-MANIFEST.json. Initial source baseline: 61399b21b0f70b26c462f5d3b5158f81d2b1bc2a plus the inherited modifications. Parent's documentation-only HEAD advance: dd34597f3977ec7d073f4d1399bf7b6828af66e7. Bot activation is separate and remains stopped.

## Decision ownership

~~~mermaid
flowchart TD
  A[Broker-native candle and scope] --> B[CandleProcessor and symbol/frame context]
  B --> C[Closed-candle boundary and duplicate fence]
  C --> D[Capture history, indicators, structure, VP and MTF]
  D --> E[Per-symbol operation queue]
  E --> F[TradingLoop: warmup, patterns, regime and Fibonacci]
  F --> G[16 registered strategy routes]
  G --> H[Contract floor, geometry, strategy MTF and own confirmation]
  H --> I[ATR gate, regime/VP adjustments, optional generic MTF]
  I --> J[Uncapped score then confirmed higher frames]
  J --> K[Winner, rejected candidates and exit contract]
  K --> L[Position/direction/cap gates and entry plan]
  L --> M[Eval quarantine and venue entry gate]
  M --> N[Broker, webhook or simulated execution]
  N --> O[Trade with strategy, scope, entry inputs and frozen exit policy]
  O --> P[Exit evaluation on the trade timeframe]
  P --> N
  K --> Q[Decision ledger, autopsy, trace and dashboard payload]
  L --> Q
  N --> Q
~~~

This graph records producer/consumer connections. It is not runtime evidence that each stage has executed. It also does not imply that every input survives every boundary: REPORT.md identifies the missing order intent and exit-indicator fields.

## Candle admission, retained state and time

The runner configures seven observation frames: 1m, 5m, 15m, 30m, 1h, 4h and 1d. The current entry-frame list is 1m, 5m, 15m, 1h and 4h. Receiving data for 30m/1d therefore does not itself cause a normal entry evaluation on those frames. SymbolTradingContext owns a distinct indicator engine, price history, volume profile and Fibonacci detector per symbol/frame. The stateful strategy map is keyed by normalized symbol and timeframe; its key does not include broker, account or session epoch. NoWick has an explicit transition reset. These are different identity boundaries, not interchangeable proof of broker/session isolation. Sources: run-empire-v2.js:676-691, 971-1011, 1059-1065, 3197-3228; core/SymbolTradingContext.js:71-110; core/StrategyOrchestrator.js:847-867, 2925-2935.

The closed-candle helper excludes broker revisions, excludes older closes, checks symbol plus broker/account/account-source/asset/mode/timeframe identity, and suppresses a close already represented by lastDecisionCandle. For forming-bar feeds it returns the previous candle only after the next interval begins; for completed-bar feeds it returns the incoming completed candle. The runner captures decision inputs at the appropriate side of candle ingestion. This is the producer evidence against an assertion that every WebSocket update necessarily generates another entry. Sources: core/ReplayClosedCandleBoundary.js:12-29; run-empire-v2.js:971-1011.

TradingLoop captures an immutable-in-practice decision view before queueing: working history, indicator snapshot, structure, volume profile, strategy history and MTF. Operations serialize per symbol across frames, while different symbols may progress separately. Exit-only requests have their own pending-request coalescing. Regular exit evaluation uses the existing trade's timeframe, not whichever timeframe just proposed a new entry. Sources: core/TradingLoop.js:980-1079, 1083-1130, 1266-1388.

MTF input is broker-native. captureDecisionSnapshot filters for complete history, matching broker/account/source/asset/mode and candle end at or before the decision end. It does not impose a maximum age on an otherwise eligible frame. It recalculates the snapshot from those retained bars. Ready means at least the configured 30 bars; the 50-period slow SMA may still be unavailable, and own-confirmation receipts distinguish that. Sources: modules/MultiTimeframeAdapter.js:235-309, 333-416.

The data boot/hydration paths populate the symbol/frame indicator and mirror-module histories, but most retained orchestrator modules are advanced from the latest eligible decision candle. Only SmartMoneySweep declares an explicit retained-history requirement through getHistoryRequirements. LiquiditySweep's internally accumulated daily history and OGZTPO's own warmup therefore differ from merely having a large broker-history buffer. Sources: core/CandleProcessor.js:480-650; core/StrategyOrchestrator.js:907-945, 1594-1616, 1783-1816, 1890-1915.

## Registration and candidate lifecycle

All sixteen built-ins are listed in COVERAGE.md. Registration is centralized in core/StrategyOrchestrator.js:1461-2077. Pipeline toggles are refreshed on configuration fingerprint changes. The startup solo filter changes the set constructed initially; it is not the same mechanism as a hot enable toggle. Eight retained modules continue observing while their entries are disabled: EMA/SMA, MADynamicSR, LiquiditySweep, BreakRetest, OGZTPO, ORB, SmartMoneySweep and NoWick. A malformed entry-sizing input can skip even these observations because the entryStrategies list becomes empty. Sources: core/StrategyOrchestrator.js:790-797, 2092-2150, 2194-2212.

The per-candidate sequence is:

1. Strategy-specific prerequisites, state progression and score production. Several wrappers enforce the global strategy floor before applying Fibonacci additions.
2. Explicit confidence validation in 0..1; strategy/timeframe exit-contract confidence floor; rejection receipt if below it.
3. Structural stop/target geometry validation, or the strategy's explicit exit-contract hint.
4. Strategy-specific MTF adjustments and strategy-owned higher-frame confirmation.
5. Shared ATR filter; regime eligibility/score/size adjustment; volume-profile adjustment; optional generic MTF boost.
6. Final eligibility at the global strategy score floor. Sort by uncapped rankingScore, then the strategy's actual confirmed higher-frame count.
7. If those values still tie, stable candidate order selects one and the receipt explicitly says potential_upside is pending. There is no implemented expected-upside estimator.

Sources: core/StrategyOrchestrator.js:2221-2322, 2372-2461, 2478-2668, 2670-2710.

Raw strategy confidence and selection score are separate. Multipliers/additions may push rankingScore above 1; public confidence caps the selected score to 1 and then exports it as a percentage. The execution floor and confidence-based sizing consume this capped value. Equal 100% display bars need not represent equal ranking scores. No code or isolated fixture establishes that a score of 0.8 predicts an 80% winning frequency. Sources: core/StrategyOrchestrator.js:62-84, 212-290, 2754-2756, 2865-2912; core/OrderExecutor.js:3268-3322.

Same-direction confluence is the number of qualified candidates agreeing with the winner. It affects size through the configured 1/1.5/2/2.5 buckets, multiplied by regime size and the winner's own confirmation-size multiplier. It is distinct from the higher-frame confirmation count used in ties. Strategy family scores differ materially: for example, SmartMoneySweep has a 0.625 tier floor while TimeSeriesMomentum starts at 0.5 plus return magnitude; this comparison is configured scoring, not standardized statistical confidence. Sources: core/StrategyOrchestrator.js:2758-2774; modules/SmartMoneySweep.js:343-352; modules/TimeSeriesMomentum.js:124-128.

No-signal outcomes are not the same as filtered candidates. A strategy returning null is reduced to a name in a local diagnostic list. A candidate failing a later floor/geometry/confirmation/ATR/regime gate can retain a structured rejected record. Exceptions other than three named contract/scope families become strategy-unavailable records while other candidates continue. The packet distinguishes this behavior from proof that every exception has a reachable safe recovery. Sources: core/StrategyOrchestrator.js:2190-2340, 2720-2751.

## Entry handoff and quantities

TradingLoop maps a buy proposal to BUY/long/open and a sell proposal to SELL_SHORT/short/open. Global direction filtering is separate from per-strategy allowShorts controls. An existing position on a ticker prevents another ordinary entry; an opposing new signal does not automatically own or replace that position's exits. Position limits count distinct occupied assets, including pending entries. Sources: core/TradingLoop.js:1434-1488, 1629-1682, 1953-1976.

OrderExecutor reserves an entry request before awaiting, checks session-router status, pause/halt state, same-symbol conflicts, occupied assets and available capital, then constructs an entry plan. Requested notional is base equity sizing multiplied by confidence and strategy/confluence/regime controls. Absolute, per-position, cash and total-book caps bound it; stock-share range and quantity conversion follow. The plan preserves both dollar notional and orderQuantity/quantityUnit, plus strategy, direction, timeframe, account/broker scope and policy. An eval quarantine and pre-order entry gate run before execution side effects. Sources: core/OrderExecutor.js:2610-2723, 3053-3077, 3087-3237, 3255-3499.

The current canonical settings are basePositionSize 0.01, maxPositionSize 0.05, maxPositions 3, maxTotalExposure 0.25, absoluteCapPercent 0.075; stockShareRange is enabled with minShares 2 and maxNotionalUsd 5000. These are source values, not a current loaded-process receipt or calibrated recommendation. Profile/descriptors can change effective inputs. Source: config/settings.json:1605-1614, 3172-3185.

The route selector distinguishes webhook, simulated and broker execution. Current direct broker submission hardcodes market order type; webhook construction also uses market. The winning output and entry plan do not transport ORB's limit-order instruction into that request. Simulated entry fills immediately with configured slippage. Source: core/OrderExecutor.js:65-112, 910-958, 3136-3146, 3838-3877. REPORT.md treats this as a contract defect rather than evidence of a broker incident.

TRAI is invoked asynchronously as an observer in the current loop; its returned decision does not replace the orchestrator winner here. Learned-pattern evaluation likewise returns neutral direction with directionAuthority none. That historical-evidence score may exist in observation surfaces, but it is not an additional directional strategy vote. Sources: core/TradingLoop.js:2157-2173; core/EnhancedPatternRecognition.js:175-205, 357-380; core/UnifiedPatternMemory.js:1156-1186.

## Strategy exit ownership

The winner determines the strategy exit family. The contract resolves strategy/timeframe settings, then accepts validated signal hints or geometric level conversion. Donchian must remain structural stop/channel trail/TP off/max-hold off; TimeSeriesMomentum keeps TP and max-hold off. RSI carries its own period and long-exit threshold. Independent strategy contracts therefore survive a common manager. Sources: core/StrategyOrchestrator.js:519-564, 574-724, 2776-2845; core/ExitContractManager.js:159-225, 983-1083.

ATR is normalized to percentage before the high-volatility contract adjustment. This correction is present: raw ATR at TradingLoop's observation layer is not proof of a dollar-versus-percent defect in contract creation. Sources: core/StrategyOrchestrator.js:2805-2814, 2841-2845; core/ExitContractManager.js:1067-1075.

OrderExecutor stamps the selected contract and builds a deep-cloned, recursively frozen policy carrying a deterministic hash, configuration receipt, strategy, fees and profit-management controls. Existing trades use their stored policy. Legacy trades lacking frozen managed-stop controls produce an alarm and preserve the existing stop instead of silently borrowing current controls. Sources: core/OrderExecutor.js:2613-2630, 4143-4178, 4419-4454; core/PolicyBuilder.js:516-574; core/dto/FrozenExitPolicy.js:43-63; core/ExitContractManager.js:356-430, 707-755.

The exit order is base stop, maximum hold, invalidation, channel trail, managed profit-stop crossing, profit planning, then managed trail/breakeven updates. Channel and ATR trail families remain distinct. The current NoWick percentage activation/distance are null, so the managed percent trail does not activate merely because the shared trail-enabled field is true. Sources: core/ExitContractManager.js:356-430, 737-774.

The freeze preserves configured policy, not missing data. EMA reversal reads ema9 that the current indicator configuration does not produce. Regime invalidation reads an indicators.regime field that the current snapshot/gather path does not populate. These are separate producer/consumer failures in REPORT.md.

## Settings and inspection surfaces

ConfigLoader is the canonical settings owner. getSettingsView returns each exposed field with value, source, unit/range, effect timing, configuration identity and editability. saveSettings validates requests and field domains, rejects stale revision/hash or external disk drift, writes atomically, then publishes the new cached snapshot. Backtest descriptor ownership rejects this hot-save route. WebSocketManager relays the result and calls the settings-applied hook. The browser panel binds drafts to the selected owner and explicitly preserves edits when a save receipt is unknown. Sources: foundation/ConfigLoader.js:2644-2669, 4303-4498; core/WebSocketManager.js:140-151; public/js/panels/configuration-settings.js:509-555.

Hot configuration does not mean every declaration changes every decision. Exit settings apply to new trades; ORB session-clock settings apply at the next detected session, while its live FVG settings refresh on update. EMA event behavior is profile-owned. Current production and paper profiles use entryEventsOnly=false, confirmBars=0, warmupBars=10; backtest profiles use true/1/200. A cross-profile performance comparison must record this difference. Sources: modules/OpeningRangeBreakout.js:190-200, 247-282; foundation/ConfigLoader.js:1093-1101; config/settings.json launchProfiles subtree, inspected directly as structured JSON.

Decision receipts retain selected/competing/filtered candidate attribution, exact scores, confirmation checks, MTF snapshot, sizing contributors, configuration and entry exit policy. Autopsy records contain gate status and the existing trade's policy hash on exit evaluation. Dashboard payloads include a strategy battleground, but nonfiring strategies are zero-confidence placeholders and full no-signal reasons are not delivered. These are source-proven producer surfaces; persistence, relay delivery, rendered customer behavior and operator comprehension remain unverified in this stopped-bot research. Sources: core/TradingLoop.js:201-357, 545-658, 1819-1864, 2204-2317.

## Alternate and unregistered paths

The generic registerStrategy method exists, but the scoped current-source reference search found no production caller. A custom strategy still needs configuration/entry-confirmation and valid exit ownership to reach execution; a name plus evaluate function is not deployment proof. Pine import writes a wrapper around one module-level PineRuntime, and does not register it with the orchestrator. The wrapper passes only the latest candle. PineStrategyBridge maintains its own assumed position and emits a fixed 0.75 confidence; its stop-entry support is incomplete. This is an alternate subsystem requiring its own contract and parity work before registration, not a seventeenth active native strategy. Sources: core/StrategyOrchestrator.js:2943-2960; pine-transpiler/tools/pine-import.js:14-58; pine-transpiler/modules/SmartMoneySweep-v4.js:716-729; pine-transpiler/core/PineStrategyBridge.js:1-174.

PineFeatureScanner can refuse specific unsupported/repainting import features; PineRuntime also checks the AST before evaluation and raises PINE_LOAD_REFUSED for detected unsupported features. No imported strategy was executed in this research, and no broad Pine language compatibility claim is made. Sources: pine-transpiler/core/PineFeatureScanner.js:82-149; pine-transpiler/core/PineRuntime.js:204-249, 605-610.

There are multiple two-pole implementations: the strategy integration uses src/indicators/ogzTwoPoleOscillator.js; IndicatorEngine imports core/ogzTwoPoleOscillator.js; an optional comparison/confluence oscillator is core/indicators/TwoPoleOscillator.js. Their files must not be treated as one implementation just because names match. Root-level mirror EMA/MASR/TPO instances are also not additional strategy candidates. Sources: core/OgzTpoIntegration.js:31-39, 270-323; core/indicators/IndicatorEngine.js:24-33; run-empire-v2.js:650-754; core/StrategyOrchestrator.js:1461-2077.
