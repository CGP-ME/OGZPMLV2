# Startup learning readiness — reproduced, not repaired

December 11, 2026. This investigation follows the remaining startup-history question
after the separately delivered flat-candle repair. Hermes owns the independent
bank-retention/custody investigation. No production source, canonical configuration,
operator state, operator bank or running bot process was changed here.

## Finding

A historical replay can enter a real CandlePattern position before the indicator
history needed for its learning features exists. In the retained cold-start case,
the first entry has 19 candles and an 88% strategy score. Bollinger history requires
20 candles. The completed trade is accounted for, but learning reports
`no_entry_features` and does not count that outcome.

This is a reproduced learning omission in the production backtest path, not an
inference from a warmup warning and not proof that today's live bot lost a trade.

## Producer and consumer trace

- `config/settings.json` resolves `entryLogic.warmupCandles=15` and
  `indicators.engine.bbPeriod=20` in this experiment.
- `core/indicators/IndicatorEngine.js:586` leaves Bollinger measurements unavailable
  until the configured number of closes exists. It does not fabricate a value.
- `core/TradingLoop.js:1331` admits analysis based on the independent warmup count.
  `_gatherData` at 1995 extracts learning features; unavailable features do not stop
  candle-pattern detection, and each detected pattern receives that unavailable
  feature record at 2014–2018.
- `core/FeatureExtractor.js:173` explicitly reports a missing indicator instead of
  inventing a measurement. This is distinct from the repaired valid-flat-candle case.
- `core/StrategyOrchestrator.js:1705` can select the real detected CandlePattern.
  The first retained replay decision shows an execute intent with 19 history rows;
  the completed-position report independently proves the fill and close.
- Entry patterns travel into OrderExecutor's saved trade. Its completed-outcome
  consumer at `core/OrderExecutor.js:2094` cannot find a usable entry vector and
  records the skip at 2102. The skip's trade ID matches the first completed report row.
- `core/BacktestRunner.js:460` distinguishes an explicit pre-evaluation warmup
  window when supplied; the single-file CLI case has no such historical pre-roll.
  Live boot uses broker history through `run-empire-v2.js:1783`; the evidence here
  does not establish that a normal hydrated paper startup is currently failing.

## Retained behavior evidence

[RECEIPTS.json](RECEIPTS.json) reconciles the two isolated production replays.
[SOURCE-IDENTITY.json](SOURCE-IDENTITY.json) identifies the source, inherited dirty
consumers and input hashes. Both replay source manifests match (854 files).
The source base is `a9815f27`; the later storage-document commit changes no runtime code.

| Observation | Cold start | Two additional real earlier candles |
| --- | ---: | ---: |
| Native RIOT 15m candles processed | 45 | 47 |
| Completed positions | 4 | 4 |
| Counted learning outcomes | 3 | 4 |
| `no_entry_features` skips | 1 | 0 |
| History at the first entry | 19 | 21 |
| Execution/account reconciliation | Matches | Matches |

The first position in both runs opens at 2025-10-10 13:45 UTC, closes at 14:15 UTC,
belongs to CandlePattern, and records approximately -$5.55 net. Its entry/exit,
direction, quantity, fees and economics match. All 29 compared fields match for
the first three positions. **The fourth position differs in direction, timing,
quantity and economics.** Adding history changes indicator state; this comparison
is not a claim that preloading history leaves every decision unchanged.

An initial progress message called these the same four trades before the complete
comparison; that overstatement was corrected immediately when the field comparison
showed the fourth-position differences. The JSON retains those differences.

The corrected measurement/selector probe exercises 64 overlapping cold-start windows,
704 evaluations, with 88 selections while features are unavailable and zero strategy
exceptions. All 704 decision snapshots retain the complete available 15m history;
this single-frame input does not supply other native timeframes. Those are evaluations,
not 88 distinct filled trades. Only the completed replay above establishes the
specific missing outcome.

Both replay cases use the existing zero-fee default, recorded slippage and
`backtest_harvest_only`. Existing offline-provider failures are counted in the
receipt. Account reconciliation does not imply warning-free execution. Learning
counters and skip logs do not establish per-trade durable exactly-once storage.

## Reproduction and review

The diagnostic is [fixtures/reachability.cjs](fixtures/reachability.cjs). Run it only
through `scripts/test-isolated.py`, explicitly passing it and the untracked market
input with `--fixture`. It uses the actual IndicatorEngine, TradingLoop data gathering,
pattern detector and StrategyOrchestrator, including native MTF ingestion/capture.

The first attempt used the wrong module export in the fixture and failed. The
second omitted the required MTF snapshot and produced strategy-exception HOLDs;
that result was rejected. Independent review caught a further defect in attempt 03:
the fixture supplied `complete` instead of the producer's `historyComplete` field,
so the snapshot excluded its base-frame history despite zero strategy exceptions.
The corrected attempt 04 uses the historical completeness contract from
`core/CandleProcessor.js:1139–1141`. Its retained `reachability-04.log` has zero
strategy exceptions, and the summarizer checks the history count in every snapshot.
The count remains 88; attempt 03 is not used as valid production-input evidence.
No production workaround was added for these fixture errors.

The full replays use `python3 tools/backtest-matrix.py --plan fixtures/replay-plan.json
--data <input> --output <new-directory> --workers 1`, with paths rooted in this packet.
The existing Matrix worker invokes mandatory isolation. The cold input is original
`matrix-entry-variants/fixtures/market.json` rows `[2:47]`; the comparison is `[0:47]`.
Raw input/log/report/decision files remain under this packet's private/fixture paths;
they are not represented as operator account data or published as raw private evidence.
The summarizer reads only retained JSON/log artifacts and imports no trading modules.

Independent Astra review is recorded in [review.md](review.md). No Mercury API call,
RAG rebuild or restart was performed. This packet diagnoses the next repair; it does
not claim that readiness is fixed, Stop 3 is closed, or profitability is calibrated.

## Next implementation boundary

Repair the ownership of initial measurement history, accounting for the configured
indicator requirements and available native candles. Do not hardcode today's 20,
invent missing values, silently drop outcomes or add an unrelated account-wide halt.
The two-extra-candle comparison is evidence about this case, not a universal repair.
Keep recorded unavailable input and existing position exit protection explicit.

No implementation choice is declared accepted or activated by this investigation.
