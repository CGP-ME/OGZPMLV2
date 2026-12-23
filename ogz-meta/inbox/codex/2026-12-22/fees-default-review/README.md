**Independent review: CLEAN for the configuration-only candidate, with a separate reproduced pre-existing consumer finding.**

Date: 2026-12-22. Reviewer: Astra subagent `/root/astra_stop3_source_repair`. Question: How does the configured default fee model reach order/accounting consumers, and how can this fail or cost money in production? User policy supplied with the assignment: stocks have no modeled commission by default; fee models are selected explicitly through backtester flags; do not introduce hardcoded broker fees or calibrate rates.

Reviewed candidate tree `76a2c5dead16d862c804c5409741349a35c91b9f` against base commit `c652b6e95458336dffddf9153fc762eeb2b70efa`. The candidate changes only five values in `config/settings.json:3912-3920`: model becomes `percent`; perShare, minOrderFee, totalRoundTrip and safetyBuffer become zero. Maker/taker remain zero and slippage remains `0.0005`. No new default rate was introduced. The full diff is [candidate.patch](candidate.patch).

The reviewer read only the parent's source-pin metadata, not its conclusions, probes or results. Investigation and executable fixtures were independently produced. Governing alignment had already been completed and accepted before this assignment. No paid-model dispatch was used.

**Source identity and evidence class.** The helper copies the working tree, which includes inherited dirty production sources and the separate MarketRegime repair. Each fixture therefore restores candidate bytes only inside the disposable helper workspace, and checks all 856 eligible source files against the pinned tree before importing business code. Base runs replace only `config/settings.json` with its base bytes because the candidate has no other diff. The primary probe records hashes of all 37 loaded repository modules. Neither dirty ConfigLoader/OrderExecutor/StateManager changes nor the MarketRegime repair enter this review's executable source. [Source pin](fixtures/source-pin.json), [start identity](review-start-identity.json), [results](consumer-results.json).

- Candidate settings blob: `5e8663ef186989b600e23045e4e6285ef646a7b2`.
- Candidate settings SHA-256: `303cc4cbdef0fe98a6e1269433181a3f93db2afe020d6144ed9518cc60ec959e`.
- Base settings SHA-256: `c9fd2126c7dedb499341e3ede0519b077c5d3c454c942d0ca1a3ba24657a648e`.
- Primary fixture SHA-256: `e85ec6aeae036c249b63f4af8e5abb7df7f8080a86fcf3f4b4455e3e479ad446`.
- Legacy contrast fixture SHA-256: `9a043e6763c63955d6efae539ac421c95906ba15cf16b809263b42d6788cbf66`.
- Pin bundle SHA-256: `ba44064dafe8c17a0f9e357d5642e72d6e68eb80d4d69d2fd6331364b1490a02`.

This is source inspection and isolated execution evidence. It is not a running-bot, broker, PM2, full backtest replay or customer-visible proof. No production source was edited by this review.

**Configured fee delivery.** All code line references in this report describe the pinned candidate. Dirty checkout lines can differ.

1. Ordinary ConfigLoader loading resolves the root fees object, and `FeeModel.fromTradingConfig()` reads the model and fee fields (`core/FeeModel.js:49-57`). Percentage orders charge notional times the configured side rate; per-share orders charge the greater of quantity times perShare or minOrderFee (`core/FeeModel.js:113-151`). The primary probe executed the ordinary `paper` launch profile, which resolved Alpaca/stocks and the candidate zero model with `config:settings.json:fees` provenance.
2. The actual single-backtest argument parser leaves feeProfileName null when omitted and accepts `--fee-profile` (`tools/single-backtest.js:16-65`). The worker descriptor resolves that through the existing `feeProfiles.defaultProfile = zero` (`tools/backtest-worker-env.js:82-130`; `foundation/ConfigLoader.js:4653-4662`). ConfigLoader applies the named fee profile after the tuning profile, then explicit descriptor overrides (`foundation/ConfigLoader.js:998-1018`). The probe executed parseArgs, buildBacktestWorkerEnv, summarizeWorkerEnv and ConfigLoader.load against synthetic files with stock/crypto identity. This validates transport and consumer configuration without launching a full strategy backtest.
3. `OrderExecutor._calculateOrderFee` and `_calculateRoundTripFees` delegate to that model (`core/OrderExecutor.js:2462-2480`). StateManager calculates and debits the entry fee and stores it on the position (`core/StateManager.js:1396-1425,1593-1605`). For ordinary exits, OrderExecutor computes the fee using actual filled quantity times fill price, supplies the same fee to the recorder and execution-fill DTO, and StateManager.applyFill subtracts it from directional PnL (`core/OrderExecutor.js:4983-5012,5077-5088,5596-5625,5683`; `core/StateManager.js:3780-3801`). The probe executed the fee methods, real reservation/acceptance methods, `_buildExecutionFill`, `applyFill`, account equity and closed-position consumers. It did not invoke the entire `_completeTradeExecution` method.
4. BacktestRecorder allocates the stored entry-order fee by closed quantity and adds the supplied exit fee, preserving one entry fee across partial exits (`core/BacktestRecorder.js:204-218,568-579,643-647`). The fixture supplies the same economic fields shown in the OrderExecutor call sites, using actual StateManager trades and calculated exit fees. RecordTrade and getSummary ran; no fabricated fee callbacks or mocked StateManager/recorder methods were used.
5. PnLCalculator uses actual entry/exit notionals (`core/PnLCalculator.js:97-118`). FeeModel's per-trade threshold, BreakEvenManager.getFeeBufferPercent and MaxHoldChecker.check also ran. A zero fee threshold can correctly change max-hold winner/loser labeling relative to the old default. This does not establish all managed stop/trailing behavior: managed break-even also reads its separate frozen policy buffer (`core/ExitContractManager.js:955-966`).

**Primary execution results.** Fourteen final scenario processes passed their assertions: two source versions times ordinary defaults, stock backtest omitted flag, stock explicit zero, stock explicit ttp_real, crypto omitted flag, crypto explicit crypto_placeholder, and invalid input checks. These contain 72 completed synthetic positions, 96 applied exit fills, and 10 rejected invalid inputs. Each valid configuration covers long/short, profit/loss, one-unit and 500-unit orders, and a ten-unit entry closed in two orders of four and six units. Account realized PnL, account equity, closed-position net, recorder balance and fees reconcile. [Machine comparison](comparison.json).

| Case | Base | Candidate |
| --- | --- | --- |
| Ordinary paper default, one-unit round trip | $1.50 modeled fees | $0 |
| Ordinary paper default, 500-unit round trip | $5.00 modeled fees | $0 |
| Ordinary paper default, ten-unit entry with two exit orders | $2.25 modeled fees | $0 |
| Backtest with omitted fee flag or explicit zero | Zero fees | Identical zero fees |
| Explicit stock ttp_real profile | Existing per-share/minimum behavior | Identical behavior |
| Explicit crypto_placeholder profile | Existing percentage behavior | Identical behavior |

For a long entered at $100 and exited at $110 with one unit, ordinary-default net PnL changes from $8.50 to $10.00. The explicit stock profile still produces $8.50 and the existing crypto placeholder produces $8.95. These are mechanism checks, not endorsements or calibration of either profile's rate.

Missing/empty fee-profile flags, an unknown profile, stock-only profile on crypto, and crypto-only profile on stocks were rejected on both trees. Explicit-profile and no-flag backtest fee settings and economic rows are identical between base and candidate. The no-flag backtest behavior already existed before this change; the new behavior is the ordinary root default. Slippage remains configured at `0.0005`. The full market-execution slippage branch was inspected, not executed here (`core/OrderExecutor.js:4070-4097`); zero modeled commission does not mean no price slippage.

The first setup attempt failed because the review fixture spread the entry trade's BUY action into the close recorder input. The fixture was corrected to pass the close action and position effect, as the production caller does. This was not a candidate failure. Its exact original fixture, log and command receipt are retained as `fixtures/fee-consumers-attempt01.cjs` and `candidate-global-attempt01.*`; all final successful runs use the primary fixture hash above.

**Separate finding, unchanged by this candidate: legacy short percentage-fee notional is wrong.** The direct StateManager.closePosition and reducePosition paths derive exit fee notional as `closeSize + pnl` for both directions (`core/StateManager.js:1826-1830,2064-2069`). With a short, directional profit increases as the buyback notional decreases. This expression therefore reverses the price change for the fee calculation. The normal OrderExecutor/applyFill path above uses actual filled quantity times price and passed its contrasts.

The [independent legacy contrast](fixtures/legacy-close-contrast.cjs) executed both methods using real opened positions and the existing explicit crypto_placeholder profile. Sixteen cases ran over the two trees. Results are identical in [legacy-comparison.json](legacy-comparison.json), including these three reproduced short mismatches on each tree:

| Trigger, 10-unit entry at $100, existing 0.5% per-side profile | Correct account realized PnL after entry and exit fees | Observed legacy account realized PnL |
| --- | --- | --- |
| Full short cover at $90 | $90.50 | $89.50 |
| Full short cover at $110 | -$110.50 | -$109.50 |
| Four-unit partial short cover at $90, after full entry fee | $33.20 | $32.80 |

Zero-fee and long contrasts matched. The full-close source caller exists at `core/PositionTracker.js:424-429`; this review did not establish that a current runner invokes PositionTracker.closePosition, nor execute that wrapper. A scoped production search found no current call into reducePosition outside its declaration/comments. Thus direct legacy-method behavior is reproduced; current runner reachability of those legacy paths remains unverified. The wrong notional can understate losses or overstate costs when these methods are invoked with nonzero percentage fees. This finding predates the candidate and is not a reason to attribute a regression to the default correction. No repair was made.

**Production limits and remaining risks.** Saved broker and simulated-limit orders capture the configured FeeModel at submission (`core/OrderExecutor.js:91-98,284-291`). Reconciliation charges the incremental configured cumulative fee and stores brokerFee separately (`core/OrderExecutor.js:409-426`). Alpaca order evidence supplies no broker fee (`brokers/AlpacaAdapter.js:625-626`); Kraken evidence does expose an order fee (`kraken_adapter_simple.js:525-526`). Source inspection therefore does not support a claim that setting modeled fees to zero reconciles actual broker charges. If an actual venue charge differs from the configured estimate, modeled PnL can overstate or understate realized economics. This is existing configured-estimate semantics, not a newly reproduced broker incident or a request to invent rates. No broker was queried and `_reconcileBrokerExecution` was not executed. Already saved orders may retain an earlier fee snapshot; no pending-order migration or restart was tested or performed.

Exact primary command form, run for each candidate/base and named scenario above:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-22/fees-default-review/fixtures/source-pin.json \
  --fixture ogz-meta/inbox/codex/2026-12-22/fees-default-review/fixtures/fee-consumers.cjs \
  -- node ogz-meta/inbox/codex/2026-12-22/fees-default-review/fixtures/fee-consumers.cjs candidate global
```

Exact additional contrast command form, run once for each candidate/base:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-22/fees-default-review/fixtures/source-pin.json \
  --fixture ogz-meta/inbox/codex/2026-12-22/fees-default-review/fixtures/legacy-close-contrast.cjs \
  -- node ogz-meta/inbox/codex/2026-12-22/fees-default-review/fixtures/legacy-close-contrast.cjs candidate
```

Each `*.command.json` contains the exact argv, fixture/pin hashes, elapsed time and exit code; each matching log preserves full output. A zero exit code on the legacy contrast means its reproduction assertions completed, not that the identified defect is acceptable.

**Preservation and delivery boundary.** This review wrote only its assigned inbox directory. No production/shared-doc edits, git staging/commit/push, branch changes, worktrees, runtime/environment changes, paid calls or broker activity were performed. All ten inherited or prior-task production/test/harness dirty paths remained byte-identical to review start. CHANGELOG.md and the observability catalog changed concurrently during the parent integration lane; their before/after hashes are retained in [preservation.json](preservation.json), and neither was overwritten by this agent. Parent owns final integration, review disposition, shared documentation and delivery. Runtime activation remains unverified.

**Delivery packaging:** Complete logs, command receipts and machine results are retained in `execution-evidence.zip`, with a per-member SHA-256 manifest. Extract it in this packet directory to open the linked raw reports. The generated source overlay is deliberately not stored as another repository copy. Run `python3 fixtures/prepare-source.py` from this packet before reproducing the original commands; on a fresh clone pass the delivered fee commit as its argument. This recreates and checks the original bundle hash exactly from Git. The reviewed fixture code and findings are unchanged.
