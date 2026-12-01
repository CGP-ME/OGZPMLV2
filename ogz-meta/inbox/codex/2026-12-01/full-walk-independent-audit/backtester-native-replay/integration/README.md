# Native historical replay through production modules

This packet records the December 1 continuation authorized by Trey after his reset. It completes a bounded native-stream replay implementation, not acceptance of the entire backtester or any walk stop. The current source candidate is pinned in [SOURCE-PIN.json](SOURCE-PIN.json); the exact six-file change is [candidate.patch](candidate.patch). Delivery and independent-review outcomes are recorded below before the commit.

The production engine can receive an explicit descriptor containing all configured symbol/timeframe streams, admit that input before trading, and replay the supplied native closes through CandleProcessor, TradingLoop, the existing strategies, ExitContractManager, OrderExecutor, StateManager and BacktestRecorder. No substitute strategy simulator, candle builder, alternate broker, timer or controller was introduced.

## What changed

| Producer or consumer | Change |
| --- | --- |
| `tools/backtest-worker-env.js` | Preserve an explicitly declared stream bundle and instrument identity in the existing worker descriptor; retain the single-file interface. |
| `foundation/ConfigLoader.js` | Validate declared stream identity, broker, duplicate/missing configured symbol/frame coverage and entry/observation frame compatibility using the existing descriptor validation result. No new canonical setting or production configuration value. |
| `core/BacktestRunner.js` | Admit and hash every file before replay. Merge native interval ends; ingest every same-close bar before capturing entry inputs; execute in the already agreed configured asset/frame order. Keep per-symbol marks and close each symbol at its own last supplied close. Report declared identities, coverage, ordering, clocks, failures and outcomes. |
| `run-empire-v2.js` | Bind existing scoped ingestion, context, decision capture, trading-cycle and exit-only methods into the replay context. |
| `core/TradingLoop.js` | Use historical execution/mark times in backtest exits; preserve actual execution scope in caller receipts; let a frame's warmup block entries while an existing position still receives its ordinary exit check. |
| `core/OrderExecutor.js` | Use the supplied historical execution time only in backtest completion/accounting. Keep captured operation scope on the affected main execution traces. Live execution clocks are unchanged. |

Single-file experiments continue evaluating their explicitly declared frame, including 30m and 1d. Native bundles use the configured entry frames; other supplied frames update observation contexts and drive exit protection for an open symbol when no entry cycle runs. A warming entry frame also checks an existing position's exits before returning. All of those exits use the existing position-owned production path.

The warmup correction also affects live/paper source behavior: an open position receives an exit-only check during a warming frame's cycle, while new entries remain blocked. It is an additional invocation of the existing exit path, with no new stop, target, sizing or strategy rule. It calls the internal method inside the already serialized symbol operation and does not enqueue work behind itself. No running PM2 process was restarted to load it.

## Actual behavior receipts

All production imports and execution ran through `python3 scripts/test-isolated.py`, with disposable source/configuration/data, synthetic credentials and no real state, positions, banks, broker or provider connection. The fixture restores identified committed source before applying the six-file candidate, excluding inherited dirty trading/configuration changes. It uses real production methods; observer wrappers delegate their original calls unchanged. The saved final-state snapshot is an observer's in-process account/state capture, not a claim that a production state file was persisted.

[BEHAVIOR-SUMMARY.json](BEHAVIOR-SUMMARY.json) records the reports, source versions, child outcomes, warnings and limits. Full logs, CSVs, JSON reports, decision/autopsy records, input rows, observer events, assertions and every earlier attempt are preserved in the evidence archive. Passing assertions mean only the facts they explicitly check.

Readable copies include the [two-asset outcomes](receipts/bundle-partial/trades.csv), [cross-frame outcomes](receipts/cross-frame/trades.csv), [observation-only stop report](receipts/observation-stop/report.json), [warmup stop report](receipts/observation-warmup/report.json), [natural short outcomes](receipts/short-terminal/trades.csv) and [seven-frame intake report](receipts/seven-frames/report.json). Their [copy manifest](receipts/MANIFEST.json) verifies each copy against its original attempt. Each receipt includes the exact applied source identity; the archive keeps complete context.

| Exercised case | Observed result |
| --- | --- |
| Real RSI single-file run | One position, one partial and one final close; original financial totals preserved, historical clocks follow native availability. |
| Two assets with 1m/15m streams | Two position lifecycles and four closing outcomes, both partial and final; one position per asset in the observed mutation history; fee allocations and account P&L agree. Reversing input-stream declaration order preserves the same outcomes. |
| Seven native frames on two assets | Fourteen supplied streams and twenty configured entry-cycle dispatches from two bars per stream; no trades during warmup. This proves intake/scheduling, not higher-frame strategy profitability. |
| Cross-frame exit | A position owned by a 15m strategy partially exits on the later available 1m price/time; exit ownership remains 15m. Different assets close at their respective final supplied times/prices. |
| Natural EMA long/short run | 293 supplied candles produce thirteen position lifecycles, including an actual short closed at the historical terminal boundary. No forced strategy signal or direct insertion of positions. |
| Contradictory provider / absent required stream | Named input rejection before trading; descriptor/runtime child failures are retained and expected. A launcher exiting zero is not substituted for child success. |
| 30m and 1d retained single-file routes | The first native candidate skipped every evaluation. Actual committed-baseline and repaired runs each capture/evaluate 29 candles and produce RSI outcomes; the repair preserves financial totals while correcting availability timestamps. |
| Nonterminal observation-only stop | Before correction, the open remainder ignored the supplied $85 close and closed later at the recovered $99.90 mark. After correction, the production stop closes at the $85 event, with the existing simulated slippage applied. No observation-frame entry is generated. |
| Nonterminal warming entry-frame stop | A mature 1m position plus a newly supplied 15m frame reproduced the same skipped stop. The final source closes the original position at that event and creates no 15m entry. |
| Execution receipt ownership | Actual executor events, successful mutation events and caller handoff/return events match the executed/persisted trade's symbol, timeframe, broker, account, asset class and mode in the exercised routes. |

The stop scenarios are intentionally adverse synthetic examples, not real losses or profitability estimates. Both record the actual partial outcome, remaining quantity, stop fill, fees and final flat state. Financial arithmetic is reconciled against StateManager and the native report, including entry-fee allocation across partials.

The final source is exercised in attempt 10 for the warmup correction, seven-frame intake and ordinary two-asset partial case. Other focused cases retain their explicitly pinned earlier source; subsequent differences are the independently examined caller-scope and warmup changes. No earlier receipt is relabelled as a full final-source rerun.

## Review findings and resolution

Two returning, fully aligned Astra reviewers independently examined pinned source before author evidence. This uses Trey's clean-Astra exception while Mercury is unavailable; no Mercury request, paid retry, full panel consensus or fresh RAG context is claimed.

The first reviewer rejected the initial candidate for the skipped single-file evaluations and unconsumed observation-only exit mark, then found the adjacent warmup return. Each was reproduced through the real engine, repaired at its producer and rechecked with retained before/after evidence. The second reviewer checked operation-scope producers and consumers, identified the caller event omission, and reviewed its correction and actual receipts. Their source conclusions, read/exposure ledgers, subsequent evidence assessments and final limitations are preserved without overwriting earlier findings.

The [native replay final assessment](independent-review/FINAL-EVIDENCE-ASSESSMENT.md) finds the single-file, observation-only and warmup concerns resolved in the reviewed source and actual saved receipts. Its [freeze](independent-review/FINAL-FREEZE.json) retains the original findings and later resolutions. The [scope review](trace-scope-review/REVIEW.md) independently confirms the corrected executor and caller paths while retaining the broker/helper omissions; its [freeze](trace-scope-review/FINAL-FREEZE.json) identifies the exact evidence. The parent read both final assessments completely and verified every frozen member hash. Neither review certifies unexercised behavior.

## Limits and remaining work

- This is closed-bar replay using supplied rows. It does not recreate unavailable intrabar ticks, broker fills, liquidity, an exact live timer schedule or live/paper concurrency. The full configured strategy set and authentic historical campaigns have not been accepted.
- Coverage means the provided rows and declared configured stream set, not independently proven gap-free calendar coverage. The data declaration and optional metadata are checked for contradictions but not authenticated against a broker. Native daily/session/DST semantics retain a separate open investigation; no Alpaca mapping, normalizer or downloader change is included here.
- The reviewed bundle interface is the typed worker descriptor. Public CSV intake, Matrix/Lab bundle launching and graphical browser acceptance require their own wiring/behavior receipts. Existing single-file callers remain supported.
- Configured same-close asset/frame order is the agreed replay rule. Equal-time marks use the last supplied frame in configured observation order and disclose it in the report. No cross-frame confidence ranking policy was added.
- Existing warnings remain visible: static per-share fee-threshold validation is unavailable; synthetic indicator/pattern warmup can report unavailable features; expected occupancy refusals and synthetic trade-quality warnings occur. These runs do not certify pattern learning or repair those separate producers.
- Broker reconciliation, certain pending-exit/helper events and early unscoped refusals retain named trace-attribution gaps from the second review. They are not newly routed orders or demonstrated losses, and they are not claimed fixed by the exercised native replay path.
- Broader entry-direction/session early returns, fee rates, remaining matrix axes, harvest schema/promotion, alternate simulators and end-to-end acceptance remain separate visible work in the central register. No stop is closed by this packet.

## Custody and delivery

[PRESERVATION-CHECK.json](PRESERVATION-CHECK.json) reverses only our six-file patch in disposable plain directories and verifies the inherited working bytes exactly. [UNRELATED-CUSTODY.json](UNRELATED-CUSTODY.json) verifies the other inherited files and changelog tail. No repository reset, worktree, destructive cleanup or staging of unrelated changes was used.

The archive preserves all ten actual attempts, including the two short-fixture preparation failures and the originally failing review cases. The fixed fixture paths and source pins remain available. The private working-baseline copies contain inherited work and are deliberately excluded from publication. Exact archive members and hashes are recorded in the archive manifest.

The [delivery manifest](DELIVERY-MANIFEST.json) identifies the reviewed source tree and this packet. The atomic commit containing that manifest is the source delivery; push confirmation is reported separately after the remote responds. Runtime activation: none. No new Jest tests, production configuration changes, real orders, RAG rebuild or PM2 operation.
