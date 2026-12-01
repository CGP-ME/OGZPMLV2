# Backtester baseline and complete investigation scope

Recorded December 1, 2026. This establishes a bounded execution baseline and the scope of the independent investigation. It is not a completed backtester repair, a full parity certification, a profitability claim, or acceptance of a walk stop.

Trey requires historical candles to exercise the actual production bot implementation, with the complete matrix and its components. A newer narrow tool does not redefine that requirement. Current source is the working tree on `codex/archive-legacy-env`, based on `d82db7e8903313f67f20aa18a65bc209fc609979`, including the inherited changes identified in [BASELINE.json](BASELINE.json). HEAD alone does not identify these executed bytes.

## Tool history and current wiring

Git added `tools/backtest-matrix.py` in `86d615affbad086fcf83568c79af899f9a5fb1af` on November 11. The addition introduced the confidence/ATR/stop-loss matrix, its guide/example/native fixtures, and helper admission; it did not delete the older matrix tools. The older `tools/matrix-sweep.js` and `tools/parallel-backtest.js` remain tracked. The November entry attributes the addition to Hermes and describes a requested redesign, but that is an agent-authored account, not an independently recovered user transcript. It does not override Trey's current requirement or establish that the complete older design was restored.

Both inspected matrix paths dispatch the real runner:

- `tools/backtest-matrix.py:467` executes `node run-empire-v2.js`.
- `tools/matrix-sweep.js:72` selects that runner; `:536–565` constructs worker settings and spawns it.
- `run-empire-v2.js:3633–3652` binds the production market-data handler and trading cycle into `BacktestRunner`.
- `core/BacktestRunner.js:243–252` delivers historical candles to that handler and invokes the cycle when accepted as new.

This confirms shared execution wiring, not complete equivalence. The newer matrix changes its disposable profile to backtest/static session, applies selected strategies and axes, and preserves configured external-inference participation (`tools/backtest-matrix.py:109–124`). Its published limitations explicitly admit one symbol and one native timeframe, missing intrabar fill/latency reproduction, unavailable external models offline, and separate window-end positions (`:562–566`). The older worker profile/override paths also need consumer-level checking. None of those boundaries is resolved merely by calling the same runner.

## Actual runner receipt

Executed the existing native integration observation through the mandatory isolation launcher:

```text
python3 scripts/test-isolated.py -- python3 test/fixtures/backtest-matrix-observation.py --integration
```

The fixture generated 320 synthetic TSLA 15-minute bars. This was a real runner execution, with no replacement of its trading methods. It ran from 07:52:46 to 07:52:54 UTC and exited 0. Full output was captured without a backtest timeout. [RECEIPT.json](RECEIPT.json) records the command, source-manifest reference, original-output hashes, diagnostic counts and limitations; [synthetic-trade-rows.csv](synthetic-trade-rows.csv) preserves selected fields from every recorded trade row.

| Observation | Result |
|---|---:|
| Candles reported processed | 320 / 320 |
| Recorded trade rows / distinct trade IDs | 96 / 96 |
| Strategy in those rows | EMASMACrossover |
| Starting balance | 10,000 |
| Sum of recorded gross P&L | -47.961044151651556 |
| Sum of recorded fees | 144 |
| Sum of recorded net P&L | -191.96104415165155 |
| Reported final balance | 9,808.038955848348 |
| Differences: row net vs summary, row fees vs summary, final-balance arithmetic | 0 / 0 / 0 |
| Recorded execution/window-end failures | 0 / 0 |

All recorded entry/exit times fall inside the synthetic data window. The selected confidence floor, ATR minimum and stop-policy values match the resolved values in 96 rows. However, the tool itself reports `partially_verified`: all 96 stop-widening checks are `compatible_trigger_unverified`. There were no open window-end positions, so this run did not exercise terminal liquidation. No persisted account snapshot or complete file-write inventory was exported; matching report arithmetic is not proof of persisted state or learned-bank isolation.

The complete output also contains unavailable-feature messages, synthetic-trade quality warnings and failed TRAI DNS requests. TRAI was configured but could not reach its provider inside intentional network isolation; this is not evidence of a live provider outage. This baseline has not traced the feature-unavailable producers. The `complete` status and zero runner execution-failure count must not conceal those messages or imply every component worked.

## Existing matrix surface

An additional isolated observation invoked the actual matrix catalog, phase-admission filter and parallel sweep constructors. It did not run their workers. Exact fixtures and invocations are retained; [CATALOG-SUMMARY.json](CATALOG-SUMMARY.json) contains the resulting dimensions and strategy lists.

- Both exported strategy catalogs contain 15 names.
- Matrix phases expose confidence, percentage-stop and target grids. The confidence phase additionally exposes pullback lookback, no-wick entry/target controls, SmartMoneySweep condition/confidence controls, opening-range duration/width and MTF readiness.
- `full`, `quick` and `exits` omit six strategies through their actual admission filter; `conf` admits all 15. The record preserves those names. This is observed phase behavior, not a conclusion that every omission is a bug.
- Parallel presets construct 9 `real`, 9 `quick`, 8 `atr`, 6 `sizing`, 5 `tiers`, 15 `strategy-sweep`, 17 `exit-geometry`, 15 `rsi`, 120 `gauntlet-atr` and 28 `full` configurations. Counts are catalog entries, not successfully executed cells or proof of consuming behavior.
- Six tuning profiles exist. Their names, launch profiles and override counts are recorded without endorsing historical values as current policy.

The first catalog fixture failed configuration validation because the isolated environment deliberately lacked credentials. Its original version and exit-1 receipt are preserved. Version 2 supplied explicitly inert values inside the offline fixture and completed. No operator credential or application setting changed. A separate typo in the parent's first capture command failed before execution and is disclosed in the runner invocation receipt.

## Required proof before calling the backtester complete

The independent investigators receive the same [assignment](../paired-backtester/PAIR-PROMPT.md), without this baseline or previous findings. Each must discover the full implementation, including alternate tools and actual callers, and distinguish verified behavior from unsupported or unexercised features. The resulting repair plan must connect:

1. Historical input, identity, native frames, warmup and clock to the same production data/indicator/MTF consumers.
2. Strategy isolation and ordinary strategy competition to actual confidence, selection, sizing, admission and strategy-owned entry/exit behavior.
3. Every claimed matrix axis to requested values, resolved configuration, operative consumer and recorded outcome.
4. Simulated fills, partial and terminal exits, fees, account state, reports and existing UI consumers to reconciled evidence.
5. Pattern/ML/PID/TRAI participation to explicit availability and ownership, with no learned-bank consumption and isolated harvesting.
6. Worker isolation and concurrency to preserved account, configuration and artifact identity.

Missing trading-policy coefficients remain questions; the investigators must not invent them. Both agents must freeze their own reports before evidence exchange. Their findings will be verified and compared before source corrections. No production edits, provider calls, live data fetches, PM2 actions or runtime activation were performed for this baseline. The existing 20 inherited tracked modifications remain outside its delivery scope.

## Evidence storage and delivery

The compact receipts, synthetic row projection, exact catalog fixture versions and source hashes are delivered with this document. Full stdout/stderr, the full synthetic report, extracted runner log and verbose catalog remain locally preserved at this directory under the names and hashes in the invocation/summary receipts; they are not silently discarded or represented as committed artifacts. No secrets, real account state, private historical dataset or learned bank was read into this packet. This is one logical non-production research delivery; subsequent repairs and activation require their own behavior evidence and applicable review.
