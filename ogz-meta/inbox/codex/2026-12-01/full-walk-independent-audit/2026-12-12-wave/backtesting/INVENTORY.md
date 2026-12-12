# Entrypoints, contracts and coverage inventory

All classifications below are source classifications. This research did not start a service, invoke a historical replay, inspect private result/history files, or establish what a public hostname currently serves. `SOURCE-MANIFEST.json` contains exact file hashes and merged read ranges; excluded ranges remain unexamined.

## Entrypoints and ownership

| Surface | Current implementation and owner | Input → output | Status and limits |
|---|---|---|---|
| Python Matrix | `tools/backtest-matrix.py` | Explicit plan plus candles/native streams → isolated cell receipts, JSON/CSV aggregate | Current canonical research mechanism documented by `backtester/README.md`. Numeric grid, competition, entry and exit variants. Whole file read. Only its input-admission helper was executed in this wave. |
| Python historical gauntlet | Same file, `prepare_gauntlet`, `execute_gauntlet` | Frozen experiment, three windows, baseline/cross tickers and exact native files → admission, source/policy manifests and case results | Current mechanism. Every declared variant receives every phase. No completed long-history run established. Two-year duration is an explicit flag, not enforced by rejecting all shorter plans. |
| Single run CLI | `tools/single-backtest.js` | Data, solo strategy, direction, tuning/fee profile, output → typed descriptor → real runner | Current shared-path wrapper. Requires caller isolation. Propagates child exit. Whole file read. |
| Shell / PowerShell convenience | `backtest.sh`, `backtest.ps1` | Named preset, direction and fees → single CLI | Preset/filename convenience, not a separate simulator. Defaults/preset labels need review before use. Current isolation rules supersede raw examples; no script run here. |
| JS Matrix | `tools/matrix-sweep.js` | Profile, strategy selection, phase/grid, file or native dataset descriptor → real workers and aggregate | Current alternate research wrapper. Structural-exit exclusions and native data/config integrity checks exist. Optional harvest. Whole file read. No full gauntlet implied by its leaderboard. |
| Parallel sweep | `tools/parallel-backtest.js` | Canonical preset or typed overrides → real workers, logs, ranked results and failures | Current alternate wrapper. Hardware-based concurrency; weaker result checks than Python Matrix; CLI status defect BT-04. Whole file read. |
| Weekend campaign | `tools/weekend-campaign-gauntlet.js` | Symbol × strategy × tuning profile × phase manifest → JS Matrix jobs, status, parity/integrity receipts | Different mechanism from Python frozen historical gauntlet. Disk guard, resumable status and failure accounting inspected. Default parity operation can contact provider; not run. Only listed ranges read. |
| Native history acquisition | `tools/fetch-candles.py` | Explicit provider/symbol/frame/period/options → admitted native candles and provenance/attempt receipts | Current acquisition mechanism inspected in selected ranges. No history downloaded. Offline file evidence does not independently certify every trading session. |
| Legacy historical fetcher | `scripts/fetch-historical-candles.js` | Kraken OHLC calls → local JSON | Standalone old acquisition path. Backward retrieval beyond current REST retention cannot supply the requested old history; caught errors break and can still lead to a written partial file and “Done.” No current caller/deployment established. Do not use as multi-year completeness proof. |
| Command Center | `public/command-center.html`, `public/js/position-results.js` | Local CSV → local interpretation, metrics, browser storage/display | Current public-source page, whole files read. Native result and JS Matrix parsing; generic and TradingView defects BT-02/03. No canonical job-submission path in this file. Function-level probe only; public delivery untested. |
| Express backtest API | `backtest/backtest-api.js` | Standalone `/run` or optimization request → custom simulation/result job | Separate simulation, not the shared bot path. No registration found in bounded package/ecosystem/server/deploy/CI search. Source presence is not proof deployed or definitively retired. Ranges 1–680 and 770–798 read. |
| Optimized engine | `backtest/OptimizedBacktestEngine.js` | Candle/parameter arrays → custom backtest/optimization metrics | Separate simulation, no active caller established in bounded search. Whole file read. Its no-fee/simple-entry and Sharpe assumptions are unsuitable as evidence of canonical replay without an explicit contract. |
| Strategy Lab | `tools/strategy-lab.js` | Linked Matrix + worker reports → per-strategy dossier/verdict | Advisory postprocessor. Explicit fee/integrity gates; unseen-data action remains required. Pooled-sample limitation BT-06. Selected ranges read. |
| Pattern-pack harvest | `tools/harvest-pattern-pack.js` | Accepted Matrix reports or separately labelled manual report set → isolated pack and evidence | Optional postprocessing, not active-bank promotion. File-path dedup does not imply independent observations. Selected ranges read. |
| Retired anchor gate | Historical TSLA anchor named in governing docs | None required for this task | Current doctrine explicitly retires it as a trading-path/commit gate. It was not invoked or treated as acceptance. |

The old operating guide `ogz-meta/BACKTEST-OPS.md` was read in full. Its raw shell commands, old cleanup guidance and broad same-code claims are historical context. The current descriptor/isolation rules and inspected producer/consumer source govern. No history was deleted and no raw host module import was executed.

## Boundary and evidence contracts

| Boundary | Required facts | Owner / evidence | Remaining limitation |
|---|---|---|---|
| Experiment identity | Broker/asset pair, canonical ticker, symbols, timeframe, named base profile; explicit or resolved fee profile | Python plan validation `314–366`; typed descriptor/ConfigLoader | Profile names are not sufficient; capture resolved values and fingerprint. |
| Parameter request → active control | Allowed owner, leaf type/unit, no shadowed geometry; resolved active strategy | Python `74–261,903–937`; JS Matrix override construction/config snapshot | A resolved value with no triggered trade can prove selection, not its realized economic effect. |
| Source identity | Actual eligible source bytes, plan/policy/data hashes, inherited dirty versions | Python `1008–1018,1428–1453,1516–1532` | HEAD alone does not identify dirty production bytes or external libraries. |
| Input identity | Wrapper, metadata and rows agree with declaration | Core runner `97–154`; Python `1328–1363` | BT-01 drops outer assertions in Python gauntlet preprocessing. Hashing does not repair that. |
| Price/quantity units | Price in quote currency; base quantity/shares; direction; actual executed close quantity; fees in dollars for these reports | OrderExecutor long/short producers; BacktestRecorder `183–214` | Currency conversion, contract multipliers or an imported unitless “return” must not be guessed. |
| Time | Bar opening time, explicit/inferred end and available-close ordering; `[start,end)` evaluation | Runner `60–216,456–551`; Python `1210–1244,1366–1395` | Fixed-duration replay intervals need provider/calendar compatibility; an admitted range is not proof of full session coverage. |
| Warm-up | Explicit preceding row count per native frame, separate warm-up/evaluation counts | Python `1366–1389`; runner `460,485–498` | Indicator history is not necessarily complete state for every stateful strategy; no prior account positions. |
| Decision vs fill | Strategy candidates/winner, requested intent, occupied symbol/capital gates, actual execution result | TradingLoop `1625–1689,1860–1938`; Python `686–739` | A winner/entry intent does not guarantee a fill. Non-winning strategies have no realized counterfactual P&L. |
| Partial vs completed | Scope/trade identity, coherent quantities, partial flags, exactly one final event and full closed quantity | `public/js/position-results.js:1–74` | This proves record consistency, not that a broker filled the simulation. |
| Economics | Directional gross P&L, allocated entry fee, actual exit fee, net and final account, open positions zero | Python `634–683,970–1004` | Realized-account equality does not supply marked-equity risk or capacity realism. |
| Completion | All requested workers/candles/cases accounted for; publication success; failures/no-trades distinct | Python aggregates; JS Matrix; core report | Parallel CLI fails to propagate collected worker failure status, BT-04. |
| Presentation | Native vs configuration-sweep vs externally imported population; unavailable fields explicit | Command Center native/Matrix branches | Generic and TradingView assumptions violate this distinction; actual browser flow not tested. |
| Holdout | Prespecified windows/tickers and immutable policy/trial history | Python `1323–1325`; operator research record | Software cannot certify the human has never inspected an outcome. |

## Customer controls and units

- Python numeric confidence is a fraction in `[0,1]`. It changes the common minimum and selected contract/timeframe floors; other confidence producers and modifiers remain. ATR minimum is `ATR/price * 100`, so `0.15` means 0.15%, not 15% (`tools/backtest-matrix.py:240–258`).
- Percentage stop distance uses a negative value such as `-0.5`; ATR multiples and stop buffers have distinct positive units and owners (`213–236`). The wrapper refuses a percentage stop axis when structural/ATR geometry supersedes it. This is mechanism validation, not calibration of the examples.
- The stop-owner map supports percentage stops for EMA/MA/pattern/regime/RSI families, ATR multiples for Donchian/PropSafe/EMA trend/TimeSeriesMomentum, ATR buffers for BreakRetest/NoWick and a percentage buffer for OpeningRangeBreakout (`27–35`). LiquiditySweep, SmartMoneySweep and OGZTPO do not receive a generic supported stop axis from this tool.
- Exit variants use canonical leaf paths and retain types; unsupported geometry-family changes, timeframe-shadowed leaves, unimplemented ATR target/max-hold/remainder-trail switches and ineffective native percentage targets are refused (`74–128`). This research verified wrapper guards and consumer receipts; it did not re-audit every native strategy geometry formula.
- Entry variants permit `calibration`, `timeframes`, `check`, `minimumConfirmations`, `scoreBonusPerConfirmation`, `baseSizeMultiplier`, `sizeBonusPerConfirmation`, `rsiBuyMax` and `rsiSellMin` (`131–160`). They require explicit supported checks and valid frame/count/value domains. `operator_calibrated` is a declared configuration value, not a statistical certificate from this tool.
- The customer page currently exposes a local CSV chooser and saved runs, not controls that select a typed replay profile, fee schedule, source, dates and canonical job. Generic defaults do not constitute customer approval of those assumptions.

## Values for the parent's provisional-values register

These are exact inspected source values, not new proposed live settings. “No calibration established here” means this wave did not establish it; it does not erase historical operator evidence. Parent owns any update to the shared register.

| Value and owner | Effect / surface | Calibration and evidence limit |
|---|---|---|
| `feeProfiles.defaultProfile = zero`; zero monetary fee fields; `fees.slippage = 0.0005` | Named zero-fee baseline still has 0.05% adverse price slippage per simulated fill. Selection appears in worker config/report. `config/settings.json:1522–1578` | Not cost-free execution; not a verified market-spread estimate. |
| `ttp_real`: `fees.perShare = 0.005`, `fees.minOrderFee = 0.75`, slippage `0.0005` | Per-share/minimum commission profile for stocks; record each filled order's fee and allocate entry fee across partial exits | Source describes prior operator fee evidence. This research did not contact the provider or verify current account terms. |
| `crypto_placeholder`: `fees.makerFee`/`fees.takerFee` `0.005`, `fees.totalRoundTrip` `0.01`, `fees.slippage` `0.0005` | Explicit 0.5% per-side fee placeholder, not a current Kraken fee claim | Source labels it arbitrary/operator-authorized temporary. Do not call calibrated transaction costs. |
| `tuningProfiles.current-eval`: sizing base `0.01`, max `0.05`, absolute cap `0.15`; ATR floor `0.15` | Profile overlays influence position budget and entry eligibility (`1014–1144`) | Values affect comparisons; no profitable optimum established. |
| `current-eval` target fractions `0.007,0.01,0.015,0.025`; scale-out fractions `0.3,0.3,0.2` across its named contracts | Profile requests tier geometry/fractions; actual owner/frozen-policy receipt decides whether consumed | Profile identity alone is insufficient. No effect/calibration experiment run here. |
| Strategy Lab minimum permitted sample `100`; keep condition profitable-config rate `>=50`, best/median positive; kill condition `<20` with no positive best | Advisory dossier verdicts (`tools/strategy-lab.js:149,367–397`) | BT-06: pooled repeated trials are not independent evidence; these constants are not a significance guarantee. |
| Weekend campaign reserve `10240 MiB` in canonical internals | Disk guard for that campaign wrapper (`config/internals.json:2470–2536`; campaign `768–827`) | Not a measured capacity guarantee for Python gauntlet, other wrappers or current disk pressure. |
| Generic/TradingView starting balance `10000`; TradingView confidence `75`; inferred fees `0` | Customer metrics and confidence tiers (`public/command-center.html:540–566`) | Unsupported financial assumptions identified in BT-02/03; not operator-calibrated controls. |

## Observability handoff for the parent

| Operator question | Producer → consumer / inspection surface | What this wave establishes | Remaining proof |
|---|---|---|---|
| Which exact data/config/source generated this result? | Input hashes and config/source manifests → per-cell result/gauntlet report | Source mechanisms plus identity admission diagnostic | Repair BT-01; then bounded end-to-end proof. No private historical result inspected. |
| Did every declared case finish? | Worker results → aggregate status, failures and receipt paths | Source checks in Matrix/gauntlet; parallel CLI mismatch found | Failed-case process-status acceptance; full requested run remains absent. |
| Are partial exits counted as separate winning trades? | Recorder → shared completed-position collector → summaries/UI | Source grouping and reconciliation verified | Real browser delivery and an authorized actual replay remain separate. |
| What was the worst account loss while a position was open? | StateManager marked equity exists; recorder/UI use exit series | Source measurement gap BT-05 | Declared-resolution equity capture and risk-series verification. |
| Did the requested parameter affect a trade? | Canonical owner → resolved/frozen policy and consumer evidence | Source distinguishes selected values/no-trade evidence from observed policy | Triggered economic effect needs a bounded replay; no tuning performed. |
| Did the import run the actual bot? | FileReader → local parsers/mini simulator/metrics | Actual function probe plus full page source | No job submission from inspected page; end-to-end customer replay service unverified. |
| How much unseen independent evidence supports a candidate? | Trial/window records → Strategy Lab sample gate | Source pooling gap BT-06; holdout status honestly declared | Dependency-aware populations and prespecified selection record. |
| Did this reach paper runtime or customers? | Runtime/browser deployment evidence | Neither was exercised here | Separate explicit activation/browser verification; stopped bot preserved. |

## Coverage and exclusions

The full current bodies of the Python Matrix, JS Matrix, parallel/single wrappers, typed worker helper, isolation launcher, BacktestRunner, BacktestRecorder, closed-boundary helper, shared position collector and Command Center were read. Targeted producer/consumer ranges were read in the large runner, execution, state, orchestrator, pattern, configuration, acquisition and analysis files. The complete selected operating guides and direct walk were read. A hash covers full file bytes; the manifest's `readRanges` alone describes body coverage.

No claim is made to have read the entire enormous changelog or every strategy/indicator module. Alignment/current-worklog coverage was recorded in the verified alignment conversation. No private state, credential files, historical evidence piles, copied source archives or cognition-history trees were traversed. No prior technical report was consulted before freeze. Name searches for alternate registrations are bounded negative evidence, not an exhaustive deployment inventory. Full market calendar/completeness, corporate-action execution treatment, external-model parity, browser/server job ownership, broker fills/borrow, intrabar order and multi-year resource use remain unexamined or unproven as specified in the report.
