# Stop 3: select exact-score ties using each strategy's higher-frame evidence

December 10, 2026, Pacific. Branch `codex/archive-legacy-env`. Base
`cae00ddd33faecc380632adfcd2627e9d2bbf1bc`; the initial reviewed source tree is
`dad6b00d09c1d745db0c17f5b127a60c0109d73b`. The source identities and neutral review
question are retained in [review-source.json](review-source.json). The qualified
working source includes inherited consumer/configuration edits identified in the
[854-file manifest](fixtures/sources-after.json); it is not represented as a clean
HEAD-only runtime.

## Problem, producer and correction

Every admitted candidate passes `StrategyOrchestrator._evaluateEntryConfirmation`
before the sole `results.push(candidate)`. That producer computes an integer count
from actual `confirmed` checks and keeps unavailable/not-applicable evidence separate.
The old selector discarded that distinction on equal ranking scores and used candidate
order. Its narrator was called before qualification with the first displayed candidate.

The existing selector now orders qualified candidates by exact uncapped ranking score,
then their own higher-timeframe confirmation count. It does not recompute indicators,
round the comparison to displayed confidence, invent missing values or add a new guard.
The selected owner's direction, sizing policy and exit contract continue downstream.
Supporting-strategy explanations exclude the selected object explicitly.

`decisionAttribution.selection` records the qualified/selected flags, threshold,
winner, comparison basis, remaining tied strategies and pending tie-breaker. The
existing TradingLoop serializers retain it in autopsies and completed-position
ledgers. Rejection reasons distinguish a lower score, fewer confirmations and an
unresolved tie. The narrator receives the qualified winner and emits `winner: null`
when no candidate qualifies; the dashboard renders its `text` field.

When both score and confirmation count tie, existing candidate order remains and the
receipt explicitly reports `candidate_order_unresolved_upside` with
`pendingTieBreaker: potential_upside`. Trey left the upside comparison for the
strategy-owned exit/backtest work. A configured target is not treated as expected
profit. This change completes the confirmation comparison, not the entire selector
rule or Stop 3.

Counts are the number of confirmations under each owner's chosen policy, not a
normalized percentage or calibrated quality score. Configured frames/check methods
therefore affect ties even when the provisional minimum/score bonus are zero and the
size multiplier is one. No configuration value changes in this repair.

## Actual behavior receipts

The [observation fixture](fixtures/observe.cjs) uses synthetic candles and proposal
callbacks through the existing extension API. It calls the real MTF producer,
orchestrator, narrator with an observation-only WebSocket sink, TradingLoop ledger
serializers, autopsy writer/readback and entry planner. It does not submit orders or
claim to demonstrate built-in signal generation.

| Observation | Before | After |
| --- | --- | --- |
| Higher score with fewer confirmations | Higher score wins | Higher score still wins |
| Equal score: buy has 3 confirmations; first short has 0 | First short wins | Buy wins |
| Same buy/short proposals registered in reverse order | First buy wins | Same buy wins |
| Bearish mirror: short has 3; first buy has 0 | First buy wins | Short wins |
| Same direction: first owner has 1 confirmation; second has 3 | First owner wins | Second owner's size and exit contract follow it |
| Equal score/count, different targets | Candidate order | Candidate order, explicitly unresolved upside |
| All higher inputs missing with minimum 0 | Candidate order | Explicit unresolved tie; 3 unavailable checks retain null values |
| Both candidates below qualification threshold | HOLD but narrator names a leader | HOLD and narrator has no winner |

All eight observations completed before and after. [before.json](before.json) and
[after.json](after.json) retain actual candidates, comparison inputs, narrator
payloads, rejection reasons, persisted competitors and entry plans. The same-direction
case verifies the second owner's 1.25 fixture multiplier and its own 3% fixture target;
neither value is a production configuration edit or recommended setting.

The [native replay comparison](replay-comparison.json) uses the previously retained
broker-native RIOT 15m input through the existing production Matrix runner: **256
candles and 39 completed positions in each build**, 295 persisted records each,
all 25 compared economic fields equal, no accounting mismatches. The after run checks
the selection receipt in every completed-position ledger. Both runs record the same
negative $18.33929749999939 net result on the synthetic account; this is mechanism and
accounting evidence, not profitability. The native replay is single-strategy; the
positive tie-break effects are established by the separately identified controlled cases.

Both retained replay logs also contain 15 unavailable feature-vector messages (and
their pattern-feature counterparts), 39 trade-quality warnings and offline TRAI
provider DNS failures. The reported execution/processing/window-end failure arrays
are empty, but that does not erase these log warnings. The counts match across both
builds; this comparison does not establish working TRAI/features or strategy quality.

Every helper ran through `python3 scripts/test-isolated.py`. Untracked probes and
inputs were explicitly supplied with `--fixture`; real state, credentials, journals,
PM2 sockets, learned banks and broker access were absent. Full replay output remains
under private local evidence; published comparisons retain its hashes. No Jest suite
or new production module was added.

## Reproduce

Run from the repository root. Supply each input explicitly:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-10/confirmation-selection/fixtures/observe.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-10/confirmation-selection/fixtures/sources-after.json \
  -- node ogz-meta/inbox/codex/2026-12-10/confirmation-selection/fixtures/observe.cjs after
```

The fixtures intentionally reject a source-manifest mismatch. Later repository
changes require a new dated manifest and receipt; do not relabel this evidence as
proof of a later build. `replay.py` additionally requires `market.json` and
`replay-plan.json`; before-replay restoration uses the two original source bodies in
`before-source.json` only inside the disposable sandbox.

## Review, delivery and activation

The independent, fully aligned native Astra Max reviewer returned
[`no_break_found` for the pinned source behavior](review.md) under Trey's authorized
Mercury exception, with the existing upside/calibration/inherited-source limitations
kept explicit. Its initial request supplied one behavior and source identity, not
the author's findings, preferred answer or before/after receipts. The actual behavior
proof is the separate evidence above, not the review label.

Source delivery was confirmed at `0c05e2ac6432e117a3c272fa3746e6c0d6b082f5`.
The [separate paper activation](activation/README.md) restarted only the bot at
02:16 AM PST and verified its canonical configuration, preserved position/journals,
six natural analyses joined to saved records, and authenticated delivery of all
144 entry-confirmation settings. The observation contains no new candidate, tie
or fill; positive tie behavior remains established by the controlled cases above.
History and pattern-retention limitations remain explicit in the runtime receipt.
