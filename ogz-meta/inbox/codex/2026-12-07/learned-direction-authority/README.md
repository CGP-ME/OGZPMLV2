# Learned history no longer originates trade direction

Trey clarified that a market pattern remains shared evidence, and that a favorable history may support qualified, configurable sizing. Historical success does not authorize buy/sell or automatically raise strategy-ranking confidence. This first repair removes the two direction conversions at their producers. Sizing qualification remains a separate implementation step.

## Production change

- `core/UnifiedPatternMemory.js`: `evaluatePattern` returns a non-directional observation for known, unknown and harvest-only queries. The score and history remain available; `directionAuthority: none` explicitly identifies the absence of trading authority.
- `core/EnhancedPatternRecognition.js`: the optional fast/scalper path no longer infers direction from the sign of average P&L. The checker carries the authority and score-meaning fields into its observation. Updated the module's outdated description of the learning flow.
- `config/internals.json`: removed the two buy/sell confidence thresholds whose only readers were the retired direction conversion. No replacement thresholds, wrapper, gate, throw or separate bank was introduced.

Named directional candle patterns still use the existing CandlePattern candidate selection. No strategy selector, entry threshold, sizing formula, exit policy, accounting writer or learned record was rewritten. This repair does not change the existing historical-score formulas or validate them as calibrated win probabilities.

## Before/after evidence

The same isolated fixture executes the real FeatureExtractor, UnifiedPatternMemory, EnhancedPatternChecker and registered CandlePattern candidate method. It supplies synthetic completed outcomes and observations under RSI/EMA labels, long/short directions and winning/losing/mixed/flat histories, plus unknown and insufficient histories: 18 histories through normal, fastPath and scalperMode routes.

Before the repair, winning-short history yields a buy candidate and can displace a supplied bearish named-pattern candidate. After the repair, learned history alone produces no directional candidate on all three routes. Supplying each bullish or bearish named candidate alongside the history preserves that candidate's original direction and score. Each after-run makes 108 such comparisons. These named signals are synthetic inputs to the actual candidate method, not claims that the candle detector generated them naturally.

The checks ran against both the inherited working source and the exact staged candidate, which excludes the ten inherited modifications. All 854 eligible source identities were verified before imports and after evaluation. History stays unchanged during queries. Historical scores/counts agree across runs after excluding observation clock metadata and allowing numeric roundoff up to `1e-12`; the largest observed difference is recorded in [RESULTS.json](RESULTS.json). The source tree and its three changed-file identities are in [SOURCE-REVIEW.json](SOURCE-REVIEW.json).

Artifacts: [before](BEFORE.json), [working after](AFTER-WORKING.json), [staged after](AFTER-CANDIDATE.json), [fixture](fixtures/authority.cjs), [candidate source inventory](fixtures/candidate-identity.json), [exact commands and output custody](VERIFICATION.json), and [independent review](REVIEW.md).

The first baseline attempt omitted `exitReason` on the single-outcome synthetic input. The fixture was corrected, and real observation writes were added to reach the optional shortcut. An initial comparison also included observation timestamps/ages and floating-point decay rounding; its stated exclusions/tolerance correct that comparison without changing production. Original logs remain private.

## Reproduction

Working-source command, with the source identity refreshed for the exact bytes under investigation:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-07/learned-direction-authority/fixtures/working-identity.json \
  --fixture ogz-meta/inbox/codex/2026-12-07/learned-direction-authority/fixtures/authority.cjs \
  -- node ogz-meta/inbox/codex/2026-12-07/learned-direction-authority/fixtures/authority.cjs \
  ogz-meta/inbox/codex/2026-12-07/learned-direction-authority/fixtures/working-identity.json after
```

The recorded inventories intentionally reject later source drift. The staged run adds `fixtures/candidate-files.json` and `fixtures/candidate.cjs` to the launcher; the latter restores staged versions of inherited differences only inside disposable isolation before all-source verification. The source payload remains local to avoid committing large duplicate source copies. Its hash and the exact command are retained in the verification record.

## Limits and next work

These are actual producer/candidate behavior receipts, not full strategy competition, sizing, execution, broker fills, browser or profitability proof. The fixture uses one synthetic feature record in paper-stock/1m scope. DTW-match and harvest-only branches are source-reviewed, not executed here; mixed outcomes alternate wins/losses within one strategy/side case. The before run uses the inherited working baseline. No new Jest cases, provider calls, real bank writes or runtime activation are part of these isolated runs. Historical score/denominator issues, comparison semantics, durable delivery, record admission/retention, harvest contracts and other receipt/display gaps remain individually tracked in the [Hermes reconciliation](../learning-review-intake/README.md).

The configurable sizing integration has not been added. The existing optional shortcut's statistics and no-match score remain unchanged and must not be taken as qualified sizing evidence. Existing `highConfidenceSignals` counters count historical scores, not actionable candidates or entries. No learning score is promoted into a newly applied size multiplier by this repair. Source delivery and subsequent paper activation have separate receipts.

## Delivered activation

Source repair `3e572a27` was pushed and loaded into paper runtime on December 7 UTC. The [separate activation packet](activation/README.md) records source/configuration identity, the fixed natural-analysis window, preserved position/history, recovered restart diagnostics and the still-open DECISION_SKIP timeframe-attribution mismatch. It does not close configurable sizing or Stop 3.
