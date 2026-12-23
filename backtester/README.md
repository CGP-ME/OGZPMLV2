# Backtester commands and controls

Updated December 9, 2026 for named strategy-owned exit variants and their complete gauntlet schedules. Exact source identities, execution results and review are retained in [the exit-selection receipts](../ogz-meta/inbox/codex/2026-12-09/strategy-exit-selectability/README.md), [the original gauntlet receipts](../ogz-meta/inbox/codex/2026-12-04/backtest-gauntlet/README.md) and [the competition receipts](../ogz-meta/inbox/codex/2026-12-04/backtest-competition/README.md). The earlier tool reference was checked at `7d27c4c11680474201bec9028826e914920c13b8`. The shared checkout includes separately recorded inherited edits; a run's source manifest identifies its actual build.

This folder holds the operating guide and example plans. The existing runners remain in `tools/`; no second backtesting engine is introduced here. Run the commands from the repository root, `/opt/ogzprime/OGZPMLV2`.

**Fees are omitted by default for both stocks and crypto.** Add `--fee-profile NAME` to select a fee schedule for one run. The normalized plan or worker descriptor records that selection; retain those companion receipts with the result. Worker configuration receipts resolve the rates, and completed reports record actual simulated fees. A standalone report fingerprint does not contain the full schedule. This does not change the running paper/live configuration. Simulation slippage is separate from fees and remains recorded.

The backtester supplies a way to examine entries, strategy competition, confidence thresholds, sizing and exits through production code. Replaying the code does not establish that its trading rules are correct. Keep the source, dataset and configuration attached to each result.

## Choose the experiment

| Question | Existing control | Important boundary |
|---|---|---|
| What happens at particular confidence, volatility and stop values? | `tools/backtest-matrix.py` plus an explicit JSON plan | One symbol and one native timeframe; no complete MTF input bundle |
| Does one frozen strategy survive two years, two earlier years, two later years, and other tickers? | `tools/backtest-matrix.py --gauntlet ...` | All configured native frames; explicit windows, independent accounts and full per-case receipts; historical files must exist |
| Compare named exit configurations within each strategy, without changing its entries or sizing | `mode: strategy_exits` in a plan or gauntlet | Each variant belongs to one strategy; every declared variant gets every gauntlet window/ticker; unsupported controls are rejected |
| Which strategies would the bot select with all enabled strategies competing, and how did their filled trades perform by regime? | `--gauntlet` with `experiment.mode: competition` | Existing strategy-specific settings and production selector; decision timeline and actual completed-position outcomes |
| What happens with all native observation/entry frames? | `tools/matrix-sweep.js --dataset-descriptor ...` inside an isolated capture | Descriptor names every input stream; the preset also selects experimental settings |
| Compare preset sizing, ATR, profit-tier or strategy cases | `tools/parallel-backtest.js` inside an isolated capture | One input file; presets are owned by canonical configuration |
| Run one selected strategy/direction/profile on one file | `tools/single-backtest.js` inside an isolated capture | Required profile can change many settings; not a multi-stream CLI |

For the whole trading-pipeline walk, retain the five-asset/seven-frame dataset. The first command below is a narrower operator example, not a substitute for that full MTF acceptance run.

### Strategy-by-exit comparison — December 9 operator direction

Trey clarified that **every strategy and every exit variant must receive the
full gauntlet**. The unit is one strategy plus one exit configuration, held fixed
through the two-year baseline, two earlier years, two later years and cross-ticker
checks. Repeat that complete sequence for every variant of every strategy. Do
not shortlist variants on the baseline and run only finalists through the rest.

Each row exercises that strategy's complete path, with its own entry and exit
rules and the recorded sizing configuration.
Once the orchestrator assigns a trade, the selected strategy owns it through
final closure, including any partial exit, break-even or trailing behavior it
defines. The experiment must not introduce shared exit rules, transfer an open
trade to another strategy, or let a common exit policy replace its owner's rules.
Hold entry rules and other controls fixed within each strategy's exit comparison;
actual entry opportunities can change when different exits release the asset at
different times under the existing one-trade-per-asset rule.

Compare the complete results within each strategy to select that strategy's own
visible, customer-adjustable recommended default. The comparison metric and
defaults are not chosen here. Periods inspected to select a default are selection
evidence; do not relabel them untouched validation of that selected default.
The upside tie-break remains open. The selection mechanism below does not choose
profitable defaults or launch the performance campaign automatically. It uses
the existing trading runner, strategy owners and frozen exit policies; it does
not add an exit engine or ML controller.

### Select exit variants

Use [exit-variants-example.json](exit-variants-example.json) with `--plan` for a
bounded single-file comparison, or [exit-gauntlet-example.json](exit-gauntlet-example.json)
with `--gauntlet` for all native frames and the complete baseline/before/after/
cross-ticker sequence. Replace the gauntlet's example history paths with real
broker-native files before running it. The example's four variants produce 24
cases, including the earlier and later windows for the cross ticker. No variant
is discarded because its baseline loses money. An execution failure stays failed
in its receipt while the other scheduled cases continue; any failed case keeps
the overall gauntlet failed. Input/coverage rejection precedes execution.

```bash
python3 tools/backtest-matrix.py \
  --gauntlet backtester/exit-gauntlet-example.json --dry-run

python3 tools/backtest-matrix.py \
  --gauntlet backtester/exit-gauntlet-example.json \
  --output ogz-meta/inbox/codex/2026-12-09/exit-comparison/run-01 \
  --workers 1
```

For a shorter comparison on one existing native data file:

```bash
python3 tools/backtest-matrix.py \
  --plan backtester/exit-variants-example.json \
  --data /path/to/native-TSLA-15m.json \
  --output ogz-meta/inbox/codex/2026-12-09/exit-comparison/short-01 \
  --workers 1
```

Each `variants` item supplies `strategy`, a unique `name` within that strategy,
and `changes`. Paths are relative to **that strategy's** `exitContracts` object:

```json
{
  "strategy": "CandlePattern",
  "name": "tiered-targets",
  "changes": {
    "tpMode": "off",
    "profitManagement.tieredExit.enabled": true,
    "partialExit.enabled": false,
    "profitManagement.beScaleOut.enabled": false
  }
}
```

`changes: {}` selects the current native exit policy. Each worker changes a
disposable configuration copy, selects only its named strategy, and preserves
entry predicates, confidence gates, sizing and other strategies' settings. A
disabled strategy is reported as inactive; the planner does not enable it. No
experiment is promoted into the running bot or recommended defaults.

Select the control its producer actually consumes:

| Strategy | Native stop control | Native target control |
|---|---|---|
| EMASMACrossover, MADynamicSR, CandlePattern, MarketRegime, RSI, RSI2MeanReversion | `stopLossPercent` | `takeProfitPercent` |
| PropSafeEMAPullback, EMATrendRetest | `atrStopMult` | `targetRR`; trailing uses `trailActivationR` / `trailDistanceR` |
| DonchianBreakout | `atrStopMult` and native channel/re-entry rules | Contract target off; strategy-owned profit tiers can be selected |
| TimeSeriesMomentum | `atrStopMult` | Contract target off; strategy-owned profit tiers can be selected |
| OpeningRangeBreakout | `stopBufferPct` | `targetRR` |
| NoWickImbalance | `stopLookbackBars` / `stopBufferAtr` | `targetRR` |
| BreakRetest | `stopBufferAtrMultiplier` | `rewardRiskRatio` |
| LiquiditySweep, SmartMoneySweep, OGZTPO | Native pattern/price-level geometry | Native pattern/price-level geometry; generic percentage seeds are not selectors |

All sixteen strategy owners have their own profit-management controls. Existing
`profitManagement.beScaleOut`, `breakEvenStop`, `tieredExit`, managed `trail`,
`partialExit`, hold-time and native geometry leaves can be named explicitly when
their owner supports them. Donchian's channel trail uses `trailChannelBars`;
managed `trail.enabled` does not switch that separate mechanic. Removing an
existing invalidation condition is explicit; invented condition names are
rejected. Base controls shadowed by timeframe-specific settings are rejected,
so a comparison cannot silently leave those frames unchanged.

Mechanics retain their existing priority: contract take-profit comes before
partial scale-out and tiers, and enabled `partialExit` takes precedence over
`beScaleOut`. Select the complete intended combination yourself. The planner
does not silently disable competing exits. The example disables the contract
target and scale-out options explicitly for its tier comparison; it retains
the strategy's existing stop, trailing and invalidation rules.

The following are **not implemented alternatives** and cannot be advertised as
working selections: ATR-multiple contract targets, session-boundary hold mode,
switching a remainder trail after partial fill, and replacing a native stop or
trail family with another family. Donchian/TSM family modes remain owned and
enforced by their current native producers. Their existing geometry and profit
controls are selectable; these gaps must be repaired at their owners before a
future all-exit-type campaign can claim universal coverage. The planner rejects
such unsupported requests and ineffective percentage seeds instead of substituting
a different experiment. The older JavaScript Matrix structural exclusions and
Parallel presets remain separate tools, not evidence of universal coverage.

Inspect `policy.exitVariant`, `resolved`, `consumerEvidence.exitVariant`, the
completed trade's `frozenExitPolicy` and the source/data hashes together. A
recorded requested setting is compared with resolved configuration; direct
frozen fields are checked when available. Derived geometry, volatility-adjusted
distances and adapted tiers retain explicit verification limits. No completed
trade means `no_trade_policy_evidence`, not successful behavioral verification.
CSV comparisons name the strategy and variant and preserve its changes as JSON.
Detailed implementation, replay and review receipts are in the
[exit-selectability record](../ogz-meta/inbox/codex/2026-12-09/strategy-exit-selectability/README.md).

## Provisional strategy entry confirmation

The [running provisional-values register](../ogz-meta/inbox/codex/2026-12-10/provisional-values-register/README.md)
tracks these controls by stable ID, strategy owner, exact value, actual effect and
remaining calibration work. Update it when adding or replacing a provisional value;
keep the source/configuration identity and backtest evidence with the decision.

Each of the 16 built-in strategies owns `strategies.<name>.entryConfirmation` in
`config/settings.json`. The production selector reads this policy for each proposal
before choosing a winner. The same production owner runs during replay. The
[December 9 receipts](../ogz-meta/inbox/codex/2026-12-09/strategy-entry-scaffolding/README.md)
distinguish isolated behavior, completed historical trades and runtime activation.

| Control | Provisional value | Meaning |
| --- | --- | --- |
| `calibration` | `provisional` | These are plumbing values, not optimized trading recommendations |
| `timeframes` | `1h`, `4h`, `1d` | Inspect only listed frames strictly higher than the proposal's frame |
| `check` | `trend_alignment`, `macd_alignment` or `rsi_extreme` | Each strategy selects its own check; all use the existing MTF indicator producer |
| `minimumConfirmations` | `0` | No additional confirmation is required; absence is still recorded as unavailable |
| `scoreBonusPerConfirmation` | `0` | No new score boost |
| `baseSizeMultiplier` | `1` | No new base size adjustment |
| `sizeBonusPerConfirmation` | `0` | No new size increment per confirmation |
| `rsiBuyMax`, `rsiSellMin` | `40`, `60` | Provisional RSI limits when that check is selected |

RSI and RSI2MeanReversion initially select `rsi_extreme`; OGZTPO selects
`macd_alignment`; the other 13 select `trend_alignment`. Trend checks compare
finite fast/slow SMA values in the proposed direction. MACD checks its line's
sign. RSI checks the applicable explicit threshold. Equal moving averages or a
zero MACD line confirm neither direction. This does not rerun a strategy's entire
entry setup on another frame. MTF indicator periods remain shared configuration.

Only candles with recorded completion and the matching decision scope/cutoff feed
the confirmation snapshot. Each receipt records the check, actual values, latest
admitted candle end time, status, owner policy, score change and size multiplier.
Unavailable evidence is neither a zero indicator nor a confirmed check. If required
confirmations are not met, that proposal is excluded before selection. Lower/equal
frames are explicitly not applicable; a daily entry has no higher frame in this list.

The explicit multiplier is `baseSizeMultiplier + confirmedCount × sizeBonusPerConfirmation`.
It combines with existing direction-confluence and regime sizing before account
limits and quantity rounding. A score bonus also changes bounded public confidence,
which existing sizing and frozen exit-policy calculations consume; it is **not a
selection-only control**. Existing strategy entry rules and four strategy-specific
MTF adjustments remain in place and retain their separate attribution.

The existing settings writer supports these owner-specific edits and rejects invalid
values before publication. These settings are visible in its schema/provenance view;
browser interaction is separate evidence. Canonical values flow into a replay's frozen
configuration. The Python Matrix now accepts named `strategy_entries` variants for
all nine controls. Comparing profitable values across the complete gauntlet remains
later calibration work.

### Entry-confirmation experiments

Copy [entry-variants-example.json](entry-variants-example.json) and edit its named
variants. Each variant selects one strategy and supplies explicit `changes` relative
to `strategies.<name>.entryConfirmation`; `{}` keeps that owner's current policy.
Every variant uses its own disposable configuration and account. Other strategies'
policies and all exit contracts remain unchanged. These experiments do not edit the
live configuration or automatically choose new defaults.

| Control | Accepted experiment input |
|---|---|
| `calibration` | `provisional` or `operator_calibrated`; a label, not evidence of calibration |
| `timeframes` | Unique configured native frames; lower/equal frames are recorded as not applicable |
| `check` | `trend_alignment`, `macd_alignment`, or `rsi_extreme` |
| `minimumConfirmations` | Integer from zero through the number of selected frames |
| `scoreBonusPerConfirmation` | Finite fraction from 0 through 1 |
| `baseSizeMultiplier` | Positive finite multiplier within the canonical schema bounds |
| `sizeBonusPerConfirmation` | Nonnegative finite multiplier within the canonical schema bounds |
| `rsiBuyMax`, `rsiSellMin` | Finite RSI values from 0 through 100, with buy below sell |

For a raw native RIOT 15m candle array, replace the data/output paths and run:

```bash
python3 tools/backtest-matrix.py \
  --plan backtester/entry-variants-example.json \
  --data /path/to/RIOT-15m.json \
  --output /path/to/new-entry-results \
  --workers 2
```

Add `--dry-run` to preview. A single-frame file cannot supply higher-frame
confirmations: a variant requiring them can correctly produce no trades. For actual
MTF confirmation use [entry-gauntlet-example.json](entry-gauntlet-example.json), replace
its native history paths/dates/tickers, then run:

```bash
python3 tools/backtest-matrix.py \
  --gauntlet backtester/entry-gauntlet-example.json \
  --output /path/to/new-entry-gauntlet-results \
  --workers 2
```

All declared variants receive every window and ticker, without shortlisting or
retuning. The supplied two-year dates and the `1.25` example are illustrative, not
recommended values. Fees remain optional via `--fee-profile NAME`. Entry and exit
variants are separate experiment modes; there is no combined arbitrary override flag.

Each result's `consumerEvidence.entryVariant` records requested changes, the full
resolved owner policy, actual candidate confirmations/rejections and filled-trade
policy checks. `<cell-id>-decisions.jsonl` retains the full production decision
timeline with its hash and entry-evaluation coverage. Configuration alone does not
prove a fill; `no_trade_policy_evidence` remains explicit when no trade occurred.
The canonical configuration reader validates the resolved policy before replay, so
a launch-profile override cannot silently replace the requested experiment.
The existing recorder must be enabled; the Matrix does not turn it on silently.

Changing score bonuses can also affect confidence-based sizing and exits. Size
multipliers apply before existing account limits and quantity rounding, so an
uncapped multiplier is not a promise of an exact final-quantity ratio. Disabled
strategies remain disabled and are reported as inactive, rather than silently enabled.
See the [entry Matrix verification receipt](../ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/README.md)
for the actual source version, replay results and limits.

## Copyable explicit-value example

The supplied [confidence-example.json](confidence-example.json) compares 0.40, 0.50 and 0.60 thresholds for EMASMACrossover. ATR minimum stays at 0.4 percent and the strategy stop input stays at -0.5 percent in all three cases. Those fixed values were read from the current settings; the three confidence values are illustrative experiments, not approved live policy. `0.60` is a score threshold, not a claim of a calibrated 60% win probability. The plan applies that threshold to the global entry gate and selected strategy contract floors, including their timeframe entries. It enables the existing ATR filter in each cell; it does not change the confidence-producing formula.

The existing TSLA file is a metadata-plus-candles object. The Python planner requires the raw candle array. Extract that exact array and retain the original metadata beside it; no resampling, filling or aggregation occurs:

```bash
cd /opt/ogzprime/OGZPMLV2
python3 - <<'PY'
import json
from pathlib import Path
source = Path('tuning/alpaca-tsla-15m-2y.json')
packet = json.loads(source.read_text())
assert packet['metadata']['symbol'] == 'TSLA'
assert packet['metadata']['timeframe'] == '15m'
assert isinstance(packet['candles'], list) and packet['candles']
target = Path('ogz-meta/inbox/codex/2026-12-03/backtester-operator-reference/private')
target.mkdir(parents=True, exist_ok=True)
for name, value in [('tsla-15m-candles.json', packet['candles']),
                    ('tsla-15m-metadata.json', packet['metadata'])]:
    destination = target / name
    if destination.exists():
        assert json.loads(destination.read_text()) == value, 'Existing input differs'
    else:
        destination.write_text(json.dumps(value) + '\n')
print('Preserved', len(packet['candles']), 'native candle rows')
PY
```

Preview the cells without running trades:

```bash
python3 tools/backtest-matrix.py \
  --plan backtester/confidence-example.json \
  --data ogz-meta/inbox/codex/2026-12-03/backtester-operator-reference/private/tsla-15m-candles.json \
  --dry-run
```

Run those three cells and preserve the results:

```bash
python3 tools/backtest-matrix.py \
  --plan backtester/confidence-example.json \
  --data ogz-meta/inbox/codex/2026-12-03/backtester-operator-reference/private/tsla-15m-candles.json \
  --output ogz-meta/inbox/codex/2026-12-03/backtester-operator-reference/results-confidence-01 \
  --workers 1
```

Choose a new output-directory name for another run. This outer Python command invokes `scripts/test-isolated.py` for each trading worker; it does not run the bot on the host. It preserves `plan.json`, `sources.json`, `matrix.json`, `matrix.csv` and per-cell results. Its raw data, account and learned state are isolated; online model services are unavailable in that sandbox.

Actual verification for this reference: the current CLI accepted the exact example and all 14,214 existing candle rows in an isolated dry run, producing three cells. No new trading replay or parameter optimization was launched for this documentation task. The retained stock replay and Matrix execution receipts are linked from [the backtester closeout](../ogz-meta/inbox/codex/2026-12-03/backtester-final-closeout/README.md).

To compare other exact values, copy the plan and edit its arrays. A single value holds that axis fixed; multiple values form every combination. Three confidence values × two ATR values × two stops means twelve runs. To test stops alone, keep one confidence and one ATR value. Different strategies require their real strategy-owned stop path and unit; the planner rejects unsupported or superseded owners. Changing `strategies` alone does not select a compatible stop path automatically.

## Every Python experiment CLI flag

| Flag | Meaning |
|---|---|
| `--plan FILE` | Required JSON experiment plan |
| `--data FILE` | Required raw native OHLCV JSON array |
| `--gauntlet FILE` | Frozen single-strategy, competition or strategy entry/exit variants with period/ticker plan; replaces `--plan` and `--data` |
| `--output DIR` | Required for execution; directory must be new |
| `--workers N` | Concurrent isolated cells; default 1 |
| `--fee-profile NAME` | Optional fee schedule for this experiment or gauntlet; omitted selection resolves to `zero` |
| `--dry-run` | Validate plan/data and print cells, without running trades |
| `-h`, `--help` | Print help |
| `--cell` | Internal worker mode; requires isolation and a JSON payload on stdin, not an operator experiment option |

The required numeric experiment-plan keys are `baseProfile`, `identity`, `strategies`, `confidence`, `atrMinPercent`, and `stopLoss`. An optional `feeProfile` records an explicit fee selection in a saved plan; otherwise use the flag or omit fees. If both plan and flag specify a profile, they must match; conflicting selections are rejected. Identity requires broker, asset class, trading pair, one-element symbols list and native timeframe. Stop configuration requires `paths`, `unit`, and `values`. A percentage stop uses a negative value such as `-0.5`; ATR multiples and percent buffers use positive values. Supported stop owners are listed in `tools/backtest-matrix.py` under `STOP_OWNERS`. This planner has no general take-profit, trailing-stop or arbitrary-config flag. Native multi-stream inputs and the separate competition-plan form are described below.

## Two-year / earlier / later / cross-ticker gauntlet

Use [gauntlet-example.json](gauntlet-example.json) as the complete plan template. It names one CandlePattern experiment and all seven native frames for TSLA and RIOT. Its paths are deliberately placeholders: replace them with your retained broker files. Its dates and parameter values are examples, not a recommended trading policy or a claim those periods are still unseen.

The order is baseline, earlier holdout, later holdout, then cross-ticker checks. Cross-ticker checks run the same three windows on every cross ticker. The planner never chooses or retunes a policy from the results, changes thresholds, or stops because a result loses money. The production selector still chooses among eligible strategy signals within each replay. Input/coverage rejection prevents execution. In the single-policy numeric and competition modes, an execution failure stops later phases and remains in the receipts. In `strategy_exits` and `strategy_entries`, independent cases continue and every failure remains recorded; any failed case keeps the overall run failed.

| Example stage | Native close availability, UTC | What stays fixed |
|---|---|---|
| Baseline | 2022-01-01 inclusive through 2024-01-01 exclusive | One strategy, confidence threshold, ATR minimum, stop input, fee profile and source build |
| Earlier holdout | 2020-01-01 through 2022-01-01 | Same experiment |
| Later holdout | 2024-01-01 through 2026-01-01 | Same experiment |
| Cross ticker | All three windows on RIOT | Same experiment, different ticker and native data |

Each ticker/window gets a fresh isolated account, fresh strategy state and empty learned stores. No positions, cash changes or learned patterns carry from another case. This evaluates a strategy across tickers; it is not a shared-capital multi-asset portfolio simulation. Multiple `baselineSymbols` and `crossTickers` are allowed, but a ticker cannot be in both groups. The `experiment.identity.tradingPair` must be one of the baseline symbols.

The plan contains:

- `schemaVersion: 1` and `experiment`: numeric mode freezes one strategy and one value per axis; competition freezes one enabled-strategy policy. Numeric tuning grids are refused in this gauntlet. The `strategy_exits` and `strategy_entries` forms above instead declare multiple named variants, each independently frozen across every window/ticker; neither shortlists candidates nor tunes them between phases.
- `windows.baseline`, `windows.before`, and `windows.after`, each with `start` and `end` in `YYYY-MM-DD` UTC. Windows must be adjacent and nonoverlapping. Arbitrary lengths are accepted for focused checks; the receipt explicitly records `twoYearWindows: true` only when all three are two calendar years. A shorter check is not the six-year gauntlet.
- `baselineSymbols` and `crossTickers`, nonempty arrays of distinct canonical symbols for the same broker/asset class.
- `warmupBars`, an explicit number of preceding native bars **per timeframe**. The example requests 250. Warm-up rows populate history and indicators before the start; no entry, exit or strategy-decision cycle runs on those rows. Sequential strategy setups from before the start are therefore not reconstructed. This models fresh strategy startup with historical indicators, not continuous pre-start strategy operation.
- `streams`, exactly one file per selected ticker/configured observation frame. Today those frames are `1m`, `5m`, `15m`, `30m`, `1h`, `4h`, `1d`. Every declaration requires `candleFile`, `symbol`, `timeframe`, `provider`; optional provenance fields are `feed`, `adjustment`, `sessionProfile`. Provider must match the experiment broker. Paths are absolute or relative to the repository root. Files can be raw arrays or `{ "metadata": ..., "candles": [...] }`; conflicting supplied identities are refused. No bars are aggregated, filled or relabeled.

After replacing the template paths and choosing the actual windows/tickers:

```bash
python3 tools/backtest-matrix.py \
  --gauntlet backtester/gauntlet-example.json \
  --dry-run

python3 tools/backtest-matrix.py \
  --gauntlet backtester/gauntlet-example.json \
  --output ogz-meta/inbox/codex/2026-12-04/my-gauntlet-01 \
  --workers 1
```

The preview runs no trades. It checks every declared file and every case before execution. Missing frames, insufficient requested warm-up, no in-window rows, or files ending short of the requested period are rejected without substituting a shorter run. Source files must extend at least to the evaluation end; rows available at/after that end are retained in the input file for coverage evidence but are excluded from the worker. Eligibility uses when the native candle closes, not its opening timestamp. The first eligible close is included; a close exactly at the end belongs to the next period. Do not trim the files exactly to the last desired trade candle.

`--workers` only controls parallel isolated cases within a stage. Stages remain ordered. Each worker uses the existing `run-empire-v2.js`, strategy modules, sizing, execution, exits and recorder. Settings are copied into its disposable filesystem. The live configs, account, journals and PM2 processes are not changed. Existing five entry-trigger frames remain in effect; all seven observation frames are supplied.

Results are retained in the new output directory:

- `gauntlet-plan.json`: exact requested experiment, periods and data declarations.
- `sources.json`: hashes of the actual source/configuration snapshot. Workers reject source drift before imports.
- `gauntlet.json`: case order, full input-file hashes and provenance, per-frame coverage, frozen settings hash, progress/failures, per-case economic summary and result paths.
- `<case>/result.json`: complete production report, configuration fingerprint, observed exit-policy evidence, selected coverage and arithmetic reconciliation.
- `<case>/<cell-id>.log`: complete captured runner log and isolation diagnostics. These can be large; retain them rather than truncating a failing run.

`execution_complete` means the scheduled cases finished with reconciled receipts. `no_trades` remains explicit; it does not demonstrate a usable strategy. A losing result remains a completed result. Each case checks gross P&L from entry/exit prices and closed quantity, proportional entry-fee allocation, closed-position quantities, summary totals, and the execution StateManager's realized P&L and final flatness. This compares execution state against recorded economics; it does not verify a real broker account in an offline simulation. These arithmetic checks and the holdout checks answer different questions: correct accounting does not establish a profitable strategy.

Input acceptance establishes processing of the **provided rows**. It does not independently certify every historical market session, feed completeness, corporate-action consistency, correct trading rules or that an operator has never viewed a holdout. Choose consistent broker/feed/adjustment data and preserve acquisition receipts. The software cannot make already-inspected data unseen again. External TRAI services remain unavailable inside offline isolation; this is not proof of online model-service parity.

### History length and current proof

The live CandleStore's 250-bar capacity is a rolling working window, not a 250-row replay cap. The runner processes all admitted rows while retaining the configured working history. It does not automatically give strategies a six-year lookback. Requesting extra warm-up cannot enlarge that rolling capacity. The current planner and runner load JSON files into memory; a full six-year, multi-ticker run's memory/runtime capacity has not been established by the short verification.

The retained data inventory found no complete two-year or six-year bundle of all seven native frames. The strongest common retained bundle is five stocks over 2025. The feature's actual proof uses bounded native MARA/RIOT periods and explicitly records `twoYearWindows: false`; it must not be presented as completed two-year holdout acceptance. [Coverage inventory](../ogz-meta/inbox/codex/2026-12-04/backtest-gauntlet/DATA-COVERAGE.md) records the exact available files and acquisition limitations. Obtain the missing historical bundle before claiming the full gauntlet passed.

## All enabled strategies competing through MTF

Use [competition-example.json](competition-example.json) for the same three-period/cross-ticker sequence with the bot's full enabled strategy lineup. Replace its placeholder data paths and confirm the intended periods, tickers, profile and fee assumption before execution. The `experiment` section has exactly these keys:

```json
{
  "mode": "competition",
  "baseProfile": "paper",
  "identity": {
    "broker": "alpaca",
    "assetClass": "stocks",
    "tradingPair": "TSLA",
    "symbols": ["TSLA"],
    "candleTimeframe": "15m"
  }
}
```

There are no common confidence, ATR or stop axes in this mode. Each strategy retains its existing parameters, entry/exit rules, confidence settings and regime boosts. The isolated copy explicitly clears the selected profile's `soloFilter` so all **enabled** strategies can compete; disabled strategies stay disabled. The resolved receipt lists requested, registered, active and disabled names and the previous filter. The production orchestrator's existing selection/tie behavior remains in force; this feature does not implement unfinished Stop 3 policy decisions or calibrate scores.

```bash
python3 tools/backtest-matrix.py \
  --gauntlet backtester/competition-example.json \
  --dry-run

python3 tools/backtest-matrix.py \
  --gauntlet backtester/competition-example.json \
  --output ogz-meta/inbox/codex/2026-12-04/my-competition-01 \
  --workers 1
```

All seven native frames feed each ticker's replay. Production logic evaluates the configured five entry frames in their existing order; it does not invent a comparison of confidence scores across frames. One trade per asset remains enforced by the production path. Each ticker/window has its own fresh account, so this does not model simultaneous capital allocation across several assets.

In addition to the standard gauntlet artifacts:

- `<case>/competition-decisions.jsonl` retains the production decision-autopsy rows. They expose the candle/symbol/frame, market regime, candidate signals and scores, recorded selection reason, MTF context and gates. Empty or unavailable observations remain visible. Coverage must match every replay entry evaluation, with unique candle identities and matching configuration fingerprints. The existing autopsy recorder must already be enabled; the launcher refuses an incomplete-recording experiment instead of silently changing that setting.
- `decisionEvidence` in each result and the aggregate counts decision records, strategy selections, skip reasons and regimes, and hashes the exported timeline. The original writer-file hashes are also retained; the exported JSONL is normalized JSON, so its byte hash differs from the original formatting.
- `strategyRegimePerformance.groups` groups **actual completed positions** by entry strategy, recorded entry regime and timeframe. It sums partial exits into their original position and reports gross P&L, fees, net P&L, wins/losses and average net P&L. An absent entry regime remains `null`.

An incomplete or unreconciled replay retains its failure and raw evidence but does not produce a completed-position performance table. Check case status before comparing results; a later artifact-publication failure is also explicit.

A decision with `status: execute` records intent before the executor. It is not a fill. A selected strategy may still be blocked by an existing position or another execution condition; `report.trades` and its reconciled economics establish what actually traded. The timeline is not a separate simulation of every losing candidate.

This competition run answers what the bot chose and how its filled choices performed under the **existing** regime boosts. To compare strategies that lost the selection, run their separate single-strategy gauntlets as well. Choose any proposed boost changes using development data, freeze the proposal, then evaluate untouched periods/tickers. The tool records observations; it does not automatically assign boosts or declare a profitable strategy from a short sample.

## Matrix sweep worker flags

These are the existing JavaScript worker options. Run trading commands inside the isolated capture workflow, not as raw host probes. A bare isolation invocation also excludes host history/credentials and removes its disposable filesystem afterward: it needs explicit input transport and artifact capture. `--output-dir` alone does not export sandbox results.

| Flag | Actual current meaning |
|---|---|
| `--dataset-descriptor FILE` | Multi-stream identity/data/overrides JSON; requires explicit tuning profile; conflicts with `--data` and bare data shortcuts |
| `--data FILE_OR_SHORTCUT` | One supplied candle file |
| `--solo NAME` | One strategy; implementation accepts the first case-insensitive prefix match, so use the complete canonical name |
| `--all-strategies` | Uses all 15 names in this tool's configured strategy lists; does not mean all 16 orchestrator registrations |
| `--phase full` or `--full` | Configured confidence × stop-geometry × tier-target grid; default phase |
| `--phase quick` or `--quick` | Smaller configured grid; still multiple experiments |
| `--phase exits` or `--exits` | Stop geometry and strictly increasing tier-target combinations; confidence fixed by the preset |
| `--phase conf` or `--conf` | Configured confidence grid plus configured global/strategy parameter axes; not necessarily confidence-only |
| `--profile NAME` | Named tuning profile, potentially with many overrides |
| `--fee-profile NAME` | Optional named fee schedule; omitted selection means no fees |
| `--output-dir DIR` | Sandbox report/artifact directory |
| `--stocks` | Validates that the selected dataset is stocks; does not convert crypto data |
| `--trai-auto-harvest` | Explicitly enables pattern-pack harvesting after the sweep; this is an additional action |
| `--harvest-min-trades=N` | Harvest minimum completed-trade setting; equals form |
| `--harvest-boost-threshold=N` | Harvest boost threshold; equals form |
| `--harvest-penalty-threshold=N` | Harvest penalty threshold; equals form |
| `--help` | Print help |

The value options above accept space or equals forms except the three harvest values, which currently accept equals only. Switches such as `--stocks` do not accept `=false`. Bare shortcut names are also accepted. Matrix shortcuts currently include `tsla`, `tsla-unseen`, `spy`, `qqq`, `nvda`, `riot`, `mara`, `coin`; they are paths to existing files, not downloads or dynamic date selections.

Actual native-bundle worker syntax used by the verified workflow:

```text
node tools/matrix-sweep.js --dataset-descriptor <sandbox-dataset.json> --solo CandlePattern --phase conf --profile current-eval --output-dir <sandbox-output>
```

This is worker syntax, not a self-contained host command. The existing [delivered workflow](../ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/README.md) gives copyable preparation/capture/reconciliation commands for its frozen three-case example. That example deliberately pins its older verified source and case enumeration; it is not an arbitrary current-source experiment launcher. The Python `--gauntlet` command above now combines all native streams, one explicit frozen parameter choice and exported results. It does not turn this older Matrix worker into an arbitrary numeric/full-MTF tuning-grid CLI.

Current phase definitions live at `config/internals.json:tooling.matrixSweep.grid`. The `conf` phase has confidence values 0.25 through 0.80 in 0.05 steps **and** `orchestrator.mtfConfluenceService.minReadyTimeframes=[2,3]`. Selected strategies also add their own axes. In particular, NoWick adds entry mode and target-RR axes. Do not label such a run confidence-only without narrowing and recording those other axes inside the isolated experiment. `exits`/`full`/`quick` skip structural-exit strategies whose signals own the exit levels.

## Parallel sweep worker flags

| Flag | Actual current meaning |
|---|---|
| `--real` | Nine configured baseline/ATR/sizing/tier cases; default |
| `--quick` | Alias for `--real`, unlike Matrix's reduced-grid meaning |
| `--full` | Combined configured sweeps |
| `--atr` | Eight configured ATR-filter cases |
| `--sizing` | Six configured position-sizing cases |
| `--tiers` | Five configured profit-tier cases |
| `--rsi` | Generated RSI buy-below/exit-above grid with configured minimum spread |
| `--strategy-sweep` | Fifteen configured strategy cases; the help text's 11-count is stale |
| `--exit-geometry` | Seventeen strategy-owned stop/target/trailing presets |
| `--gauntlet-atr` | Fifteen strategies × eight ATR levels |
| `--sweep NAME` | Select a named preset; space form only |
| `--strategy NAME` | Select canonical strategy name(s); space form only |
| `--solo=NAME` | Same selection, equals form only; comma-separated complete names accepted |
| `--match TEXT`, `--config-match TEXT` | Keep generated cases matching text/regex; equals forms also accepted |
| `--data FILE_OR_SHORTCUT` | One candle file; equals form also accepted |
| `--profile NAME` | Named tuning profile; equals form also accepted |
| `--fee-profile NAME` | Optional named fee schedule; omitted selection means no fees; equals form also accepted |
| `--stocks` | Stock instrument validation |
| `--help` | Print help |

Parallel shortcuts are `tsla`, `tsla-unseen`, `spy`, `qqq`; bare names are accepted. This CLI has no dataset-descriptor, output-dir, direction, date-range, workers or arbitrary numeric tuning flag. Preset values live at `config/internals.json:tooling.parallelBacktest`. Use `--match='^baseline$'` with `--real` to select its one baseline case; an unmatched selection is rejected.

## Single-run worker flags

`tools/single-backtest.js` accepts `--data FILE`, `--solo A,B`, `--direction both|long_only|short_only`, `--profile NAME`, `--fee-profile NAME`, `--output-dir DIR`, `--name LABEL`, and `--help`. Value options accept space or equals forms. Every value except `--name` and `--fee-profile` is required. It accepts an explicit data filename, not the shortcut mapping used by the sweep tools. It has no dataset descriptor, dates, confidence, stop, trailing or worker-count flag. Treat it as worker syntax inside the same isolation/capture boundary.

## Names, fees and settings ownership

Canonical strategy names: `RSI`, `EMASMACrossover`, `MADynamicSR`, `LiquiditySweep`, `SmartMoneySweep`, `OGZTPO`, `OpeningRangeBreakout`, `CandlePattern`, `NoWickImbalance`, `BreakRetest`, `DonchianBreakout`, `PropSafeEMAPullback`, `EMATrendRetest`, `RSI2MeanReversion`, `TimeSeriesMomentum`, and `MarketRegime`. MarketRegime is registered but is absent from the Matrix/Parallel sweep lists and remains subject to its existing enablement setting. A recognized name does not establish that a strategy generated trades.

Current tuning profile names: `current-eval`, `backtest-masr`, `backtest-rsi`, `ttp-5k-max`, `trey-spec`, `legacy-wide`. These are tuning profiles, distinct from an operational launch profile such as the Python plan's `baseProfile: paper`. `current-eval` presently carries 119 overrides, so it does not mean the unchanged running paper configuration.

Fees are an experiment input, not a universal broker rate. The zero-fee choice is owned by `config/settings.json:feeProfiles.defaultProfile`. Existing optional schedules remain available by name; none of their nonzero rates is automatically selected. Unknown, empty and incompatible selections are rejected. The saved normalized plan/run descriptor and resolved fee configuration show the actual selection.

To add a schedule to the earlier Python example, append `--fee-profile ttp_real` to its command. To compare without fees, omit that flag. The supplied plans omit `feeProfile`; older plans that explicitly name a schedule continue to opt into that schedule. A gauntlet uses the same selected schedule for every ticker/window.

Current fee profiles:

- `zero`: default with fees omitted, for stocks and crypto; existing 0.0005 simulation slippage remains separate.
- `ttp_real`: the repository's explicit stock commission assumption, $0.005/share and $0.75 minimum per filled order; not selected in the supplied example.
- `crypto_placeholder`: optional, previously authorized arbitrary 0.5% maker/0.5% taker assumption; not verified account pricing and never selected by omission.

The older confidence-grid worker uses `--fee-profile=NAME` (equals form). The weekend campaign also defaults to zero fees. Named schedules live in the canonical configuration rather than being hardwired into the backtest calculation; a broker-specific schedule must explicitly cover the experiment's asset class.

No current CLI here accepts generic `--confidence=...`, `--stop-loss=...`, `--take-profit=...`, `--trailing-stop=...`, `--start=...` or `--end=...`. Use explicit plan arrays or the actual canonical preset/descriptor owner. The gauntlet plan supplies explicit date windows; other commands process their supplied data without a date-window flag. CLI flag names are not interchangeable across the tools.

Nothing in this reference authorizes editing the live two configuration files to run an experiment. The Python plan operates on a disposable settings copy; full-MTF changes likewise belong in the isolated experiment. The resulting report's source/configuration identity is the receipt for what actually ran.

Safe help commands:

```bash
python3 tools/backtest-matrix.py --help
python3 scripts/test-isolated.py -- node tools/matrix-sweep.js --help
python3 scripts/test-isolated.py -- node tools/parallel-backtest.js --help
python3 scripts/test-isolated.py -- node tools/single-backtest.js --help
```

All four help commands were executed for this reference. Parser/source inspection supplies options omitted or misstated by their help text. The [example admission receipt](../ogz-meta/inbox/codex/2026-12-03/backtester-operator-reference/example-admission.json) records the isolated dry run. No claim is made that every flag combination or suggested future experiment completed a trading run.

## Customer confidence-sizing curve in a typed replay descriptor

The same production sizing curve used for a new paper entry is now customer-owned at `config/settings.json:positionSizing.confidenceSizing`. Its preserved values are minimum0.5, maximum2.5, base0.5, pivot0.5 and slope4. These are existing values, not calibrated recommendations.

A typed run descriptor can select those five exact scalar leaves in its existing `overrides` object, for example:

```json
{
  "overrides": {
    "positionSizing.confidenceSizing.minMultiplier": 0.5,
    "positionSizing.confidenceSizing.maxMultiplier": 2.5,
    "positionSizing.confidenceSizing.baseMultiplier": 0.5,
    "positionSizing.confidenceSizing.confidencePivot": 0.5,
    "positionSizing.confidenceSizing.multiplierSlope": 4
  }
}
```

This is an excerpt, not a complete descriptor. Keep the required identity/data/report/state/services/fee fields described above. Descriptor values have explicit descriptor provenance and remain read-only to the runtime settings writer. The executor uses the same formula and existing cap/rounding rules in both paths. This change adds no general CLI flag or new automatic Matrix axis; a supported descriptor can hold a selected curve for a run. Do not interpret an unsupported planner axis as an applied value.

[Actual component receipts](../ogz-meta/inbox/codex/2026-12-23/confidence-sizing-controls/README.md) show each selected descriptor leaf producing the same sizing and simulated fill as the equivalent paper-owner save. That establishes plumbing, not a completed long-history experiment or profitable parameters.

## Primary EMA period controls — December 23

The same production EMASMACrossover owner now accepts typed run-descriptor overrides `strategies.EMASMACrossover.fastPeriod` and `strategies.EMASMACrossover.slowPeriod`. For example, the descriptor's `overrides` object can contain:

```json
{
  "strategies.EMASMACrossover.fastPeriod": 5,
  "strategies.EMASMACrossover.slowPeriod": 13
}
```

These values configure the primary entry pair and the reversal definition captured by each new trade. They do not alter fixed secondary vote pairs or existing positions' captured instructions. Fast must be positive and below slow; slow must fit the canonical working-history capacity, currently 250. Replay duration can still span years; the 250-row working window is separate from the dataset's duration. The producer waits for enough rows. Unsupported settings are explicitly rejected rather than substituted.

This is a typed descriptor control, not a newly added command-line flag or automatic Matrix axis. Preserve each run's descriptor, configuration and source receipts. Defaults remain 9/20; the 5/13 example is a plumbing contrast, not a recommended trading setting. [Actual native-owner/replay verification](../ogz-meta/inbox/codex/2026-12-23/ema-period-controls/delivery/README.md).

## Learned-history sizing controls — December 23

Paper/runtime settings now expose eleven leaves under `positionSizing.learningSizing`: `enabled`, `minimumSamples`, `minimumSimilarity`, `sameDirectionOnly`, `sameStrategyOnly`, and `tiers.1`, `tiers.2`, `tiers.3` each containing `minimumSuccessRate` and `multiplier`. A complete typed run descriptor accepts these scalar paths in its `overrides` object, for example `"positionSizing.learningSizing.tiers.2.multiplier": 1.6`. Invalid types, unordered success thresholds, and samples beyond retained capacity are explicitly refused. This is not a new CLI flag or automatically generated Matrix axis.

**Existing backtest policy remains harvest-only: learned-bank decision reads are disabled.** A descriptor accepting the controls does not make a historical replay apply a learned boost. This delivery does not silently read live/paper banks, enable a training feedback loop, or change the original isolation requirement. The actual enabled sizing mechanism is verified using completed synthetic history through the same production strategy, memory, Executor, state and journal owners inside mandatory isolation. Calibration experiments requiring learned decisions need an explicitly specified isolated historical population and policy; none is invented here.

The provisional baseline is disabled, 10 outcomes, similarity 0.8, same-direction true, same-strategy false, with tiers 0.7/1.2x, 0.8/1.6x and 0.9/2x. Those are labeled scaffolding, not recommended probabilities or returns. The [running register](../ogz-meta/inbox/codex/2026-12-10/provisional-values-register/README.md) and [executed delivery](../ogz-meta/inbox/codex/2026-12-23/learned-pattern-sizing/delivery/README.md) record exact owners, observed sizing/caps and remaining limits.
