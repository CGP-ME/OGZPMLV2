# Registered strategy history-consumption census

Source: `0a100f905cf6f73c60de3089d14c83243dbf9fe2`, branch `codex/archive-legacy-env`. The tracked tree was clean at assignment. Fifteen production source files covering all sixteen registrations were frozen at 12:41:44 UTC in `fixtures/baseline-sources.json`; exact SHA256 identities are in `source.json`. The orchestrator hash is `930c52bd12d7dc5cc81f731d7dc4feb1116f7b8459e0bfeee765a319b19bef5b`. Concurrent TPO repairs are excluded from these baseline executions.

This is a finite census of omitted historical setup observation, not a strategy redesign, calibration, order simulation or runtime audit. No production, configuration, Git, broker or PM2 changes were made for this census. Parent-authorized repairs are a subsequent, separate activity.

## Method and exact execution

`fixtures/history-probe.cjs` compiles the frozen, unmodified production modules at their real paths, constructs the actual `StrategyOrchestrator`, obtains its actual `registeredStrategies` closures, and calls those registrations. It does not replace strategy methods, inject setup state or synthesize candidate returns. Both paths receive the same final scoped completed OHLC history. The first path evaluates the current bar immediately with all that history; the reference calls the same registration on every preceding prefix with `entriesEnabled=false`, then evaluates only the latest bar with `entriesEnabled=true`. Thus prior calls use existing owner observation semantics and dispatch no historical candidates. The fixture asserts zero prior candidate returns.

Synthetic scope is `SYNTH / 15m / alpaca / synthetic-history / stocks / paper`; no real account or private state is supplied. Every OHLC record has an increasing native opening timestamp, a matching 15-minute closing timestamp, scope and `historyComplete=true`; complete same-frame native opening-window captures and separate completed daily bars are supplied. These inputs exercise production consumers; they are not a broker-fetch or market-data-quality claim. No historical order lifecycle or previously consumed historical trade is invented. All four missed-entry sequences end at the first current eligible confirmation/rejection, within their existing setup ages and session windows.

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/history-consumption-family/strategies/fixtures/history-probe.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/history-consumption-family/strategies/fixtures/baseline-sources.json \
  -- node ogz-meta/inbox/codex/2027-01-01/history-consumption-family/strategies/fixtures/history-probe.cjs
```

Append `event-only` to the node command for the separately authorized EMA contrast. That variant changes only the existing `launchProfiles.paper.strategyBehavior.emaCrossover.entryEventsOnly` control to `true` in the launcher's disposable settings snapshot; no host setting changes. The base run uses the unchanged paper profile.

Final receipts are `probe-final.log` / `probe-final.json` (17 paired cases) and `probe-event-only.log` / `probe-event-only.json` (two paired cases). They retain complete inputs, outputs, before/after setup state, configuration fingerprint/values, fixture hash, loaded dependency hashes and input hashes. `census.json` contains the compact result map. `initial-probe.log` records a fixture import-name error before strategy execution; `probe-02` / `probe-03` / `probe-04` retain intermediate observations, including the corrected MA approach-side contrast. None is silently represented as a passing final run.

## All sixteen registrations and real history consumers

Line references below refer to the frozen baseline; the parent owns subsequent orchestrator edits.

| Registration | Real callee and history classification | Evidence and result |
| --- | --- | --- |
| EMASMACrossover | `EMASMACrossoverSignal.update/observe(latest, priceHistory)`; full-array MA calculation plus per-bar crossover state | Registration `core/StrategyOrchestrator.js:1497`; module `:181`, `:245`, `:259`, `:299`. Active paper `entryEventsOnly=false`: equal final direction/confidence, omitted fresh-cross metadata. Existing event-only control: current eligible buy is missed on first history call. |
| MADynamicSR | `MADynamicSR.update/observe(latest, priceHistory)`; full-array MA/ATR plus per-bar swing/SR state | Registration `:1575`; module `:209`, `:296`, `:444`. Reproduced missing historical swings/SR and changed current confidence; this is a scoring-state difference, not an asserted no-signal wait. |
| LiquiditySweep | `updateDailyHistory(native daily)` then `feedCandle/observe(latest)`; history-primed daily measures, per-bar session setup | Registration `:1646`; module `:197`, `:237`, `:255`. Reproduced lost current-session opening/exit/reversal setup. |
| BreakRetest | `BreakAndRetest.update/observe(latest, priceHistory)`; full-array ATR/levels plus per-bar break/battle setup | Registration `:1719`; module `:58`, `:83`, `:123`. Reproduced missed current long and short confirmations. |
| RSI | `RSIStrategy.evaluate(ctx)` → `IndicatorCalculator.calculateRSI`, supplied-frame SMA or supplied native MTF SMA | Registration `:1770`; module `:72`, `:81`, `:132`. Full-array calculations, no empty per-bar setup accumulator; excluded from this omitted-observation family by source. |
| CandlePattern | Inline registered vote consumes `ctx.patterns`; producer `TradingLoop._gatherData` → `FeatureExtractor.extract` / pattern checker and `CandlePatternDetector.detect(priceHistory)` | Registration `:1777`; `core/TradingLoop.js:2022`, `:2033`, `:2043`. Upstream current-history/pattern results, no native-history setup accumulator in this registration. Learned pattern memory is not reconstructed historical candle setup and is outside this family. |
| MarketRegime | Inline registered vote consumes supplied regime/trend; producer creates `RegimeDetector` and calls `detect(indicators, priceHistory, context)` | Registration `:1810`; `core/TradingLoop.js:2118`. No per-bar strategy setup accumulator. Registration retained but pipeline-disabled in unchanged paper profile; no claim of active runtime evaluation. |
| OGZTPO | `OgzTpoIntegration.update(latest, entriesEnabled)` at baseline; per-bar internal candle buffer | Registration `:1868`, call `:1890`. Already reproduced and assigned to separate writer; mapped, not redundantly executed or repaired here. |
| OpeningRangeBreakout | `OpeningRangeBreakout.update/observe(latest, nativeSnapshot)`; native opening-range reconstruction plus per-bar FVG scan | Registration `:1928`; module `:193`, `:284`, `:405`, `:438`. Complete opening range reconstructs, but current eligible three-bar FVG is missed; mirrored buy/sell proofs. |
| SmartMoneySweep | `update/observe(latest, priceHistory, strategyHistory, nativeSnapshot)`; profile/range history-primed, first-break direction per-bar | Registration `:1983`; module `:199`, `:534`, `:604`. Profile ready 135/130, identical range, but historical first-break direction absent; current selected direction flips. |
| NoWickImbalance | `evaluate/observe(ctx)`; full-array trend/exit calculations plus scoped pending-level state | Registration `:2051`; module `:241`, `:254`, `:258`, `:531`. Reproduced missed current long/short rejection of historical formation. |
| DonchianBreakout | `evaluate(ctx)` → full-array prior Donchian channel and ATR | Registration `:2076`; module `:100`, `:114`, `:121`. No per-bar setup accumulator; source exclusion. |
| PropSafeEMAPullback | `evaluate(ctx)` → full-array EMA/ATR, sliced-history slope/pullback/cross helpers | Registration `:2094`; module `:179`, `:198`, `:227`. No per-bar setup accumulator; source exclusion. |
| EMATrendRetest | `evaluate(ctx)` → full-array EMA/ATR and historical retest scan | Registration `:2118`; module `:196`, `:241`. No per-bar setup accumulator; source exclusion. |
| RSI2MeanReversion | `evaluate(ctx)` → full-array RSI and SMA (or supplied SMA measurement) | Registration `:2143`; module `:111`, `:125`, `:132`. No per-bar setup accumulator; source exclusion. |
| TimeSeriesMomentum | `evaluate(ctx)` → supplied lookback close, full-array SMA/ATR | Registration `:2167`; module `:94`, `:108`, `:115`. No per-bar setup accumulator; source exclusion. |

The actual upstream handoff is `TradingLoop.captureDecisionInput` at `core/TradingLoop.js:1031`: it captures working `priceHistory`, complete retained native `strategyHistory`, and `captureDecisionMtf`. `_analyze` passes all three to `StrategyOrchestrator.evaluate` at `:1403`. Symbol/timeframe module creation is `core/StrategyOrchestrator.js:883`; NoWick owns its own symbol/timeframe map. The registration census covers these owners, not an unrelated transport or account-scope audit.

## Reproduced outcomes

| Owner / current setup | First call with all history | Sequential observation-only history, same current call |
| --- | --- | --- |
| LiquiditySweep, 33 bars; validated opening sweep, outside close, current inverted hammer | Waits for configured 14:30 open despite that opening bar in history | Current sell, confidence `0.75`; signal timing refers to the current reversal bar, not a historical order |
| OpeningRangeBreakout, 44 bars, opening range 99–101 and current FVG | Correct opening range; FVG buffer `1/3` | Current buy `0.65`; mirror current sell `0.65`; buffer `3/3` |
| BreakRetest, 104 bars, break then three battle bars | No qualifying break; no active setup | Current buy `0.6300000000000001`; mirror current sell same confidence; three battle bars |
| NoWickImbalance, 40 bars, historical formation then current rejection | No qualifying current formation; pending history absent | Current buy `0.7` at age one; mirrored sell `0.7` |
| SmartMoneySweep, 135 native bars, completed IVB then first upside break and current sweep | Profile ready, IVB 99–101, direction `0`; current **sell** `0.625` | Same profile/range, first-break direction `1`; current **buy** `0.625` |
| MADynamicSR, 250 bars, historical swings then current allowed MA touch | Zero swings/SR; buy `0.5768781455373333`, S/R component `missing` | 40 swings / seven SR levels; buy `0.48579212255775445`, S/R component `wrong_side` |
| EMA, 250 bars, current crossover; active paper alignment mode | Sell `0.7344262295081968`, zero fresh crosses | Same direction/confidence, one fresh cross; metadata-only consequence in this active-mode comparison |
| EMA, same input, existing event-only control enabled | No directional crossover vote within zero confirmation bars | Current buy `0.3866803278688525`, one fresh primary crossover |

Ordinary controls preserve actual semantics: MA flat gives `trend_slope_flat`; BreakRetest has no qualifying break; NoWick has no formation; LiquiditySweep rejects the below-threshold opening range; ORB waits for the opening-window boundary. The unchanged paper EMA flat input yields the same sell vote in both paths; the complete flat SMS profile yields the same buy vote in both paths. Those are not falsely labeled as no-signal cases or defects. Event-only EMA flat input is no-signal in both paths.

## Limits and handoff

Source exclusion covers the eight full-array/upstream-result registrations; no broad new behavior campaign was run for those unrelated owners. The seven relevant non-TPO stateful registrations were executed. TPO is covered by the separate writer. This packet establishes isolated registered production behavior and current setup-state consequences; it does not prove live incidents, fills, profitability, full-pipeline ranking or customer browser behavior. Base-mode EMA downstream use of its fresh-cross metadata was not separately executed; the supported event-only contrast establishes entry impact without inventing a policy.

Parent owns repair integration and review. Writer authorization after census is restricted to `modules/BreakAndRetest.js`, `modules/NoWickImbalance.js`, `modules/MADynamicSR.js`, and then `modules/EMASMACrossoverSignal.js`, with artifacts below `strategies/repair/`; no orchestrator edits in this lane. All four repairs must preserve settings, predicates, scores and original observation semantics, and must avoid duplicate history or setup resurrection. Other owners remain parent-assigned.
