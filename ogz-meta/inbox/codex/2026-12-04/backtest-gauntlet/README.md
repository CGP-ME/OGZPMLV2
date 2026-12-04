# Frozen-strategy gauntlet delivery evidence

Date: 2026-12-04. Branch: `codex/archive-legacy-env`. Base: `16c0e100178115f0560213b8d7d92da00d76a1ea`. Reviewed and executed code candidate: `d543d2b2c5fb589b24b611ea074b63de3c2c1117`. Later documentation/evidence staging does not alter its four code files. This packet records the requested gauntlet mechanism; it does not close the whole trading walk.

The existing Python matrix planner now accepts a frozen strategy experiment, explicit earlier/baseline/later windows, baseline and cross tickers, and every configured native timeframe. Each case executes the existing production runner in the mandatory isolated environment. The runner owns the evaluation boundary: earlier candles populate history without trading cycles, native closes in `[start,end)` drive decisions, and terminal exits still use the production executor. No second trading engine, wrapper, aggregation, live config change, new runtime service, fallback or throw was added.

The recorder's special empty-summary return was removed so its existing summary producer reports zero economics for a legitimate empty run. The runner also exposes actual StateManager initial balance, realized P&L and remaining-position count. The planner checks prices/quantities, entry-fee allocation, exit fees, position closure, summary arithmetic and that execution account before accepting a case. This supports simulated-account reconciliation, not real-broker proof.

## Actual execution

[VERIFICATION.json](VERIFICATION.json) contains compact observations, report hashes, raw local evidence hashes and exact candidate/working comparisons. [source-manifest.json](source-manifest.json) pins all 854 eligible source files for each build.

- The final operator CLI completed six actual native MARA/RIOT cases with all seven observation frames: **5,007 processed candles, 142 completed positions**, zero reported processing errors. Every case reconciled recorded fill economics with execution-state realized P&L and ended flat. Short January 2025 windows deliberately report `twoYearWindows: false`; 14 warm-up rows per case are a mechanics fixture, not a strategy-readiness recommendation.
- The exact staged candidate was separately restored and hash-verified **inside isolation**, removing the 20 inherited source differences from that disposable snapshot only. Its six native cases produced the same economic summaries and execution-account reconciliations as the working build. Host inherited files were preserved.
- Actual runner boundary probes observed one pre-start warm-up candle and two in-window evaluation candles. The valid no-trade run completed explicitly as `no_trades`. All-warm-up input and a candle closing exactly at the excluded end were refused before processing or trading.
- The existing single-stream path processed 1,000 native candles and completed 124 positions with zero commissions. An explicitly selected fee-on fixture completed 124 positions with $186 recorded fees; net P&L and StateManager realized P&L agree. These are offline fee-assumption checks, not changes to the operator's stock commissions.
- Changing a retained fill's net P&L or the execution account's realized P&L by $1 caused a reconciliation mismatch. Missing native frames, reused tickers, multiple parameter choices, overlapping windows and fractional-millisecond timestamps were rejected. A valid six-year declaration paired with the short fixture was refused for missing coverage.
- An intentional case-directory permission failure exercised the actual publication path before any trading worker launched. The aggregate retained the failure cause and set its nonexistent receipt pointer to null.

All trading-module execution used `scripts/test-isolated.py`. No Jest, paid model call, PM2 operation, real credentials, real state, real orders or deployed learned bank was used. Complete output is retained locally; nothing was accepted because only a test counter or reviewer verdict was green. Initial failing attempts are retained in `private/`: an input-shape mistake in fixture preparation, a short period without an available daily close, and the reproduced zero-trade summary rejection. They are not completed acceptance runs.

## Independent review and corrections

Both reviewers completed the required alignment before assignment. Initial requests named one behavior and asked for independent source evidence; they did not contain the author's expected result or test outputs. Reviews are under Trey's existing clean-Astra exception for unavailable Mercury.

- [WINDOW-REVIEW.md](WINDOW-REVIEW.md) identified all-warm-up acceptance; [WINDOW-REVIEW-2.md](WINDOW-REVIEW-2.md) checked its source repair and the actual execution-time consumers. Fresh strategy state with indicator prehistory is explicit; continuous pre-start setup observation is not claimed.
- [ACCOUNTING-REVIEW.md](ACCOUNTING-REVIEW.md) identified the zero-trade summary inconsistency and the limitation of comparing a balance derived from the same rows. [ACCOUNTING-REVIEW-2.md](ACCOUNTING-REVIEW-2.md) checked the unified summary producer, proportional allocation and direct StateManager receipt. No unresolved material discrepancy was established in that bounded behavior.
- [GAUNTLET-REVIEW.md](GAUNTLET-REVIEW.md) traced frozen policy, native inputs and receipt acceptance against the exact candidate. Its publication finding was corrected at the writer; the reviewer checked that resolution. Source review and actual replay evidence remain separate.

## Operator use and remaining acceptance

The full commands, flags, plan schema, warm-up semantics, fee assumptions and result interpretation are in [backtester/README.md](../../../../../backtester/README.md), with [gauntlet-example.json](../../../../../backtester/gauntlet-example.json). Relative data paths resolve from the repository root. The example's file paths must be replaced with real retained native history; no downloads or alternate-provider substitutions occur implicitly.

[DATA-COVERAGE.md](DATA-COVERAGE.md) independently inventories 174 retained payload files. No complete two-year or six-year seven-frame bundle was found. The strongest common retained set is five stocks over 2025: 35 streams and 635,348 rows, with original/fixture/acquisition-receipt hashes matched. The full requested two-year/before/after/cross-ticker evaluation therefore remains unperformed pending sufficient native history and operator-selected genuinely withheld windows/tickers. The current JSON loaders retain files in memory; large-run resource capacity is not established by this bounded run.

Coverage means the supplied rows were processed, not independent market-calendar completeness. Holdouts are operator-declared. Each ticker/window starts a fresh account and learned/strategy state. No profitability verdict or automatic parameter selection is assigned. Offline TrAI cannot call external model services. This delivery requires no bot restart; it adds offline commands and reporting, and does not activate a change in the running paper bot.

## Local verification inputs

`fixtures/verify.py` and `fixtures/admission.py` contain the bounded probes. They require the explicitly supplied local `boundary-input.json`, `native-input.json` and, for candidate verification, `candidate-source.json` fixture payloads. Those source copies and raw historical payloads remain local, together with full logs/reports under `private/`; their hashes and candidate identities are recorded above. They are not loose raw evidence to stage. The normal operator command needs only its plan and declared history files and uses the existing isolation launcher itself.
