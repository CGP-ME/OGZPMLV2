# Backtester current-build closeout — December 3, 2026

The delivered production runner completed a fresh five-stock, seven-native-timeframe replay on commit `d72f1d19f7c0170bdff33f6659913dd7962bfb9c`, tree `605acf18cdc33a95ee2e4b05f8c6bc5b4cfee4df`. The result is 4,831 accepted candles, 42 completed positions, zero same-symbol overlaps, no pending position outcomes, and no processing, execution or window-end failures. This is a bounded working stock replay/result workflow; it does not close the remaining strategy, risk or TRAI walk stops.

## Actual execution and accounting

- The child executed `node run-empire-v2.js` through the mandatory isolation launcher, using the actual production strategy, execution, exit, state and recording code. There were no substituted signals, fills, balances or method stubs. Historical input and simulated fills are the declared replay substitutions.
- All 853 source hashes were checked against the named delivered build. Twenty inherited changed files were restored to those Git bytes **inside the disposable sandbox only**. The shared source tree, live positions and journals were preserved.
- The retained 35 native streams cover TSLA, NVDA, COIN, MARA and RIOT at 1m, 5m, 15m, 30m, 1h, 4h and 1d. The finite January 2–3, 2025 window was declared before execution; no market data was reacquired and no local candle aggregation was introduced.
- `backtest-all`, no tuning profile, explicit `zero` stock fee profile, and no requested tuning overrides were recorded. Slippage remains a separate existing setting. No account fee rate, sizing rule, confidence formula or entry ordering was invented.
- The complete run took 72.84 seconds. It produced 25 long and 17 short positions. Every row's quantity, direction, gross return, fee, net return, balance transition and persisted complete decision outcome reconciles. The account moves from $10,000 to $10,034.2761575, with $0 commissions.
- The final NVDA position closes through `BACKTEST_END_CLOSE`. The `windowEndPositions` array contains that successful close, marked `closed_at_window_end` and `includedInTrades`; it is not an unclosed position and must not be added to the trade count twice.
- All 25 compared economic fields across the 42 rows match the earlier accepted occupancy-build result. This is a cross-build comparison. The separate [three-case Matrix receipt](../../2026-12-02/backtester-delivered-workflow/README.md) supplies the same-build baseline repeat and explicit commission comparison: 86 positions per case, 258 reconciled outcomes and $129 in the commission case. Its different source and tuning profile remain named.

Primary evidence: [reconciliation](receipts/reconciliation.json), [complete report](receipts/native-report.json.gz), [actual CSV](receipts/trades.csv), [capture custody](receipts/capture.json), [source manifest](fixtures/source-manifest.json) and [native input manifest](fixtures/history-manifest.json). The independent arithmetic/artifact review is [REVIEW.md](REVIEW.md).

## Exact working checkout used for activation

A second, finite native run checked the actual shared working checkout at carrier HEAD `0149f2e8434b4588be84e83915eb211025b7153e`, including its inherited changes. Its 853 source hashes were verified with `sourceKind: exact_working_tree`, `sourceTree: null` and **no files restored**. The carrier Git commit alone does not identify this build. This run used the same 35 historical streams, zero commissions and the actual production runner, and completed in 79.023 seconds.

The working build accepted all 4,831 candles and produced 38 completed positions: 24 long and 14 short. There were zero same-symbol overlaps, pending positions, terminal positions, processing failures, execution failures or window-end failures. All 38 complete ledger outcomes and each gross/fee/net/balance calculation reconcile: $10,000 becomes $10,039.124160000001. All 25 compared economic fields match all 38 rows of the prior December 2 working-build replay. The different 42-position committed-build result above is preserved as a separate source/configuration experiment, not treated as interchangeable.

Evidence: [working source manifest](working-build/fixtures/source-manifest.json), [working reconciliation](working-build/receipts/reconciliation.json), [working report](working-build/receipts/native-report.json.gz), [working CSV](working-build/receipts/trades.csv), [capture custody](working-build/receipts/capture.json) and [independent source-boundary review](activation/REVIEW-ACTIVATION.md). The review traces the inherited executor to the prior tested working build; its only subsequent executor delta is the approved NoWick correction. It does not certify arbitrary concurrent pending orders or establish the exact bytes loaded by the older PM2 process.

## Visible product result

Real Chrome loaded the unchanged existing `public/command-center.html` through isolated HTTP, imported the delivered-source 42-position replay's actual CSV, saved it, reloaded the page and reopened the saved result. It displays 42 completed positions, 42 exit events, zero pending positions, 33.3% wins, $0 fees and +$34.28. No JavaScript exception occurred. An invalid monetary cell was rejected while the accepted data and saved result stayed intact.

See the [browser receipt](receipts/browser.json) and [reopened result screenshot](receipts/browser-native.png). The parent visually inspected that screenshot. This is installed-browser evidence for the local product, not a public-hostname or live-market claim.

## Delivered corrections and current boundaries

- The one-trade-per-asset executor correction (`88721f17`) and full-position outcome correction (`29bbcf5e`) are delivered and independently checked; do not reopen them using the superseded research snapshot.
- NoWick's unsupported fanout/two-half-size producer is removed by `4d8b4698`. Its focused actual-production-method proof covers grouped formations in both directions. This historical sample also produces two ordinary NoWick trades. It does not independently certify every original mechanical candle condition; the original indicator/video is still missing.
- Unsupported/missing/empty CLI arguments are rejected by `65334892`. The [separate strategy-name correction](../backtester-command-contract/README.md), delivered as `0149f2e8`, proves admission and actual registration against its own pinned CLI source. The delivered-source run predates that later CLI-only delta; the separately identified working-source run includes it.
- Cutoff broker-position reads now cancel stalled requests in `d72f1d19`; its focused HTTP/reconciliation receipts are under [trade-path failure ownership](../tradepath-failure-ownership/fixtures/README.md). A replay without a network connection cannot prove broker-outage handling or every other awaited operation.
- Offline isolation produced 4,380 Inception DNS-error lines, and 210 `feature_input_unavailable` lines remain visible. There were 441 `asset_already_open` refusal lines. These are retained observations, not suppressed errors or evidence that online TRAI and every strategy's feature readiness are accepted. Current MTF opt-ins, confidence/sizing policy and original NoWick rules remain their own walk work.
- The first reconciliation helper incorrectly required the terminal-close object to equal its trade row including metadata. The terminal record legitimately adds four status/source fields. The helper was corrected to compare every trade field and explicitly verify its closed/included status. No replay or bot correction was needed.

## Commands and evidence custody

The existing [delivered Matrix workflow](../../2026-12-02/backtester-delivered-workflow/README.md) has the exact repeatable preparation/capture/reconciliation commands and the fee flag. Its pinned source is intentionally preserved. Current CLI forms and producer/consumer receipts are in the [command contract](../backtester-command-contract/README.md). Use the mandatory isolation launcher for helper verification; do not import trading modules with raw Node on the host.

This current-build capture was invoked once with:

```sh
python3 ogz-meta/inbox/codex/2026-12-03/backtester-final-closeout/fixtures/capture-native.py
python3 ogz-meta/inbox/codex/2026-12-03/backtester-final-closeout/fixtures/reconcile.py
```

`capture-native.py` refuses to overwrite `attempt-01`. It verifies the recorded working-source hashes, the original 35 retained historical files and the pinned source replacement payload before launching isolation. For reproduction, retain a fresh output directory and preserve the named source/input identities; a different source or dataset is a new experiment. The private payload is reconstructible with `git show d72f1d19:<path>` for the replacement paths in `source-verification.json`; no live state, real credentials or learned banks belong in it.

Only the concise evidence, manifests and fixture code are published. `attempt-01/` retains the original full child output, ledger, descriptor, archive and source verification locally; its byte hashes are published in `receipts/capture.json`. `transport.stdout` includes a binary archive and must not be treated as a text log. Use the extracted `child.stdout` and `child.stderr`. The duplicate source payload, raw browser JSON with embedded screenshot and duplicate CSV input remain local. No inherited evidence pile was deleted or staged.

## Runtime activation

Trey explicitly authorized restarting/reloading the required services after these corrections are complete. Activation is a separate operation: the committed replay above excludes inherited dirty source, while PM2 reloads the actual working tree. The exact-working replay and independent source-boundary review now identify and exercise that activation target. The older PM2 executor identity remains unproven; this uncertainty is recorded rather than labeled resolved. Current [preflight](activation/PREFLIGHT.md) establishes paper launch configuration and the state-restoration path. Fresh preservation and post-restart evidence remain required under `activation/`. At this evidence delivery, no restart has occurred; neither replay establishes live acceptance.

The subsequent [approved all-four paper activation](activation/RECEIPTS.md) completed at 15:32 UTC: saved positions/history were preserved, canonical configuration matched and natural paper entry/exit receipts reconciled. It also exposed two mislabeled decision trace timeframes, recorded separately for correction. The replay and activation retain their distinct source/time boundaries.

The subsequent [bot-only timeframe repair verification](activation/timeframe-receipt/RUNTIME-RECEIPTS.md) loaded pushed `7233d13b` at 15:53 UTC. Fifteen natural 1m/5m evaluations matched their saved decisions and notification labels. The receipt retains the two budget/share refusals and two ntfy HTTP 429 delivery failures; it does not claim all runtime observations are resolved.
