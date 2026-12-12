# A reproducible historical experiment using the current mechanisms

This is a proposed research protocol, not permission to run it. The bot remains stopped; no large history acquisition, replay, configuration change or activation was performed. Dates, tickers, capital, fee assumptions, warm-up and acceptance thresholds require explicit provenance. This document does not invent those choices or call an untested setting profitable.

The existing Python mechanism can run a frozen single policy or every declared entry/exit variant across baseline, earlier/later history and cross-ticker cases. It already records source/policy/config identities, admission and failure evidence. The remaining work is to establish an honest data/experiment contract, validate the relevant boundaries, and measure resource requirements before consuming the full history.

## 1. Freeze the question and every attempted policy

Choose one neutral question per experiment: for example, whether the currently enabled production-policy competition behaves consistently across prespecified historical periods and symbols, or how explicit variants of one strategy-owned entry/exit control change measured outcomes. Do not use the highest historical profit to define the question after seeing results.

Record the approved base profile, actual dirty-source manifest, resolved active strategies, direction, capital, fee profile, model availability, seven observation frames/five entry frames, and exact variants. Store the complete candidate set and every attempt, including rejected plans, failed workers, no-trades, repeated runs and changes made after inspection. Identify whether the analyst has already seen each window/ticker. “Operator-declared holdout” is appropriate when independent proof of noninspection is unavailable.

The current implementations support different comparisons:

| Question | Existing form | What remains held fixed / interpretation |
|---|---|---|
| What does the whole enabled strategy policy do? | `mode: competition` | Existing strategy settings and boosts; actual shared occupancy/capital; all enabled candidates on each decision. Selected fills do not measure every losing strategy's hypothetical profit. |
| How does one native exit choice change a strategy? | `mode: strategy_exits` with named variants | Same strategy entry policy/sizing and declared exit changes, subject to wrapper ownership guards. Every declared variant receives every window/ticker. |
| How do confirmation controls affect behavior? | `mode: strategy_entries` | Explicit confirmation policy; score and size controls may affect downstream economics. Document those coupled effects. |
| How do supported numeric thresholds vary? | Numeric Matrix plan | Confidence and ATR floors plus a verified strategy-owned stop path/unit. Exploratory grid results are not final holdout proof. |

A numeric grid must be reduced to one frozen choice before using the single-policy historical gauntlet. For entry/exit variant mode, the implementation intentionally runs all declared variants across all cases without shortlisting. If the analyst later chooses a winner from those validation results, those inspected results have participated in selection; a new untouched/future evaluation is needed for a new confirmation claim.

## 2. Establish data feasibility before any long job

Prepare an inventory with one native file per selected ticker/frame. Include provider, ticker identity through renames, timeframe and its timestamp/close convention, feed, adjustment mode, session coverage, date range, row count, raw-file hash, acquisition receipt and known gaps. Keep baseline and cross-ticker symbol sets disjoint as the software requires. Use the same declared data convention across comparisons. A file named “two-year” is not coverage evidence.

The current policy requires native `1m,5m,15m,30m,1h,4h,1d`. Do not manufacture a missing native frame by local aggregation or silently substitute another provider. For stocks, require an explicit decision on raw/split/dividend handling, symbol continuity, regular/extended sessions and exchange calendar. The current fetcher uses explicit Alpaca feed/adjustment/as-of choices; those choices should travel into the experiment receipt.

Kraken's documented archive intervals omit native 30-minute candles. The REST endpoint's recent-history limit cannot supply years of that interval. An existing authorized native archive/capture may resolve this, but it was not inspected here. Establish it before representing the crypto seven-frame experiment as runnable. Do not download Kraken's multi-gigabyte archive into the current constrained disk as a speculative next step. [Kraken historical OHLCVT documentation](https://support.kraken.com/ca/articles/360047124832-downloadable-historical-ohlcvt-open-high-low-close-volume-trades-data), [Kraken OHLC endpoint](https://docs.kraken.com/api-reference/market-data/get-ohlc-data).

Required data checks should distinguish: malformed row, contradictory metadata, provider no-trade interval, market closure/halt, missing delivery, corporate action and insufficient period coverage. The current `coverageBasis` explicitly certifies only supplied native rows, not those market facts. Repair BT-01 before making gauntlet provenance claims. Retain raw evidence; do not “repair” missing financial data with plausible defaults.

## 3. Prespecify the windows and case population

Let `T` be the approved baseline start date, using UTC date boundaries and **calendar years**:

| Window | Date interval | Role |
|---|---|---|
| Before | `[T − 2 years, T)` | Earlier external-period robustness check; not forward deployment from the later baseline |
| Baseline | `[T, T + 2 years)` | Declared development/evaluation period; record any prior inspection |
| After | `[T + 2 years, T + 4 years)` | Later external-period check; only unseen if it was actually withheld |

Apply those same three windows to the prespecified cross-tickers. With `B` baseline tickers, `C` cross-tickers and `V` declared variants, the planned case count is `3 × (B + C) × V`. In competition or one-policy mode, `V=1`. Each case starts a fresh account. Present the result matrix by ticker, window and policy; do not sum separate starting capitals/P&L as though they were a chronological portfolio.

The software's before/baseline/after adjacency and `twoYearWindows` flag are necessary checks for this shape. Explicitly require the flag to be true for a claim of three two-year segments. Record exact available-close bounds and discarded boundary rows. The earlier-period check and cross-asset check answer different questions from a causal walk-forward evaluation. A true walk-forward study requires repeated chronological train/freeze/test transitions, recorded selection rules and leakage controls beyond merely running the current three-window command.

Choose warm-up from the actual retained-history/indicator requirements of the selected strategies, then verify it with bounded cases. The current per-frame preceding-row count does not establish a fully warmed stateful strategy. Do not carry prior positions or learned-bank contents into the evaluation. Show when a strategy first becomes ready and separate warm-up bars from scored observations.

## 4. Verify mechanics with bounded evidence, then measure capacity

Before a historical performance claim, authorize a small end-to-end replay with known expected events through the existing isolation launcher. This is a future step; only admission/display-function probes were executed in this wave. It should cover both directions, one-position-per-symbol behavior, a partial exit followed by final closure, per-order minimum fees, explicit terminal liquidation, window boundaries, same-close frame ordering, input rejection, and no-trade versus failed execution. Confirm every required consumer sees the intended setting.

A repeat of that same frozen fixture should compare economic rows and decisions after excluding explicitly documented random IDs and wall-clock metadata. Then use an approved bounded historical slice to measure rows/second, peak RSS, source-snapshot size, per-case logs/decisions/report bytes and cleanup. Use those measurements to estimate the declared total case count and set an explicit worker/disk budget. Do not infer safe concurrency solely from CPU threads.

The gauntlet dry-run reads full source arrays and forms every admission slice. “Dry-run” means no trading worker, not negligible memory. Budget and inventory must precede even that full-input operation. Current disk availability is insufficient evidence of full-run headroom by itself. The older campaign's disk guard does not automatically protect the Python gauntlet.

The inspected CLI interface, for a **later approved historical job**, is:

```text
python3 tools/backtest-matrix.py --gauntlet APPROVED_SPEC.json --dry-run
python3 tools/backtest-matrix.py --gauntlet APPROVED_SPEC.json --output NEW_APPROVED_RESULT_DIRECTORY --workers 1
```

Those capitalized names are placeholders, not files prepared by this research. The Python controller dispatches each trading cell through `scripts/test-isolated.py`; never invoke its hidden `--cell` path as a host import/probe. Ordinary helper tests and new diagnostics still require the explicit launcher. No command above was executed. Raising `--workers` requires a measured budget, and an output directory must be new.

The gauntlet spec's exact top-level keys are `schemaVersion`, `experiment`, `windows`, `baselineSymbols`, `crossTickers`, `warmupBars`, and `streams` (`tools/backtest-matrix.py:1247–1298`). Each stream explicitly names `candleFile`, `symbol`, `timeframe`, `provider`, with optional `feed`, `adjustment`, `sessionProfile`. The plan's broker/asset pairing must be Alpaca/stocks or Kraken/crypto. The run must resolve one exact source/plan/policy identity before workers start and retain every failure instead of replacing it with a shorter window.

## 5. Separate the economics scenarios

Preserve an explicit `zero` profile baseline if the requested question is fee-free strategy mechanics; label its monetary fees as zero and its configured slippage separately. Run any cost comparison as another explicitly named, frozen experiment with identical source, input, dates and strategy choices. Existing named profiles are `ttp_real` for stocks and `crypto_placeholder` for crypto, subject to their documented limits in `INVENTORY.md`. Do not relabel the placeholder as Kraken's verified fee schedule.

Current fixed slippage/full simulated fills do not model queue priority, liquidity impact or partial broker fills. Short borrow availability/costs, funding, dividends, spread and venue-specific fees may require additional verified mechanisms before realistic net-return claims. No guessed spread or stress multiplier is authorized here. A later calibrated stress scenario must state its evidence and owner, and show both gross and net effects.

## 6. Report the right measurements and uncertainty

For each policy × ticker × window, retain planned/attempted/accepted rows, entry evaluations, actual fills, completed positions and partial exit events, failure count, source/config/fee identity, initial/final capital, gross P&L, fees, net P&L, exposure and terminal closes. Show no-trade and failed cases without silently excluding them from the experimental population. Distinguish selected-strategy outcomes in competition from standalone strategy performance.

The current realized exit-balance drawdown is useful only under that label. Add a trusted, declared-resolution marked-equity series before claiming account maximum drawdown (BT-05). A bar-close series can miss intrabar excursions; disclose that resolution. Per-trade dollar P&L is not a regularly sampled investment-return series, so multiplying its mean/standard-deviation ratio by `sqrt(252)` does not create an annual Sharpe estimate.

Keep sample counts by actual policy/window and document overlap across variants. Strategy Lab's pooled minimum is an operational advisory gate, not independent statistical evidence (BT-06). For inference, prespecify an appropriate dependence-aware uncertainty method and a benchmark/return period. Do not invent a confidence threshold or use a single ratio to certify future performance.

Selection diagnostics such as PBO/CSCV or Deflated Sharpe require inputs not established by current aggregate P&L reports: a common-time return panel across all tried policies, documented trial dependence/count, observation length and distribution characteristics. Record them as a missing analysis capability, not computed statistics. CSCV is a selection diagnostic and does not replace a causal chronological holdout. Every failed or abandoned policy search belongs in the trial record.

## Primary sources and their concrete implications

The following sources were inspected directly on 2026-12-12. They support methodological/provider constraints, not claims about private OGZPrime data or profitability. Only the stated sections were used; no full-paper reading claim is made for these selected sections. No archive files were downloaded.

| Primary source | Inspected material / relevant claim | Application to this experiment |
|---|---|---|
| Bailey, Borwein, López de Prado and Zhu, *The Probability of Backtest Overfitting* | Abstract and CSCV method discussion, including the synchronous observation-by-strategy performance matrix | Choosing among many backtests creates a selection problem. Their CSCV construction needs comparable observations for all candidates; a collection of final P&L totals is insufficient. Proposed inference: add the missing common-time panel and retain every candidate before attempting this diagnostic. [Original author-hosted paper](https://www.davidhbailey.com/dhbpapers/backtest-prob.pdf). |
| Bailey and López de Prado, *The Deflated Sharpe Ratio* | Abstract, multiple-testing/non-normality discussion and independent-trial estimation appendix | DSR adjusts a selected Sharpe for sample/trial and distribution effects. Correlated parameter combinations are not automatically independent trials. Proposed inference: a raw grid count and an exit-only P&L list cannot support a claimed DSR. [Original author-hosted paper](https://www.davidhbailey.com/dhbpapers/deflated-sharpe.pdf). |
| William F. Sharpe, *The Sharpe Ratio* | Ex-post definition and “Time Dependence” sections | The measure is based on period differential returns. Simple time scaling assumes conditions such as zero serial correlation; compounding/dependence complicate it. Use a declared period and benchmark with proper return data, rather than annualizing dollar P&L per trade. [Author's Stanford publication](https://web.stanford.edu/~wfsharpe/art/sr/SR.htm). |
| Alpaca, historical stock bars API | Timeframe, pagination, feed, adjustment and `asof` parameters | Native minute/hour/day frames are supported; page limits are not complete-period proof. Feed, corporate-action adjustment and rename mapping are explicit data choices. Retain each choice in the input receipt and verify pagination. [Official endpoint reference](https://docs.alpaca.markets/us/reference/stockbarsingle-1). |
| Alpaca, Market Data FAQ | Feed comparison, symbol renaming and bar aggregation sections | IEX and SIP have different market coverage. Historical `asof` mapping links renamed symbols; `asof=-` disables it. Bar timestamps identify the left interval edge; daily bars use New York day aggregation. Proposed inference: UTC/fixed-duration replay admission needs explicit provider/session compatibility, not assumptions from filenames. No actual DST failure was demonstrated here. [Official FAQ](https://docs.alpaca.markets/us/docs/market-data-faq). |
| Kraken, REST OHLC endpoint | Retention and current-candle contract | Current endpoint documentation says up to 720 committed candles plus the current uncommitted candle, which is always included. Older intervals cannot be retrieved merely by changing `since`. The acquisition path must exclude incomplete data and cannot use this endpoint as a multi-year history source. [Official endpoint reference](https://docs.kraken.com/api-reference/market-data/get-ohlc-data). |
| Kraken, downloadable OHLCVT history | Interval list, availability and missing-interval description | The published list has no 30-minute interval; the archive's missing rows denote no trades under its own dataset contract. This is a feasibility gap for the required native lattice, not proof that every absent row elsewhere is harmless. The listed complete archive ended 2026-09-30 when inspected. [Official historical-data page](https://support.kraken.com/ca/articles/360047124832-downloadable-historical-ohlcvt-open-high-low-close-volume-trades-data). |
| Alpaca, Paper Trading | Simulation limitations | Alpaca lists market impact, latency slippage, queue position and other omissions from its paper environment. OGZPrime's local backtest fill branch is a separate simulation and cannot claim greater realism merely because it shares trading code. Runtime rehearsal needs its own evidence after historical validation. [Official paper-trading documentation](https://docs.alpaca.markets/us/docs/paper-trading). |

## Missing capabilities and completion criteria

| Requirement | Existing support | What is still needed before the corresponding claim |
|---|---|---|
| Trustworthy input identity | Core strict admission, raw hashes, native declarations | Preserve outer identity through preprocessing; BT-01 acceptance. |
| Full prescribed history | Native acquisition and per-frame coverage inventory | Authorized actual files, provider/session/corporate completeness, native 30m feasibility where applicable, true two-year-window flag. |
| Full-run capacity | Worker isolation; older campaign disk guard | Measured Python memory/log/output budget and a reviewed stop/resume strategy for the specific job; no multi-year capacity claim yet. |
| Stable policy comparison | Frozen settings/source and cell IDs | Repeated economic equivalence and explicit model/state/clock limits; no claim every internal strategy is deterministic. |
| Realistic risk and return statistics | Reconciled realized trades/account | Trusted time-indexed marked equity, declared return frequency/benchmark, dependency and selection analysis. |
| Independent candidate evidence | Case identities, failures, no-trade results and holdout declaration | Complete trial record, per-policy/window populations, repaired sample semantics and prespecified unseen evaluation. |
| Customer replay delivery | Local result import and display | Verified canonical job ownership/submission/status/report service, explicit assumptions, rejection behavior and real browser flow. Generic imports are not substitute job execution. |
| Runtime suitability | Shared trading modules | Separately authorized paper rehearsal with actual data/loop/account/dashboard evidence; no PM2 or production activation follows automatically. |

An experiment is mechanically complete only when every declared case has a valid receipt or an explicit failure, all accounting/source/config checks reconcile, and the planned population is preserved. It is analytically interpretable only under its declared data, execution and statistical assumptions. Neither status by itself establishes future returns or permission to activate the bot.
