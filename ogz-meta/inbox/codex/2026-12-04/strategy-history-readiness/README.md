# Native history supply — December 4, 2026

This repair makes startup and candle-data recovery request the history retained
by the existing CandleStore. Its canonical capacity is currently 250 candles.
The separate 60-candle boot setting is removed. Native symbol/timeframe/OHLCV
values, strategy thresholds, entry triggering and recovery reconciliation stay
with their existing owners.

## Reproduction and result

The finite probe executes the actual runner hydration methods, CandleProcessor,
CandleStore, SymbolTradingContext, IndicatorEngine, decision-input capture and
RSI evaluator. Only the external broker supplies synthetic native bars; there
are no broker calls or orders in this probe.

| Observation | Before | After |
| --- | --- | --- |
| Requested/retained bars per symbol/frame | 60 | 250 |
| Two symbols, seven frames each | 14 histories | 14 histories |
| Histories with finite configured SMA200 | 0 | 14 |
| Synthetic oversold-above-MA RSI setup produces BUY signal | 0 | 14 |
| Hydration dispatches a native entry candle | No | No |
| Repeating hydration duplicates timestamps | No | No |

The same observations hold on the identified working source and on the exact
Git base/candidate. The latter verifies all 854 eligible source-file hashes
inside mandatory isolation before trading imports. `candidate.json` identifies
the reviewed two-file tree; `candidate.patch` shows the complete production delta.

Additional candidate exercises verify that a store configured for 230 candles
requests/retains 230, and that a provider returning only 80 bars stays at 80.
Hydration receipts now preserve requested depth and `historyComplete`; short
responses are not padded. This field reports whether the requested history was
returned, not whether every strategy has a valid setup. The existing symbol
quarantine/recovery and top-level hydration status semantics are unchanged.

Evidence:

- `before.json` and `after.json`: working-source reproduction and repair.
- `pinned-before.json` and `pinned-after.json`: exact source manifests and actual
  observations for the delivered base/candidate, including additional cases.
- `REVIEW.md`: independent Astra source/evidence review under Trey's Mercury
  exception. No paid provider request.
- `fixtures/hydration.cjs`: actual-method probe with declared external input.
- `fixtures/verify.py`: source pinning and isolated execution. From repo root,
  run `python3 ogz-meta/inbox/codex/2026-12-04/strategy-history-readiness/fixtures/verify.py after --label fresh-after`.
  Use a new label to retain earlier evidence.

## Boundaries

This establishes history supply and RSI input behavior, not a full trading
replay, a fill, profitability, or every strategy's readiness. RSI still turns
a genuinely unavailable required input into a null signal; the source-level
reporting correction is separate. Strategies configured to need more than the
store's capacity would require resolving that configuration rather than
claiming this repair supplies unlimited history. The current RSI requirement
is 200; RSI2 and TimeSeriesMomentum require 202, and MADynamicSR requires 225.

The initial probe attempts exposed two fixture setup mistakes (the orchestrator's
named export and required MTF base). Both were corrected in the probe before
the completed runs. Their logs remain in `private/`; production was not changed
to accommodate the fixture. No Jest was added or run. Twenty inherited tracked
modifications remain separately owned; only this change's hunk is staged from
the already-modified internals file. Raw logs, copied source and private state
are not published.

Runtime loading and natural paper evidence are a separate activation step.
The source commit does not by itself prove the running bot loaded this repair.
Ntfy investigation remains with Trey.
