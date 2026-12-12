# Backtesting architecture and behavioral contracts

This map describes inspected source at the identities in `SOURCE-MANIFEST.json`. “Current” means a current source implementation, not a deployed or executed service. The only executed paths in this wave were the two bounded diagnostics documented in `diagnostics/ATTEMPTS.json`.

## End-to-end ownership

```mermaid
flowchart TD
  P[Explicit Python plan or gauntlet spec] --> M[tools/backtest-matrix.py]
  J[JS Matrix / parallel / single CLI] --> D[Typed backtest descriptor]
  M --> I[scripts/test-isolated.py per worker]
  I --> D
  D --> C[ConfigLoader resolves identity, profiles and overrides]
  C --> R[run-empire-v2.js]
  R --> B[BacktestRunner admits native inputs and schedules closed bars]
  B --> T[Shared market-data ingestion and TradingLoop]
  T --> S[Shared StrategyOrchestrator and risk/sizing decisions]
  S --> O[Shared OrderExecutor and exit management]
  O --> F[Backtest fill branch: fixed adverse slippage and simulated quantity]
  F --> A[StateManager account and position truth]
  O --> E[BacktestRecorder exit facts]
  E --> Q[Completed-position collector and worker report]
  A --> Q
  Q --> V[Wrapper validation, failure ledger and aggregate]
  V --> H[Optional isolated harvest / Strategy Lab]
  V --> CSV[Result CSV]
  CSV --> UI[Command Center local import and display]
  TV[TradingView signal CSV] --> ALT[Browser-local signal simulator]
  GEN[Generic profit/return CSV] --> G[Browser inference of trades and capital]
  ALT --> UI
  G --> UI
  RAW[Raw OHLCV CSV] --> X[Command Center rejects as a result import]
```

The JS CLI box must itself be invoked through the repository isolation launcher under current operating rules. Its child processes inherit that sandbox. Unlike the Python dispatcher, the single/parallel/JS Matrix files do not independently establish the host isolation boundary just by calling `spawn`. The supplied raw-node examples in older guides do not override the current rule.

There is no edge from the inspected Command Center file to the canonical replay dispatcher. Its FileReader handler routes data into local processing, storage and display (`public/command-center.html:972–999`). A separate Express file, `backtest/backtest-api.js`, owns a different simulator and is not evidence of that missing edge. Integration/deployment was not demonstrated.

## Plan and configuration boundary

The Python tool accepts four experiment forms (`tools/backtest-matrix.py:314–366`):

| Form | Policy selected | Meaning and limit |
|---|---|---|
| Numeric grid | Explicit strategies; Cartesian confidence, ATR floor and strategy-owned stop values | Changes confidence at the global entry threshold and selected strategy contract/timeframe floors; ATR filter is enabled. Stop units/owners are checked. It is not a universal generic stop knob. |
| `competition` | Empty solo filter over currently enabled strategies in the selected base profile | Preserves existing strategy settings and regime boosts. The child reports active strategy selection and decision evidence. It does not enable disabled strategies or create a counterfactual trade for every losing candidate. |
| `strategy_exits` | One strategy per named variant with explicit exit-contract leaf changes | Rejects unsupported native geometry substitutions, shadowed controls, unsupported max-hold/partial-tail mechanics, and the common ATR-contract override. |
| `strategy_entries` | One strategy per confirmation-policy variant | Changes declared confirmation controls. Score changes can also reach confidence-dependent sizing/exits; “entry-only” does not mean an economically independent sizing experiment. |

Grid cells use deterministic content-derived IDs and reject duplicate variants (`tools/backtest-matrix.py:264–311`). `prepare_settings` copies the current settings and adds a disposable `matrix-replay` launch profile; it sets backtest/static-session behavior and the requested solo filter (`163–261`). It does not edit the host settings file. The settings copy is written only inside the isolated worker (`771–815`).

The JS tools use `tools/backtest-worker-env.js` to construct a typed descriptor. Only an OS-environment allowlist is inherited; behavior comes from explicit identity, input, profile, fee and overrides. `foundation/ConfigLoader.js:904–1046` applies tuning-profile values, fee-profile values, then explicit run overrides, and validates permitted paths. The effective configuration snapshot/fingerprint matters: a request name is not proof its parameter reached a consumer.

The Python tool intentionally uses the selected operational launch profile and explicit settings changes. JS CLI `current-eval` is a separate named tuning profile with many target/sizing overrides. These are different selection contracts, even when their names both suggest “all strategies.” Record the resolved configuration rather than comparing labels.

The numeric Python confidence sweep changes selected strategy floors (`240–245`) as well as the global gate. JS Matrix and parallel confidence axes change the global floor (`tools/matrix-sweep.js:425–427`; `tools/parallel-backtest.js:221–223`). StrategyOrchestrator can reject below a strategy's own minimum first (`core/StrategyOrchestrator.js:2228–2255`). The parallel source explicitly acknowledges this limitation at lines 254–255. Therefore two identically named confidence values across wrappers need not select the same trades.

Current native observation frames are `1m, 5m, 15m, 30m, 1h, 4h, 1d`; entry frames are `1m, 5m, 15m, 1h, 4h` (`config/settings.json:3834–3849`). A single-stream exploratory run does not supply that full native lattice. The typed native-stream descriptor requires the exact configured symbol/frame set (`foundation/ConfigLoader.js:1878`). Python gauntlet cases deliberately use one symbol/account per case, while the core runner can schedule native multi-symbol streams. Cross-ticker cases do not constitute a simultaneous portfolio.

## Historical inputs and time

`tools/fetch-candles.py` is the inspected native-provider acquisition mechanism. It validates finite decimal OHLCV, conflicting duplicates and closed intervals, stamps row source/identity, records request/publication evidence, and refuses provider attempts that cannot cover the requested period (`1–360,574–785`). This wave did not invoke acquisition. A successful file format check does not certify missing-session or corporate-action correctness.

The runner accepts an array or object with `candles`, then validates every supplied row and available metadata before executing (`core/BacktestRunner.js:60–216,352–394`). Aliases must agree; prices/volume must be finite and geometrically valid; symbols, timeframes, provider/source and optional provenance must agree; completion flags cannot be false; timestamps and end intervals must be coherent. BT-01 describes how Python gauntlet preprocessing can remove an outer contradiction before this strict check.

Availability is based on bar **end**, not the opening timestamp (`core/BacktestRunner.js:456–459`). At each minimum available close:

1. Ingest every supplied bar ending at that time, updating its symbol/frame context and last mark.
2. If the event is before the evaluation start, count it as warm-up and do not generate entry/exit decisions.
3. Capture all same-close entry-frame decision inputs before executing them. Retained strategy history is filtered to the current candle's time, end and broker, with `historyComplete === true` (`core/TradingLoop.js:1020–1050`).
4. Execute the captured decisions sequentially in configured symbol/frame order. Each decision uses the shared strategy selector and current account occupancy/capital. Simultaneous signals are not jointly auctioned across all frames; the earlier executed decision may occupy a symbol before another frame's turn.
5. A symbol with a supplied observation close but no entry-frame decision still receives the normal exit-only check when it has positions.
6. When all of one symbol's supplied streams are exhausted, close that symbol through the normal execution path at its own last available mark. This does not borrow another symbol's price or backdate released capital.

These mechanics are in `core/BacktestRunner.js:456–551`. They constrain temporal admission and scheduling. They do not prove the internal causality of every indicator/strategy, or that native closes from different providers have identical meanings. If multiple frames close together with different close prices, the configured ingestion order determines the final per-symbol mark in the batch; the receipt must preserve that ordering.

The historical gauntlet requires adjacent, nonoverlapping `before`, `baseline` and `after` windows. It uses `[start, end)` **available-close timestamps** to slice each frame and includes an explicit number of preceding warm-up rows (`tools/backtest-matrix.py:1366–1395`). It requires nonempty evaluation coverage, the requested warm-up count, and a source row reaching/passing the requested end. That last requirement is a conservative bracket, not a market calendar check.

Warm-up seeds normal ingestion/history/indicator paths without running trading decisions. It does not carry previous positions into the account or certify that every stateful strategy's episode state has been reconstructed. A replay starting fresh can therefore have a different initial state from an uninterrupted strategy, even with sufficient indicator rows. Readiness and stateful-strategy warm-up require their own bounded evidence before a long experiment.

Two-year duration is an output flag (`twoYearWindows`, lines 1316–1322), not mandatory rejection of shorter dates. The holdout declaration is honest: software cannot know whether a human has already inspected those outcomes. The order of historical evaluation is baseline, before, after, then each cross-ticker across all three windows; within each case the candles are chronological. Evaluating earlier history after selecting on a later baseline is an external-period robustness check, not a causal walk-forward deployment simulation.

## Shared trading path and simulation differences

`run-empire-v2.js:1180–1481` constructs the account/execution/loop components and injects the normal market-data, capture, trading-cycle and exit functions into BacktestRunner. Its dispatcher calls that runner and propagates completion status (`3603–3628`). `core/TradingLoop.js:1625–1689,1860–1938` still applies occupancy and order execution; StrategyOrchestrator filters and ranks actual enabled strategy candidates (`2196–2290,2661–2715`).

Shared code ownership is narrower than identical environmental behavior:

| Aspect | Replay behavior | Difference that must remain visible |
|---|---|---|
| Market transport | File candles admitted before replay | No live transport lag, revisions or disconnect behavior was exercised. |
| Decision clock | Explicit historical bar-close event time | Wall-clock IDs/log timestamps may vary. Calendar-sensitive rules need their own clock-consumer audit. |
| Account | Fresh explicit starting capital; isolated positions/state | No operator positions, journals or recovery state imported. |
| Session | Static declared asset/session | Does not exercise live session switching or SessionRouter activation. |
| Fill | Backtest/paper branch uses fixed adverse slippage and filled planned quantity (`OrderExecutor:3832–3880`) | No exchange queue, volume-capacity, latency-dependent price, partial broker fill, rejection or borrow model established. |
| Price | Closed-candle price supplied to execution (`TradingLoop:1871`) | OHLCV cannot identify every intrabar sequence or the executable spread at decision time. |
| Fees | Canonical explicit fee-profile fields consumed by execution and recorded with quantity | Profile selection/calibration is an assumption; zero fee profile still includes configured slippage. |
| Learned memory | Active UnifiedPatternMemory decision reads disabled in backtest | No historical learned-bank advantage, including same-run learned statistics through these read methods. Fresh observations can still be harvested. |
| TrAI/model services | Configured TrAI is not silently disabled; network is absent | The offline availability receipt is explicit. This does not reproduce an available external model's decisions. |

`core/StateManager.js:4385–4395` skips persisted state and initializes explicit capital; `4311–4314` skips saving operator state in backtest. `core/UnifiedPatternMemory.js:202–284,403–453,739–770,1124–1149,1190–1237` gates both loading and decision reads. `core/EnhancedPatternRecognition.js:376–417` respects that read permission. `core/TRAIDecisionModule.js:67–68` disables its pattern-pack load during backtest. A separate legacy memory class was seen in name searches, but its presence was not evidence of an active replay leak.

## Quantities, partial exits and reports

The execution producer supplies direction, entry price, executed exit quantity/unit, entry-order fee, exit fee, remaining quantity, partial-close status, frozen exit policy, symbol and account scope to the recorder. Both long and short branches were read (`core/OrderExecutor.js:4750–4863,5380–5475`).

For a closed quantity, the recorder derives gross P&L from price difference times quantity, reversing the sign for short positions. It allocates the original entry fee in proportion to closed quantity and adds the actual exit fee; it does not charge a new entry-order minimum per scale-out (`core/BacktestRecorder.js:183–229`). A partial exit is a recorded economic event, not an extra completed position.

`public/js/position-results.js` groups by scope and trade identity, checks coherent entry quantity/price/direction/strategy, requires one final exit, and reconciles total closed quantity. Win rate, winners/losers and profit factor use completed positions in native summaries; exit reason counts remain exit-event counts. The Python wrapper independently recomputes directional economics and checks `StateManager` capital/realized/open-position facts before acceptance (`tools/backtest-matrix.py:634–683`). Neither layer can recover missing marked equity from exit rows; see BT-05.

The core report includes input admission, per-stream processing counts and coverage, effective configuration, terminal-close evidence, account owner facts, errors and completion. Failed publication is not a successful run (`core/BacktestRunner.js:599–602,696–701,785`). Python accepts exactly one report, matching configuration and window, expected processed count, completed positions and reconciled economics (`947–1004`). Its competition decision evidence checks actual decision records, winner membership and fingerprint, while selected-fill strategy/regime performance reports only the opportunities the account actually took (`686–768`).

JS Matrix adds native data/config identity and completed-position checks, retains accepted worker artifacts plus failed workers, and exposes a harvest option (`tools/matrix-sweep.js:622–735,835–851,1061–1131`). Parallel sweep's acceptance is weaker and its CLI completion bug is BT-04. Campaign integrity checks data/config/report linkage and accounting; a multi-report orphan-ledger check is explicitly limited in `tools/campaign-integrity.js:598–617`.

Harvest accepts validated Matrix reports, deduplicates linked report paths, combines selected simulated outcomes and writes a separate pack (`tools/harvest-pattern-pack.js:307–361`). Matrix does not thereby install that pack into an active bank. Counts pooled over multiple parameter trials are simulation outcomes, not automatically independent historical evidence. Strategy Lab is a later advisory consumer with explicit fee/integrity requirements and a required unseen-data step, but its pooled sample gate is BT-06.

## Repeatability and capacity limits

Stable cell IDs, input hashes, effective fingerprints, policy hashes, all-trial artifacts and fixed ordering support comparisons. Random fill IDs and wall-clock metadata can differ even when economics agree. No repeat-run equivalence diagnostic was executed here; determinism of every strategy/global cache/model fallback remains unproven.

The Python source manifest uses the isolation launcher's eligible tracked-source rule and checks source identity in each worker (`tools/backtest-matrix.py:1008–1018,1516–1532`). That is stronger than a dirty checkout's HEAD label. It does not remove dataset or policy selection bias.

The gauntlet currently reads full declared sources into memory, forms per-case slices and snapshots source per worker. A seven-frame, multi-year, multi-ticker run needs measured peak memory, disk and worker budget; this wave did not establish them. The older weekend campaign has its own disk-reserve/projected-output guard (`tools/weekend-campaign-gauntlet.js:768–827`) and Matrix job manifest (`622–684`); those protections should not be assumed to apply automatically to the Python gauntlet or hardware-derived parallel worker count. No large run is authorized by this architecture map.
