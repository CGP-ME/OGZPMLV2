# Learned-pattern review intake and direction reproduction

## Evidence and scope

Trey supplied Hermes's learned-pattern lifecycle report on December 7 UTC. This packet reconciles its seven finding groups against current source and executes one focused direction diagnostic. It is not seven completed repairs or whole-learning-system acceptance.

The inspected build is `b404be29886f6eac435555253b6d4b2f89f834bf` on `codex/archive-legacy-env`, including the ten inherited working differences enumerated in `fixtures/source-identity.json`. The index was empty at capture. The reproduction verifies all 854 eligible source hashes before production imports and after evaluation; its result records 46 loaded project files. No production source, configuration, bank, position, journal or process was changed by this investigation.

Hermes refreshed its source to `15f5786f` at 00:53:29 UTC. Its pasted report ends at a SHA-256 table heading without the table itself. The original pasted report is retained privately, not treated as a received source manifest. Its 29 completed-outcome joins are independently reported by Hermes; this intake did not repeat those joins or independently inspect its original bank snapshots.

## What the executable diagnostic establishes

`fixtures/direction.cjs` runs the real FeatureExtractor, UnifiedPatternMemory, EnhancedPatternChecker and registered CandlePattern candidate method. Synthetic market input and completed outcomes are supplied inside the required disposable isolation environment. No winning outcome, direction, query result or candidate result is mocked.

Eight histories cover RSI/EMA, long/short and positive/negative completed results. Each has twenty uniquely identified outcomes, with a separate synthetic account scope to prevent cross-case contamination. The feature definition is produced by the actual extractor. The current minimum sample count is ten; the candidate's minimum confidence is 0.35. Those values were read, not changed.

| Recorded history, for either strategy | Learned result | CandlePattern candidate |
| --- | --- | --- |
| Twenty winning longs | Buy, confidence 1 | Buy, confidence 1 |
| Twenty winning shorts | Buy, confidence 1 | Buy, confidence 1 |
| Twenty losing longs | Sell, confidence 0 | No candidate |
| Twenty losing shorts | Sell, confidence 0 | No candidate |

The no-history control returns hold with zero confidence and no candidate. Each history was also queried with both requested directions and both strategy names: all 32 query results ignored those qualifiers. The normal checker-to-candidate producer path is tested separately from these diagnostic qualifier requests.

This reproduces a specific meaning error: historical trade success becomes a price direction. It does not show that the running bot executed one of these candidates. Candidate ranking against other strategies, downstream confidence gating, sizing, execution, fills, broker transport and profitability are outside this diagnostic. Its assertions intentionally describe the existing defect, not the acceptance criteria for a future fix.

## Seven finding groups reconciled

### F1 — historical success becomes direction: reproduced, next decision-path repair

`core/UnifiedPatternMemory.js:408–471` derives confidence from pooled outcomes. `:1170–1178` maps high confidence to buy and low confidence to sell; the exact key at `:952–957` has scope/schema/features but no side or originating strategy. `core/EnhancedPatternRecognition.js:195–214` turns that result into a pattern and `core/StrategyOrchestrator.js:1637–1658` admits a qualifying directional candidate. The isolated results above establish this handoff for the recorded source.

The completed writer already records side and strategy (`core/OrderExecutor.js:2133–2153`), so the defect is not that those facts are unavailable. The query and result do not preserve their meaning. A separate shadow learning snapshot does not contain this active CandlePattern path. No claim is made that low-confidence sell labels always execute: the tested zero-confidence cases are rejected.

Trey clarified the intended authority during this intake: a market pattern remains the same pattern regardless of which strategy notices it; a positive result means investigate further and, if suitable, potentially apply a **sizing boost**. It does not mean buy or a strategy-ranking confidence boost. He gave configurable examples of 70% historical success at 1.2x size, 80% at 1.6x and 90% at 2x, then qualified them as examples rather than a profitability claim. Existing trade/account caps still govern the final amount.

The initial proposal to restrict all comparisons to the same strategy was stronger than this defect justified and was withdrawn. The necessary repair is to preserve shared pattern evidence and the meaning of the trade outcomes, then use the existing sizing owner to assess any configured adjustment without double-counting the same evidence. No new bank, strategy partition, boost amount or production behavior was introduced by this intake. The next implementation trace must identify the existing confidence/confluence sizing and their receipts before introducing another multiplier.

### F2 — measurement comparison: source-confirmed remaining limitations

The shared extraction/schema repair is present. Its scope is layout and normalization identity, not every upstream indicator setting. `core/FeatureExtractor.js:59–77` omits the indicator engine configuration; that engine reconfigures from `indicators.engine` (`core/indicators/IndicatorEngine.js:194–205`; catalog controls in `foundation/ConfigLoader.js:2913–2943`).

`core/UnifiedPatternMemory.js:71–91,571–588` normalizes each nine-coordinate vector and permits DTW alignment between different coordinate positions. These coordinates represent different measurements, not successive samples of one time series. The comparison can therefore align unlike measurements despite matching schema. No replacement distance formula, weights, thresholds or performance effect was selected or tested here. This was an explicitly retained limitation of the previous repair, not a reversal of its compatibility fix.

### F3 — completed-outcome delivery: source gap; no new crash claim

StateManager persists accounting before returning the completed result (`core/StateManager.js:1153–1171,3948–3992`). The long/short callers then teach it to memory (`core/OrderExecutor.js:5075–5079,5708–5710`). Memory mutates counters/outcomes without checking an existing completed trade identity (`core/UnifiedPatternMemory.js:319–390`); its scheduled save is separate (`:254–261`). A hard interruption can occur between durable accounting and learning persistence. This intake did not inject a crash or repeat the accounting-level polling checks.

Existing completed-accounting economics and ordinary duplicate-fill protection are not declared broken by that gap. Recovery and idempotence must be resolved through the existing completion and persistence owners, without recalculating profits elsewhere.

The additional TRAI writer is conditional: the executor requires a correlated pending decision (`core/OrderExecutor.js:5211–5256`), while the normal loop dispatches an observer and passes null for the execution decision (`core/TradingLoop.js:1475–1476,1885–1895`). `core/trai_core.js:764–792` can pass dollar PnL into the same memory aggregate and lacks the primary completed-outcome envelope. That warrants correction before relying on that feedback path; it is not evidence that every ordinary trade is double-taught today.

### F4 — admission and retention: source issues; reported eviction not independently attributed

The snapshot reader validates the version/container but installs record bodies without full validation (`core/UnifiedPatternMemory.js:809–823`). Scope/schema handling (`:931–965`) does not establish that an arbitrary supplied schema hashes to its definition or that an imported record belongs in the opened bank. Normal producer/SessionRouter scope checks still matter; this does not establish an observed cross-bank contamination incident.

The retention comparator at `:629–638` uses `statusOrder[value] || 2`, converting the intended promoted rank of zero to two. That is a concrete ordering defect. Hermes reports one legacy outcome-bearing record disappeared during its snapshot comparison, but the original comparison artifacts were not supplied here and the report does not establish the exact deletion cause. This intake does not attribute that disappearance to this comparator.

Our separately retained activation window preserved all 304 crypto and 151 stock outcome-bearing records. Different capture windows can have different retention results. That bounded preservation claim is not a guarantee that older outcomes are never pruned.

### F5 — counts and maturity: source-confirmed ambiguity

`core/TradingLoop.js:1994–2048` attaches the same measurement to multiple detected patterns, then calls `recordObservation` for each. `core/UnifiedPatternMemory.js:287–305` increments per call and uses wall time, not the supplied candle time. Thus observations are not necessarily unique candles or completed trades. `core/PatternMaturity.js:17–58` prefers observation counts and age for its labels; maturity is not evidence of validated trading performance.

Zero-result outcomes remain in the recent outcome denominator but increment neither lifetime wins nor losses (`core/UnifiedPatternMemory.js:347–379,538–564`). No new profitability classification or maturity threshold was chosen. The report's optional fast-path claims remain source leads beyond this intake's executed normal path.

### F6 — harvested pack interface: source-confirmed mismatch, separate from replay economics

`tools/harvest-pattern-pack.js:82–99,218–224` emits strategy, confidenceTier and realized hold/exit dimensions. `core/TRAIPatternIntegration.js:148–208` has different field names/categories and requires every emitted dimension to match. `core/TRAIDecisionModule.js:194–236` supplies fraction confidence where that consumer uses percentage thresholds. An anti-pattern-only pack also returns neutral at `core/TRAIPatternIntegration.js:75–84`.

`core/BacktestRecorder.js:378–403` derives hold bucket and exit type from realized results. Those cannot be treated as known entry predictors. Merely renaming keys or dropping dimensions after selecting historical winners would not repair that information-availability error. This intake did not run a harvested-pack experiment, deduplicate a corpus or evaluate predictive value. It does not reopen previously verified replay accounting. Ordinary backtest decision reads remain explicitly disabled at `core/UnifiedPatternMemory.js:264–265`.

### F7 — receipts and display: source-confirmed misrepresentation

`core/TradeJournal.js:762–765` and `core/TradeReplayCapture.js:174–177` project patterns to name/confidence, omitting the exact measurement identity from those fields. `core/UnifiedPatternMemory.js:1178` labels even an exact match as DTW_MATCH. `core/BacktestRunner.js:618–625` reads totalWins/totalLosses that neither `getMemoryStats` nor UPM `getStats` supplies, then prints zero.

Generic learning names with recent-candle geometry can map to ml_detected (`server/dashboard-pattern-contract.js:58–67,92–113`), whose UI text says a model found repeatable structure (`public/js/panels/pattern-card.js:508–511`). An unknown measurement observation does not prove that statement. No browser rendering was exercised. Correction should use existing receipts/displays and actual meaning, not a parallel recording system.

## Timestamp reconciliation and prior repairs

Hermes's disk capture at 00:50:09 UTC had no schema-tagged records. The prior activation packet's normal persistence capture at 00:55:24 UTC contains six classified observations. The five-minute schedule explains why those two observations are compatible; neither proves a new completed outcome. The retained packet is `ogz-meta/inbox/codex/2026-12-06/pattern-feature-contract/activation/learning-verification.json`.

The completed-position net-economics handoff and shared feature identity are delivered improvements and remain credited as such. This intake does not relabel historical records, alter old open positions or treat Hermes's proposed order as automatic implementation authorization. Trey's clarification settles the false equivalence between success and buy; an adjustment still needs relevant evidence, explicit controls and a truthful receipt rather than an invented profitability value.

## Reproduction and delivery boundaries

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-07/learning-review-intake/fixtures/source-identity.json \
  --fixture ogz-meta/inbox/codex/2026-12-07/learning-review-intake/fixtures/direction.cjs \
  -- node ogz-meta/inbox/codex/2026-12-07/learning-review-intake/fixtures/direction.cjs
```

The identity fixture intentionally rejects a different source snapshot. A later repair must capture its own identity and compare behavior; editing the expected result is not repair proof. The diagnostic stores synthetic data only inside disposable isolation. No Jest cases, paid model calls or runtime activation were used.

`DIRECTION-RESULTS.json` contains the observations and loaded-file hashes. The original report and verbose run log stay private. Independent diagnostic review and preservation checks are recorded separately before this evidence-only atomic commit and push. All seven groups remain individually tracked; none is silently counted as an implemented repair.
