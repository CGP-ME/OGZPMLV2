# Independent Astra review

Reviewer: `/root/astra_backtest_commands`, under Trey's standing clean-Astra
exception while Mercury is unavailable. No paid provider calls were made.
`ALIGNMENT-REVIEW.json` records the parent-verified alignment refresh.

## Frozen source conclusion

Candidate `51b25d647fee6aeb1dc981a9b37d8d83c75c06e6`, base
`f83e6e53cf09ad9e59b84951126c8440d03f25e2`. The reviewer used pinned Git blobs
before reading author fixtures or results. The question was how the one behavior,
candle-analysis skip receipts, can fail or cost money in production.

Conclusion: no introduced blocker established for the bounded behavior. The
runner passes the closed candle's explicit frame through the queued analysis
(`run-empire-v2.js:986`, `TradingLoop.js:1020`). Analysis resolves that symbol/frame
and captures `analysisTimeframe` (`TradingLoop.js:1269`). The four producers at
1302, 1332, 1442 and 1713 now use it. Missing scope had been filled from ambient
runner context, making a skipped 1m analysis appear to be 15m. The consequence
is misleading diagnosis or tuning attribution; this evidence does not establish
an incorrectly placed order.

`TraceSpine.js:187,222,315` preserves explicitly supplied scope through its
subscriber, console and dashboard paths. `public/js/panels/live-report.js:1052`
recognizes the skip event types and uses the supplied frame. No consumer/schema
change is required. The exit-only no-price skip already supplies its separate
position-owned `exitTimeframe` at `TradingLoop.js:1126` and is preserved.

The diff changes no branch condition, reason, strategy policy, amount or execution
call. It adds no wrapper, fallback or throw. Source review alone does not establish
actual branch execution, WebSocket delivery, browser rendering or runtime loading.
Existing disabled/disconnected/backpressured trace paths can suppress delivery;
other diagnostic paths were not certified by this bounded conclusion.

Source hashes: base TradingLoop
`f8014ec8e895670454d5287f42b947c9eb9d1e032526014d373390cebe6e4166`, candidate
`a7a52e52b400301aefec5c57c4cc70f36b4d71f63cfc6abb9e11ba2140d7c1bb`.

## Artifact reconciliation

The independent reviewer recomputed all three result sets and reconciled their
raw completion markers, sizes, hashes and loaded source identities. Each has
84 distinct cases, 322 trace events, 70 skip events, 14 captured entry handoffs
and zero actual fills. Wrong frames are 60 before, zero after and zero for the
exact candidate. The only before/after trace changes are frame fields on 24
ANALYSIS_SKIP and 36 DECISION_SKIP records. Recorded decisions, saved reasons,
orchestrator scopes and handoffs are unchanged. Working-after and candidate
observations compare equal. All 854 candidate identities match the pinned tree.

The reviewer confirmed direct actual `_analyze`, TraceSpine serialization and
subscription, and saved-autopsy execution, with controlled strategy/context/filter
and execution collaborators. The queue, actual strategy competition, broker,
WebSocket server and browser are not exercised. The 56 feature-unavailable
warnings in each run remain disclosed.

One runtime-helper issue was found before activation: the first verifier required
ANALYSIS_START even for DECISION_AUTOPSY-only exit-monitor traces. The revised
reader selects actual analysis chains, requires their saved autopsies and records
the other trace stages separately. The reviewer checked that source correction;
its hash is `aff810b0f6911af8b25309002a645267cc6bf32ff1f8581960dd17e0bba8f156`.
No production alteration was needed for that helper issue.

Final disposition: no material discrepancy blocks this bounded source delivery.
Runtime remains separate. The upcoming readers can prove their specific captured
properties, not reason equivalence, every journal prefix, remaining quantity,
browser behavior or sustained health without the corresponding evidence.
Reviewed behavior-fixture SHA256:
`1134e4e1a06b736c71d53615a798be34e707756ad8cb5d4ce30acb63699d56ea`.
Reviewed RESULTS SHA256:
`650975d7b774d3566ce57ee6b48c574fc1074dad9129b777901c53147d433f0e`.
