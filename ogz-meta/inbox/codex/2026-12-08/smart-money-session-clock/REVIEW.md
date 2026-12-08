# Independent Astra review

Reviewer: `/root/astra_backtest_commands`. No Mercury/provider calls. Trey has
authorized clean independent Astra review while Mercury is unavailable.

The parent reverified the reviewer's accepted full alignment record in local
session `01a23b56-9a7a-7a13-b98f-78e19f1698f1`, line 2355, including its complete
40-path and 51-archive-member coverage. Record SHA256:
`6baff899175b25f3f808df5b83acf088a557a5d0e59682ae4005f9889d3f9a76`
Current governing identities were refreshed, including the new changelog entries,
full Mercury usage guide and rules. The reviewer performed source and evidence
reads only; no edits, reruns, provider calls or runtime operations.

## Revised source review

Base: `86bdd276babc9972fb0a4d4e6e24443aa500c532`.
Candidate: `47dc678765f0b9c4dd8db3a4eb8c1ff4d9bae374`.

The independent question was: “How does SmartMoneySweep deriving and reusing
candle-local clock values for its configured session membership fail or cost
money in production?” The source was pinned, with reachable trigger/consequence,
file:line evidence and named gaps requested. No desired verdict was supplied.
The reviewer froze its source conclusion before reading revised result artifacts:
**no introduced reachable blocker established**.

The review traced all callers of the changed private clock surface, candle object
ownership/replacement in CandleStore, timestamp changes, configuration refresh,
weak-key lifetime, shared calendar ownership and IVB's unchanged UTC day key.
No production caller remained on the removed `_getCandleDate` contract. No
session-membership decision is cached. Weak-map values do not retain their keys.

Reviewed production hashes:

- SMS: `3ff4c69cf6cb7e33c50316d02eee3e6206ed48e337c7702471920c5a9e30416c`.
- MarketCalendar: `72c1c9541982256e902568dc79faf016e387ade4f77c708025133f370567c386`.

The earlier review of tree `3052596f62e0d6822729f3373ae5c395748d4041` was not
carried forward as approval for this revised source. Parent hydration verification
caught the first candidate's performance regression; the candidate was revised
and independently reviewed again before delivery.

## Evidence exchange and limits

Revised artifact reconciliation is complete. The reviewer independently checked
all 112 clock cases, 28 history selections and 14 IVB starts; both revised result
objects match their complete raw markers. All 854 candidate hashes match the
pinned tree, and the nine run/result/log/inventory records reconcile. The
hydration fixture's expected 1,950 timestamps were independently reconstructed
and match every retained hash. No blocking identity, arithmetic or result
discrepancy was established.

The measured insertion durations were 667.144 ms before, 27,032.012 ms for the
first candidate, 489.765 ms for the revised working source and 399.394 ms for the
revised exact staged source. Timing covers `addCandles` only; it excludes the
final explicit retrieval, network, runner hydration, indicator work, persistence
and frozen decision cloning. No 8,640-row provider acquisition was performed.
The fixture supplies 1,950 already-qualified rows under the five-day requirement.

Checked revised fixture SHA256:
`3fd33de6fe8286f7fa23baf6ed12f074ce777ccc2a0f5a91d4a4a83da704dae8`.
Hydration fixture SHA256:
`7bd81ee2e0c2adf13433ba9c4bc1e52da0e6942a8b031b4aeacf111d15549ffd`.
Verification receipt SHA256:
`1a65915fd42654a1af79058674f8df3b072cbde5f7c62ca4be07f8ac86b19abb`.

The source conclusion alone does not establish elapsed hydration time, orders,
fills or runtime correctness. Calendar/window fixtures cover 1m/5m synthetic
history with explicit test lookbacks; all update signals are null. Hydration
uses the actual configured five-day request. The retained scan remains, and
clock reuse is per candle object and SMS instance, including separate conversions
for frozen decision clones. Historical cache requalification may lower readiness.
Late-start IVB and overnight-window behavior remain outside this repair.

The [pre-activation feed observation](PREACTIVATION-RUNTIME.json) and
[source follow-up](FEED-FOLLOWUP.md) are separate evidence. A clean clock review
does not clear the existing native-feed halts or close Stop 3.
