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

Trey's ordered rule is already settled: confidence, then confluence, then
potential upside. The remaining question concerns **how unavailable or still
equal evidence participates**, plus a concrete confirmation/return definition.
The current question recommends existing strategy-specific higher-frame
confirmations, a planned-return comparison only when supported by the exit
rules, and an explicit record if existing order is retained because the tie
cannot be resolved. It does not authorize new confidence formulas, new strategy
predicates, arbitrary weights, zero-value substitutions or a new entry halt.

Production editing is held at this decision boundary. Source changes, atomic
delivery, paper activation and live comparison receipts remain outstanding;
Stop 3 remains open. The author has not represented this reproduction as a fix.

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
