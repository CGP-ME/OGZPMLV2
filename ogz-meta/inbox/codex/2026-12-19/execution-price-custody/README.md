# Execution-price observation custody

One authorized repair; Stop 3 remains open. This packet follows the
[reproduced NVDA/RIOT paper closes](../../2026-12-18/stale-price-reproduction/README.md).
Those historical outcomes remain preserved and disputed. No replacement price,
profit or learned outcome is invented here.

## Cause and source correction

The state owner already stored each symbol's price and observation time. SessionRouter
used both when deciding whether it could close a position. The ordinary TradingLoop
selected that same price, but the executor received a scalar and could simulate a
fill without its age. A new clock read could not establish when that price was observed.

The existing StateManager now returns the stored symbol, price and timestamp as one
observation. TradingLoop's candle and monitor handoffs, SessionRouter, the stock cutoff
caller and BacktestRunner's final close carry that observation into OrderExecutor.
The simulated fill owner checks the existing `dataFeed.staleDataMaxAgeMs=120000`
against the original observation both before its asynchronous work and at use.
An invalid/stale observation produces an explicit `ORDER_BLOCKED` receipt and no
fictitious fill. A reserved exit is released through the existing state API; its
actual release result is included. The position remains available for valid execution.

Immediate simulated LIMIT matching uses the original observation too. If it ages out
while the order is saved, the accepted order remains pending for subsequent native
candle evidence. Quote observation time and simulated fill time remain distinct.
Confirmed native broker fills retain their existing evidence/accounting ownership.
Replay uses its historical event clock, rather than comparing historical prices with
the machine's present wall clock. No strategy, sizing, fee, threshold or config value
was changed. This does not repair missing market data or claim an unavailable price
can flatten a simulated position.

## Source identity and preservation

[review-source.json](review-source.json) pins the candidate tree and the different
working hashes. [source.patch.gz](source.patch.gz) contains only this repair's delta from
the preserved starting working files. The six producer/consumer edits are one logical
change. The eleven inherited tracked edits remain separate; their starting hashes are
in [baseline.json](baseline.json). Private baseline source copies are not delivery files.

The source-variant diagnostic verifies input hashes and changes only the disposable
isolation snapshot to the exact candidate or its parent. It never rewrites the shared
checkout. Normal candidate and parent replay use identical inputs and settings;
qualified working-tree replay is reported separately because its inherited sizing and
configuration differences remain present.

## Executed proof

[RESULTS.json](RESULTS.json) retains actual results and [replay-comparison.json](replay-comparison.json)
contains the before/after economic comparison. Full diagnostic logs accompany the
fixtures as lossless `.log.gz` archives; [archive hashes](log-archives.json) identify
the original bytes. Failed diagnostic setup attempts are retained and identified in
the results. [COMMANDS.md](COMMANDS.md) supplies the complete main run commands.

| Executed path | Observation |
| --- | --- |
| NVDA short and RIOT long monitor exits with original stale ages | Refused; open positions and zero completed rows survive actual save/reload |
| Fresh monitor exits, including older frame metadata beside a fresh state observation | Close normally; the selected price's own timestamp controls eligibility |
| Observation ages beyond the existing limit during actual exit reservation | No simulated fill; reservation released and position retained |
| Fresh SessionRouter closes | Real executor and state close successfully |
| Fresh/stale stock cutoff closes | Correct observation passed; stale does not produce a local fill |
| Confirmed native broker-fill contrast with old local marks | Actual executor/state reconcile the synthetic confirmed fills; no local-price veto |
| BUY and SELL_SHORT LIMIT, immediate/resting/delayed save | Fresh immediate fill, pending then native-candle fill, original observation preserved, reload and duplicate handling exercised |
| Exact parent versus candidate full runner | 256/256 candles, 40 completed positions each, zero execution errors; 25 compared fields and accounting identical |
| Qualified working full runner | 256/256 candles, 40 completed positions, zero execution errors, accounting reconciled; inherited differences are not represented as delivered by this repair |
| Exact candidate end-of-window close | 247/247 candles; actual `BACKTEST_END_CLOSE` executed, no window-end errors, accounting reconciled |

The execution fixture contains 16 cases per source view; the LIMIT fixture contains
six. Its notification/transport inputs and clock are synthetic; real production
decision/execution/state/journal methods are used. The exit fixture starts with an
open position, so absent entry features/learning service warnings are explicit limits.
The complete replay separately exercises actual entry selection and execution.
No real broker order, exchange fill, current paper activation or browser observation
is established by these isolated results. These are mechanism checks, not calibration.

## Reproduction

Run from the repository root. All trading imports remain inside the mandatory
isolated launcher. Example exact-candidate execution cases:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-19/execution-price-custody/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-19/execution-price-custody/fixtures/source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-19/execution-price-custody/fixtures/execution-cases.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-19/execution-price-custody/fixtures/source-variant.py candidate \
  node ogz-meta/inbox/codex/2026-12-19/execution-price-custody/fixtures/execution-cases.cjs
```

For LIMIT cases substitute `limit-cases.cjs` for `execution-cases.cjs` in both places.
For replay, use `fixtures/replay.py` as the executed Python script and also supply
the retained `2026-12-10/confirmation-selection/fixtures/replay-plan.json` and
`market.json` as explicit fixtures. `before`, `candidate`, and `working` select the
declared source view; `window-close` as the replay script argument selects the
247-candle terminal-position check. These fixtures intentionally stop on source drift.

## Review, delivery and runtime

The [independent Astra review](../execution-price-review/REVIEW.md) completed under
Trey's Mercury exception with no demonstrated defect in this candidate. Its separate
exact-candidate and qualified-working runs each recorded 37 behavioral cases plus
one configuration record. The review exercised production owners independently;
its journal/performance collaborators were recording sinks. The author's separate
actual-journal and full-runner evidence above covers different, explicitly named
boundaries. Review is one input, not runtime acceptance. No paid model call was made.
Source repair `54eaed77` is committed, pushed and activated. The
[paper activation receipt](RUNTIME.md) records the actual restart, preserved position,
configuration/source comparisons, native history recovery and authenticated dashboard
observation. A natural fill did not occur during that bounded window; the new executor
fields therefore remain unobserved on a naturally triggered paper fill.

Hermes's separate [strategy report](../../../hermes/2026-12-19/stop3-strategy-entry/REPORT.md)
and [handoff](../../../hermes/2026-12-19/stop3-strategy-entry/HANDOFF-ASTRA.md)
were read in the shared inbox. Those uncommitted Hermes files are preserved there
and are not bundled into this repair. They report four additional executable blockers: MarketRegime directional
labels; ORB saved instruction custody; LiquiditySweep order/timing dispatch; and
confirmation-rejection explanations. They remain separate queued work, not repairs
or independently repeated reproductions in this packet. ORB's functioning LIMIT
dispatch is distinct from its reported saved-position/journal gap. Broader learned
storage/retention/reload and containment of historical disputed outcomes remain open.
