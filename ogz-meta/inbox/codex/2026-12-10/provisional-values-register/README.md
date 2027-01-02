# Provisional values to revisit during backtesting

**December 25 verification note:** The [independent Stop 3 pass](../../2026-12-25/stop3-independent-closeout/README.md) changes no value or calibration status. Both canonical configuration hashes match the previous runtime receipt. Current learned sizing remains `enabled=false`; its existing minimum samples `10`, minimum similarity `0.8`, same-direction `true`, same-strategy `false`, and success/multiplier tiers `0.7→1.2`, `0.8→1.6`, `0.9→2.0` are preserved. Isolated explicit enablement proves the mechanism can affect sizing; neither a controlled-coordinate match nor one ordinary 0.969849 similarity observation calibrates these values. Ten wins plus ten breakevens correctly yields `0.5` completed success. Existing matching/provenance, volume admission and MASR wording/eligibility boundaries remain in the disposition; no new policy is substituted for them.

Running sheet requested by Trey on December 10, 2026 (Pacific). The entry-scaffold
values make the adjustable mechanisms operable. They are **PROVISIONAL — calibration
open**, not recommended trading settings or established win probabilities. Earlier
MTF controls are identified separately below with their actual effects and evidence
limits; recording them does not change their configuration or calibration status.

## Maintenance instructions

- Keep this one sheet current during relevant authorized work. Give each new
  provisional control a stable `PV-` ID and record its exact value, unit, owning
  configuration path, effect, customer adjustment surface and remaining evidence.
  Include provisional choices such as check methods and timeframes, not just numbers.
- Preserve the distinction between **mechanism verified** and **value calibrated**.
  A passing replay or a visible setting does not select a profitable number.
  Keep the provisional label in the owning policy and its receipts until supported
  calibration is recorded. Changing a status label alone supplies no evidence.
- These initial rows apply to every listed strategy independently. If one owner's
  value changes, record that exception under `PV-ID/StrategyName`; do not leave a
  blanket claim that all owners still share the same value. Never apply a tuned
  value to other strategies just because their starting values matched.
- When replacing a provisional value, preserve the old value, new value, date,
  reason, source/configuration identity, data windows/tickers and evidence link.
  Record whether the change is experiment-only, delivered or actually activated.
  An inconclusive result leaves calibration open; do not invent a winning value.
- Link each change from `CHANGELOG.md` and update the
  [observability catalog](../../2026-12-08/bot-observability-catalog/README.md)
  when the observable behavior changes. Do this within the authorized task, not as
  an automatic whole-repo audit, retuning exercise or runtime activation.
- The [current numeric inventory](current-numeric-inventory.csv) is a dated census
  of both canonical configuration files, including committed and inherited working
  values. Refresh it during an authorized reconciliation; preserve its source
  identity. It supplements the owner/effect/evidence rows, not their verification.
- Customer control, actual consumption and truthful receipts are plumbing acceptance.
  Profitability calibration is later work. Record absent controls and hardcoded
  trading values explicitly; do not hide them behind a tuning-pending label.

## December 24 — Header display bands are not trading controls

The [account P&L header repair](../../2026-12-24/header-pnl-truth/README.md)
introduces no provisional trading value. It preserves the existing hardcoded
header display bands: SAFE below **20%**, WARN from **20%**, DANGER from **50%**,
with displayed loss capped at **100%**. The denominator is the current snapshot's
saved `initialBalance`; the numerator is loss below that saved start. These labels
are display-only, are not command-center controls, and do not govern order
permission or a session loss limit. The tooltip now states that distinction.
No calibration, recommended risk percentage or new configurable policy is implied.
The separate RiskGauge and actual backend risk controls are unchanged.

## December 24 — Actual customer control surface and effect timing

[Public-browser receipts](../../2026-12-24/stop3-customer-browser/README.md) observe
the existing twenty selected controls: aggregate `0.25`, absolute cap `0.075`,
confidence curve `0.5 / 2.5 / 0.5 / 0.5 / 4`, EMA periods `9 / 20`, and learning
`enabled=false`, minimum samples `10`, similarity `0.8`, same direction `true`,
same strategy `false`, tiers `0.7 -> 1.2`, `0.8 -> 1.6`, `0.9 -> 2.0`.
All match the selected owner's current descriptors and canonical values; all
eleven learning controls retain visible provisional labels. No value was changed
or calibrated. Settings revision remains 31 and internals revision 18.

Mixed controls now display both Next evaluation and New trades and appear in both
filters. Real unchanged-value Save and reload preserve identity/value; independent
isolated changed Save 9 -> 10 reaches an existing EMA detector on its next
observation. These separate proof levels close the demonstrated timing-display
fault without claiming every control or a live changed-policy trial.

The [same delivery's paper activation and browser/state/journal join](../../2026-12-24/stop3-customer-browser/runtime-browser-verification.json)
also replaces the unrelated frontend sizing formula with saved executor entry
evidence. It introduces no configurable number. The displayed base, confidence
factor, combined factor, allocation and limits belong to the actual historical
entry; they are not new baseline recommendations. The twenty controls above
remain at the same exact values after activation. Live changed-value application,
calibration and profitability remain distinct from this observed display proof.

## December 16 reconciliation — plumbing first

Trey reaffirmed that supported controls must let customers choose their own values.
The walk proves the mechanism with labeled provisional inputs; it does not choose
profitable entry/exit/confidence/boost numbers. Existing settings are preserved,
including existing risk rules. A provisional score is not a calibrated win probability.

The [complete numeric census](current-numeric-inventory.csv) contains **3,266 paths**
from the union of committed and working `config/settings.json` (2,089) and
`config/internals.json` (1,177), pinned to source HEAD `1a84246b`. It includes all
configured strategy and exit-contract numbers, confidence formulas, regime and
volume-profile boosts, confluence sizing, higher-frame inputs, launch/experiment
profiles, and operational numbers. Numeric array members have individual paths.
Booleans, text choices and frame lists remain in the existing policy tables and
descriptor receipt; they are not miscounted as numbers.

Every numeric row identifies the file and exact JSON path, committed and working
values, whether they differ, value status, and any directly matching customer
descriptor's unit, label and declared application timing. The full
[source identity and counts](../../2026-12-16/control-register-reconciliation/inventory-summary.json)
and [isolated descriptor observation](../../2026-12-16/control-register-reconciliation/README.md)
qualify this inventory. Six inherited numeric differences are visible; this task
does not accept, discard or activate them. Values marked `existing_value_no_calibration_claim`
are not newly chosen placeholders. The 96 explicitly provisional numeric controls
retain their existing policy status; no value or status was changed in configuration.

The actual working ConfigLoader returned 1,540 customer field descriptors in a
disposable paper-role read: 1,261 number, 192 boolean, 66 string and 21 array fields.
This proves descriptor generation at the pinned working source, **not** every Save,
consumer effect, customer browser rendering, override precedence or running value.
CSV matches use direct paths, unique exact source-owner receipts or numeric-array
parents. The paper profile's `minTradeConfidence` is linked through its source
receipt to the resolved customer field `confidence.minTradeConfidence`. An unmatched path
is not by itself a finding: inactive profiles and operational internals are included.

### Customer-control gaps that remain plumbing work

| Control or behavior | Current ownership and evidence | Required acceptance before calling it complete |
| --- | --- | --- |
| Strategy EMA reversal periods | Existing `EMA_REVERSAL_DEFINITION` fast `9`, slow `20` in `modules/EMASMACrossoverSignal.js:29`; the delivered repair preserves that definition through entry/exit, but there is no period selector for this pair | Customer-owned definition must reach entry, frozen position policy and exit consistently; existing saved positions retain their captured definition |
| Confidence-to-size curve | `config/internals.json:confidenceSizing`: minimum `0.5`, maximum `2.5`, base `0.5`, pivot `0.5`, slope `4`; current Executor consumer at `core/OrderExecutor.js:3488`; no corresponding descriptor in the observed view | Trace and deliver the intended editable owner and consumer together before advertising customer adjustability; numeric calibration remains later |
| Aggregate exposure control | Working `positionSizing.maxTotalExposure=0.25` is inherited and absent from HEAD; Executor has an inherited consumer; no direct descriptor in the current view | Reconcile the inherited producer/consumer and customer surface; a recorded value is not delivered or runtime-verified plumbing |
| Full customer setting round trip | The descriptor and existing page/transport/writer paths are documented below; natural Save/render proof is not universal | Observe selected owner, saved/applied revision, actual strategy effect and receipt; separate new-trade-only effects from controls allowed to update during a trade |

This is a complete numeric census of the two named files, not a claim to have found
every source literal or proved every existing setting's consumer. The previously
linked strategy/customer research remains the explicit source for additional fixed
display assumptions and inactive controls. Newly reached source-owned numbers must
be added with their reader and customer-control status, never silently omitted.

### December 16 paper verification — preserved values and observed consumers

The [activation/verification packet](../../2026-12-16/stop3-paper-verification/README.md)
records the unchanged working settings/internals hashes and the loaded paper
fingerprint. No provisional number, active strategy or calibration status changed.
A natural EMASMACrossover entry preserved its existing 9/20 EMA definition and
recorded three higher-frame confirmations with its provisional entry policy; this
is one observed consumer path, not universal settings Save/exit acceptance. The
period-selector gap above remains open.

The independent fixed-quantity LIMIT proof also qualifies the aggregate-exposure
row: a $500 plan for five shares can fill a favorable short at 101, making actual
notional $505. The present planning control is not a guaranteed post-fill dollar
ceiling. This finding changed no sizing rule or quantity. Separately, runtime
revealed inconsistent consumption of the existing internal 120,000 ms execution
mark-age limit: SessionRouter enforced it while exit-only simulation did not.
That is a plumbing defect; changing the threshold is not its repair. See the
packet's exact source/evidence limits before treating either observation as
calibrated or fully customer-adjustable behavior.

## Initial inventory and source identity

Checked at **December 10, 2026, 12:07 AM PST** (08:07 UTC) against HEAD
`e0d4f2e919f2157a461e9c31f68eeee65db03a82` on `codex/archive-legacy-env`.
All 16 working-tree `entryConfirmation` policies equal their committed HEAD values.
Unrelated inherited edits remain present and outside this documentation change.

This first inventory covers **nine controls per strategy, 144 owner-specific
settings total: 96 numbers and 48 status/method/frame controls**. It covers the new
entry-confirmation scaffold; it does not certify that every older setting in the
bot has been inventoried or calibrated. Add other provisional controls as their
authorized walk work reaches them. Existing risk rules, broker facts and unrelated
settings are not reclassified or replaced by this sheet.

All paths below are relative to
[`config/settings.json`](../../../../../config/settings.json):
`strategies.<StrategyName>.entryConfirmation.<Control>`.

## Values and the work still owed

Each PV-001 through PV-009 control below has status **PROVISIONAL**. The value
column is a checked configuration snapshot, not a live dashboard or an instruction
to overwrite it. The later MTF context tables carry their separate status.

| ID | Control | Current value | Actual meaning/effect | What later evaluation must establish |
| --- | --- | --- | --- | --- |
| PV-001 | `calibration` | `provisional` | Status copied with the owner's policy into receipts; not a trading score | Record supporting evidence before choosing `operator_calibrated`; the label itself proves nothing |
| PV-002 | `timeframes` | `1h`, `4h`, `1d` | Only listed frames strictly higher than the entry frame are applicable | Which native higher frames support this strategy across entry frames and market periods |
| PV-003 | `check` | Per-owner assignments below | Selects the existing SMA-direction, MACD-sign or RSI-threshold check | Which confirmation method fits each strategy; this does not rerun its complete setup on the higher frame |
| PV-004 | `minimumConfirmations` | `0` confirmed frames | Adds no confirmation requirement; missing evidence is still reported as unavailable | The useful required count, including missing evidence and entry frames with fewer applicable higher frames |
| PV-005 | `scoreBonusPerConfirmation` | `0` score points | Adds no new score boost; a nonzero value also affects existing confidence-based sizing and frozen exits | Selection effect and resulting size/exit economics, not just the winning score |
| PV-006 | `baseSizeMultiplier` | `1` multiplier | Adds no base size adjustment; contributes before existing caps and quantity rounding | The owner-specific size effect, filled quantity, exposure and account result |
| PV-007 | `sizeBonusPerConfirmation` | `0` multiplier increment | Adds no size increment per confirmed frame | The evidence-to-size relationship, combined with other sizing factors and caps |
| PV-008 | `rsiBuyMax` | `40` RSI | Under `rsi_extreme`, a finite higher-frame RSI at or below this value confirms a buy proposal | A suitable buy-side threshold for each owner choosing RSI confirmation |
| PV-009 | `rsiSellMin` | `60` RSI | Under `rsi_extreme`, a finite higher-frame RSI at or above this value confirms a sell proposal | A suitable sell-side threshold for each owner choosing RSI confirmation |

The size contribution is `baseSizeMultiplier + confirmedCount × sizeBonusPerConfirmation`.
It combines with the existing same-direction confluence and regime factors before
account caps and rounding. A zero additional requirement/bonus is neutral only for
these new controls; existing entry conditions and MTF adjustments still apply.
RSI thresholds are configured for every owner but affect confirmation only when
that owner selects `rsi_extreme`. A daily entry has no higher frame in this initial
list; a positive required count would therefore exclude that proposal.

### Every strategy's higher-timeframe values from the last repair

Rechecked on December 10 at **12:11 AM PST** against `107814cf` and source repair
`c898a22d`. All 16 policies still match committed HEAD. Every row has
`calibration: provisional`. Columns expand PV-002 through PV-009 for each owner;
"size base / increment" means `baseSizeMultiplier / sizeBonusPerConfirmation`.
"RSI buy / sell" means `rsiBuyMax / rsiSellMin`, used only by the RSI check.
These are configured owners; a row does not establish enablement or a natural trade.

| Strategy owner | Listed higher frames | Check | Minimum count | Score bonus / confirmation | Size base / increment | RSI buy / sell |
| --- | --- | --- | --- | --- | --- | --- |
| `EMASMACrossover` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `LiquiditySweep` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `BreakRetest` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `RSI` | `1h,4h,1d` | `rsi_extreme` | `0` | `0` | `1 / 0` | `40 / 60` |
| `MADynamicSR` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `CandlePattern` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `MarketRegime` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `OGZTPO` | `1h,4h,1d` | `macd_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `OpeningRangeBreakout` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `SmartMoneySweep` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `DonchianBreakout` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `PropSafeEMAPullback` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `EMATrendRetest` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `RSI2MeanReversion` | `1h,4h,1d` | `rsi_extreme` | `0` | `0` | `1 / 0` | `40 / 60` |
| `TimeSeriesMomentum` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |
| `NoWickImbalance` | `1h,4h,1d` | `trend_alignment` | `0` | `0` | `1 / 0` | `40 / 60` |

The applicable subset depends on the proposal's own frame. Source:
`core/StrategyOrchestrator.js:1348`, `_evaluateEntryConfirmation`.

| Proposal frame | Applicable frames from this initial list |
| --- | --- |
| `1m`, `5m`, `15m`, `30m` | `1h`, `4h`, `1d` |
| `1h` | `4h`, `1d` |
| `4h` | `1d` |
| `1d` | None; no higher frame is configured |

Shared starting assignments do not create a shared strategy pipeline. Each strategy
owns its proposal and policy. The MTF indicator periods are existing shared inputs;
this sheet does not claim they have become individually owned or calibrated.

### Earlier MTF values alongside the new controls

These four owner groups and the shared indicator inputs predate `c898a22d` and are
unchanged by that repair. Their values match both current HEAD and its pre-repair
source. Status: **existing configuration; calibration not established by this
inventory**. They are recorded here so later evaluation accounts for both old and
new contributions, rather than treating the new zero bonuses as the entire MTF path.
All paths in this table are in `config/settings.json`.

| ID | Configuration path | Current value | Actual consumer effect |
| --- | --- | --- | --- |
| MTF-001 | `orchestrator.emaCrossoverMtf.hourlyTrendVetoMultiplier` | `0.95` | Recorded in the 1h conflict annotation; this path does not multiply the score or veto the proposal |
| MTF-002 | `orchestrator.emaCrossoverMtf.fourHourMacdBoostMultiplier` | `1.15` | Recorded in the 4h MACD-alignment annotation; this path does not boost the score |
| MTF-003 | `orchestrator.emaCrossoverMtf.freshLongTermCrossoverMinTrendStrength` | `0.3` | Threshold for the 1h unconfirmed-fresh-50/200-cross annotation |
| MTF-004 | `orchestrator.maDynamicSRMtf.requireHourlyTrendAlign` | `true` | Enables the 1h trend-conflict score penalty; it is not a separate rejection gate |
| MTF-005 | `orchestrator.maDynamicSRMtf.hourlyTrendConflictMultiplier` | `0.95` | Multiplies the conflicting proposal's score, subject to the existing minimum-score floor |
| MTF-006 | `orchestrator.maDynamicSRMtf.fourHourAlignBoost` | `0.08` | Adds score points for a 1h proposal aligned with 4h trend, subject to the existing clamp |
| MTF-007 | `orchestrator.maDynamicSRMtf.compressionBandwidthThreshold` | `0.01` | Threshold for a 4h compression annotation; no score change |
| MTF-008 | `orchestrator.rsiMtf.penalizeAgainst4hTrend` | `true` | Enables RSI's 4h conflict score penalty |
| MTF-009 | `orchestrator.rsiMtf.fourHourTrendConflictMultiplier` | `0.95` | Multiplies RSI's conflicting score, subject to the existing minimum-score floor |
| MTF-010 | `orchestrator.rsiMtf.hourlyRsiAlignBoost` | `0.1` | Adds points when 1h RSI supports the proposed direction, subject to the existing clamp |
| MTF-011 | `orchestrator.rsiMtf.hourlyRsiBuyMax` | `40` | Legacy 1h buy check uses strictly below this threshold |
| MTF-012 | `orchestrator.rsiMtf.hourlyRsiSellMin` | `60` | Legacy 1h sell check uses strictly above this threshold |
| MTF-013 | `orchestrator.ogzTpoMtf.fourHourTrendBoostMultiplier` | `1.12` | Multiplies OGZTPO's score when 4h trend agrees |
| MTF-014 | `orchestrator.ogzTpoMtf.hourlyMacdAlignBoost` | `1.08` | Multiplies OGZTPO's score when 1h MACD agrees |
| MTF-015 | `orchestrator.ogzTpoMtf.bandwidthThreshold` | `0.015` | Threshold for a 4h volatility annotation; no score change |

Source: `core/StrategyOrchestrator.js:1159` and `modules/RSIStrategy.js:165`.
These earlier adjustments use their fixed 1h/4h lookups; the new scaffold's
strictly-higher-frame filter does not redefine them. The earlier RSI check uses
strict comparisons, while PV-008/PV-009 use inclusive comparisons. Both paths
remain identifiable; this documentation does not merge or alter them.

The gate comes from
`launchProfiles.<profile>.confluence.strategyMtf.enabled` (paper: `true`), resolved
to `orchestrator.strategyMtfConfluence.enabled` by `foundation/ConfigLoader.js:1153`.
The existing settings schema exposes MTF-004/005/006, MTF-008 through MTF-014 for
the next ranking evaluation. MTF-001/002/003/007/015 are not in that editable
schema; their customer editing is not claimed here. Source: `ConfigLoader.js:3222`.

### Shared inputs used by the higher-frame checks

These are existing configuration, not additional provisional values introduced by
the last repair. Record any later authorized tuning here with its cross-strategy
effect; changing a shared period affects every consumer using that indicator.

| ID | Configuration path | Current value | Effect |
| --- | --- | --- | --- |
| MTF-016 | `orchestrator.mtfAdapter.indicatorPeriods.rsi` | `14` | RSI period in candles of the inspected frame |
| MTF-017 | `orchestrator.mtfAdapter.indicatorPeriods.smaFast` | `10` | Fast SMA period |
| MTF-018 | `orchestrator.mtfAdapter.indicatorPeriods.smaSlow` | `50` | Slow SMA period |
| MTF-019 | `orchestrator.mtfAdapter.indicatorPeriods.ema` | `21` | EMA period in the shared snapshot |
| MTF-020 | `orchestrator.mtfAdapter.indicatorPeriods.macdFast` | `12` | Fast MACD period |
| MTF-021 | `orchestrator.mtfAdapter.indicatorPeriods.macdSlow` | `26` | Slow MACD period |
| MTF-022 | `orchestrator.mtfAdapter.indicatorPeriods.atr` | `14` | ATR period in the shared snapshot |
| MTF-023 | `orchestrator.mtfAdapter.indicatorPeriods.bollingerPeriod` | `20` | Bollinger period, including bandwidth annotations |
| MTF-024 | `orchestrator.mtfAdapter.indicatorPeriods.bollingerStd` | `2` | Bollinger standard-deviation multiplier |
| MTF-025 | `orchestrator.mtfAdapter.minCandlesForAnalysis` | `30` | Minimum completed bars before calculating a frame snapshot; not proof every longer-period indicator is available |

Source: `modules/MultiTimeframeAdapter.js:228,270`; all ten fields are in the
existing editable schema at `foundation/ConfigLoader.js:2762`. These producer
values are shared; RSI2MeanReversion's new higher-frame RSI confirmation therefore
uses this 14-period input, not an implicit rerun of its own entry algorithm.

The separate common MTF booster also remains distinguishable. In all 16 listed
strategies, `confluenceBoost.enabled=false` and `confluenceBoost.weight=0`; the paper
profile's global booster switch is `true`, but those per-owner opt-ins prevent it
from changing their scores. It does not disable the new `entryConfirmation` checks
or the earlier four owner groups. Source: `core/StrategyOrchestrator.js:1075,1159,2316`.

## Where to adjust and inspect the new entry controls

Use `/control-panel.html`, select the authenticated bot owner, then **Strategy ->
strategy name**, or search `entryConfirmation`. The existing settings schema exposes
all nine controls for each owner. Edits apply to the next strategy entry proposal;
the policy is retained in its confirmation receipt. Source owners are
[`ConfigLoader.js`](../../../../../foundation/ConfigLoader.js) (`ENTRY_CONFIRMATION_FIELDS`,
`getSettingsView`, `saveSettings`) and
[`StrategyOrchestrator.js`](../../../../../core/StrategyOrchestrator.js)
(`_evaluateEntryConfirmation`, winner `sizingContributors`). TradingLoop carries the
receipt to autopsies/dashboard payloads; OrderExecutor preserves it in entry plans
and filled-position ledgers.

The [customer-controls trace](../customer-settings-confirmation/README.md) distinguishes
the served page, editable schema, writer and consumer evidence from the still-open
browser render/Save proof. This register adds no new UI or automatic tuning.

## Verification is not calibration

- [Scaffold receipts](../../2026-12-09/strategy-entry-scaffolding/README.md): actual
  production-method checks and completed replays demonstrate owner-specific effects,
  neutral economic comparisons and a changed filled size. The fixture multiplier
  `1.25` is an experiment, not the configured production value or a recommendation.
- [Paper activation](../../2026-12-09/strategy-entry-scaffolding/activation/README.md):
  all 144 values matched the authenticated response and canonical configuration in
  that dated observation. The window contained no new entry proposal or fill using
  the scaffold. It does not establish natural entry/fill evidence or profitability.
- No value in this sheet has completed the agreed calibration gauntlet. Later work
  uses the production modules and the
  [two-year baseline, earlier/later holdouts and cross-ticker sequence](../../../../../backtester/README.md#two-year--earlier--later--cross-ticker-gauntlet).
  Freeze the selected configuration across the holdouts and tickers, record which
  data informed selection, and do not call already-used tuning data unseen.
  Results support a documented choice; they do not guarantee future returns.
- The December 10 [entry Matrix integration](../matrix-entry-variants/README.md)
  adds named `strategy_entries` variants for all nine controls and carries every
  variant through every declared window/ticker. The
  [backtester guide](../../../../../backtester/README.md#entry-confirmation-experiments)
  gives the commands, accepted values and receipt locations. Experiments use
  disposable configuration copies; no provisional live value was replaced.
  Short plumbing replays do not complete this register's calibration gauntlet.

The [December 10 selector repair](../confirmation-selection/README.md) compares
the owner's higher-frame confirmation count after an exact ranking-score tie.
Frame and check choices therefore affect ties even with a zero minimum/score bonus
and a size multiplier of one; counts are not normalized quality scores. Equal scores
and equal counts still retain candidate order with an explicit pending-upside receipt.
The potential-upside comparison remains separate work. This register supplies neither
an invented upside number nor a claim that Stop 3 is closed. Optional fee assumptions and example
experiment numbers remain labeled in the backtester guide; they are not established
broker pricing or newly selected production values.

## December 12 research control inventory — no value changes

The [customer control/preview handoff](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/customer-surfaces/CATALOG-REGISTER-HANDOFF.md)
records additional display assumptions separately from canonical trading controls.
SizePreview hardcodes 1% risk, 1.5 ATR, a 0.3% stop floor, a 50% equity cap and
0.5/1/1.4/1.8 multipliers at confidence 0.45/0.65/0.80, substituting 0.5 for
missing confidence. RiskGauge's browser-local 5% limit and 50%/80% warning levels
do not set the bot's loss policy. Golden-proximity uses five 0.2 weights and a
0.8 display threshold; the handoff names its individual tests and source owners.
These are existing, uncalibrated display mechanisms, not approved sizing values.
The same handoff identifies operational session/ticket/heartbeat/UI waits, the
count-based learning label and mismatched checkout offers. No value was changed;
customer-configurable execution settings, browser constants and product choices
must not be presented as one interchangeable configuration surface.

The [storage ownership handoff](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/observability-storage/CATALOG-HANDOFF.md)
records current memory/list/queue/capture limits, writer intervals and their exact
owners. A list limit does not necessarily bound file reading or disk usage. The
pending retention design's 256 MiB total, seven-day age, 8 MiB segment target and
2 GiB engineering ceiling are proposals, not deployed controls or calibrated
capacity. No existing value or customer-history retention changed. Conditions
for source-copy cleanup are separate from any later protected-history migration.

December 14: the [logging closeout plan](../../2026-12-14/logging-closeout-plan/README.md)
retains the proposed 256 MiB total and seven-day window. Full-budget behavior while
Q: is offline remains an operator decision: expire old classified diagnostics or
pause new optional diagnostic writes. No storage value is installed or calibrated;
protected customer history and trading settings are unchanged.

The [independent lifecycle wave](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/COMPARISON.md)
adds source inventories for later calibration without declaring existing settings
new provisional choices or selecting replacements:

- [Sizing control ownership](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/sizing-fills/ARCHITECTURE.md)
  identifies equity versus available-capital units, confidence/confluence/regime
  factors, share bounds, pending reservations and historical profile overrides.
  The aggregate cap is consumed but absent from the current hot-edit allowlist.
- [All sixteen exit-contract source settings](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/COVERAGE.md)
  include exact configured values and strategy hint overrides. Base-contract tiering
  is disabled; historical profiles can differ. Accepted ATR-target and remainder-trail metadata have incomplete
  consumers. Do not calibrate a label as though its mechanism were already proved.
- [TRAI controls and units](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/trai/COVERAGE.md)
  distinguish observer-only risk/confidence from executable sizing, requested
  model/token settings from applied response evidence, and declared monitoring
  fields from enforced limits. No current observer output sizes an actual order.

These are pinned working-source observations, not runtime settings, broker fee
facts, customer Save proofs or recommended defaults. No PV value, strategy exit
policy, account fee assumption or calibration status changed in this wave.

The [December 12 all-strategy control census](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/strategies/COVERAGE.md)
adds exact configured inputs, raw-score formulas, per-owner confirmation values,
exit families and adjustment surfaces for all sixteen registered strategies.
These are inspected existing values, not newly selected defaults. It identifies
inactive exposed OGZTPO vote controls, differing paper/backtest EMA behavior and
missing exit inputs; a saved value is not proof its mechanism operates. No value
or calibration status changed in that research.

The [December 12 learning control handoff](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/learning/OBSERVABILITY-VALUES-HANDOFF.md)
records exact existing controls, owners, descriptors and calibration gaps. Selected
active `config/settings.json` owners are inventoried here; these are not newly
chosen values or a claim that each existing setting was originally provisional:

| Owner | Existing value | Effect and remaining evidence |
| --- | --- | --- |
| `patternMemory.minSamples` | 10 nonflat outcomes | Score/status qualification; independent sample meaning and calibration unresolved |
| `patternMemory.successThreshold` / `failureThreshold` | 0.65 / 0.35 | Promotion/quarantine labels; no current sizing authority or profitable threshold proof |
| `patternMemory.decayHalflifeDays` / `recentResultCount` / `unweightedResultWeight` | 30 days / 100 outcomes / 0.1 | Relative recency and rate blend; not validated absolute confidence decay |
| `patternMemory.maxAgeDays` / `maxPatterns` | 90 days / 10,000 records | Existing retention; cap comparator defect precedes any calibration |
| `patternMemory.dtwThreshold` | 0.62 | Fuzzy matching; representation/label correspondence must be resolved before tuning |
| `patternMemory.persistToDisk` / `saveIntervalMs` | true / 300,000 ms | Persistence cadence; acknowledgment/durability limits remain source findings |

The linked handoff also inventories measurement scales, dormant PID gains/targets,
optional exit controls, maturity labels and TRAI settings, with exact owner and
customer-descriptor limits. Dormant values are not active decision controls.
No bank, setting, calibration status or trading policy changed in this research.

The [December 12 backtesting inventory](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/backtesting/INVENTORY.md)
records the existing explicit fee profiles, slippage, tuning-profile controls,
entry/exit variant owners, campaign reserve and result-analysis assumptions. No
fee or trading value was selected or changed. A zero-commission profile still
contains price slippage; an explicitly selected crypto placeholder is not a broker
fee claim. Generic-import capital/confidence/fee assumptions are reported as
unsupported presentation behavior, not recommended defaults. Advisory pooled
sample thresholds are not statistical acceptance guarantees. Use the linked exact
owner/value inventory when those mechanisms are repaired or later calibrated.

The [December 12 Pine control inventory](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/pine-semantics/COVERAGE.md)
records existing internal constants: 500 retained bars, a 1,000-iteration while
limit, bridge confidence 0.75, quantity/sizing fallback 1 and internal equity
10,000. It also records the native comparator's direction-only default and
numeric comparison tolerances. These are inspected implementation values, not
customer-approved trading numbers, calibrated probabilities or an actual account
balance. Their effects and missing customer/configuration surfaces remain explicit;
research does not authorize moving them into a new configuration owner.

## Replacement history

No provisional value has been replaced by this change. Add dated, owner-specific
old -> new entries here with the evidence and delivery/activation status when that
actually happens; retain the initial snapshot above as history.

## 2026-12-14 — Developer console detail control

`config/settings.json:observability.evalTraceEnabled = false` now owns optional detailed console trace output. The existing customer settings panel exposes **Developer console trace detail** as a boolean; acknowledged changes reach the next trace event through the current snapshot getter. Structured subscribers/dashboard delivery do not depend on this value. This is an operational storage choice, not a trading calibration or universal logging switch. Exact-source isolated save/getter verification and independent review are retained in [logging-delivery](../../2026-12-14/logging-delivery/CONSOLE-SETTING-REVIEW.md). Bot stopped; no runtime application claimed. Earlier internal `true` owner is removed, not silently shadowed.

### 2026-12-14 — Developer console retention policy

- Owner: `config/settings.json:observability.diagnostics`; exact starting values `maxBytes=268435456` (256 MiB combined), `maxAgeDays=7`, `fullPolicy=expire_old_diagnostics`. ConfigLoader exposes customer byte/age controls and the single supported explicit expiry policy through existing authenticated settings. Saves apply at the next maintenance check; the selected bot must be connected to save through its panel.
- Effect: retire prefixes only from eight named PM2 stdout/stderr streams with receipts; archive availability does not gate classified expiry. Financial/audit stores, application JSONL, learning and review evidence are excluded. Developer console EVAL-TRACE detail remains separately disabled through `settings.observability.evalTraceEnabled=false`.
- Operational cadence: source-owned systemd timer, 30 seconds after boot and ten seconds after completion, one-second accuracy; 45-second service timeout. This is a periodic target, not a quota or guaranteed retention window. Failures, between-check growth and final blocks can exceed the target. Minute observations delay age eligibility; unsupported external truncation requires inspection.
- Evidence: [actual turnover, append continuity, policy save/read, failure handling and review](../../2026-12-14/logging-delivery/RETENTION-OPERATIONS.md). These are explicitly chosen storage controls, not profitability calibration. Production load/volume observation remains needed after a separately authorized bot start; current bot is stopped.

#### Actual maintenance activation — December 14

The retention settings above are now consumed by the installed independent maintenance service: revision 26, `maxBytes=268435456`, `maxAgeDays=7`, `fullPolicy=expire_old_diagnostics`. The first successful live check reduced 699,976,497 console bytes to 268,434,225; subsequent scheduled checks passed. [Exact live policy, configuration-file hash and operation](../../2026-12-14/logging-delivery/retention-live-first-success.json); [timer, preserved tails and process evidence](../../2026-12-14/logging-delivery/retention-live-verification.json). No value changed during activation. The full working settings hash includes preserved inherited settings; this proves the named retention policy, not approval of every inherited control.

The console-detail flag and bot-facing configuration/UI behavior still need the stopped bot's separately authorized activation. The mechanism/customer descriptors have isolated proof, but no authenticated panel save or production-volume calibration is claimed. Operational target/cadence and age limitations remain as documented above.

## December 15 — Diagnostic controls observed in the activated paper bot

[The actual startup receipt](../../2026-12-15/logging-paper-activation/README.md)
confirms `observability.evalTraceEnabled=false` and diagnostic controls
`maxBytes=268435456`, `maxAgeDays=7`, `fullPolicy=expire_old_diagnostics` in the
bot's authenticated settings response, matching the two canonical configuration
files and current bot fingerprint. No value changed in this verification. Both
startup-failure trace events reached the dashboard connection with detailed
console output disabled. The bot is held by a stock/crypto startup ownership
mismatch, so normal trading-volume acceptance and browser save/render proof
remain outstanding. This updates the earlier stopped-bot activation limitation;
it does not change the periodic retention guarantee or calibrate a trading value.

## December 16 — Existing EMA reversal definition and customer-control limit

`EMASMACrossoverSignal.EMA_REVERSAL_DEFINITION` records the strategy's existing fast period **9**, slow period **20**, first-period SMA seed, supplied-history calculation, and `CandleHelper.c` close source. The December 16 repair does not select or change these values: it carries the actual entry pair into the frozen strategy policy and uses the same calculation at exit. Generic `indicators.emaPeriods=[20,50,200]` is a separate owner and does not configure this pair.

This is an existing source-owned definition, **not a calibrated recommendation and not currently a customer-adjustable period pair**. The customer strategy/exit controls remain distinct. No new period selector or hidden setting was added in the plumbing repair. Further authorized work must expose and verify an owner-specific setting before claiming customers can change these periods; parameter/performance evidence remains open. [Source and actual-owner verification](../../2026-12-16/startup-ownership/ema-reversal-input/README.md), [independent review](../../2026-12-16/ema-reversal-independent-review/README.md). No value replacement or paper-runtime activation occurred in this delivery.

## 2026-12-16 — Existing SmartMoneySweep opening-window controls

These are existing canonical values, unchanged by the native-window/settings-state repair. The working and committed settings agree on all five values. This records their provenance and mechanism evidence, not profitable calibration.

| Configuration owner in `config/settings.json` | Exact stored value | Effect and existing customer surface |
| --- | --- | --- |
| `strategies.SmartMoneySweep.ivbMinutes` | `30` minutes | Duration measured from captured native candles; existing editable ConfigLoader descriptor applies on the next SMS observation/evaluation. |
| `strategies.SmartMoneySweep.cashSessionStartHour` | `9` | Cash-opening hour in the strategy's existing Eastern-time convention; existing settings descriptor/session evaluation. |
| `strategies.SmartMoneySweep.cashSessionStartMinute` | `30` | Cash-opening minute; changes the native window boundary and existing session evaluation. |
| `strategies.SmartMoneySweep.cashSessionEndHour` | `16` | Existing cash-session end hour; unchanged by this repair. |
| `strategies.SmartMoneySweep.cashSessionEndMinute` | `0` | Existing cash-session end minute; unchanged by this repair. |

[The delivery packet](../../2026-12-16/smart-money-native-window/DELIVERY.md) links actual isolated ConfigLoader save/publication, retained caller and native-coverage evidence. Duration/start changes rebuild only their dependent IVB state; unrelated settings and consumed/CVD memory remain. The existing settings/WebSocket path is source-traced. Browser rendering, every cross-field calendar combination and natural paper application were not verified. These values have not been calibrated across the strategy gauntlet; synthetic 31/45/60-minute and shifted-start fixture values were never applied to operator configuration and are not recommended defaults.

## December 23 — Operator-selected default fee semantics delivered

Canonical `config/settings.json` now delivers the inherited operator choice: `fees.model=percent`; `makerFee=0`, `takerFee=0`, `perShare=0`, `minOrderFee=0`, `totalRoundTrip=0`, `safetyBuffer=0`; `slippage=0.0005` unchanged. These are modeled default semantics, not calibrated brokerage rates. The existing customer descriptors expose model/maker/taker/per-share/minimum/slippage; totalRoundTrip/safetyBuffer are not hot-editable descriptors. Backtests explicitly select named fee profiles with `--fee-profile`; no flag resolves the existing `zero` profile. The existing nonzero stock and crypto-placeholder profiles remain unchanged and are not endorsed as actual venue charges.

[Real consumer/replay evidence and loaded-control observation](../../2026-12-22/fees-default-delivery/README.md) and [independent review](../../2026-12-22/fees-default-review/README.md) establish mechanics. At December 23 00:00 UTC the running six exposed controls matched; no natural fill or browser Save was tested. Broker actual-fee custody and the legacy short direct-close/reduce fee-sign defect remain separate. No calibration or per-broker hardwired rate was added.

## December 23 — MarketRegime existing values preserved during label repair

The directional-label repair changes no setting. Existing `config/internals.json` strategy confidence values remain scale `0.8`, aligned multiplier `1`, conflict `0.4`, partial `0.7`. The strategy's existing ranking threshold is `0.35`; entry confirmation frames are `1h`, `4h`, `1d`, minimum confirmations `0`, score bonus `0`, base sizing multiplier `1`, size bonus `0`. All seven saved profiles retain `enableMarketRegime=false`. These are existing provisional/un-calibrated mechanisms, not recommended probabilities or a new activation.

[Author enabled-sandbox execution](../../2026-12-22/market-regime-contract/README.md) and [independent actual-producer review](../../2026-12-22/market-regime-review/README.md) verify the vocabulary repair and switch preservation. Zero required confirmations still means missing/opposed higher frames need not block; receipts say unavailable/not-confirmed rather than inventing success. No number was tuned and no customer browser or natural enabled-entry proof is claimed.

## December 23 — Delivered aggregate exposure control

`positionSizing.maxTotalExposure = 0.25` is now the delivered canonical settings leaf and existing Executor admission input, exposed through the ordinary customer settings view/writer. This preserves the inherited/operator 25% aggregate limit; it is not a new profitability recommendation. Unit: account fraction. Application: next entry size calculation; existing positions are not resized. Zero blocks new entry while existing exit execution remains independent. The declared domain accepts finite nonnegative numbers; other account/position constraints remain separately visible.

[Executed delivery](../../2026-12-23/exposure-delivery/AGGREGATE-DELIVERY.md) establishes save -> active calculation -> admission reservation -> persisted order/position -> entry journal and reload in isolation. The review uses 0.02, 0 and 1.5 only as disposable contrasts; production stays 0.25. Runtime activation/natural entry and browser round-trip remain pending. Individual normal/absolute cap and learned-boost eligibility are separate controls; this delivery does not define or calibrate a boost policy.

## December 23 — Confidence curve moves to the editable settings owner

These existing numbers are preserved, with no profitability/calibration claim. The former `internals.confidenceSizing` object is removed. Customer surface: ordinary settings view/writer. Application: each new entry size calculation; existing trades are not resized. The same canonical leaves are available as typed backtest descriptor overrides. Settings revision27 / internals17.

| Stable control | Canonical settings path | Exact value | Unit/effect |
| --- | --- | ---: | --- |
| PV-SIZE-CURVE-01 | positionSizing.confidenceSizing.minMultiplier | 0.5 | Lower multiplier bound |
| PV-SIZE-CURVE-02 | positionSizing.confidenceSizing.maxMultiplier | 2.5 | Upper multiplier bound |
| PV-SIZE-CURVE-03 | positionSizing.confidenceSizing.baseMultiplier | 0.5 | Multiplier at pivot |
| PV-SIZE-CURVE-04 | positionSizing.confidenceSizing.confidencePivot | 0.5 | Confidence fraction at pivot |
| PV-SIZE-CURVE-05 | positionSizing.confidenceSizing.multiplierSlope | 4 | Multiplier change per confidence fraction |

The formula and existing dynamic-sizing switch, allocation/caps, strategy/confluence and quantity rules are unchanged. [Executed receipts](../../2026-12-23/confidence-sizing-controls/README.md) prove save/descriptor -> actual sizing -> fill/state/journal in isolation; the independent review also proves a fresh process reload. Numeric trial contrasts are disposable inputs, not production changes. Runtime activation, natural entry and customer browser proof remain pending. The curve is mechanically selectable; no trading score is thereby calibrated as a probability.

## December 23 — Primary EMA period controls replace the source-owned gap

This updates the December 16 gap above. Existing values remain unchanged and uncalibrated; the pair is now customer-adjustable for this strategy only.

| Stable control | Canonical owner | Exact value | Unit and effect |
| --- | --- | ---: | --- |
| PV-EMA-PRIMARY-01 | settings.strategies.EMASMACrossover.fastPeriod | 9 | Candles in the primary EMA fast calculation; next observation/new position |
| PV-EMA-PRIMARY-02 | settings.strategies.EMASMACrossover.slowPeriod | 20 | Candles in the primary EMA slow calculation and minimum producer warmup; next observation/new position |

Customer surface: existing configuration panel and authenticated settings writer; typed backtest descriptor overrides use the same paths without the `settings.` prefix. Fast must be a positive integer below slow. Slow must fit the actual `internals.candleStore.maxCandles` capacity, currently 250; the panel metadata derives fast maximum 249/slow maximum 250 from that owner. This is physical input availability, not a tuned profitability ceiling. Existing positions keep the captured entry definition and measurements after later edits. The primary vote weight is unchanged at 1, now named `internals.strategies.EMASMACrossover.pairWeights.emaPrimary` rather than a hardcoded-period label; secondary pairs are unchanged.

[Actual delivery, independent failure/recheck and parent native/replay evidence](../../2026-12-23/ema-period-controls/delivery/README.md) establish plumbing in isolation. Settings revision 29/internals 18; runtime activation and customer browser proof remain pending. Selection of profitable periods still requires strategy-specific unseen-window/ticker evidence; 9/20 are preserved existing values, not newly recommended defaults.

## December 23 — Configurable learned-history sizing (provisional)

These controls belong to `config/settings.json:positionSizing.learningSizing`. Every row is editable through the existing authenticated configuration settings panel/writer and accepted by typed descriptor overrides. Application is the next new entry sizing calculation; existing positions and strategy ranking/direction are unchanged. `calibration: provisional` appears in settings, field labels and captured qualification. No value below is a profitability recommendation.

| Stable control | Leaf below positionSizing.learningSizing | Exact value | Unit/effect |
| --- | --- | --- | --- |
| PV-LEARN-SIZE-01 | enabled | false | Explicit enablement of historical size adjustment |
| PV-LEARN-SIZE-02 | minimumSamples | 10 | Retained complete outcomes, maximum actual retention capacity 100 |
| PV-LEARN-SIZE-03 | minimumSimilarity | 0.8 | Existing exact/DTW match similarity fraction |
| PV-LEARN-SIZE-04 | sameDirectionOnly | true | Select completed outcomes in the proposed direction |
| PV-LEARN-SIZE-05 | sameStrategyOnly | false | Optional filter to the proposing strategy within the same bank |
| PV-LEARN-SIZE-06 | tiers.1.minimumSuccessRate | 0.7 | Net-winning fraction among selected complete outcomes |
| PV-LEARN-SIZE-07 | tiers.1.multiplier | 1.2 | Requested size multiplier |
| PV-LEARN-SIZE-08 | tiers.2.minimumSuccessRate | 0.8 | Net-winning fraction |
| PV-LEARN-SIZE-09 | tiers.2.multiplier | 1.6 | Requested size multiplier |
| PV-LEARN-SIZE-10 | tiers.3.minimumSuccessRate | 0.9 | Net-winning fraction |
| PV-LEARN-SIZE-11 | tiers.3.multiplier | 2.0 | Requested size multiplier |

Thresholds are strictly increasing; the highest qualified tier supplies one factor. Complete net-dollar winners, losses and breakevens are explicit; legacy aggregate counters/incomplete outcomes do not qualify. Optional filtering does not create separate long/short banks. Existing account/position/book caps and share rounding still determine the final order and are named in its sizing budget. Metadata `operator_calibrated` is supported but no calibration is asserted or silently performed.

[Actual staged-source execution and independent review](../../2026-12-23/learned-pattern-sizing/delivery/README.md) establish plumbing. The existing backtest harvest-only policy still prevents bank decision reads; descriptor admission alone does not establish an applied replay boost. Runtime activation, natural qualifying history, browser Save/render and profitable calibration remain separate. Current delivered baseline remains disabled.

## December 23 — Absolute-position ceiling reconciliation

`entryLogic.sizing.absoluteCapPercent` is delivered as `0.075` (7.5% of account equity), replacing the inherited committed `0.15`; settings revision 31. This is the recorded policy ceiling, not a calibrated recommendation. The existing editable customer descriptor and settings writer remain the owner. It constrains the next planned entry; existing positions are unchanged.

The active normal ceiling remains `positionSizing.maxPositionSize=0.05`, and aggregate exposure remains `positionSizing.maxTotalExposure=0.25`. The ordinary 5% ceiling also constrains learned-size requests; no boosted-entry exemption was invented. Configurable mechanism and contrasting actual entries are verified in [the delivery packet](../../2026-12-23/absolute-cap-disposition/delivery/README.md). Runtime activation remains pending. Profile-specific backtest settings remain separate.

## December 23 — Current census and activated controls

The [current numeric inventory](current-numeric-inventory.csv) now reflects delivered source `56f66c27` and canonical settings revision 31/internals revision 18: 3,276 numeric paths, zero working-versus-committed value differences, 104 explicitly provisional numeric leaves. [Census identity and limits](../../2026-12-23/stop3-final-batch-runtime/inventory-summary.json) preserve exact source hashes. Actual isolated ConfigLoader returned 1,559 descriptors; matching a descriptor does not by itself prove a consumer, and unmatched internal/inactive-profile paths are not silently labeled defects.

[Actual paper activation](../../2026-12-23/stop3-final-batch-runtime/README.md) verifies all twenty selected controls through sixteen authenticated running-bot replies: the five confidence-size leaves, aggregate ceiling, absolute ceiling, EMA fast/slow periods and eleven learned-sizing leaves. Each matches the canonical value, provenance and editable descriptor. Learning remains explicitly disabled and provisional; no value was tuned. The existing 5% normal ceiling still applies; the later natural entry does not reach it. Conditional enabled effects were proved separately in the retained isolated executions; no natural learned boost, browser Save or profitability is claimed.

The [later natural EMA entry](../../2026-12-23/stop3-final-batch-runtime/natural-followup.json) also uses this configuration identity: its confidence multiplier is 2.3649426229508195, size is $224.07969060311137 against $6,316.7054858895335 equity, and ordinary/absolute/aggregate limits reconcile to the configured percentages. State, journal and replay retain the same owned EMA 9/20 exit settings. Learned sizing states `disabled_by_customer_setting` with factor 1. These are observed mechanisms at the existing values, not profitability calibration.

### December 24 — OGZTPO inactive vote controls retired by Trey

The earlier inactive-control finding is resolved at the existing settings/integration owners. These five values are removed, not recalibrated or replaced. Their exact historical values remain recorded here:

| Canonical path | Retired value | Effect/disposition |
|---|---:|---|
| `strategies.OGZTPO.voteWeight` | 0.25 | Unused vote path; removed |
| `strategies.OGZTPO.confluenceBonusStrength` | 0.1 | Unused confluence vote path; removed |
| `strategies.OGZTPO.modes.conservative.voteMultiplier` | 0.8 | Unused vote path; removed |
| `strategies.OGZTPO.modes.standard.voteMultiplier` | 1 | Unused vote path; removed |
| `strategies.OGZTPO.modes.aggressive.voteMultiplier` | 1.2 | Unused vote path; removed |

- **Owner/surface:** `config/settings.json` → ConfigLoader editable descriptors → customer control panel; `core/OgzTpoIntegration.js` normalization and orphan `getVotes()` removed together. Active strategy still consumes `update().signal`. Removed Save keys receive the existing `setting_not_hot_editable` response without mutation.
- **Evidence/status:** [Author production-method execution](../../2026-12-24/tpo-control-removal/delivery/REPORT.md) and [independent execution](../../2026-12-24/tpo-control-removal-review/delivery/VERDICT.md) prove no effect from the removed values and preserve all 30 other descriptors, active Save/reload and long/short/no-entry decisions. Source is being delivered with this entry; actual activation/customer disappearance is pending the separate runtime receipt.
- **Calibration:** The active multiplier 10, mode strengths 0.03/0.02/0.01, dynamic-level multipliers 2/1.5/1, periods 20/25/20, lag 4, history 200, TTL 0 and MTF multipliers 1.12/1.08 are unchanged. Their existing calibration status remains open. Removing ineffective controls does not select profitable values or alter strategy-owned entry/exit rules.

**December 24 activation follow-through:** removal commit `df3b4e0b` is now loaded through all four canonical process launches. [Actual customer before/after evidence](../../2026-12-24/tpo-control-activation/README.md) shows 35→30 OGZTPO fields and identical remaining values/descriptors. The five retired values above are historical records, not hidden defaults. No retained number or calibration status changed; no live settings Save was performed.

## December 25 — Noncandidate explanation preserves existing values

The [explanation repair](../../2026-12-25/strategy-nonfiring-reasons/README.md) changes no canonical control or numeric value. The existing `confidence.minStrategyConfidence` remains `0.35` (35%). Diagnostic `0.99` and `0.79` thresholds and the independent review's EMA `0.005` base score exist only in disposable isolation; none is a customer default or calibration recommendation. Per-strategy confidence stays fractional through reporting; existing whole-percent badges round while detailed reasons retain the measured percentage. The setting's selection effect is unchanged. Actual runtime activation is pending at source delivery, and no missing customer control or producer reason is marked completed by this entry.

**December 25 activation follow-through:** [Actual paper/browser evidence](../../2026-12-25/strategy-nonfiring-reasons/runtime/README.md) now establishes backend activation and natural explanation delivery with unchanged canonical config hashes. The follow-up heatbar CSS correction changes presentation dimensions only; it adds no trading/calibration value. Exact confidence-threshold outcomes remain isolated evidence; no natural threshold was forced and no customer Save occurred.

## December 25 — Executed MADynamicSR trend-control effects (MTF-004/005/006)

[Actual isolated Save/consumer/reload evidence](../../2026-12-25/masr-control-effects/README.md) confirms these existing values without changing them: `strategies.MADynamicSR.minSlopePct=0.03`, `strategies.MADynamicSR.slopeLookback=5`, MTF-004 `requireHourlyTrendAlign=true`, MTF-005 `hourlyTrendConflictMultiplier=0.95`, and MTF-006 `fourHourAlignBoost=0.08`. ConfigLoader owns the five exposed controls; the retained MADynamicSR instance consumes slope settings, while the orchestrator consumes the hourly penalty and conditional four-hour boost. The customer surface is the current control panel's settings view.

The slope contrasts reach and restore real HOLD/selection. The hourly switch enables a score penalty, so its current “require alignment” wording does not describe eligibility: multiplier zero reaches the existing 0.35 minimum and remains selected in both directional single-candidate cases. The four-hour boost adds 0.08 to an aligned one-hour entry; five-minute and conflicting cases are unaffected. Diagnostic values `1`, `2`, `false` and `0` are disposable contrasts, not new defaults or recommendations. Every changed isolated value is restored. `conditionFlags.trendGate=true` remains a legacy canonical field, absent from customer descriptors and rejected by Save; no customer bypass is claimed.

The source version and later reporting-only freshness difference are explicit in the packet. Forty-nine evaluations cover seven bounded cases, not mixed-strategy competition or all MASR fields. Customer wording/eligibility is awaiting Trey's decision. Actual browser Save, running reload, calibration and runtime customer closeout remain unproved by this evidence.

## January 1 — Approved coordinate matching; existing values remain uncalibrated

[The L-01 matching repair](../../2027-01-01/learning-coordinate-matching/README.md) implements Trey's approved like-for-like measurement contract using the existing absolute difference and `internals.patternMemory.matching.distanceScale=1.8`. `patternMemory.dtwThreshold=0.62` remains the same customer-owned key/value, now labeled "Pattern memory feature similarity threshold"; `patternMemory.querySimilarityThreshold=0.8` and `internals.patternMemory.matching.dtwMinimumTrades=3` remain unchanged. The obsolete, algorithm-specific `internals.patternMemory.matching.dtwWindow=20` is removed because no owner consumes time warping. This is not a new calibrated value or a hidden override.

Learning sizing remains disabled with minimum completed samples 10, minimum similarity 0.8, same-direction true, same-strategy false, and existing success/multiplier tiers 0.7->1.2, 0.8->1.6 and 0.9->2.0. The controlled correction scores 0.941358024691358 and still exceeds 0.8; correcting coordinate identity does not select profitable thresholds. Isolated threshold 0.99 and sizing enablement are verification contrasts only, never changes to the live canonical settings. Actual customer rendering and runtime activation remain separate requirements, pending at this source checkpoint and recorded in the repair packet when observed. All remaining numeric choices keep their previous calibration status.

January 1 activation follow-through: source `204b2956` is loaded through all four canonical launches; [actual control-panel and dashboard evidence](../../2027-01-01/learning-coordinate-matching/runtime/README.md) shows the editable 0.62 feature-similarity label and unchanged canonical hashes throughout observation. No live setting was saved or tuned. The removed `dtwWindow=20` is retired, not hidden or substituted. Exact-owner activity and refresh are observed, but no natural successful non-exact match or enabled learned boost occurs in the six-frame window. Calibration and all other prior numeric-policy limits remain unchanged.

### January 1 — L-06 setting mechanism check, no calibration

The [recipe-provenance check](../../2027-01-01/learning-recipe-provenance/README.md) preserves canonical `indicators.engine.rsiPeriod=14`. Its synthetic supported Save to **7 candles** occurs only inside the disposable verification environment and is not a new baseline, provisional recommendation or customer-setting change. The existing engine recalculates and equals a fresh period7 engine. Learned-sizing enablement, tiers, thresholds and selection policy remain unchanged. Missing per-pattern origin information stays explicit; this result calibrates no value and authorizes no history partition/migration.


### January 2 — Measurement-origin custody, no value change

[The L-06 disclosure repair](../../2027-01-02/learning-measurement-origin/README.md) records indicator settings at measurement time and preserves entry-origin evidence through outcomes. There is no new provisional control or calibration decision. Both canonical configuration files remain byte-identical. RSI14 -> 7 occurs only in disposable verification; it is not a customer recommendation or production setting change. Existing learning-sizing controls remain disabled and otherwise unchanged. Source `1e377991` is activated, with [actual browser proof](../../2027-01-02/learning-measurement-origin/runtime/README.md): unchanged RSI14/ATR14, Bollinger20/2, MACD12/26/9 and SuperTrend warmup10/ATR14/multiplier3 are disclosed; the existing editable similarity threshold remains 0.62. Both canonical configuration hashes remain unchanged; no Save/calibration was performed.
