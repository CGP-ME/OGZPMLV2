# Actual Matrix fee comparison

This is execution evidence for Trey's instruction to keep stock commissions off unless explicitly selected. It exercises the existing Matrix CLI, generated worker, production `run-empire-v2.js`, report admission and CSV writer. It adds no production engine or trading policy. The delivered fee flag is commit `413e658a`; whole-position accounting is `29bbcf5e`.

## Source and inputs

The source carrier is `29bbcf5eb89c43b3d5f2e9eee0d35dbe06ab1f5a`, qualified by [852 working-source hashes](fixtures/source-manifest.json). Nineteen inherited changed files were included and remain uncommitted; these receipts neither establish their approval nor deliver them. The [history manifest](fixtures/history-manifest.json) reuses the previous bounded native sample: TSLA, NVDA, COIN, MARA and RIOT, each with seven native frames through 1d, 4,831 rows spanning January 2–3, 2025. No candle aggregation or new download occurred.

The [capture helper](fixtures/capture.py) verified the source/input hashes and invoked `scripts/test-isolated.py`. The [isolated execution helper](fixtures/run-matrix.py) ran three sequential, finite cases through `tools/matrix-sweep.js`, each with `--solo CandlePattern --phase conf --profile current-eval`, a descriptor for all 35 streams, and an explicit `--fee-profile`. It restricted only the disposable snapshot's enumeration grid to the existing canonical confidence threshold 0.5, with no strategy/global sweep variables. This restriction and the before/after grid are recorded in [RESULTS.json](RESULTS.json); the host configuration was not changed.

The existing `current-eval` tuning profile contains 119 explicit overrides, including a 0.15 absolute sizing cap. These inherited values were not chosen or changed by this comparison and do not establish compliance with the later sizing ruling. Consequently this is a **CandlePattern Matrix comparison**, distinct from the earlier all-strategy `backtest-all` replay. All three cases use the same tuning profile and dataset. The fee profile is the only comparison variable.

## Actual outcome

| Case | Profile | Closed positions / exit rows | Fees | Net P&L | Final account, rounded |
| --- | --- | ---: | ---: | ---: | ---: |
| Baseline 1 | `zero` | 71 / 71 | $0.00 | +$1.52 | $10,001.52 |
| Baseline 2 | `zero` | 71 / 71 | $0.00 | +$1.52 | $10,001.52 |
| Explicit commissions | `ttp_real` | 71 / 71 | $106.50 | −$105.07 | $9,894.93 |

The capture completed in 184.05 seconds; launcher and children exited zero. All 4,831 candles were processed per case and report admission accepted one configuration with zero errored configurations per case. No partial exits occurred. [RESULTS.json](RESULTS.json) preserves the full precision, effective fee/tuning configuration, requested overrides, resolved values, every recalculated exit and output hashes. Gross directional P&L, allocated entry fees, exit fees, net and each balance step reconcile. The repeated zero-fee cases match across 25 economic fields, not merely final balance. The dataset receipt SHA-256 is `8727acc3bb45c305b55bc9d5ce0267c4f448ad24b86f1beb558c363c75c562a7` in all three.

The net difference is −$106.5919675, slightly more than $106.50 commissions, because commissions reduce equity and therefore change later dynamically sized quantities. Each case is reconciled against its actual quantities. Neither the comparison nor the earlier +$39.12 all-strategy sample is a profitability claim.

The existing `zero` profile has zero commissions; `ttp_real` opts into $0.005/share with a $0.75 filled-order minimum. Both retain 0.0005 configured slippage. The arbitrary crypto profile is untouched and remains unverified against actual account rates.

## Receipts, review and boundaries

[Capture custody](receipts/capture.json), three original native reports and three original Matrix reports (losslessly compressed), native trade CSVs and Matrix CSVs are retained in `receipts/`. Complete logs and generated artifacts remain locally in `attempt-01/`; raw candle histories are not duplicated into this commit. The executed capture helper is intentionally pinned and refuses changed source bytes; it is an evidence reproducer, not a claim that a later checkout is the same build.

The parent reviewed the generated results, independent per-exit arithmetic, repeat comparison, source manifests and packet scope. This evidence-only commit does not require another paid adversarial call; the production changes have their own independent reviews. Actual browser acceptance is recorded separately with the CSV numeric repair. No online TRAI, real brokerage, live fill equivalence, learned-bank harvesting or every-strategy verification is claimed. Mandatory isolation excluded operator credentials, live state and PM2. No live process was restarted.

Native report totals and win metrics still count exit rows. They equal positions in these no-partial samples, but that is not proof for partial exits. Whole-backtester acceptance remains open for the report/CSV population contract and inherited source disposition; state/decision whole-position accounting was repaired separately.
