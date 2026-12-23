# Independent timing review, correction revision 2

Question: How can a LiquiditySweep next-candle entry instruction fail or cost money between selection, native observation and execution?

**Scoped disposition: CLEAN. TIMING-1 is corrected and verified by execution in this frozen candidate.** The pre-correction source still reproduces the original 15:45 entry from a 15:00–15:15 signal. The correction retires that instruction, records `deferred_entry_interval_missed`, releases its saved ownership and capital reservation, and opens no trade. Ordinary successor-interval observations still execute. All 20 isolated executions exited zero; all 253 retained receipt checks are satisfied. This is an independent source and isolated-behavior review, not activation or real broker-fill verification.

The original review packet remains intact with its historical BLOCKING disposition. This child packet records the correction and does not rewrite that earlier evidence.

## Exact source

The supplied source-only pin has SHA-256 `2fee6fe965fab925f9cc1aa9e10507e43d118dedd104de59a5e7dec967837529`. It identifies a frozen working snapshot based on Git `d1d5b201c28d93bdfb1525721e325fba33c5a4e2`, plus the correction below. The baseline is not a claim that pure Git HEAD contained every dependency. Frozen dependencies include 25 file differences from that Git commit, including separately owned work. They are reconstruction inputs, not additional changes reviewed here.

| File | Pre-correction SHA-256 | Corrected SHA-256 |
| --- | --- | --- |
| `modules/LiquiditySweepDetector.js` | `6b403f2541561edc91241a3fd0b0f34e88fb096bd28fb585ff7339c867222c53` | `53fe3284e15771ffbc3136c1dbd294c03ca44a6e2ac81f1fe7f2145122648657` |
| `core/OrderExecutor.js` | `429da4330f453c673cd5f2e0400f2409123d0bd7c7c359df428b22a7a96f20b3` | `f4d47ab95c24e5baa40f026bd6eec56954fce6dbc970714d51ce6e68c94b50c9` |

The exact two-file patch SHA-256 is `035c16951cff04658d6385a8a329193d439fea01295e6ea74282dbe4713e0152`. Every execution restored and verified all 856 frozen source files inside the mandatory namespace. `source-manifest.json` retains every file hash. The regenerated source payload exactly matches SHA-256 `556a5a6dbc83631ac6feb05869a0615d53d5762fd3c4a24a85c9642c732b0d24`; its large encoded bytes are omitted from delivery and reproducible with `rebuild-source.py`. Reconstruction uses Git reads and temporary files under this packet, without modifying the index or working production source. The first packaging attempt needed a no-final-newline diff marker for an unrelated minified HTML dependency; both its failed log and successful exact-hash reconstruction are retained.

No author results, assertions, fixtures or conclusions were used. The supplied source-only reconstruction material was inspected for exact bytes. Independent synthetic inputs and the reviewer's prior fixture supplied the evidence. Later concurrent working changes to Executor and DecisionLedgerSchema did not enter these executions.

## Causal source path and actual consumers

In the frozen candidate, `LiquiditySweepDetector.js:483` derives `notBeforeMs` and `expiresAtMs` from the actual signal candle's native start and end. For the supplied 15:00–15:15 candle, this names the successor interval `[15:15, 15:30)`. It introduces no calibrated timeout or numerical customer setting.

`OrderExecutor.js:294` checks current scope and observation provenance, requires the owned native interval, and retires a missed instruction. `OrderExecutor.js:275` saves the expiry, emits its named receipt and releases the owner. The final execution check around line 3928 repeats interval eligibility after the awaited pre-order gate. `StateManager.js:1317` actually removes the settled order without execution receipts; its available-capital consumer at line 905 consequently stops reserving that order. These were executed methods, not conclusions drawn only from the diff.

Native tests use the actual Alpaca message parser, session fence and runner observation path; synthetic transport supplies the trade messages. Full replay uses actual BacktestRunner, CandleProcessor, CandleStore, indicators, TradingLoop, strategy selection, Executor, StateManager, BacktestRecorder and report completion. `BacktestRunner.js:550` supplies native-open observations from supplied rows. Paper instruction inputs are obtained from actual LiquiditySweep selection in a separate isolated backtest selector and restamped into a fictional paper account; they do not claim LiquiditySweep wins an unrestricted paper strategy contest.

## Executed contrasts

The synthetic signal starts at epoch `1797951600000`; its successor begins `1797952500000` and ends `1797953400000`. The delayed event is `1797954300000`. Native input prices are 9.85 long and 10.15 short. Prices below are actual configured simulated fills, not invented live fills.

| Path | Pre-correction evidence | Corrected evidence |
| --- | --- | --- |
| Ordinary native long at 15:15:00.350 | Seven shares fill at 9.854925 | Same fill and ownership |
| Ordinary native short | Not rerun in correction baseline | One owned short fill at 10.144925 |
| First fresh native trade at 15:45 | Seven shares fill at 9.854925 | No trade; named expiry; capital returns to 5000 |
| Last millisecond before 15:30 | Not rerun | Valid fill |
| Exactly 15:30 | Not rerun | Expired; no fill |
| Valid event at 15:29:59.999; awaited gate completes at 15:30 | Still fills at 15:30 | Final check expires before submission/fill |
| Cold saved owner, observation still within interval | Not rerun | Actual child load releases and fills once |
| Cold saved owner, current time 15:45 | Not rerun | Actual child load expires; no fill |
| Cold owner already has an earlier valid release observation; current time 15:45 | Not rerun | Saved release does not replay a late entry |
| Reconciliation poll at interval end without native observation | Not rerun | Owner and reservation released without halt |
| Full replay, first supplied next row at 15:45 | Late simulated entry | No entry; named expiry; all 54 rows and report complete |
| Full ordinary replay / no next row | Not rerun | 54 rows: one entry then window close; 53 rows: no invented entry |
| Nine early/scope/source/frame contrasts | Not rerun | Deferred owner retained; later eligible observation fills once |
| Competing entry and duplicate observation | Not rerun | Original owner retained; no duplicate entry; already-open asset refused |
| Other asset reaches its stop while SPY is deferred | Not rerun | QQQ stop closes independently; only SPY remains after later release |

All expiry cases leave no saved pending order, no new open trade and no symbol halt. Repeating the delayed event does not resurrect ownership. The ordinary expired reservation is 68.70433499999999; after repricing across the awaited gate it is 68.984475. The receipt explains the actual released amount. Cold-case results come from the fresh child's state, not the original parent's stale in-memory state.

The demonstrated financial exposure in TIMING-1 was an entry outside the strategy's named successor candle, even when a fresh quote made it otherwise executable. The correction removes that reproduced exposure; it does not prove profitability or guarantee execution at a literal exchange opening print.

## Reproduction and limits

From repository root:

```sh
python3 ogz-meta/inbox/codex/2026-12-23/liquidity-entry-timing-review/revision-2/rebuild-source.py
python3 ogz-meta/inbox/codex/2026-12-23/liquidity-entry-timing-review/revision-2/run-review.py
python3 ogz-meta/inbox/codex/2026-12-23/liquidity-entry-timing-review/revision-2/compare.py
```

The runner launches every production import through `python3 scripts/test-isolated.py`, with only the three explicitly named fixtures. `commands.json` retains all 20 exact commands and output hashes. Complete compressed outputs and parsed receipts are in `evidence/`; decoded receipt SHA-256 is `58b5bb97664f581f8db86bad861629b37f7e68b34e1f400c6c767c0089b0a0ce`. `comparison.json` records each check; `timing-1-closure.json` is the compact original-trigger comparison. Re-execution can generate different IDs; source hashes and behavior checks remain the contracts.

Limits: no live broker, webhook, credentials, PM2, actual deployment or customer-visible execution was touched. Journal acknowledgement uses a capture fixture; real StateManager persistence and replay recorder/report consumers run. Historical patterns use an empty synthetic provider. The saved-release case constructs a valid interruption point through actual StateManager APIs, then cold loads it; no real crash is claimed. Full SessionRouter transition startup, every feed/calendar/crypto-forming path and migration of old pre-correction records were not exercised. The original timing feature was not represented as activated, so this review makes no claim about production migration. No all-strategy ranking, learned-sizing calibration, unrelated fee/accounting or whole-repository audit is implied.

WHAT I DID: inspected the exact two-file correction and relevant frozen consumers, independently executed the original trigger and ordinary/failure contrasts, reconstructed and hashed source, retained complete evidence, and issued this bounded disposition.

WHAT I DID NOT DO: alter production/shared documents, stage/commit/push, call paid models, activate runtime, or read the author's outcome packet. Root owns composition, delivery and activation.

WHAT I ASSUMED: supplied candles and transport messages are fictional market inputs; the accepted instruction means the immediately following native interval. No new timeout, halt or replacement strategy rule was assumed.
