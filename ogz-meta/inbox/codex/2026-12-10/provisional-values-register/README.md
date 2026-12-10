# Provisional values to revisit during backtesting

Running sheet requested by Trey on December 10, 2026 (Pacific). These values make
the adjustable mechanisms operable. They are **PROVISIONAL — calibration open**,
not recommended trading settings or established win probabilities.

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

Every row currently has status **PROVISIONAL**. The value column is a checked
configuration snapshot, not a live dashboard or an instruction to overwrite it.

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

### Initial PV-003 assignments — all provisional

| Check | Strategy owners |
| --- | --- |
| `rsi_extreme` | `RSI`, `RSI2MeanReversion` |
| `macd_alignment` | `OGZTPO` |
| `trend_alignment` | `EMASMACrossover`, `LiquiditySweep`, `BreakRetest`, `MADynamicSR`, `CandlePattern`, `MarketRegime`, `OpeningRangeBreakout`, `SmartMoneySweep`, `DonchianBreakout`, `PropSafeEMAPullback`, `EMATrendRetest`, `TimeSeriesMomentum`, `NoWickImbalance` |

Shared starting assignments do not create a shared strategy pipeline. Each strategy
owns its proposal and policy. The MTF indicator periods are existing shared inputs;
this sheet does not claim they have become individually owned or calibrated.

## Where to adjust and inspect them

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
- The current matrix has no dedicated sweep axes for these nine new controls.
  The [backtester guide](../../../../../backtester/README.md#provisional-strategy-entry-confirmation)
  records that limit. Do not invent flags or change live configuration to run a
  disposable experiment. Missing sweep support remains explicit follow-up work.

Exact-score tie ordering and the subsequent potential-upside comparison remain
separate implementation work. This register supplies neither an invented upside
number nor a claim that Stop 3 is closed. Optional fee assumptions and example
experiment numbers remain labeled in the backtester guide; they are not established
broker pricing or newly selected production values.

## Replacement history

No provisional value has been replaced by this change. Add dated, owner-specific
old -> new entries here with the evidence and delivery/activation status when that
actually happens; retain the initial snapshot above as history.
