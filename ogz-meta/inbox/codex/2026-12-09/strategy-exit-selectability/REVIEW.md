# Independent Astra review

Reviewer: fully aligned `/root/astra_exit_selectability_review`, Astra max.
The parent checked full required reading and matching source hashes before task
release. The first source question did not include author fixtures, results,
diagnosis, preferred repair or expected verdict.

**Question:** How does selection of one strategy's named exit variant through
this existing replay/gauntlet runner fail or cost money in production use?

## First source pass

Candidate tree `97abcb76236988cb0417f640a0ac7f8b01275f61`, base
`e2f2d07d846aa1a10757d0a45c8319840ba7ad66`. Tool SHA-256:
`863e87178d57d847001e981dde8142d85792cd95ebb545359777564f11d07803`.
The reviewer read all 1,484 lines and relevant producers/consumers, recovering
truncated ranges. No diagnostics, writes, provider calls or runtime actions.

Three actionable findings:

1. A nested `finite` definition made the new percentage-check branch reference
   an unbound local helper after a traded replay.
2. Named cells added strategy/variant/changes, but the old CSV columns rejected
   those extra fields and prevented final publication.
3. One failed variant stopped later phases for every variant, despite the full
   declared schedule. The receipt remained failed, but scheduled coverage was lost.

No ownership-transfer defect was found. The reviewer separately identified limits
in existing native geometry/control support; those selections are explicitly
rejected or qualified by this implementation rather than claimed operational.

## Replacement source pass

Candidate tree `aeb42ed38a0f468acb3ce3d8e57ad33ae8881d47`, same base.
Tool SHA-256:
`00ee35d2ddf35fad7bb0e0d9f75491d58e1cfc4b82359ab84692cb2c4e268b7b`.

The reviewer checked every replacement hunk and affected consumer/transport/
publication path, retaining complete prior coverage of unchanged source:

- The shadowed local helper is removed; both paths use the existing module helper.
- Each experiment mode has an explicit CSV identity schema, with changes as JSON.
- Exit variants continue their full independent schedule while preserving each
  failure and an overall failed status. Legacy single-policy behavior is retained.

**Source conclusion:** All three findings resolved; no additional actionable
defect found in the bounded named-exit-selection review. This did not assert
profitability, runtime activation, full-gauntlet completion or behavior proof
from a recorded setting alone.

## Behavior evidence pass

Requested only after the independent source conclusions. The reviewer read the
four probe implementations, their example inputs, both operator examples and raw
replay receipts, compared the saved receipts with their log markers, verified
data lineage and examined all 1,503 recorded exits.

**Evidence conclusion:** Complete for those artifacts and revised documentation;
no unresolved actionable finding within that scope. The artifacts support a
named CandlePattern target reaching the frozen policy and changing actual exits,
plus planning isolation and scheduling/publication at their respective levels.

Independent checks found 472 long / 419 short positions at 0.25%, and 328 long /
284 short at 1.5%. All 658 take-profit exits meet their frozen targets at the
supplied candle-close mark before exit slippage. Every recorded exit fill matches
the configured 0.0005 simulation slippage; row economics and account totals
reconcile. No owner mismatch, contradictory enabled profit policy or overlapping
RIOT position interval was found. Both settings hashes reconstruct from the
canonical inputs plus the declared experiment, and the two resolved configs
differ only in the requested target and its duplicate receipt representation.

The first shared entry's 14:00 close mark is 23.845, approximately 0.265391% above
its entry fill. That crosses 0.25% but not 1.5%. The target is a decision threshold,
not a guaranteed realized return; exit slippage reduces the first realized
return to approximately 0.215258%.

Preserved limits: the first replay omitted its tool hash; only CandlePattern,
RIOT and one native frame were exercised; all closes were full closes; neither
run proves partial fills, tiers, break-even or native geometry changes elsewhere;
both lose money with zero broker fees. Each run also logged 4,817 offline TrAI
cycle errors plus initialization failures, 82 feature-vector-unavailable messages
and 82 pattern-feature-unavailable messages. The empty configuration warnings
array is not a clean-runtime-log claim.

The original actual replay fixture calls `run_cell` directly, so its evidence is
worker-level. The controlled driver fixture proves scheduling/publication with
substituted outcomes; neither alone is an end-to-end real-worker CLI gauntlet.
A separate short actual CLI handoff check is retained in RESULTS.json: two real
isolated workers, 256 rows each, 39 and 33 completed positions, reconciled accounts,
matching JSON/CSV and the reviewed tool hash. This closes the ordinary command
handoff gap; it does not prove the full multi-frame historical gauntlet.

The reviewer independently checked that final CLI supplement: all 72 trade rows,
both worker exit codes, selected frozen controls, input lineage, account arithmetic,
aggregate/CSV agreement and publication hashes. Its 854-entry source manifest
pins the reviewed tool; only the subsequently updated changelog differed from
that captured manifest. Conclusion: supplement complete, no actionable claim
mismatch. This is additional ordinary CLI evidence, not a broader performance verdict.

Two stale generic gauntlet statements in the operator guide were corrected to
distinguish numeric/competition single-policy behavior from independent exit
variants. The reviewer verified the corrected guide hash:
`bf2c54a25015393169c555d2bb3df1364561ab3dfe08ca3d40e732083964b7f7`.

Verified raw result SHA-256 values:

- 0.25%: `0a943477d0193b3b678f9782a1290152e8f285d41a8ca6a14c3a8347dd1ff80d`.
- 1.5%: `79fea97be4e38515b25bb900f15cd5a41e2919a8218af846c0f36313258f7ea1`.

## Completeness and authority

Mercury was not called. This uses Trey's existing permission for a clean independent
Astra review while Mercury is unavailable. There is one independent review seat;
no other votes, unanimous panel result or Mercury approval are implied. Author
behavior verification and independent source/evidence review remain separate.
