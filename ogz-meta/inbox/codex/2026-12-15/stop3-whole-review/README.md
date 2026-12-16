# Stop 3 whole-stop status and ordered repair inventory

December 15, 2026, Pacific. Branch `codex/archive-legacy-env`.
Current code was inspected at `541b7f95`; the separate activation receipt was
then delivered as `f8529e98`. Neither operation changed production source.

**Stop 3 remains open. Its core selection and receipt repairs landed, but that
does not establish that every strategy produces correct inputs and intent.**
This is the requested whole-stop reconciliation of requirements, current source,
retained behavior evidence and unresolved work. It is not another whole-repo
research campaign, an implementation, or a claim of profitable settings.

**Branch checkpoint:** Trey reaffirmed that closing Stop 3 is the trigger to
create and switch to `astra-lastwalk`, the exact name he previously selected.
Complete verification and commit/push the closeout first; make the branch change
before parameter-calibration backtesting. Continue on `codex/archive-legacy-env`
until then, preserving unrelated work and using no worktree. This checkpoint
does not mark Stop 3 closed or change the branch now.

## First: actual runtime boundary

[Paper activation](../logging-paper-activation/README.md) loaded the delivered
logging changes and verified authenticated failure reporting. It also exposed
the existing startup ownership failure: two saved stock positions, a scheduled
crypto startup target, and rejection as `prior_session_scope_mismatch`.
The bot is online but held before its market feed connects. No natural strategy
analysis or trade was observed in that window. Fixing this producer/recovery path
is the first operational dependency before fresh Stop 3 paper acceptance.

## What Stop 3 is meant to prove

Trey's walk requires configured native data and higher-frame confirmation, each
strategy's own entry/exit/rules, highest-confidence selection, confluence and
potential-upside tie handling, and inspectable reasons for the winner and losers.
One open trade per asset remains the occupancy rule. The relevant original
instructions are [Part A3/A4/A11 of the walk](../../../trey/2026-09-03/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md).

Later instructions distinguish mechanism from calibration: controls must work,
remain customer-adjustable, and disclose provisional values. Profitable
thresholds and each strategy's preferred exit configuration are selected later
through the declared gauntlet. Historical learning must not turn success into a
buy signal. Its requested sizing contribution is a separate unfinished mechanism.
The [provisional-values register](../../2026-12-10/provisional-values-register/README.md)
remains the owner of those values and calibration status.

## Landed mechanisms and their actual evidence

| Requirement | Current producer/consumer | Evidence and remaining limit |
| --- | --- | --- |
| Preserve original confidence and explain adjustments | `TradingLoop.js:314-343` reads original `decisionAttribution.baseConfidence`, separate from adjusted confidence; the orchestrator preserves adjustment attribution | Current source and earlier activation/replay receipts. These are ranking scores, not demonstrated win probabilities. |
| Each strategy owns its higher-frame checks | `StrategyOrchestrator.js:1348-1401,2307-2322` records confirmed, not-confirmed, unavailable and non-applicable inputs before admitting a candidate | [Entry scaffolding](../../2026-12-09/strategy-entry-scaffolding/README.md): 41 isolated observations across 16 owners and three completed production replays. [Customer control trace](../../2026-12-10/customer-settings-confirmation/README.md) covers 144 controls. Not complete strategy reruns on every higher frame. |
| Highest score, then own higher-frame confirmation | `StrategyOrchestrator.js:2675-2709` compares exact uncapped score, then each owner's confirmation count | [Eight before/after selection cases and 39-position replay](../../2026-12-10/confirmation-selection/README.md). Opposite directions, registration order, owner sizing/exit, missing evidence and no winner are distinguished. Selector and MTF source still match that receipt. |
| Carry the selected owner to narration, sizing and exit policy | The selected object reaches narrator at `:2713-2715`, sizing contributors at `:2758-2774`, exit contract at `:2776-2845`, and output at `:2865-2912` | Controlled cases prove the second candidate's own size and target survive selection. Separate frozen policy ownership exists. Missing order intent and missing exit inputs below prevent claiming the entire lifecycle is correct. |
| Truthful exact ties | `:2682-2696` explicitly reports `candidate_order_unresolved_upside` and pending `potential_upside` | The remaining tie is visible; the upside comparator is not implemented. Trey explicitly left that definition to strategy-owned exit/backtest work. A target distance must not be relabeled expected profit. |
| One trade per asset and correct completed economics | Entry occupancy and completed-position owners have separate retained repairs | [Production competition evidence](../../2026-12-04/backtest-competition/README.md) and the earlier accounting receipts remain useful; this review did not rerun all execution/accounting paths. |
| Learned success does not choose buy/sell | `EnhancedPatternRecognition` returns neutral/no-direction historical evidence; `StrategyOrchestrator.js:453-517` labels learning shadow/applied=false | [Direction-authority repair](../../2026-12-07/learned-direction-authority/README.md). The requested learned-history sizing tiers are not thereby implemented. |
| Flat candles can retain valid learning measurements | `FeatureExtractor.js:165-173` preserves an explicit partial schema when only zero-range price action is undefined | [15-case replay repair](../../2026-12-10/flat-candle-learning/README.md): 246 outcomes after versus 241 before, with compared economics unchanged. Separate cold-start missing-indicator history remains open. |
| Customer controls and replay selection | Canonical configuration, existing settings writer/panel, Matrix entry/exit descriptors | [Entry variants](../../2026-12-10/matrix-entry-variants/README.md) and [exit selectability](../../2026-12-09/strategy-exit-selectability/README.md) prove bounded mechanisms. They do not prove every strategy/variant or complete the multi-year gauntlet. |

Older documents describing all equal-score ties as candidate order were
superseded by the December 10 confirmation repair. That repaired issue is not
being added back to the defect list. Historical paper activation windows for
that repair contained HOLD decisions; positive tie behavior remains controlled
evidence, not a claimed natural fill.

## Complete strategy roster, without treating source existence as acceptance

The current startup log names 15 active strategies out of 16 registered owners;
MarketRegime is disabled. VolumeProfile is a shared input, not a seventeenth
registered entry strategy. The retained [complete strategy inventory](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/strategies/COVERAGE.md)
contains each formula, prerequisites, configuration and exit family.

| Owner | Current acceptance issue or explicit boundary |
| --- | --- |
| EMASMACrossover | Configured EMA reversal exit lacks its EMA9 input; other protective exits remain. Alignment/event profile differences must remain explicit in comparisons. |
| MADynamicSR | Current source and configured path mapped; some declared optional controls lack consumers. No new full entry-to-exit behavior proof in this review. |
| LiquiditySweep | Native daily history is not supplied to its local daily accumulator; requested next-open/limit intent is lost; fixed-UTC session meaning remains a policy distinction. |
| BreakRetest | Same-bar break/retest and duplicate battle-candle count reproduced; flag comparison includes the current extreme. |
| RSI | Its current setup is intrinsically long-only; global bidirectional eligibility does not manufacture a short setup. No new defect-specific rehearsal here. |
| CandlePattern | Indicator producer says `up/down`, while four trend-bonus branches expect other names. A separate short-history replay can enter without the complete learning vector. |
| MarketRegime | Disabled now; when enabled, its directional-name matching rejects the producer's ordinary `trending_up/down` labels. |
| OGZTPO | Some exposed vote controls affect an unused vote interface, not the active strength-based entry consumer. |
| OpeningRangeBreakout | Limit order intent disappears; late/coarse bars can supply an opening range with different coverage from its declared window. |
| SmartMoneySweep | Retained native profile history has explicit readiness. Its initial-volume-balance window separately starts at first observed/ready cash bar and overcounts coarse frames. |
| NoWickImbalance | The earlier multiple-entry repair is present; scale-in is disabled and one-entry ownership retained. Current setup mechanics and customer choices still need their own qualified acceptance, not the rejected two-half-trades interpretation. |
| DonchianBreakout | Own channel stop/trail and TP-off contract are mapped. Optional short permission is separate from global direction. No new full lifecycle replay here. |
| PropSafeEMAPullback | Own entry/exit configuration and higher-frame confirmation exist; its source is distinct from EMA Trend Retest. Defaults remain provisional. |
| EMATrendRetest | Own selected EMA, retest geometry, configuration and exit hint remain distinct. Defaults remain provisional. |
| RSI2MeanReversion | Configured regime invalidation reads a missing input; other exits remain. A selectable short path also needs its exit semantics checked before claiming mirror parity. |
| TimeSeriesMomentum | Own return/stop/trail policy is mapped, with TP/max-hold off. Optional short direction is a separate owner control. No new full lifecycle replay here. |

“No new defect-specific rehearsal” is not a pass for a strategy. Successful
mechanism receipts, current source maps and unperformed acceptance stay distinct.

## Ordered work: repair causes, then prove affected paths

1. **Restore startup ownership and supported recovery.** Reconcile the saved
   stock owner before selecting a new scheduled session. Exercise same-session,
   changed-session, flat, unresolved-order and mismatched-account outcomes through
   the existing lifecycle. Do not remove admission checks or erase saved state.
   This is an actual current runtime blocker, outside selector arithmetic.
2. **Repair BreakRetest's event chronology (research S01/S02).** A candle must
   advance the setup once; the breakout event cannot also become its own later
   retest. Compare a flag-break close with the preceding range. Current source
   `modules/BreakAndRetest.js:115-130,343-350,393-412` still has the reproduced
   behavior. Both-direction before/after sequences should prove valid later
   retests and correct counts, not change the configured score numbers.
3. **Preserve strategy entry intent (S03).** ORB emits `orderTypeHint/limitPrice`
   at `StrategyOrchestrator.js:1873-1881`; selected output `:2865-2912` and
   `OrderExecutor.js:2672-2722` omit it, while direct submission uses market at
   `OrderExecutor.js:97`. LiquiditySweep has the related next-open/limit boundary.
   Repair one explicit producer-to-execution contract, including real pending,
   fill/cancel/expiry and simulation semantics. A renamed market entry is not a fix.
4. **Correct native history and named time-window inputs (S06/S09/S10).**
   LiquiditySweep must consume its declared broker-native daily history; ORB and
   SmartMoneySweep must measure their stated opening windows with valid native
   coverage. Full native feed availability alone does not repair internal setup
   state. Fixed UTC versus exchange-open LiquiditySweep policy (S07) remains a
   distinct operator decision, not authority to choose a clock silently.
5. **Repair input vocabularies and strategy-owned exit inputs (learning L-11,
   strategy S04/S05/S08).** Current indicator `up/down` reaches detector branches
   accepting `uptrend/downtrend/bullish/bearish`
   (`TradingLoop.js:1999-2017`, `CandlePatternDetector.js:148,170,209,230`).
   EMA reversal lacks EMA9; regime invalidation reads absent indicator fields
   (`ExitContractManager.js:484-515`). MarketRegime's disabled selectable path
   has a separate name mismatch. These are separate logical repairs, each with
   producer/consumer proof, not one bundled patch or new numeric strategy rule.
6. **Preserve valid zero/missing measurements (S11/S12).** The configured ATR
   minimum's zero path and VolumeProfile's invented unit volume need bounded
   actual-method confirmation before repair. Research identifies reachable
   contracts, not a demonstrated current losing fill or high incident frequency.
7. **Complete the truthful customer explanation (S13 plus no-signal coverage).**
   Make declared control effects reflect their real consumers. Nonfiring
   strategies currently become local names at `StrategyOrchestrator.js:2217-2219`
   and dashboard zero-confidence placeholders at `TradingLoop.js:2272-2304`.
   That is not a full explanation of why each setup did not fire. Carry the
   producer's actual status/reason; do not infer a synthetic reason or score.
8. **Close the learning boundary needed by decisions/sizing.**
   [Cold-start reproduction](../../2026-12-11/startup-learning-readiness/README.md)
   shows four completed positions but only three learning outcomes when an entry
   has 19 bars and its Bollinger measurement needs 20. Real earlier history
   removes that omission but changes one later trade; no unchanged-decision fix
   was accepted. The requested configurable learned-history sizing remains
   shadow-only. Matching, pruning and custody findings from the
   [learning report](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/learning/REPORT.md)
   must be resolved or explicitly bounded before making that evidence a money
   input. No new learning controller or whole-module rewrite is authorized here.

The retained strategy report has **13 numbered findings**, grouped above to avoid
repeating one cause at every consumer. Several concern selectable or conditional
paths. S01/S02 have retained isolated behavioral proof; other strategy findings
primarily have source evidence. The learning report has its own eleven findings
and different proof limits. These are existing research results reconciled here,
not thirteen newly observed production incidents and not repairs already shipped.
Exit ownership, order lifecycle and learning cross neighboring stops; this list
names those boundaries instead of pretending the selector alone finishes them.

## Remaining deliberate evaluation work

- Potential-upside tie comparison remains explicitly pending under Trey's prior
  direction; do not fabricate expected profit from a target price.
- Per-strategy thresholds, HTF checks, score/size factors, exit variants and
  recommended customer baselines remain provisional. Their numeric optimization
  is not required to pretend the plumbing works; the plumbing must have real
  acceptance evidence first.
- The requested full strategy-by-exit gauntlet and unseen time/ticker campaigns
  remain separate from short mechanism replays. Do not reopen repaired fee and
  completed-position arithmetic merely because the full campaign has not run.

## Verification scope and custody

[Source freshness](source-freshness.json) checks 50 strategy and 55 learning
source/context identities against the frozen reports. Respectively 45 and 47
match exactly. Mismatches are listed, not hidden: updated dispatch documentation,
logging/trace consumers, configuration and ConfigLoader. The committed
research-to-current changes to TradingLoop, runner and both configs were read;
they concern the delivered diagnostic changes, not repair of the strategy
findings. The exact selector, MTF, exit manager, candle detector, historical
recognition and bank bodies still match their compared retained identities.
FeatureExtractor differs from the older selector receipt because the later
flat-candle repair landed; its current partial-schema branch was inspected.

Fresh reads also follow the current startup target/reconciliation path, selector,
confidence serialization, confirmation and sizing owner, ORB order-intent loss,
BreakRetest chronology, candle trend labels, EMA/regime consumers, no-signal
dashboard placeholders and bank prune comparator. This is source verification
with earlier pinned behavior receipts, **not a new full replay or independent
adversarial review**. The research is not promoted to a passing verdict merely
because its source hash matches.

No trading source, configuration value, bank, position, recovery state or active
strategy set was edited for this review. No subagents, paid provider reviews,
Jest suites or RAG builds were launched. The separate authorized startup is fully
recorded in its own packet. The primary changelog, observability catalog and this
single ordered inventory record the outcome; no stop is marked complete here.
