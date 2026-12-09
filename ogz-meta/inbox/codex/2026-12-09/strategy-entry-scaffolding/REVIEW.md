# Independent review record

Reviewer: existing fully aligned Astra max lane `astra_exit_selectability_review`.
The parent verified full alignment coverage and current hashes before release,
including doctrine/rulings, bootstrap, exported memories, current Mercury rules
and its full usage guide. The December 9 provisional-values amendment was also read
in full. No paid provider call, runtime operation or repository mutation was delegated.

Neutral source question: **How can strategy-owned higher-frame entry confirmation
fail or cost money in production as a proposal passes through selection to order
sizing and receipts?** Source identity and behavior were provided without author
findings, fixtures, expected results or a preferred verdict.

## Initial source review

Tree `67d7bc4d287fd401e51d6690b268484ade434350` against
`18e6b10195c6995b3f62921097d6bb15fd7dc5fe` contained six changed production files.
The reviewer found one actionable P2: a forming Kraken higher-frame candle could
be called confirmed before its native boundary arrived. The producer marked the
canonical candle complete later, but the MTF adapter's existing copy stayed false.
A consumer-only filter would therefore leave legitimate later completion missing.

The reviewer independently traced KrakenAdapter -> CandleProcessor -> MTF copied
storage -> runner boundary capture -> new qualification/score/size consumer. The
finding was reproduced and corrected at the completion handoffs and snapshot producer.

The review also clarified existing semantics to disclose: score bonuses flow into
bounded confidence and can affect sizing and frozen exit policy; MTF indicator periods
remain shared; the checks do not rerun whole strategies on higher frames; account caps
and share rounding can prevent proportional sizing. These limits are in the guide.

## Replacement source and evidence review

The first replacement tree was `7139dd5ef344395de4c99f10bfddb194b25e02a6`, same base.
The three additional files are `modules/MultiTimeframeAdapter.js`,
`core/CandleProcessor.js` and `run-empire-v2.js`. The reviewer found that the
observation-only handoff still required exact adjacency. After a skipped interval,
the preceding candle stayed incomplete even when a later interval proved it closed;
backfill excluded that existing left boundary. The producer predicate now uses the
same prior-end <= next-start rule as the existing entry-frame boundary helper.

Final source tree `521eb43bfcd2ab6ff3fb529662bea2791e9f7d72` retains the other eight
reviewed files unchanged. The independent final source conclusion was: no remaining
actionable finding for the bounded behavior reviewed. Final CandleProcessor SHA-256:
`ba2fcf4e993e305c6d80a85b4c900edd9244116e07330f342c4f1df53ce107e7`.
The reviewer explicitly cautioned that filtering incomplete bars also affects existing
MTF consumers; neutral new settings do not establish universal behavior equivalence.

The subsequent independent evidence inspection completed with no remaining actionable
mismatch after the publication qualifications were added. The reviewer inspected the
fixture code/manifests and actual persisted rows, not merely passed assertions:

- Both observation runs retain 41 cases; the controlled selector change, 0.03 score
  adjustment and 1.55 size contribution reach real long/short planners.
- Actual-handler closure receipts cover adjacent and skipped native intervals;
  observation-only completion creates no entry cycle. Backfill is requested in the
  gap fixture, not executed against a broker.
- Each completed replay retains 256 autopsies and 39 completed ledgers: 22 long and
  17 short. All 25 compared economic fields agree for every before/neutral and
  neutral/working position. All 39 sized-run ledgers preserve the 1.25 owner factor.
- All reported TrAI/feature/learning limitations match retained logs. Candidate
  overlays retain inherited dependencies. The existing planner cap differs between
  candidate and working source ($1,500 versus $750); the $155 synthetic requests
  remain below both. General equivalence is not claimed.

Reviewed RESULTS SHA-256:
`cece5260a03c62a5919108ca77f710e37e124bf50962b0d6b07605a387cdc13a`.
The reviewer ran no helpers/provider calls/runtime operations and made no mutations.
Positive higher-frame cases are synthetic; natural CandlePattern replay establishes
unavailable-HTF receipts and base size transport. Paper activation, broker fills,
browser rendering and profitability remain separate evidence.
