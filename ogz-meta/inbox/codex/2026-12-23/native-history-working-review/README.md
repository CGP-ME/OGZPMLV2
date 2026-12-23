# Independent review: native history and the next completed-candle decision

Date: 2026-12-23. Reviewer: `astra_stop3_delivery_review`.

**Disposition: no blocker reproduced in the frozen candidate within this behavior.** The candidate repairs a demonstrated missing-input path: a short REST response previously left valid native cache rows out of the ordinary working history and indicators. The next TradingLoop analysis could therefore stop at warmup despite having usable same-venue native history on disk. This is isolated reachable behavior, not a claim about an actual production incident or lost profit.

The neutral question was: **How can restoring same-scope native candle history give the next decision incorrect or missing historical inputs?** The review covers provenance admission, ordering, ordinary working-window construction, retained-history promotion, indicator inputs, and the next completed-candle analysis. It does not review all history/recovery behavior or the whole strategy system.

## Exact source and independence

- Base commit: `641a8a8673309e8c33222ebb379a81b040abb2e7`.
- Base `run-empire-v2.js` Git blob: `b44fd35ec385d233f7da95e7d1d6ada7ba3cc12c`.
- Base runner SHA-256: `469aa06d0816b185ab56ecd301ca1a6149f931bfb9d71d51515736fb8bae5429`.
- Candidate runner SHA-256: `876ff89af9ab297fa5389fde74ff7275a205ce90ed05416e388cd8e0c08cd6e3`.
- Candidate differs only in `loadCandleHistory` and its call from `hydrateActiveTimeframeFromRest`; see `candidate.diff`.
- Each execution restored and verified all **856 eligible base source files**, then overlaid the exact candidate runner for the candidate variant. Concurrent worktree and parent deliveries did not enter the executed dependency set. `source-manifest.json` records every base source hash; the launcher prints the resolved source identity before imports.
- The author’s packet, reconciliation, fixtures, outcomes and conclusions were not read. Cases and reference construction were selected independently from current production source. Existing governing alignment remained accepted.

## Actual execution and boundaries

All production imports and probes used `python3 scripts/test-isolated.py`. The fixture imported the real runner and called its actual methods on a prototype-backed context, using real runner symbol-context registration and scope resolution. It executed `CandleStore.loadFromDisk/saveToDisk`, `CandleProcessor.processHistoricalCandles/processNewCandle`, `SymbolTradingContext`, both root and per-frame `IndicatorEngine`, `TradingLoop.captureDecisionInput`, the real `TradingLoop._analyze` warmup branch and data gatherer, and the real `StrategyOrchestrator.evaluate`.

The synthetic adapter supplies REST rows and scope identity; it makes no broker request. The fixture injects an empty learned-pattern result and a no-op pattern broadcast, and disables learning-side writes through the existing `backtestFast` context flag. Indicator, candle-pattern, regime, Fibonacci and strategy computations remain real. Numerical settings, strategy enable switches and working limits are unchanged from the pinned base. The ordinary CandleStore limit is **250**, and the warmup threshold is **15**.

After the real strategy evaluator returns, a fixture sentinel stops the analysis before downstream entry/exit execution. A warmup refusal returns through the real TradingLoop and persists its real decision-autopsy receipt inside isolation. There is exactly one first strategy evaluation per eligible next-decision case. The fixture directly feeds the next completed native bar through CandleProcessor and captures the decision input; it does not execute the WebSocket callback/closed-bar detector or a live event queue.

Synthetic credentials exist only inside the disposable namespace to satisfy import-time configuration. No operator credentials, real state or learned bank entered it. Import-time singleton files and synthetic cache/autopsy writes occurred only inside isolation.

The chronological reference independently builds the expected input sequence from the supplied cache, actual pre-existing retained rows and incoming REST/native observations, then feeds that sequence to a separate real production processor/engine. It does not implement the proposed restoration algorithm. The comparisons check exact indicator values as well as the expected working timestamps.

## Results

The final base and candidate runs each completed **12 cases**. The comparison records **334 passing checks**, **24 actual TradingLoop analyses**, and **10 actual strategy evaluations**: one in the base full-REST case and nine in the candidate. Fourteen analyses stopped at the real warmup gate. Complete receipts are `base-next-decision.log.gz` and `candidate-next-decision.log.gz`; `comparison.json` classifies every case.

| Case | Base next working bars | Candidate next working bars | Executed result |
|---|---:|---:|---|
| No cache; 8 REST bars | 9 | 9 | Both refuse at warmup; unchanged |
| 160 native prefix bars; 8 REST bars | 9 | 169 | Base warmup refusal; candidate reaches real evaluation |
| Same native cache in reverse order | 9 | 169 | Candidate has identical indicators to sorted-cache case |
| Full 250-bar REST window | 250 | 250 | Same indicators and working count |
| 400 cached bars; 8 REST bars | 9 | 250 | Candidate working view remains bounded; requested older retained history stays separate |
| Cache contains stale overlapping REST prices | 9 | 169 | REST overlap wins; stale cached prices do not enter candidate working inputs |
| Newer existing history-only observations | 9 | 169 | Candidate promotes and preserves all 52 rows actually retained by the real history policy |
| Newer native observation arrives during REST | 9 | 169 | Newer native close is preserved; indicator result matches chronological reference |
| Cache belongs to another broker | 9 | 9 | Unrelated slot is absent to this scope; unchanged |
| Invalid origin in requested cache slot | 9 | 9 | Whole slot rejected; unchanged |
| Hydrate same inputs twice | 9 | 169 | Candidate working/indicator snapshot is unchanged by repetition |
| Separate 1m, 5m and 15m frames | 9 | 49 | Candidate restores each frame independently; only active 15m receives the next bar |

All twelve candidate cases exactly match the chronological reference indicators. Working rows are sorted, unique, capped at 250, and re-scoped to the active account. Root and per-symbol indicators agree. Hydration does not advance `lastDecisionCandle` or claim native-feed recovery through `lastNativeData`.

In the ordinary 160+8 case, the base’s next snapshot has RSI `null` and EMA200 `100.08548232803025`; its actual analysis records `reason: warmup`, `priceHistory: 9`, `required: 15`, and no strategy evaluation. The candidate has RSI `87.20370989158367`, EMA200 `98.00248109486941`, 169 bars, and reaches the actual evaluator, which selects an `EMASMACrossover` buy in this synthetic series. That evaluation is not an executed order or a profitable-trade claim.

## Causal source evidence

- `run-empire-v2.js:1567-1586`: candidate chooses the newest working timestamps across existing working rows, older valid cache and incoming REST; older excess remains history-only. A promoted already-retained row preserves the newer observation.
- `run-empire-v2.js:1849-1859`: REST rows are normalized, validated, sorted and bounded before the restore caller receives them. Empty/invalid REST remains outside this candidate’s successful restoration path.
- `run-empire-v2.js:1866-1877`: native cache is restored before REST history is published through the same processor.
- `core/CandleStore.js:299-329`: native cache admission requires matching broker/symbol/timeframe, completed known-native provenance and valid OHLCV/timestamps. Its market-history key is deliberately account-independent.
- `core/CandleStore.js:77-104,136-141`: ordinary working retention and requested strategy retention are distinct views. The configured SmartMoneySweep policy retains only qualified history-only rows; it does not preserve every arbitrary seed.
- `core/CandleProcessor.js:450-504`: actual historical publisher preserves newer same-scope observations, merges into the real store, updates indicators and signal consumers, and leaves cache-only rows out of working indicators.
- `core/TradingLoop.js:1030-1062`: next-decision snapshot captures real working history, indicator snapshot and completed retained strategy history.
- `core/TradingLoop.js:1353-1406`: working count governs warmup; eligible decisions then feed captured history/indicators into the actual data gatherer and strategy evaluator.
- `run-empire-v2.js:989-1032`: source inspection connects completed native bars to decision capture and the queued trading cycle; this callback itself was not executed in the fixture.

## Named limits and unchanged behavior

This is isolated source/behavior evidence. It does not establish production activation, broker history availability, event-loop scheduling under load, live callback ownership, network recovery, downstream order admission, fills, P&L, or customer-visible dashboard behavior. The sentinel stops before trading execution. The fixture supplies successful normalized REST observations and does not exercise the failure branch that quarantines a symbol after a missing/invalid REST response.

The cache cannot invent missing history. Absent, wrong-broker or invalid-provenance slots leave short REST inputs short, and the real warmup block still applies. The review did not exhaust every cache-corruption shape; schema/timestamp/OHLC checks beyond the executed invalid-origin contrast are source evidence only. The tests cover one symbol and three isolated timeframes, not every registered instrument/frame combination.

Promoted market history takes the current account scope while preserving venue/symbol/frame identity. This follows the existing account-independent cache contract; it is not restoration of an old account’s positions or strategy state. The `historyComplete` field in the hydration frame receipt still describes REST count versus request size; it is not a universal declaration of all strategy readiness. Strategy history remains subject to its existing qualified-bar requirements. A bounded native cache restart is not proof of equivalence to a process that accumulated indicators over an arbitrarily longer lifetime.

No candidate-introduced defect was reproduced. The base’s missing working inputs are repaired in the demonstrated trigger. No fabricated incident, calibration claim or universal correctness guarantee is asserted.

## Reproduction

From the repository root, run the following with `candidate` or `base`:

The compact delivered packet may omit `fixtures/source-variants.json`. Rebuild it first with `python3 ogz-meta/inbox/codex/2026-12-23/native-history-working-review/fixtures/rebuild-source.py`. That script reads the published base through Git, applies the kept runner diff in a disposable directory inside this packet, verifies all source hashes, and reproduces the exact source-payload digest. It does not mutate Git/index or production files. This rebuild was executed successfully against the original payload digest.

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/native-history-working-review/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/native-history-working-review/fixtures/source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-23/native-history-working-review/fixtures/review.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-23/native-history-working-review/fixtures/source-variant.py \
  candidate node ogz-meta/inbox/codex/2026-12-23/native-history-working-review/fixtures/review.cjs
```

The saved receipts can be checked without importing trading modules:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/native-history-working-review/fixtures/compare.py
```

Its exact summary is:

```json
{"checksPassed":334,"casesPerVariant":12,"actualTradingLoopAnalyses":24,"actualStrategyEvaluations":10,"verdict":"No blocker reproduced in the frozen candidate within native-history restoration and next-decision input scope"}
```

## Preservation and fixture corrections

Only this assigned review directory was written. No production/shared-document, Git/index, runtime, paid-model or external-broker mutation was made. `preservation-before.json` and `preservation.json` record source preservation and parent delivery concurrency. No previous review packet was modified.

Preserved setup receipts disclose three harness mistakes: missing `config.dataFeed`, uppercase `BUY` passed to the lowercase internal direction gate, and an incorrect named-module import. Each was corrected in the fixture. Early complete receipts also preserve the initially overbroad expected retained seed and the redundant direct evaluator invocation. The final receipts supersede those exploratory outputs: reference construction now uses the rows that the real retained-history owner actually kept, and the next TradingLoop analysis owns the first and only evaluation. The receipt comparison’s initial warmup assertion was corrected to read TraceSpine’s actual `fields.reason` envelope; no production rerun or source repair was required for that parser correction.
