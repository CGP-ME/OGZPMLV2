# Qualified execution-trace attribution review

The examined native execution changes have no remaining demonstrated attribution defect in this review. The original 40 captured-scope additions preserve the main executor event scope, and the later caller delta closes A2 for normal handoff/completion events. Source conclusions were frozen before their respective behavior evidence was read. The supplied synthetic receipts support those conclusions within their actual coverage.

A1 remains open: OrderExecutor's broker reconciliation event can still acquire the current runner scope instead of the stored order scope after applying a fill. The additional minimum-share and pending-exit helper observations also remain open. These are pre-existing residuals outside this native-replay attribution repair; they must not be represented as fixed. The evidence establishes misleading trace attribution, not a demonstrated incorrect broker route or monetary loss.

## Reviewed identities and boundaries

| Stage | Source tree | Comparison | Result |
| --- | --- | --- | --- |
| Main executor trace fields | `8947b1cf1c716a6304471b78ea53f339d6e58023` | `3f5b7a6f01a2deec5d5acfa782101f454c8b3a12` | Only OrderExecutor changes; 40 scope additions; no introduced defect found in examined paths; A1/A2 identified as pre-existing residuals. |
| Caller trace fields | `1d831238d1f76e596f49881bdce71bff5c6d3e82` | `3b596c637957196a11ab14e5a88aadbe64875fa0` | Only TradingLoop changes; normal-execution A2 resolved by source and the supplied caller receipts. |

The parent's later `080de…` warmup-exit revision was named in coordination but was not reviewed here. This result attaches to the exact source pins above and the caller/OrderExecutor attribution behavior. It does not replace the separate scheduling review or a complete production readiness review.

The first source freeze is `SOURCE-FREEZE.json`, SHA-256 `02575b2dc5069ee06002bcfb729a5ba58d0d60a5689611da9d9388d2b633c30e`. The caller source freeze is `CALLER-SOURCE-FREEZE.json`, SHA-256 `ff24402412dbc228c192a16b839b6e13390287ae9428fa0e64bf92b91c67c9e3`. Both original conclusions and their source copies remain preserved. Returning-investigator and parent-message exposure are disclosed in `SOURCE-CONCLUSION.md`.

## Behavior receipts

Attempt 05 uses the original executor candidate. Independent saved-data comparison found no scope mismatch among 196 observed executor events paired with 78 execution-return groups, or among 47 successful state mutations matched to reported trades. This includes BUY, SELL, SELL_SHORT and COVER. The observer excludes caller events and broker reconciliation; its results therefore do not close A1/A2 by themselves. The seven-frame case has zero executions. `ATTEMPT-05-RECEIPT-REVIEW.md` contains the detailed qualification.

Attempt 08 uses the exact caller tree. The four saved fixtures match `attempt-08/fixture-manifest.json`; the six source payloads match both `SOURCE-PIN-v4.json` and the actual git blobs of `1d831238d1f76e596f49881bdce71bff5c6d3e82`. Each case records the same source pins. The launcher hashes and every child's saved output byte count match their receipts. All six syntax children, three descriptor children and three runtime children exit 0; no child timeout is present in the inspected driver. All child stdout/stderr were read in full.

| Attempt 08 case | Handoffs | Returns | Successful state mutations | Closed outcome rows |
| --- | ---: | ---: | ---: | ---: |
| bundle-partial | 10 | 10 | 6 | 4 |
| cross-frame | 10 | 10 | 6 | 4 |
| observation-stop | 3 | 3 | 3 | 2 |

All 46 caller events match an unambiguous execution result by trace ID, symbol and action, with correct event/result ordering and agreement between root scope fields and nested fields. There are no duplicate execution keys in these three cases. All 15 successful state mutations match a reported trade's symbol/timeframe/broker/account/asset/mode. All three saved final states are flat; outcome net and fees agree with their saved financial aggregates. `ATTEMPT-08-RECEIPT-ASSESSMENT.json` retains each comparison and exact raw JSONL line references.

Concrete raw examples were also read: bundle-partial's successful BUY is labeled 1m at observed lines 223, 229 and 230 despite the runner's configured 15m frame. Cross-frame's successful partial SELL remains labeled with the position's 15m frame at lines 322, 327 and 328 even though that decision's captured candle spans 60 seconds. These are handoff, actual execution result and return rows respectively in each case's `observed.jsonl`.

The caller receipts exercise successful BUY and SELL paths plus refusals. They do not exercise caller SELL_SHORT/COVER events, broker reconciliation, account transitions, a real WebSocket/browser, or all forty executor source sites. Direct terminal/exit-only calls need not emit the caller event pair; comparisons cover events actually emitted. Source review covers the generic action-independent field propagation, while the unexercised routes remain explicit behavior limits. No profitability or broker execution claim follows from these synthetic cases.

The full saved observer, fixture driver and assessment source were read. The observer delegates wrapped operations to the original methods. Its new event capture includes handoff/return plus execution trace IDs (`attempt-08/fixtures/observe.cjs:19–40`). The author assessment checks caller events against returned scope (`assess-native-v4.py:213–223`); this reviewer independently verifies those comparisons and duplicate/missing matches rather than relying on the aggregate assertion count.

## Remaining source issue

At `core/OrderExecutor.js:278–280` in both reviewed executor pins, `BROKER_EXECUTION_RECONCILED` omits the saved execution scope and trace/signal/decision IDs. Its preceding new-fill branch applies accounting using the stored context (`212–250`), while TraceSpine fills missing event scope from current runner context (`core/TraceSpine.js:142–206`). A stored order whose frame differs from that context can therefore emit a reconciliation confirmation labeled with the wrong frame. This event's broker/client order identifiers remain in the raw payload, and the actual submission/accounting path retains its captured scope. The frozen source conclusion contains the full reachable trigger, consumer consequence and limits.

The separate helper observations are `EXIT_MIN_SHARE_PROMOTION` (`core/OrderExecutor.js:2771–2783`) and pending-exit reconciliation helpers (`1351–1411,1457–1519`). They were not repaired or behavior-verified by this review. No broad live-broker investigation was performed.

## Evidence handling and work boundary

The mutable author assessment aliases advanced during the review. Their retained versions `assess-native-v2.py` and `BEHAVIOR-v2.json` match the exact earlier hashes (`141261185363df195d33e4fd3d6fa23b58e6a82e140b106494cde46b3e148429`, `2df49629d287ba874946db4523cdd618def55c3435f490ccb8ece14aa7fad37f`). The initial attempted-copy mismatch is preserved in `AUTHOR-EVIDENCE-PRESERVATION.json`; the later verified versioned locations are recorded separately. No newer author file was silently substituted for the earlier evidence.

Complete JSON/JSONL artifacts were parsed as saved data, with exact input hashes and row counts; they were not all printed as prose. Saved source bytes are not a claim that every line was read. Read ranges and display-recovery limitations remain in the source ledgers. The first local receipt parser failed on an omitted zero-trade fee aggregate; the original attempt and corrected reader are retained, and absence is explicit rather than defaulted.

No production/configuration edits, trading-module imports, new tests/probes, provider calls, real state or credential reads, git mutations, branches/worktrees or PM2 operations were performed. Only pinned git source, operating documents and the explicitly supplied synthetic receipts were read. All review writes remain within this assigned lane. The prospective Phase 10 author packet has not been opened.
