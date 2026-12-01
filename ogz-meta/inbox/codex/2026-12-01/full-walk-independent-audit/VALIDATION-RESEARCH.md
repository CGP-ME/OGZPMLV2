# Quantitative validation references

Parent research, December 1, 2026, for the later confidence/learning/backtest discussion. This note is not a scoring policy, a production repair or a claim about how all professional firms trade. First-pass source investigators were not given its conclusions.

## What the sources establish

| Question | Evidence | Limit |
| --- | --- | --- |
| Does a number called confidence automatically mean a win probability? | Calibration concerns the relationship between a forecast probability and observed outcomes. Guo et al. demonstrate that even accurate neural classifiers can have unreliable probability estimates. [On Calibration of Modern Neural Networks, ICML 2017](https://proceedings.mlr.press/v70/guo17a.html) | The experiments are image/document classification, not this bot's trading strategies. They do not validate temperature scaling or any other transformation for OGZPrime. |
| How can claimed probabilities be evaluated? | Proper scoring rules evaluate a stated probability distribution against what subsequently happens; examples include quadratic/Brier and logarithmic scores. [Gneiting and Raftery, JASA 2007](https://sites.stat.washington.edu/raftery/Research/PDF/Gneiting2007jasa.pdf) | A forecast needs a defined event and trustworthy observations. A good probability score alone does not establish profitable trades or correct execution costs. |
| Is choosing the best-looking historical configuration sufficient? | Bailey and López de Prado describe performance inflation from selecting among repeated trials, and from non-normal returns. Their Deflated Sharpe Ratio addresses those issues. [The Deflated Sharpe Ratio, 2014](https://davidhbailey.com/dhbpapers/deflated-sharpe.pdf) | This does not authorize adding DSR to production or create a universal sample threshold. It supports keeping the trial history and separating selection from evaluation. |
| Does sharing strategy code make a backtest equivalent to live execution? | LEAN documents separate models for fills, slippage, fees, buying power, settlement and short availability. Its live order documentation describes asynchronous broker fills. [Reality-modeling concepts](https://www.quantconnect.com/docs/v2/writing-algorithms/reality-modeling/key-concepts), [Trading and Orders](https://www.quantconnect.com/docs/v2/writing-algorithms/live-trading/trading-and-orders) | This is evidence from one platform, not an industry-wide mandate. It does not justify copying its defaults into OGZPrime. |

The paper abstracts/introductions and the cited official documentation sections were consulted for these bounded claims. This is not an exhaustive literature review, a reproduction of those papers or a profitability evaluation of OGZPrime. No paid research service was used.

## Application to the forthcoming discussion — parent inference

Keep three meanings separate: the strategy's setup score, an empirically supported probability of a defined outcome, and the money gained or lost after execution costs. A high value in one does not establish either of the others. The source audit must show which meaning each producer actually implements before a common comparison rule can be chosen.

The outcome definition must specify direction, entry timing, exit policy and costs. A partial exit or an unrelated strategy's result cannot silently become the outcome for that prediction. Evidence used to choose a formula must be distinguished from later evidence used to evaluate it. Retain all examined alternatives and failed runs rather than reporting only the winner.

These are validation obligations, not an instruction to build a new scoring service. A documented heuristic can remain a heuristic. Calling it a probability requires empirical support; adding a percent sign or rescaling its range does not supply that support. The exact confidence, confluence and payoff rules remain Trey's decision after the current producers and their receipts are understood.

What was done: collect limited primary evidence relevant to truthful confidence claims and historical validation. What was not done: fit a model, select numeric weights, run a strategy backtest, inspect private trading history or change any bot behavior. Remaining work: compare the independent reports, settle the intended score meaning and prove the chosen behavior with trustworthy outcomes.
