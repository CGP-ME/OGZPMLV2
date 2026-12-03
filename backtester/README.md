# Backtester commands and controls

Checked against working source at `7d27c4c11680474201bec9028826e914920c13b8` on December 3, 2026. This is an operator reference, not a production settings change. The current checkout includes the separately recorded inherited edits.

This folder holds the operating guide and example plans. The existing runners remain in `tools/`; no second backtesting engine is introduced here. Run the commands from the repository root, `/opt/ogzprime/OGZPMLV2`.

The backtester supplies a way to examine entries, strategy competition, confidence thresholds, sizing and exits through production code. Replaying the code does not establish that its trading rules are correct. Keep the source, dataset and configuration attached to each result.

## Choose the experiment

| Question | Existing control | Important boundary |
|---|---|---|
| What happens at particular confidence, volatility and stop values? | `tools/backtest-matrix.py` plus an explicit JSON plan | One symbol and one native timeframe; no complete MTF input bundle |
| What happens with all native observation/entry frames? | `tools/matrix-sweep.js --dataset-descriptor ...` inside an isolated capture | Descriptor names every input stream; the preset also selects experimental settings |
| Compare preset sizing, ATR, profit-tier or strategy cases | `tools/parallel-backtest.js` inside an isolated capture | One input file; presets are owned by canonical configuration |
| Run one selected strategy/direction/profile on one file | `tools/single-backtest.js` inside an isolated capture | Required profile can change many settings; not a multi-stream CLI |

For the whole trading-pipeline walk, retain the five-asset/seven-frame dataset. The first command below is a narrower operator example, not a substitute for that full MTF acceptance run.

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
| `--output DIR` | Required for execution; directory must be new |
| `--workers N` | Concurrent isolated cells; default 1 |
| `--dry-run` | Validate plan/data and print cells, without running trades |
| `-h`, `--help` | Print help |
| `--cell` | Internal worker mode; requires isolation and a JSON payload on stdin, not an operator experiment option |

The exact plan keys are `baseProfile`, `identity`, `strategies`, `feeProfile`, `confidence`, `atrMinPercent`, and `stopLoss`. Identity requires broker, asset class, trading pair, one-element symbols list and native timeframe. Stop configuration requires `paths`, `unit`, and `values`. A percentage stop uses a negative value such as `-0.5`; ATR multiples and percent buffers use positive values. Supported stop owners are listed in `tools/backtest-matrix.py:26-34`. This planner has no general take-profit, trailing-stop, arbitrary-config or multi-stream flag.

## Matrix sweep worker flags

These are the existing JavaScript worker options. Run trading commands inside the isolated capture workflow, not as raw host probes. A bare isolation invocation also excludes host history/credentials and removes its disposable filesystem afterward: it needs explicit input transport and artifact capture. `--output-dir` alone does not export sandbox results.

| Flag | Actual current meaning |
|---|---|
| `--dataset-descriptor FILE` | Multi-stream identity/data/overrides JSON; requires explicit profile and fee profile; conflicts with `--data` and bare data shortcuts |
| `--data FILE_OR_SHORTCUT` | One supplied candle file |
| `--solo NAME` | One strategy; implementation accepts the first case-insensitive prefix match, so use the complete canonical name |
| `--all-strategies` | Uses all 15 names in this tool's configured strategy lists; does not mean all 16 orchestrator registrations |
| `--phase full` or `--full` | Configured confidence × stop-geometry × tier-target grid; default phase |
| `--phase quick` or `--quick` | Smaller configured grid; still multiple experiments |
| `--phase exits` or `--exits` | Stop geometry and strictly increasing tier-target combinations; confidence fixed by the preset |
| `--phase conf` or `--conf` | Configured confidence grid plus configured global/strategy parameter axes; not necessarily confidence-only |
| `--profile NAME` | Named tuning profile, potentially with many overrides |
| `--fee-profile NAME` | Required named fee assumption |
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
node tools/matrix-sweep.js --dataset-descriptor <sandbox-dataset.json> --solo CandlePattern --phase conf --profile current-eval --fee-profile zero --output-dir <sandbox-output>
```

This is worker syntax, not a self-contained host command. The existing [delivered workflow](../ogz-meta/inbox/codex/2026-12-02/backtester-delivered-workflow/README.md) gives copyable preparation/capture/reconciliation commands for its frozen three-case example. That example deliberately pins its older verified source and case enumeration; it is not an arbitrary current-source experiment launcher. The flexible full-MTF workflow still requires a prepared isolated descriptor/capture. There is no single operator command today that combines arbitrary numeric flags, all native streams and exported results.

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
| `--fee-profile NAME` | Required named fee profile; equals form also accepted |
| `--stocks` | Stock instrument validation |
| `--help` | Print help |

Parallel shortcuts are `tsla`, `tsla-unseen`, `spy`, `qqq`; bare names are accepted. This CLI has no dataset-descriptor, output-dir, direction, date-range, workers or arbitrary numeric tuning flag. Preset values live at `config/internals.json:tooling.parallelBacktest`. Use `--match='^baseline$'` with `--real` to select its one baseline case; an unmatched selection is rejected.

## Single-run worker flags

`tools/single-backtest.js` accepts `--data FILE`, `--solo A,B`, `--direction both|long_only|short_only`, `--profile NAME`, `--fee-profile NAME`, `--output-dir DIR`, `--name LABEL`, and `--help`. Value options accept space or equals forms. Every value except `--name` is required. It accepts an explicit data filename, not the shortcut mapping used by the sweep tools. It has no dataset descriptor, dates, confidence, stop, trailing or worker-count flag. Treat it as worker syntax inside the same isolation/capture boundary.

## Names, fees and settings ownership

Canonical strategy names: `RSI`, `EMASMACrossover`, `MADynamicSR`, `LiquiditySweep`, `SmartMoneySweep`, `OGZTPO`, `OpeningRangeBreakout`, `CandlePattern`, `NoWickImbalance`, `BreakRetest`, `DonchianBreakout`, `PropSafeEMAPullback`, `EMATrendRetest`, `RSI2MeanReversion`, `TimeSeriesMomentum`, and `MarketRegime`. MarketRegime is registered but is absent from the Matrix/Parallel sweep lists and remains subject to its existing enablement setting. A recognized name does not establish that a strategy generated trades.

Current tuning profile names: `current-eval`, `backtest-masr`, `backtest-rsi`, `ttp-5k-max`, `trey-spec`, `legacy-wide`. These are tuning profiles, distinct from an operational launch profile such as the Python plan's `baseProfile: paper`. `current-eval` presently carries 119 overrides, so it does not mean the unchanged running paper configuration.

Current fee profiles:

- `zero`: zero stock commissions; existing 0.0005 simulation slippage remains separate.
- `ttp_real`: the repository's explicit stock commission assumption, $0.005/share and $0.75 minimum per filled order; not selected in the supplied example.
- `crypto_placeholder`: the previously authorized arbitrary 0.5% maker/0.5% taker assumption; not verified account pricing.

No current CLI here accepts generic `--confidence=...`, `--stop-loss=...`, `--take-profit=...`, `--trailing-stop=...`, `--start=...` or `--end=...`. Use explicit plan arrays or the actual canonical preset/descriptor owner. Dates come from the supplied data. CLI flag names are not interchangeable across the tools.

Nothing in this reference authorizes editing the live two configuration files to run an experiment. The Python plan operates on a disposable settings copy; full-MTF changes likewise belong in the isolated experiment. The resulting report's source/configuration identity is the receipt for what actually ran.

Safe help commands:

```bash
python3 tools/backtest-matrix.py --help
python3 scripts/test-isolated.py -- node tools/matrix-sweep.js --help
python3 scripts/test-isolated.py -- node tools/parallel-backtest.js --help
python3 scripts/test-isolated.py -- node tools/single-backtest.js --help
```

All four help commands were executed for this reference. Parser/source inspection supplies options omitted or misstated by their help text. The [example admission receipt](../ogz-meta/inbox/codex/2026-12-03/backtester-operator-reference/example-admission.json) records the isolated dry run. No claim is made that every flag combination or suggested future experiment completed a trading run.
