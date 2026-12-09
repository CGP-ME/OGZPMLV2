# Stop 3: winner-selection reproduction and repair boundary

December 9, 2026 UTC. Branch: `codex/archive-legacy-env`; inspected HEAD:
`8fe771f1d9dc5d6751081959b8091ef189d7b91f`, with the ten inherited working edits
identified in `source-identity.json`. Trey authorized tracing, reproducing and
repairing the next Stop 3 problem, with material new decisions surfaced.

**The tie defect is reproduced; a production repair is not yet applied.**
Equal exact ranking scores select the first candidate. Neither the supplied
higher-timeframe evidence nor another candidate's larger fixed target resolves
the tie. This is a mechanism observation, not a claim that the unselected trade
would have made more money.

## Executed evidence

The [receipt](before-working.json) comes from the real
`StrategyOrchestrator.evaluate`, real per-frame MTF calculations on synthetic
candle streams, both
TradingLoop competing-strategy serializers, the decision schema and actual
autopsy-file write/readback, all inside the mandatory helper isolation. Ten
synthetic candidate scenarios completed. All 854 eligible source-file hashes
matched before and after the run. The fixed-target fixtures use explicit
strategy exit hints; they do not change production configuration.

| Input | Observed result |
| --- | --- |
| Higher 0.9 score first, then 0.8 | Higher score is selected. The source trace, not this ordering alone, establishes the score comparator. |
| Equal-score sell first, buy second; bullish 30m/1h/4h/1d evidence for a 15m decision | The sell candidate wins by order. |
| The same opposite-direction candidates reversed | The buy candidate wins by order. |
| Equal-score buys with 1% and 3% target distances | The first candidate wins; reversing order changes the winner and its selected contract. |
| Equal-score shorts with 1% and 3% target distances | The first candidate wins. |
| A trailing-only TimeSeriesMomentum candidate first | It wins with `tpMode=off` and a null target. There is no finite target to compare. |
| Missing MTF evidence, or otherwise equal candidates | Existing candidate order wins. |
| Both scores below the configured threshold | HOLD, no winner and no exit contract. |

The initial candle fixture produced bullish trends but a **neutral composite
MTF score**, because its RSI/Bollinger contributions offset trend/MACD. That run
is retained privately. The final fixture adds oscillation to its synthetic
uptrend; the real calculator then produces bullish signals on every frame and
a composite score of `0.30000000000000004`. This is input construction for a
reachable comparison, not tuning production indicators. Both runs completed;
the first does not prove a positive composite-MTF comparison.

Invocation used for the retained final receipt:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-09/stop3-winner-selection/fixtures/observe.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-09/stop3-winner-selection/fixtures/source-manifest.json \
  -- node ogz-meta/inbox/codex/2026-12-09/stop3-winner-selection/fixtures/observe.cjs before
```

The manifest pins the inspected working source, including inherited bodies; it
is not a claim that a later checkout reproduces this run automatically. No
production function was replaced. Synthetic strategy callbacks were registered
through the existing extension API. `MarketRegime` is deliberately registered
by that fixture even though it is disabled as a built-in in the paper profile.
No real strategy signal, broker order, fill, live activation or profitability
was demonstrated. The fixture does not run Jest or access operator state.
The synthetic callbacks also do not exercise the different built-in
strategy-specific MTF rules. The demonstrated bullish input is calculated
shared MTF context, not proof of a strategy-specific confirmation comparison.

## Existing ownership and the missing decision

- **Selection:** `core/StrategyOrchestrator.js:2613–2627` chooses
  `qualified[0]` and records the actual candidate-order reason. The score is an
  uncapped ranking value; equal rounded/displayed confidence is not an exact tie.
- **Higher-frame data:** `modules/MultiTimeframeAdapter.js:270–287` captures
  same-scope candles closed by the decision time. `:389–447` calculates a
  weighted, mixed-indicator value per frame. This is evidence available to
  selection, but the combined score is not a strategy-specific confirmation
  definition and includes the entry/lower frames when they are ready.
- **Existing strategy rules:** `core/StrategyOrchestrator.js:1159–1345` and
  `modules/RSIStrategy.js:165–191` contain different MTF predicates and effects.
  Some add to ranking; some annotate a conflict; some are disabled. These must
  not be silently reinterpreted as a common confirmation count or enabled by
  this repair.
- **Exit plan:** `core/StrategyOrchestrator.js:2678–2747` resolves the selected
  candidate's structural/hint/ATR inputs through
  `core/ExitContractManager.js:983–1093`. It happens after selection. A tie
  comparison needs the corresponding finalist plans from these existing owners,
  not another guessed target formula downstream.
- **Actual policy:** `core/OrderExecutor.js:2610–2630` builds the frozen policy
  from that contract using `core/PolicyBuilder.js:524–567`. Optional partials,
  target adjustments, costs and trailing exits mean a target distance is not
  automatically expected net profit. A missing target must remain unavailable,
  rather than becoming zero or an invented future price.
- **Receipts:** `core/TradingLoop.js:333–343,399–418` preserves producer-owned
  rejection reasons. The narrator is called before final qualification at
  `core/StrategyOrchestrator.js:2599–2607`; a new selector must supply its actual
  chosen candidate to that consumer. Supporting-strategy text currently uses
  `agreeing.slice(1)` at `:2756`, also assuming the winner is first.

Trey's ordered rule is confidence, then confluence, then potential upside.
The initial combined question proposed strategy-specific higher-frame
confirmations, supported planned-return facts and an explicit unresolved-tie
receipt. That proposal was not approved or implemented.

### Operator direction: leave exit comparison open for backtesting

On December 9, Trey asked to leave this open and test different exit types during
backtesting. He considered then withdrew the idea of ML choosing exits during a
trade or adding scaffolding for it. The resulting scope is:

- Leave the definition and implementation of the upside tie-break open for the
  exit-variant backtesting work. Do not call it completed or treat a fixed target
  as demonstrated expected profit.
- Retain each strategy's existing exit ownership, configured exit behavior and
  sizing behavior. This decision does not add an exit-based approval gate, an ML
  exit controller, a new sizing rule or supporting scaffolding.
- Continue the walk's mechanism checks: the chosen strategy must carry its own
  exit policy, and decisions, sizing and exits must record what actually happens.
  Choosing profitable exit settings is separate from proving that wiring.
- Keep the higher-timeframe tie comparison separately open. Deferring upside
  does not define a common confirmation metric, approve an arbitrary substitute,
  or establish that the higher-timeframe comparison already works.

Trey then specified the future experiment and corrected the first recorded
interpretation: **every strategy times every exit variant gets the full
gauntlet**, not a baseline shortlist followed by holdouts for only finalists.
Each strategy/exit configuration remains fixed through the two-year baseline,
two earlier years, two later years and cross-ticker checks. Compare complete
results within each strategy to select its own recommended default. The full
plan is linked from `backtester/README.md`.

The pipelines remain independent: after the orchestrator assigns a trade, that
strategy owns the position and its entry/exit behavior through final closure. The
experiment must not introduce shared exits/rules or hand the position to another
strategy. Entry rules and other controls stay fixed within each strategy's exit
comparison; the actual entry opportunities may differ as exits release an asset
at different times. Recommended defaults remain visible and customer-adjustable.
No exit variant, optimization metric, winning configuration or live default was
chosen here. This correction is not proof that every existing pipeline already
satisfies that independence. Periods used to select defaults must not subsequently
be described as untouched validation of those selected defaults.

Current tooling has narrower controls than an all-exit-types matrix:
`tools/backtest-matrix.py` exposes confidence/ATR/stop axes; Matrix's exit phase
skips strategies whose structural exits would ignore those controls; Parallel
has strategy-owned exit-geometry presets. These are inspected source boundaries,
not a fresh run proving all exit modes for every strategy. They do not narrow
Trey's requested coverage: missing controls must remain explicit work, rather
than silently omitting strategies or exit variants. The experiment must first
establish that each requested variant reaches its real strategy/exit owner and
is reflected in the recorded policy. This is a named future capability check,
not authorization to add a separate exit engine or shared exit rules.

This supersedes the combined policy question; it is not acceptance of its
proposed missing-evidence treatment. The existing candidate-order behavior
remains unchanged and explicitly documented. A future change still needs actual
behavior verification and source review; paper activation and live comparison
receipts remain outstanding. Stop 3 remains open.

## Review and custody

An aligned independent Astra investigated the source before receiving these
author results, under Trey's exception for unavailable Mercury. Its source
conclusion and subsequent artifact review are recorded separately in
`astra-review.md`. No paid provider call or RAG indexing was performed.
The reviewer found no blocking evidence mismatch and required the comparator
and synthetic-confirmation qualifications above. It also identified a separate
formatting defect at `core/ExitContractManager.js:1087`: the debug text converts
the intentional null target to `TP%=0.00`. The structured contract remains null
with TP off. That formatting defect is recorded as open; this investigation
does not repair it or treat the log text as a zero target.

The detailed changelog remains the primary work record. Private raw logs,
inherited changelog backup and preservation hashes are retained in this packet's
`private/` directory and are not publication artifacts. The public source
identity records hashes, paths, timestamps and the verification limits.
