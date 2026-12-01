# Independent complete strategy lifecycle investigation — B

This source investigation found sixteen registered strategies, fifteen enabled in the canonical paper profile, plus retained generated/Pine and orphaned paths. Their inventory, entry rules, confidence, execution owners and distinct exit contracts are in `STRATEGY-MATRIX.md`; `ARCHITECTURE-MAP.md` traces their common consumers through recording, learning and dashboard messages.

The most material demonstrated boundaries are: ORB's limit intent becomes a market decision/order; final ledger and closed-trade headlines can represent only the last partial fill; and one trade's partial fills can each become a separate pattern-learning outcome. SmartMoneySweep cannot satisfy its 1m/5m history requirement with the ordinary candle cap and uses an incorrect DST approximation. BreakRetest duplicates the first retest observation. Source also shows mismatches with Trey's selection and sizing instructions. These conclusions do not establish natural signal frequency, profitability, live broker execution or completion of the walk.

## Source identity, independence and scope

Repository `/opt/ogzprime/OGZPMLV2`, selected branch `codex/archive-legacy-env`. Technical investigation began at HEAD `eb4fbb57c5fa172abe3fba7f5f6afbce98f3fceb` with inherited dirty production/configuration files. Current source bytes, actual read ranges, baseline comparisons and final HEAD/index status are recorded in `SOURCE-IDENTITY.json` and `SOURCE-READ-RECEIPT.md`. A HEAD-only reproduction would omit inherited changes; use the per-file SHA-256 identities.

The accepted full alignment receipt was persisted before technical work. No peer findings, prior reports, historical architecture narratives or parent comparison narratives were read. Exposure from required operating documents, inherited technical memory, a stray historical memory sentence, search pathnames and current-source comments is disclosed in the receipts. The independent freeze identifies these files before any comparison.

Only research artifacts and synthetic fixture files in this investigator's assigned directory were written. No production edit, backtester repair, raw host trading import, real credentials/state/journals/banks read, provider/broker/paid-model call, PM2 operation, new Jest suite, staging, commit, push or child-agent dispatch was performed. Parent-owned documentation commits can change HEAD without changing investigated production bytes.

## How evidence is classified

- **Observed boundary defect:** an actual production method produced the saved result with stated synthetic inputs and stubs. Source supplies the canonical caller/producer connection. This does not claim a naturally generated end-to-end trade.
- **Source-supported risk or mismatch:** a connected producer/consumer path has the stated condition; no complete runtime reproduction is claimed.
- **Conditional route:** requires a disabled strategy, alternate execution route, future configuration or particular external data. It is not reported as active paper-runtime behavior.
- **Policy question / unproved hypothesis:** missing business semantics or reachability evidence is retained instead of choosing a formula or declaring a defect.

All source references below resolve against the hashes in `SOURCE-IDENTITY.json`. Raw successful/failed stdout and stderr, invocation details, fixture hashes, injected boundaries and exit statuses are in `DIAGNOSTIC-RECEIPT.md` and its linked logs.

## F01 — ORB limit intent is lost before execution

**Observed boundary defect; priority: entry and risk geometry.** ORB's actual FVG level generator emits `orderType: LIMIT`, a limit price, and stop/target percentages calculated from that intended entry (`modules/OpeningRangeBreakout.js:469-498`). Its registered wrapper carries these as `orderTypeHint` and `limitPrice` (`core/StrategyOrchestrator.js:1970-2016`). After arbitration, the returned executable decision omits them (`3006-3053`). Independently, broker submission unconditionally uses `type: 'market'` (`core/OrderExecutor.js:39-111`, particularly line 84); immediate paper execution also has no resting-limit fill model (`3806` onward).

The seeded FVG produced a 99.8 limit while current price was 100.5. Candidate evidence retained 99.8/LIMIT; the final decision retained neither. The actual submit method emitted a market request even when supplied a plan with 99.8/LIMIT. The injected router captured the request; no broker was contacted. ORB state was already DONE.

**Consequence:** an intended pullback entry can become an immediate trade at a different price. The percentage stop/target derived from the proposed limit is then applied to a different entry basis. A rejection or losing candidate may also leave the setup consumed.

**Contrary evidence/limits:** strategy identity and the exit hint survive; all-results evidence still exposes the original candidate. The test used the real level generator but stubbed ORB.update at its signal return, so it did not prove natural OR/FVG formation. Other strategies intentionally choose market execution; their behavior does not excuse ORB's explicit limit intent.

**Producer-level repair direction:** define and carry a typed entry intent through candidate, decision, plan and adapter, including order type, price basis and acknowledgment/consumption ownership. Paper/historical execution must honor the same limit semantics. Keep absolute structural levels or a documented re-anchoring rule. Do not merely add a missing-field throw at the final consumer.

**Acceptance evidence:** naturally constructed OR/FVG signal, rejected and losing candidate, non-touched/touched limit, partial fill, cancellation and restart, with preserved intent/strategy identity and verified stop/target geometry. Broker-route proof can first use an isolated adapter double; actual broker behavior needs separate authorized evidence.

## F02 — final outcome headlines describe the last fill instead of the trade

**Observed boundary defect; priority: accounting truth.** `StateManager.applyFill` appends each exit leg, accumulates book realized result, and then constructs final `ledger.outcome` and `closedTrades` values from the current fill variables (`core/StateManager.js:3444-3912`, especially3746-3789).

The isolated actual method received one 10-share position at 100 with entry fee 2, then exits 4@110 fee 1 and 6@90 fee 1. Whole-trade gross is−20 and net is−24. The book correctly reported−24. The final ledger headline reported gross−60/net−61 and the closed row gross−60: the last leg. Both leg records remain in `ledger.exits`.

**Reachable trigger/consequence:** a trade closed in multiple broker fills or enabled partial exits can have a misleading final trade outcome, return and downstream headline. Fees were synthetic and canonical configured fee rates are zero; the last-leg gross mismatch remains even with zero fees.

**Contrary evidence:** `TradeJournal.js:847-1013` allocates entry fees across legs, and `TradeJournalBridge.js:1093-1127` separately aggregates the journal fills for a completed-trade notification. Thus the book and journal bridge are not shown to share the headline error. No real journal was read.

**Repair direction:** make the producer of final trade outcome aggregate all acknowledged exit legs and entry/exit costs under one canonical trade identity, while preserving each fill event. Make units and original versus remaining notional explicit. Consumers should share that final aggregate rather than independently interpreting the last event.

**Acceptance evidence:** multi-fill long and short closes with unequal quantities, varying prices, nonzero entry/exit fees, duplicate fill delivery and restart; exact agreement among book, final decision ledger, closed row, journal aggregate and displayed full-trade net return. Preserve each partial event without calling it a final trade.

## F03 — partial fills can become multiple pattern-learning outcomes

**Observed boundary plus source call-path defect; priority: training truth.** `_recordClosedTradePatternOutcome` (`core/OrderExecutor.js:2077` onward) is called after partial as well as full exits (`5037`, `5667`) without a full-trade-only guard. It forwards that fill's percentage return. `UnifiedPatternMemory.js:319-381` increments learned outcomes per call; `1047-1096` maps the supplied result into pattern outcome fields.

The actual method called a captured writer twice for the same synthetic trade, with +10% and −10%. There was no weighted whole-trade aggregate or trade-level deduplication in that boundary. No learned bank was opened or modified.

**Consequence:** one entry can contribute multiple wins/losses and unweighted returns; broker fill fragmentation changes learning evidence. A small first fill and a large final fill receive equal outcome count. Fee-free price return also differs from the net result used elsewhere.

**Contrary evidence:** partial fills are valid execution evidence and should remain recorded as fills. Multiple outcomes would be intentional only with a clearly defined fill-level learning unit and weighting; the current trade/performance naming does not establish that policy. Journal completed-trade notification already waits for full close.

**Repair direction:** define the learning unit explicitly and produce one idempotent aggregate per intended unit. For trade-level learning, wait for full close and pass complete direction, quantity/notional, fees and net outcome under an immutable trade ID. Retain partials as evidence, not duplicate trades.

**Acceptance evidence:** the same economic trade split into different fill partitions produces the same training outcome; duplicate/replayed close delivery and restart do not add outcomes. Show direction and net-return semantics as well as counts.

## F04 — SmartMoneySweep's 1m/5m history gates cannot be reached with the ordinary cap

**Observed boundary defect connected to current source; priority: strategy availability.** SMS requires five 390-minute sessions of bars, scaled by timeframe (`modules/SmartMoneySweep.js:149-178`), while ordinary candle history is capped at 250 (`config/internals.json:1215`, `core/CandleStore.js:67`). Its wrapper supplies that history (`core/StrategyOrchestrator.js:2022-2073`). Required counts are 1950 at 1m, 390 at 5m and 130 at 15m.

Actual update with 250 synthetic bars returned before even calling volume-profile computation at 1m/5m. At 15m it reached the profile function, then returned no natural setup. The MTF adapters' separate capacities do not alter this argument.

**Consequence:** “enabled” does not mean executable on 1m/5m; missing signals can be mistaken for strategy quality or market conditions.

**Contrary evidence/limits:** the canonical selected trading timeframe is 15m and that history threshold is reachable. Other native decision frames exist. This test establishes the prerequisite gate, not that 15m can produce a complete valid trade.

**Repair direction:** derive required history from enabled strategy/frame contracts and provide that capacity/seed before declaring readiness, or explicitly constrain eligible frames through authorized policy. Do not silently shrink five-day context or fill it with synthetic defaults.

**Acceptance evidence:** exact required-minus-one/required/rolling-cap boundaries per supported frame, real volume-profile input length and readiness reasons; interrupted hydration must not falsely mark the strategy ready.

## F05 — SmartMoneySweep's clock is wrong around US DST transition months

**Observed boundary defect; priority: session correctness.** `_inCashSession`/`_inValidSession` logic treats March through November as DST instead of using actual transition dates (`modules/SmartMoneySweep.js:1008-1052`).

On 2026-11-30 at 13:45Z the IANA New York clock is 08:45, but both actual methods returned in-session. At 20:30Z, actual 15:30, both returned out-of-session. March 2 at 13:45Z has the same erroneous early inclusion. December 1 at 14:45Z correctly mapped 09:45. These were local timezone comparisons, not exchange-calendar or holiday claims.

**Consequence:** extended-hours bars can affect session/IVB/profile rules and valid late-session setups can be excluded.

**Contrary evidence:** ORB, PropSafe and EMATrendRetest use an IANA NY timezone, so this is not a universal strategy-clock defect.

**Repair direction:** use one explicit timestamp/timezone/session contract at the producer and retain native candle timestamp meaning. Do not add another month heuristic.

**Acceptance evidence:** dates before/on/after both actual DST changes, session boundaries and native-bar timestamps, plus separately defined holiday/early-close handling if required by policy.

## F06 — BreakRetest double-counts the first retest and has an impossible flag-break branch

**Observed boundary defect plus source-supported branch defect; priority: premature/altered entry evidence.** `_detectRetest` initializes battle candles with the current candle (`modules/BreakAndRetest.js:349`); the same update then pushes it again (`:121-129`). With an injected existing bullish break, one unique retest produced two references to the same object.

The battle flag high/low includes the current candle (`:395`), and the subsequent strict close-above-high/below-low comparison (`:409` onward) cannot be true for valid OHLC. The alternative defending-wick condition can still qualify.

**Consequence:** a three-observation battle can represent only two unique bars; duplicate defense evidence can alter confidence. The nominal flag-break path cannot resolve as described, leaving alternative criteria to decide entries.

**Contrary evidence/limits:** the test seeded the existing break and did not prove natural breakout generation. The strategy is not completely dead because the wick alternative remains. Invalid OHLC could satisfy an impossible comparison but is not legitimate proof of the trading rule.

**Repair direction:** assign each completed candle one stable observation identity and include it once. Define whether flag boundaries use preceding battle bars, then compute them before the breakout bar. Avoid changing the trading criterion silently.

**Acceptance evidence:** natural break/retest sequence with distinct timestamps, duplicate event delivery, minimum battle duration, both directions and separate flag versus wick resolution; confidence must count unique evidence.

## F07 — RSI2's configured regime-change exit cannot see the canonical regime fields

**Observed boundary defect connected to current producers; priority: missing strategy exit.** The invalidator reads `trade.entryIndicators.regime` and `indicators.regime` (`core/ExitContractManager.js:511` onward). TradingLoop computes a separate regime object (`core/TradingLoop.js:2077-2091`) and stores `regimeAtEntry` separately (`1655`); entry indicators do not supply the expected regime field. OrderExecutor retains those shapes when building positions (`4051-4495`). RSI2 has `regime_change` in its current exit contract.

Actual ECM invocation with the canonical-shaped trade/indicators returned no invalidation. Supplying the consumer-expected fields changed the same test to a triggered trend-up→trend-down exit.

**Consequence:** the declared RSI2 regime-change protection does not activate through that interface. RSI, time and price-based exits can still close it.

**Contrary evidence:** ordinary RSI2 exit≥80 and hard/time/profit rules remain; the synthetic test did not establish a naturally opened RSI2 position. MarketRegime shares the invalidator but is disabled.

**Repair direction:** give the regime producer and entry/current snapshots one canonical typed field and persist the entry version needed by the invalidator. Update all producers/consumers together.

**Acceptance evidence:** entry in each canonical regime, current transition/no-transition, missing external input handling, restored position and changed profile; prove the correct strategy's invalidator fires exactly once without fabricating a regime.

## F08 — selection does not implement confidence, then confluence, then upside

**Source-supported requirement mismatch; priority: strategy choice.** Trey's designated walk specifies highest confidence, then supporting confluence, then potential upside. Actual selection sorts adjusted rank, chooses the first candidate and retains existing order for equal rank (`core/StrategyOrchestrator.js:2820-2884`). Final same-direction confluence is used afterward for sizing. No potential-upside comparison exists in that decision path.

**Trigger/consequence:** two candidates tied on the actual ranking key can be resolved by registration/evaluation order instead of the stated tie-break sequence. Raw/public confidence and adjusted uncapped ranking are also distinct concepts that need to be reconciled with “highest confidence.”

**Contrary evidence:** MTF, regime and volume profile already influence scores; confluence is not absent from the system. Candidates are not chosen randomly. Neither fact establishes the requested tie-break policy.

**Repair direction:** first obtain exact definitions of equal confidence, candidate-specific supporting confluence and potential upside/downside, including no-TP strategies and different expected holding periods. Then implement an explicit comparison with a recorded reason. No new coefficients or expected-value formula are proposed as an assumed policy.

**Acceptance evidence:** controlled candidates proving primary comparison, every tie level, unavailable upside and exact equality; reorder registration without changing the economically selected winner. Preserve rejected and losing evidence on the ledger/dashboard.

## F09 — sizing configuration and clamps do not implement the stated normal/boosted allocation

**Source-supported requirement mismatch; priority: allocation semantics.** The accepted walk calls for 5% normal, 7.5% boosted and 25% aggregate. Canonical configuration is base 1%, maximum 5%, aggregate 25%, maximum positions 3. The actual executor starts from base×confidence and multiplier adjustments, then caps against both 7.5%-of-equity and 5%-of-available-capital (`core/OrderExecutor.js:3241-3375`).

**Trigger/consequence:** an ordinary qualifying entry starts from 1%, rather than the stated 5% normal allocation; the 5%-of-available-capital clamp prevents reaching 7.5% of equity with ordinary positive book exposure. A 7.5% constant in source is not a reachable boosted allocation. Broker minimum quantity/notional constraints can reject a small calculated size.

**Contrary evidence:** total exposure 25%, pending reservations and one-asset enforcement are real controls. The configuration may deliberately be conservative, but that requires an explicit approved policy; it does not make the requested5/7.5 semantics implemented. Risk capital, trade notional and percentage of cash must not be conflated.

**Repair direction:** define the percentage denominator and boost eligibility, then produce one allocation contract consumed by sizing and reservation. Keep the actual aggregate and one-asset constraints. Do not revive the unused PositionSizer/PID path merely because it exists.

**Acceptance evidence:** normal/boosted entries on empty and partially invested books, pending orders, both directions, fees, changing equity and instrument minimums; each clamp should emit its exact numerator, denominator and rejection reason.

## F10 — stateful producers can be cold, consumed, or misidentified across later observations

**Source-supported risks; priority: availability and lifecycle ownership.** These are distinct producer contracts, grouped here to avoid treating every strategy as stateless:

- LiquiditySweep accumulates its own observed daily bars and requires 15 completed days for ATR14 (`modules/LiquiditySweepDetector.js:490-520`). The registered wrapper sends the newest candle, while REST hydration feeds separate candle/mirror paths (`StrategyOrchestrator.js:1686-1740`; `run-empire-v2.js:1834-1972`; `CandleProcessor.js:544-573`). A new orchestrator instance is not proved ready by a 250-bar external history. The fixed UTC 14:30 start also shifts relative to NY RTH during DST, and an exact session-start observation is material to initialization.
- SMS derives `barIndex` from `priceHistory.length-1` and sweep identity from index minus offset (`SmartMoneySweep.js:157,239-282`). Once the rolling history stays at 250, a later distinct sweep at the same offset can reuse a consumed ID. The raw candle timestamp exists but is not that ID. This is source-supported, not a captured natural suppression.
- ORB, LiquiditySweep, MASR, BreakRetest and NoWick can consume/reset local setup state while producing a candidate, before winner selection or confirmed order acceptance (`StrategyOrchestrator.js:1715,2003`; producer implementations in the matrix). Rejected/losing signals may therefore be treated differently from unfilled pending signals.
- Symbol/frame-scoped instances do not include account/profile identity (`StrategyOrchestrator.js:936-956`). Only NoWick has an explicit reset in the inspected session-transition handoff (`run-empire-v2.js:1053`). A complete cross-account/setup-leak reproduction was not run.

**Contrary evidence:** many stateless producers calculate from the supplied history and can warm immediately; TPO has timestamp dedup; new setups/sessions can reset some state. One-position guards reduce duplicate exposure. Those do not prove stateful warmup, rearm or session isolation.

**Repair direction:** separate observation, candidate, reservation, accepted order and consumed setup identities. Seed required state through the same producer semantics or expose accurate not-ready reasons. Use stable candle/sweep identity and explicitly scoped state/reset rules. Preserve intended one-shot strategy behavior rather than automatically retrying every rejected setup.

**Acceptance evidence:** restart with historical context, missing opening bar, duplicate closed candle, rolling-cap event identity, losing candidate, rejected/unfilled order and account/session transition for each affected producer. Whether a failed entry may rearm is a policy input.

## F11 — decision-ledger write failure can be logged as though close processing succeeded

**Source-supported recording risk; priority: audit truth.** `DecisionLedgerLogger.js:125-131` catches append failure and logs it without returning a durable-write failure or throwing. StateManager's surrounding exception handling (`core/StateManager.js:3888` region) therefore cannot detect the normal logger failure path.

**Trigger/consequence:** filesystem failure can leave the economic close applied while its decision/outcome ledger is absent, without a reliable failure result available to the caller. No permission/disk-full fault was injected.

**Contrary evidence:** StateManager and TradeJournal have separate persistence paths; the finding does not claim the position stayed open or that every record disappears. The logger does emit an error message.

**Repair direction:** design a durable close-evidence producer with explicit acknowledgment/retry/trace and idempotent record identity. Do not fix it by throwing after a fill and pretending an external execution can be rolled back. Preserve the confirmed economic state and expose evidence failure truthfully.

**Acceptance evidence:** append failure, recovery, duplicate delivery and process interruption; exact eventual record count and a visible unresolved evidence state until persistence succeeds.

## Conditional routes and policy gaps retained separately

| ID / class | Reachable condition and source | Consequence, contrary evidence and required next proof |
| --- | --- | --- |
| C01 — disabled strategy defect | Enable MarketRegime while retaining current `RegimeDetector` trend labels; wrapper searches bull/uptrend/accumulation or bear/downtrend/distribution (`StrategyOrchestrator.js:1863-1910`). | Actual evaluator returned null for `trending_up` and `trending_down` at .9 confidence. Current profile disables it. Align producer vocabulary and test enabled/disabled paths before activation; do not claim the alternate orphan detector supplies active labels. |
| C02 — alternate webhook entry truth | Live-webhook route enabled; accepted entry can proceed with planned execution assumptions (`OrderExecutor.js:3569-3805`), while exits without fill proof remain pending and route reconciliation can require an operator (`1129-1230,1427-1573`). | Acceptance and fill are not interchangeable. Canonical fixture was paper and no webhook request was made. Define the remote fill contract and prove accepted/unfilled/rejected/partial/recovered entry before treating this route as owned exposure. Full webhook server/receiver behavior was not audited. |
| C03 — actual fee versus configured estimate | Broker reconciliation computes fee estimate from configured rates (`OrderExecutor.js:231` region), while retaining raw broker evidence. `FeeModel.js:109` can consult live configuration. | If actual charges or later rates differ, book/exit economics can disagree with broker net result or entry-frozen assumptions. Current fixture rates are zero and no broker fee statement was read. Prove actual fee event/reconciliation semantics and partial allocation; do not invent a fee when provider evidence is missing. |
| C04 — learned outcome confidence versus direction | `UnifiedPatternMemory.js:1122-1158` maps high learned confidence to buy, low confidence to sell, whereas outcomes increment win/loss statistics and the inspected outcome writer lacks original entry direction. | A successful bearish pattern is not necessarily bullish. Actual bank contents/reachability were intentionally not inspected. Define direction-conditioned learning semantics and prove a synthetic bearish-win/bullish-loss round trip before declaring a live wrong-side trade. |
| P01 — MASR structural policy | Producer computes structural stop/target; wrapper intentionally discards them and current contract disables structural exits (`StrategyOrchestrator.js:1671-1678`). | This is observed source behavior, not permission to restore geometry. Trey must confirm intended exit ownership. Acceptance should compare entry-known structural geometry with actual persisted contract and fill basis. |
| P02 — NoWick twin and profit policy | Twin output uses two half legs while final one-asset guard blocks a second position; configured percent trail/activation null, partial exits disabled. `NoWickImbalance.js:331-632`, `TradingLoop.js:1835`, `OrderExecutor.js:3190`, `ExitContractManager.js:751-755`. | Current outcome can be only a half-size first position with consumed sibling; intended combined exposure and management need a one-position design. Do not authorize two positions to satisfy a stale twin contract. Prove natural twin execution and required per-level management after policy is explicit. |
| P03 — paper/backtest EMA differences | Paper uses alignment events and neutral geometry multipliers; backtest profiles require fresh-entry events/confirmation with larger warmup (`EMASMACrossoverSignal.js:479`, effective profiles). | A historical result is not automatically evidence for paper entry behavior. Decide intended parity/profile differences and show both source receipts; no backtest repair/replay is included. |
| P04 — partial/trailing style | Current partial, break-even and tiered switches are off; strategies have distinct channel/ATR/percent/time rules. `ProfitExitPlanner.js`, `PolicyBuilder.js`, selected exit contracts. | Trey's discussion of partial profits and structure-aware exits does not supply one universal formula. Retain per-strategy decisions; missing policy is not an authorized feature request. |
| P05 — native frame/session semantics | ORB15-minute window can be evaluated on coarser native decision frames; session producers may start after the true opening window. | No proof that1h/4h OHLC can reconstruct the15-minute OR. Define allowed frame/session completeness and provide explicit not-ready behavior. No local candle fabrication was authorized. |
| P06 — loss-halt and crash requirements | The designated user walk's daily-loss halt wording and Ruling 3's account-protection restriction remain a documented authority tension in ALIGNMENT-RECEIPT.md. Unexpected-crash handling is a separate current requirement. | This packet does not silently choose a daily-loss percentage or treat persisted source recovery as confirmed flattening. The intended exception/guard policy and an authorized controlled crash/recovery receipt remain necessary. No controller, broker action or intentional-stop behavior was changed. |

## Hypotheses rejected or not promoted

The injected CandlePattern neutral-.9 candidate masked a bullish-.8 candidate, but current raw doji confidence is .4 and is filtered below .7; no current reachable high-confidence neutral producer was established. This is an interface observation, **not an active production defect**.

The dormant `sweep_failed` invalidator contains direction-sensitive logic, but LiquiditySweep's current invalidation list is empty. It is not counted as a currently active failed protection. The alternate MarketRegimeDetector, unused sizing/PID helpers and generated SMS runtime are not treated as active bot implementation. Generated SMS's repeated-loss counter concern is retained only in the alternate-path matrix.

The book's multi-fill realized net and the journal bridge's full-trade aggregate behaved correctly in the evidence inspected. It would be inaccurate to describe all accounting as last-fill-only. Likewise, one-trade-per-asset enforcement is stronger than the retained per-strategy fanout helper and protects against opening the second NoWick position.

## Coherent repair sequence, without implementation

1. Preserve entry intent through order ownership and confirmation, starting with ORB's explicit limit contract. Resolve setup-consumption ownership within the same logical change.
2. Produce a canonical final trade outcome from acknowledged fills; align final ledger/closed row and downstream learning units. Keep fill records separate and verify fees/quantity weighting.
3. Repair each strategy-local producer defect independently: SMS history/readiness, SMS timezone/identity, BreakRetest observation/flag boundaries, and RSI2 regime snapshot contract. Each requires its own bounded acceptance evidence.
4. Obtain the exact allocation and comparison policies before changing sizing or winner selection. Preserve one-position and aggregate-risk controls.
5. Define and verify stateful warmup/rearm/session transitions and durable evidence failure handling. Conditional routes remain disabled/unaccepted until their own contracts are proved.

This is a proposed dependency order, not authorization to implement or combine unrelated fixes. Trading-path changes would require actual behavioral verification and the current neutral, independent Mercury procedure before atomic delivery. No Mercury call was authorized or made for this research packet.

## What remains unproved

All sixteen registered strategy producers and their shared material consumers were examined; alternate/generated strategy declarations were classified and read as listed. No strategy received a naturally generated full lifecycle proof. Detailed adapter internals, every SessionRouter/recovery/forced-flatten route, all downstream performance statistics, the Pine compiler/runtime, actual provider behavior, real banks/journals/account state and browser rendering remain unexamined or only partially traced. Exact partial-file gaps are listed in the read receipt.

The successful isolated diagnostics establish only their named method boundaries. The first execution diagnostic failed because the fixture omitted `extras.mtf`; the corrected fixture supplied a real synthetic MTF snapshot. The original failed fixture bytes were not retained, only their hash and complete error output; they have not been reconstructed as original evidence. No successful check was rerun merely to increase a count.

No production changes or runtime operations were performed. This packet is an independently frozen evidence contribution for parent verification and later equal-evidence comparison, not a “pass,” deployment approval, proof of profitability or declaration that the walk is complete.
