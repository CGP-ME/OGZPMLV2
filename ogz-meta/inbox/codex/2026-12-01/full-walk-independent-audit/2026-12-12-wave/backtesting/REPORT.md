# Independent backtesting and experimental-truth research

Researcher: Astra C, GPT-6 Astra / max. Date: 2026-12-12. Scope: the backtesting topic, including Matrix, historical gauntlets, result consumers and experiment validity. This is a research result, not a repair, trading recommendation, deployment approval or completed multi-year experiment.

The current source contains a substantive replay system that calls the bot's shared trading modules. Its strongest path is the Python Matrix/gauntlet wrapper around `run-empire-v2.js` and `core/BacktestRunner.js`: it isolates workers, identifies source and inputs, checks the effective configuration, reconciles trade economics with the account owner, retains failures, and distinguishes no trades from failed execution. These are useful mechanisms. They do not establish profitability, live execution parity, historical market completeness, or completion of the requested long-history gauntlet.

Six issues remain in the inspected boundaries. One can discard contradictory input identity, two browser import paths infer financial results from insufficient information, one CLI can return success after worker failures, and two analysis surfaces overstate the meaning of their risk or sample measures. The first three have narrowly scoped isolated observations; the remaining three are source findings. No trading replay or browser session was run in this wave.

## Evidence identity and independence

- Starting branch: `codex/archive-legacy-env`; starting HEAD: `61399b21b0f70b26c462f5d3b5158f81d2b1bc2a`.
- Parent reported a documentation-only, remote-confirmed advance to `dd34597f3977ec7d073f4d1399bf7b6828af66e7`. Current bytes and final HEAD are recorded in `FREEZE.json`; source hashes and actual numbered read ranges are in `SOURCE-MANIFEST.json`. A commit ID alone does not identify this dirty checkout.
- Final check confirmed that HEAD and the same ten tracked dirty identities. The manifest covers 41 files and 15,216 numbered lines, with 24 complete bodies. The parent-owned wave README changed after its 114-line read (hash `d5c5acd2…`) to 124 lines (`cc6e67a3…`); its new content was not opened before freeze. All other 40 listed file hashes match their read versions.
- Ten inherited tracked modifications were present: `CHANGELOG.md`, `config/settings.json`, `core/OrderExecutor.js`, `core/StateManager.js`, `foundation/ConfigLoader.js`, `ogzprime-ssl-server.js`, `test/mercury-astra-challenger.test.js`, `test/session-router-fail-safe.test.js`, `test/trade-replay-capture-contract.test.js`, and `trai_brain/mercury-bridge/react-loop.js`. This researcher changed none of them. Parent owns shared documentation and Git delivery.
- Alignment was separately completed and verified by the parent before release. The direct walk's Part A, lines 10–169, is the user's authority; Part B, lines 173–266, is an interpretation/addition that must be reconciled with later rulings. In particular, A8 requires the production path and A12 prohibits backtest pattern-bank reads. Current isolation, native-frame, review and activation rules govern over old raw-command examples.
- The current operating guides and source comments exposed historical claims. I did not treat those claims as proof. No previous technical research report, linked repair receipt, or peer finding was opened before this freeze. This is independent source research after unavoidable governing-context exposure, not a claim of having seen no historical assertion at all.
- Only this assigned `backtesting/` directory was written. No PM2 operation, secret/private-state read, paid call, Mercury invocation, dependency installation, large history acquisition, full gauntlet, production edit, Git mutation or activation occurred. The bot's stopped status is the operator/parent instruction; I did not query or change PM2.

Companion documents: [architecture](ARCHITECTURE.md), [entrypoints, contracts and coverage](INVENTORY.md), [experiment design and primary sources](EXPERIMENT-DESIGN.md), [source manifest](SOURCE-MANIFEST.json), and [all diagnostic attempts](diagnostics/ATTEMPTS.json).

## Findings

### BT-01 — P2: Gauntlet preprocessing discards contradictory outer identity

**Reachable trigger.** A declared native stream identifies TSLA / 15m / Alpaca, while the input object identifies NVDA / 1h / Kraken alongside its `candles` array. Its individual candle rows have no competing identity fields, and `metadata` is absent or agrees with the declaration. Object-wrapped candles are an accepted data shape.

**Producer and consumer.** `tools/backtest-matrix.py:1342–1343` extracts only `candles` and `metadata`; lines 1349–1351 compare only the latter to the declaration. Lines 1359–1362 retain the original byte hash but not its outer identity. `gauntlet_case_input` forwards the declaration, nested metadata and rows at lines 1386–1387. The worker writes a new object containing only `{metadata, candles}` at line 832. By contrast, `core/BacktestRunner.js:128–139` checks outer identity when that evidence reaches it. The preprocessing boundary removes that evidence before the stricter consumer can inspect it.

**Observed proof.** The actual Python admission function accepted both a matching outer wrapper and the contradictory wrapper, returned identical rows and empty forwarded metadata, and kept a source hash. Moving the contradiction into `metadata` caused `data_failed`. See [complete identity output](diagnostics/01-gauntlet-identity.log) and [fixture](fixtures/gauntlet_identity.py).

**Consequence.** The declaration can relabel an input whose own wrapper contradicts it. A hash proves which bytes were supplied, not that the declared ticker, frame or provider agrees with those bytes. This can invalidate a historical comparison's provenance. The diagnostic did not run the trading worker and does not prove any altered fill or P&L.

**Contrary evidence and boundary.** The core runner rejects row identity aliases, row `source`/provider conflicts, nested metadata conflicts, bad intervals and incomplete candles (`core/BacktestRunner.js:97–154`). Those checks remain effective if the contradictory evidence is in a retained location. A wrapper-only mismatch on unlabelled rows is the specific gap; this is not a claim that every wrong-data file passes.

**Cause-level repair proposal.** Make preprocessing preserve and validate every supplied identity/provenance assertion against the stream declaration before constructing the sliced packet. Reuse one admitted representation instead of independently weakening the accepted object shape. Produce a structured admission failure with the original location and hash; do not invent identity or add an internal throw to compensate for discarded data.

**Acceptance.** Matching wrappers pass; conflicts at wrapper, nested metadata, row aliases and provider/source fields are separately rejected with precise paths. The admitted and sliced identity receipts agree. A bounded end-to-end replay must then prove no rejected source reaches a trading worker. Admission-only proof must stay separate from runner proof.

### BT-02 — P2: Generic CSV import turns invalid or ambiguous returns into dollar trades

**Reachable trigger.** A user drops a CSV with a header matching `pnl`, `profit` or `return`. A `return` cell contains `5%`, or a `profit` cell contains `not-a-number`. The upload route calls the generic handler after format detection.

**Producer and consumer.** `public/command-center.html:551–566` uses a header regex, converts financial values with `Number(...) || 0`, supplies zero fees and a $10,000 starting balance, and creates one trade per row. `buildMetrics` at lines 586–645 treats those rows as account outcomes; `renderMetrics` at lines 648–680 renders money and account-return values. `handleFile` at lines 972–999 is the file intake route.

**Observed proof.** Actual page functions in an isolated Node VM produced one breakeven trade, `+$0.00`, zero fees and a $10,000 balance for each malformed/percent input. A numeric `profit=10.5` control produced `+$10.50`. The same fixture rejected raw OHLCV input. See [complete import output](diagnostics/03-command-center-import.log) and [fixture](fixtures/command_center_import.cjs).

**Consequence.** Invalid data becomes a successful zero-return result, and a unitless or percentage return column can be interpreted as currency. Account-return percentages use invented capital. These outcomes can mislead a customer evaluating a strategy even though the source label says “Imported Strategy.”

**Contrary evidence and boundary.** The native OGZPrime branch has stronger field and completed-position validation, and raw candles are explicitly rejected. The finding concerns the generic branch. The probe executed actual parsing/metrics/formatting functions; it did not exercise a browser, DOM rendering, local storage or a deployed endpoint.

**Cause-level repair proposal.** Require a declared result schema or explicit mapping for monetary versus percentage values, currency, fees and capital. Reject malformed supplied values with row/column evidence. Where capital or quantity is unavailable, preserve that absence and show only supported measures. Do not silently supply zero fees or account capital.

**Acceptance.** Invalid numeric values fail visibly without being saved as successful runs. Percent values remain percent values unless a valid conversion basis is supplied. A valid zero remains distinct from missing data. Monetary P&L, return percent and starting balance reconcile under the chosen schema. Verify those outcomes through the actual upload/render/storage flow after the parser repair.

### BT-03 — P2: TradingView signal import silently runs a separate financial simulation

**Reachable trigger.** A supported TradingView signal CSV supplies market prices and entry/exit signals but no position quantity, account capital, fees or strategy confidence.

**Producer and consumer.** `public/command-center.html:508–548` creates a separate local simulator: price differences become P&L at lines 521, 525 and 533; lines 540–543 supply zero fees and confidence 75; lines 546–548 begin at $10,000 and feed the shared financial metrics view. Stop-loss wins the local `if/else` when both stop and target occur in a bar. A still-open final signal is not turned into a completed trade or an explicit open-position result.

**Observed proof.** A two-row signal fixture with prices 100 → 110, no account or quantity fields, and a reached target produced `+$10.00`, 0.1% account return, confidence 75, zero fees and final balance $10,010. This path never invokes `run-empire-v2.js`. The same [import receipt](diagnostics/03-command-center-import.log) contains the full input and output.

**Consequence.** The page presents results from an assumed one-unit simulator as account-dollar performance without receiving the required account assumptions. Its signal, stop/target ordering and final-position semantics can differ from the bot and the originating TradingView strategy. “TradingView Signals” identifies the input, but does not disclose those financial assumptions.

**Contrary evidence and boundary.** This branch is explicitly separate from “OGZPrime Backtest,” and its arithmetic is consistent with a one-unit, zero-fee assumption. That does not make the unstated assumptions customer-supplied. No claim is made that every TradingView import is numerically wrong for every account. The isolated proof is function-level only.

**Cause-level repair proposal.** Define signal inspection and executed-result import as different contracts. Signal inspection may show signal/price events with unavailable account metrics. If financial replay is intended, obtain explicit quantity, capital, costs, ordering and terminal-position policy and route through the authorized replay owner, retaining its provenance. Do not maintain an undisclosed alternate simulator inside the display layer.

**Acceptance.** Missing financial inputs cannot produce asserted dollar equity, account return or confidence. Unclosed positions remain visible as incomplete, not absent. Ambiguous intrabar ordering is disclosed or resolved by the chosen replay contract. Any replay result links to its input, assumptions, worker and report; browser delivery is verified separately.

### BT-04 — P2: Parallel sweep failures do not determine the CLI exit status

**Reachable trigger.** A correctly launched child runner exits nonzero or produces an incomplete report—for example, because a supplied candle file fails admission—while the parent can still collect worker results and write its sweep report.

**Producer and consumer.** `tools/parallel-backtest.js:351–459` returns a failed worker result rather than rejecting the whole sweep. Lines 607–609 exclude failed workers from ranking; lines 627–649 retain failures and `erroredConfigs`; line 663 returns the report normally. The CLI at lines 850–851 discards that return value. Its only nonzero exit at lines 854–858 is for an exception. An ordinary collected worker failure therefore does not set a failing process status.

**Consequence.** A shell or scheduler that uses the top-level exit code can mark a partial or entirely failed sweep successful. This is a completion-contract gap, not a claim that failures vanish from the JSON.

**Contrary evidence and proof level.** Failed workers have preserved error fields, exit status and log paths, and are excluded from the winner list. The JS Matrix CLI checks report failures; Python Matrix/gauntlet also computes explicit aggregate status. This finding is source-confirmed, with no additional sweep executed in this research wave.

**Cause-level repair proposal.** Let the CLI consume the completed aggregate and explicitly set a nonzero exit for collected failures or incomplete required workers, while preserving the complete report. Keep exceptions and ordinary execution failures distinguishable.

**Acceptance.** A clean sweep exits zero; a mixed clean/failed sweep and an all-failed sweep exit nonzero; both still publish the planned count, all failures and their logs. A caller can determine completion from the process status and independently reconcile it with the artifact.

### BT-05 — P2: “Max Drawdown” and the “Equity Curve” omit open-position risk

**Reachable trigger.** An open trade loses value and later recovers before its recorded exit. The exit-only account balance can remain flat or profitable throughout its recorded points even though marked account equity had fallen.

**Producer and consumer.** `core/BacktestRecorder.js:216–229` updates its balance and peak/drawdown only when recording an exit's net P&L. It publishes `maxDrawdownPercent` at line 660 and prints “Max Drawdown” at line 723. `public/command-center.html:586–645` similarly reconstructs its curve from trade balances; lines 753 and 791 label drawdown/equity without identifying the exit-only basis. Matrix consumes the recorder summary, so source-identical accounting does not cure the metric's limited sampling.

**Consequence.** The reported figure can materially understate the loss an account experienced while positions were open. It also recognizes the allocated entry fee only with exits in this recorder series. A correct final balance and completed-position P&L do not establish the account's maximum marked drawdown.

**Contrary evidence and proof level.** The computed figure is a legitimate drawdown of the realized exit-balance series. `core/StateManager.js:762–873` already owns marked equity from initial capital, realized P&L and current positions/prices, and the runner updates symbol prices at closed-bar availability (`core/BacktestRunner.js:488`). No actual historical loss magnitude was measured here. This is a source-confirmed measurement/label issue, not an accusation that final P&L is fabricated.

**Cause-level repair proposal.** Label the existing measure as realized exit-balance drawdown. For account-risk claims, record a time-indexed series from the trusted equity owner at a declared replay event boundary, including fees and open exposure, and publish marked drawdown with its sampling resolution. Do not infer the missing path from completed trades or call bar-close samples tick-level risk.

**Acceptance.** A bounded fixture with an open loss followed by recovery shows the difference between realized and marked drawdown. Long, short, partial-close and fee cases reconcile to the same final account without double counting. Reports and browser labels carry the measurement basis and sampling interval. No intrabar maximum is asserted without supporting data.

### BT-06 — P2: Strategy Lab's sample gate pools repeated historical opportunities across trials

**Reachable trigger.** Several different workers replay the same historical window for the same strategy, with identical or closely related policies. Each contributes only a small number of completed positions, but their pooled count reaches the dossier's minimum.

**Producer and consumer.** `tools/strategy-lab.js:322–333` groups each worker's completed positions by strategy and appends all of them to `dossier._trades`. Lines 430–433 summarize that pool. `decideVerdict` at lines 367–386 uses its size for `sampleGate.passed` and then permits `KEEP_CANDIDATE` based on the matrix's best/median profitability and profitable-config rate. Worker deduplication at lines 405 and 423–426 is based on linked file identity, not independent market opportunity or policy/window identity.

**Consequence.** Repeating a short historical interval can increase the apparent sample without adding unseen market evidence. For example, ten runs each observing the same ten completed opportunities can contribute 100 simulated outcomes. That is not 100 independent observations for a selected policy. Combined P&L/WR in the dossier also describes a pool of separate experiment accounts, not a single investable account path.

**Contrary evidence and proof level.** Partial exits are correctly grouped into completed positions before counting. Reports must be linked to Matrix, integrity checks must pass, fee evidence is checked, and duplicate linked paths are suppressed. The code explicitly says to validate the best config on unseen data before roster promotion (line 386); it does not auto-activate a strategy. This is a source-confirmed evidence-population gap, with the example explaining the counting consequence rather than reporting a run performed here.

**Cause-level repair proposal.** Keep counts by policy, dataset/window and trial identity, and label pooled simulation outcomes as such. Separate minimum operational evidence from statistical confidence. A candidate's supporting sample should not grow merely because the same opportunities were rerun under more variants. Retain all trials and evaluate dependence/selection effects; do not silently replace the user's numeric gate with another guessed threshold.

**Acceptance.** Replaying the same policy/window under a new worker path does not add independent evidence. Distinct variants remain separate trial populations. The dossier exposes unique windows, policies, repeated opportunities, completed positions and any unresolved dependence. The current advisory verdict and its required unseen-data step remain explicit. Any stronger statistical criterion requires a declared method and suitable period-return data.

## Working controls verified in source

| Control | Evidence | What it establishes / limit |
|---|---|---|
| Isolated helpers | `scripts/test-isolated.py:1–114`; both successful probe receipts | Disposable tracked-source snapshot; separate namespaces; no operator environment/home/state; read-only dependencies. It constrains commands inside the launcher, not a host user deliberately bypassing it. |
| Typed worker configuration | `tools/backtest-worker-env.js:1–240`; `foundation/ConfigLoader.js:802–865,904–1046,1838–1895` | Explicit identity, data, mode, isolated paths, profile and override ownership. Hashes identify resolved configuration. A hash does not calibrate a setting. |
| Strict native input admission | `core/BacktestRunner.js:60–216,352–394` | Finite coherent OHLCV, matching aliases/provenance where supplied, ordered intervals, closed bars, all declared streams admitted before trading. Market-session completeness remains separately unknown; BT-01 precedes this layer. |
| Closed-bar scheduling | `core/BacktestRunner.js:456–551`; `core/TradingLoop.js:1020–1050` | Minimum bar-end availability; all same-close bars ingested before frozen decision inputs; no warm-up decisions; sequential execution and per-symbol terminal close. This does not establish every strategy module is free of future leakage. |
| Fresh account and prohibited pattern reads | `core/StateManager.js:4311–4314,4385–4395`; `core/UnifiedPatternMemory.js:264,409,751–755,1130,1197`; `core/TRAIDecisionModule.js:67–68` | Replay does not load persisted account state or use learned-bank decision reads through these active owners. Harvesting can collect fresh outcomes without granting read access. |
| Long/short fees and partial accounting | `core/OrderExecutor.js:4750–4863,5380–5475`; `core/BacktestRecorder.js:183–229`; `public/js/position-results.js:1–74` | Actual exit quantity and fee facts reach the recorder; entry fee allocated across closed quantity; completed-position grouping rejects invalid/incomplete groups. No broker partial-fill realism is implied. |
| Python economic reconciliation | `tools/backtest-matrix.py:634–683,970–1004` | Recomputes directional quantity P&L, fees, complete position quantities, final balance and account-owner state before accepting a worker. |
| Failed/no-trade result truth | `tools/backtest-matrix.py:47–55,1004,1101–1197,1486–1493`; `tools/matrix-sweep.js:1061,1338` | Failures retained and affect aggregate completion; no-trades is a separate accepted execution state; no automatic profitability verdict. BT-04 identifies a weaker alternate CLI. |
| Frozen historical variants | `tools/backtest-matrix.py:1247–1325,1398–1493` | Every declared variant receives every phase/ticker; no baseline winner shortlisting; exact policy/source identities and case receipts. Smaller windows remain permitted and are flagged by `twoYearWindows`, not transformed into two years. |
| Native result browser path | `public/command-center.html:212–281,434–505`; `public/js/position-results.js` | Robust CSV shape parsing and completed-position validation for native exports; Matrix is shown as a configuration comparison. Import validation is not proof of authenticity or live delivery. |

## Actual verification and remaining limits

Two authorized isolated processes completed successfully: one exercised three Python admission cases, the other five actual browser-function input cases. These are eight synthetic observations, not a trading regression suite. A separate command-entry error used an invalid fixture path and was rejected by launcher argument validation before any snapshot/module ran. Its exit 2 and complete output are preserved, not classified as a product defect or hidden behind the successful attempts. The tool supplies combined output rather than separately tagged stdout/stderr. The first log was transcribed from its returned tool output; the later outputs were saved directly. `ATTEMPTS.json` records these limits, exact commands, elapsed times and cleanup.

The investigation did not inspect private historical archives or replay existing private results. It did not prove a six-year, seven-frame dataset exists; exercise full-history RAM/disk usage; test broker execution, borrow availability or portfolio capacity; run a public-browser upload; authenticate customer job ownership; or establish current deployment of the separate legacy API. It did not audit every strategy, exit subsystem or indicator algorithm. The exact source ranges prevent “whole-topic” from being misread as “every line in the repository.”

The public Command Center's inspected file handles local result/signal CSVs, browser storage and display. It has no replay-job submission path in that file. The separate `backtest/backtest-api.js` is a custom simulator, and no registration was found in the limited package/ecosystem/server/deploy/CI search. That is evidence of an integration gap in the inspected surfaces, not proof that no external service exists. A working customer-upload-to-canonical-replay service remains unverified.

Provider research makes data feasibility a real prerequisite. The current Kraken archive documentation lists 1, 5, 15, 60, 240, 720 and 1440-minute bars, omitting the required native 30-minute frame. Recent REST retention cannot establish years of that missing interval. This does not prove Trey lacks an already captured native 30-minute archive; none was inspected. No download or local aggregation was performed. The specific primary references and the stock feed/session/corporate-action choices are recorded in [the experiment design](EXPERIMENT-DESIGN.md).

No finding has been repaired in this research result. Source reading, function-level diagnostics, full replay, paper-runtime evidence and customer-visible proof remain separate. The parent can use the frozen evidence to authorize repairs and update the shared observability/provisional-value registers; this report itself changes neither policy nor runtime.
