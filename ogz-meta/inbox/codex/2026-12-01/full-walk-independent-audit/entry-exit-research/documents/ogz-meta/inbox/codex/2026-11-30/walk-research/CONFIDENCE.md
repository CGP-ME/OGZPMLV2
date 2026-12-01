# Confidence and selection: repair the producing strategies

Date: 2026-11-30. Baseline: `078e83edc38015e0cab58f7945c9324ee17829f2` on `codex/archive-legacy-env`, with preserved inherited edits. Research by an explicitly dispatched Astra Max; synthesis and source checks by the parent. References describe the working source in `source-manifest.json`. This report proposes policy and implementation; it does not approve either or demonstrate better trading results.

## The practical answer

Keep the existing strategies, attribution and selector. Have each candidate explain its score and supporting evidence at its producer, then compare candidates in Trey's order: confidence, confluence, potential upside. Do not place a score-conversion adapter downstream and pretend that it establishes comparability.

The current numbers are heuristic scores. A common range does not make an EMA score of 0.8 equivalent to a momentum score of 0.8, and neither is established as an 80% chance of profit. Renaming the field improves honesty but does not solve comparability. A common scoring policy requires agreement; a probability requires a defined outcome and empirical calibration. The mechanical selector repair can be prepared without building an entire statistical platform first.

## Current producer and consumer evidence

| Behavior | Source and consequence |
| --- | --- |
| Score attribution exists | `core/StrategyOrchestrator.js:266-283` retains base confidence and an exact nonnegative selection score. Existing receipt repairs should be preserved. The attribution begins after strategy-internal formulas and wrapper additions, so its base is not necessarily an unmodified primitive signal (`:1596`, `:2382`). |
| Different recipes share one numeric range | `modules/EMASMACrossoverSignal.js:332` combines agreement and bonuses; `modules/SmartMoneySweep.js:311` maps penetration to tiers; `modules/NoWickImbalance.js:360` emits a configured constant after qualification; `modules/TimeSeriesMomentum.js:126-130` scales absolute trailing return. No calibration evidence was found in these recipes. |
| Exact ties still use candidate order | `core/StrategyOrchestrator.js:2823-2836` selects `qualified[0]` and reports equal scores as existing candidate order. Earlier sorts contribute to that order; it is not accurately described as simply registration order. |
| Current confluence is computed after selection | `core/StrategyOrchestrator.js:2875-2884` counts qualified strategies in the winner's direction, includes the winner and uses the count for sizing. It cannot distinguish two tied candidates in the same direction. |
| Final exit economics are built after selection | `core/StrategyOrchestrator.js:2886` materializes the winning contract. There is no equivalent complete losing-candidate payoff comparison before the winner is chosen. `core/OrderExecutor.js:2390` computes maximum target distance for entry caps, not expected net return. |
| Confidence affects money | Public confidence is bounded and exported as a percentage (`core/StrategyOrchestrator.js:3006-3014`), converted back to a fraction (`core/TradingLoop.js:1382`), used by enabled confidence sizing (`core/OrderExecutor.js:3287`), and can adjust tiered targets (`core/PolicyBuilder.js:421-445`). A probability migration must include these consumers. |

The selection behavior is also present in HEAD; the inherited orchestrator difference is whitespace. Inherited configuration changes alter fee modeling, exposure settings and exit invalidation, so any future economics comparison must identify the exact configuration. Neither a source setting nor this report proves the active runtime profile.

## Keep four meanings distinct

| Quantity | Meaning |
| --- | --- |
| Setup strength | How a candidate satisfies a declared strategy recipe. Its contributions can be audited now. |
| Calibrated probability | Estimated frequency of a precisely defined outcome, such as a completed trade finishing net positive under its own exit policy. Not established by the current formulas. |
| Expected net value | Probability-weighted net payoff across outcomes. A target's distance is insufficient. |
| Risk comparison | Return relative to a stated risk measure, exposure and horizon. Planned reward/stop distance is useful but is not expectancy, Sharpe ratio or guaranteed maximum loss. |

Calibration is about observed outcome frequencies, with calibration observations separate from fitting. Ranking or classification performance alone does not ensure accurate probabilities. These primary sources do not supply a universal conversion for OGZ's scores: [scikit-learn calibration](https://scikit-learn.org/stable/modules/calibration.html), [Niculescu-Mizil and Caruana, 2005](https://icml.cc/Conferences/2005/proceedings/papers/079_GoodProbabilities_NiculescuMizilCaruana.pdf).

## Smallest useful candidate contract

Extend existing owners with facts needed by the comparison, without introducing another controller:

1. **Identity:** strategy, symbol, direction, candidate timeframe, decision candle end, account/execution scope and recipe/configuration identity.
2. **Score reconstruction:** stated meaning, original producer score, actual contributions, exact final selection score and public display value. Preserve the existing attribution boundary and improve the detail supplied to it.
3. **Supporting evidence:** source timeframe and candle end, the strategy's confirmation predicate, support/conflict/unavailable result, and whether it already contributed to the score. Direction is a fact, not an inference from profitability.
4. **Payoff facts:** intended entry basis and order semantics, actual stop/target or trailing policy, partial-exit fractions, costs and units. Reuse `ExitContractManager` and `PolicyBuilder`; the compared plan must be the plan executed.
5. **Comparison receipt:** which key selected the winner, actual compared values and meanings, and unavailable comparisons. Preserve producer-owned rejection reasons in the existing TradingLoop receipt path (`core/TradingLoop.js:314`).

## Higher timeframes and confluence

`modules/MultiTimeframeAdapter.js:270-287` already filters each decision snapshot by candle end and execution scope. Its combined score then uses all ready frames (`:389`), not exclusively frames higher than the candidate. Its `confidence` is trend agreement (`:464-466`), not probability of trading profit. This combines indicator evidence; it does not construct or aggregate broker candles.

RSI's fixed 1h adjustment at `core/StrategyOrchestrator.js:1438-1452` does not compare 1h to the candidate timeframe. It can therefore influence a 4h candidate, but cannot truthfully be called higher-timeframe confirmation for that candidate. The configured seven observation frames and five entry frames are at `config/settings.json:3580`; among them only 1d is higher than a 4h candidate.

Strategy-specific MTF adjustments and the common booster are separate mechanisms. The paper profile enables their controls, but the inspected built-in common-booster opt-ins are false (`core/StrategyOrchestrator.js:1225`, `config/settings.json:374`). This research does not establish universal current double boosting. A new confluence comparison must identify evidence already used by a strategy, rather than quietly counting it again as independent support.

Confirmed higher-frame evidence must have been available at the decision time. TradingView documents repainting from developing higher-timeframe values; that supports the timing requirement, not a claim that HTF confirmation will improve OGZ returns. [TradingView documentation](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/).

## Decisions to settle, one at a time

| Decision | Research recommendation; not an approved new policy |
| --- | --- |
| Meaning of highest confidence | Keep the exact current rank explicitly identified as a heuristic policy score until a shared policy or calibrated outcome meaning is established. Do not claim renaming repairs comparability. |
| Definition of a tie | Start with equality of exact selection scores. Equal rounded/capped display percentages are not proof of a tie. A near-tie band would require a separately justified policy. |
| Confluence | Use candidate-specific confirmations, with genuinely higher, completed frames identified explicitly. Agree how conflicts and unavailable evidence participate, and where existing MTF score adjustments belong. Do not silently add a multiplier or automatic veto. |
| Potential upside | Compare a planned net target-scenario return as a percentage of common notional only where contracts make it comparable. Display stop distance/reward-risk separately. Dollars depend on sizing; reward-risk changes the objective; neither is expected value. |
| Equal or unavailable final comparison | The current candidate-order choice is observable behavior, not the requested confluence/upside policy. Record it honestly until Trey agrees the unresolved case; this research does not install a new fallback. |

Not every strategy has a fixed target: `modules/TimeSeriesMomentum.js:134-159` emits a trailing policy with null take-profit, while ORB calculates geometry from its intended entry (`modules/OpeningRangeBreakout.js:491`). Inventing a current-price target for either would create false economics. Existing policy/contract owners (`core/PolicyBuilder.js:524`, `core/ExitContractManager.js:984`) should supply the comparable facts or identify why a comparison is unavailable.

## Delivery sequence and proof

First expose the score meanings and contributions at their producers. After the comparison choices are agreed, implement the ordered comparison in the existing orchestrator, repair relative-frame interpretation at its producer, and materialize finalist payoff facts through the existing contract owners. Calibration remains a distinct empirical task supported by truthful completed outcomes; it is not a substitute for this source repair.

Required behavioral receipts:

- Contributions reconstruct the original and exact final scores; fractional confidence, display percentage and price-return units remain distinct.
- Unequal first-key scores preserve priority. Exact ties exercise confluence, then upside. Capping/rounding does not manufacture ties, and unresolved comparisons explain the actual selection.
- Higher-frame evidence is strictly higher, closed, timely and in scope. Repeated evidence is identifiable; unavailable evidence is not agreement.
- The selected candidate's compared plan reaches execution unchanged, including long/short direction, entry basis, partials, costs and trailing/no-target cases.
- Rejected candidates are recorded as unselected candidates, not fabricated losing trades.

Executed winners are a selected subset of candidates. Applying the selective-labels concern to OGZ is an inference from that selection structure, supported by the [primary selective-labels research](https://cs.stanford.edu/~jure/pubs/contraction-kdd17.pdf). Shadow/replay outcomes must remain labeled simulated and use each candidate's own exit/cost policy.

Later probability evaluation should use chronological fitting/calibration/evaluation and prevent outcome information crossing partitions. A sample gap alone does not understand trade exit intervals. Record attempted variants and compare against the existing selector under declared costs. See [TimeSeriesSplit](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html), [backtest-overfitting research](https://www.davidhbailey.com/dhbpapers/backtest-prob.pdf), and this packet's validation report. No universal sample threshold, coefficient or profitability claim is justified here.

No production edits, probes, backtests, bank access, provider calls or runtime operations were performed for this lane. This is source evidence and a proposed repair/proof plan.
