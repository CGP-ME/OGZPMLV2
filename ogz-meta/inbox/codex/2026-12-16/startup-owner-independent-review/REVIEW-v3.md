# Independent startup review — rejected candidate v3

Date: 2026-12-16. Reviewer: aligned strategy-input agent. Question: **How can scheduled paper startup with saved execution state fail or cost money?**

**One actionable P1 defect remains in candidate `f6d30d68f86a947b18909a21c599c7cadad51c79`: the new common price-freshness gate can prevent scheduled native live-market liquidation during a local market-data outage.** Both findings from the earlier candidates are resolved for the paper behavior, but that paper proof does not justify the added restriction on live broker exits. The parent requested an explicit live-mode qualification before finalizing the review; tracing that consumer exposed this blocker. This is a focused source and isolated method/journal review, not a whole-bot or runtime-activation verdict.

The original failed review and evidence remain in [README.md](README.md); the second failed candidate remains in [REVIEW-v2.md](REVIEW-v2.md). This report preserves the third failed source pin. No author fixture or author test output was used to form this assessment; the parent separately reported its lifecycle test status after the paper-path source assessment was formed.

## Source identity and changes examined

Base: `0374364ac55189c2a09eaddd1a8e0c771e2e6798`. Candidate tree: `f6d30d68f86a947b18909a21c599c7cadad51c79`. The only changed files are `core/SessionRouter.js` and `run-empire-v2.js`. The complete final diff and incremental diff from `bb3a9cffaf7ba50749af04e908a598711383098b` were read. `git diff --check` returned no errors.

- SessionRouter SHA256: `d588b4de0eba47588541591698617f41b6271395747aecb8d3a0be849ad7cb60`.
- Runner SHA256: `82aaef44b73dc49428a2945fd4eecce9fa2455a5445ba03302b75f14aaecc0a3`, unchanged from v2.
- TransitionStore SHA256: `534cd8b626287720feaa9d44fa403ca5e07d238127ba12758e2b175674fec524`, unchanged from both prior candidates.

[source-manifest-v3.json](source-manifest-v3.json) records exact source sizes/hashes and receipt identities. The branch remains `codex/archive-legacy-env`; unrelated dirty working sources were not substituted for this candidate.

## P1: paper mark requirements newly block native live exits

Reachable trigger: scheduled wind-down has a valid live source position and stored remaining native quantity, its last positive local mark is more than 120 seconds old because market-data delivery has stalled, and the broker's order/REST channel remains available. These channels can fail independently. The ordinary force-flatten path reaches the changed common owner, which now returns `current_exit_price_unavailable` before dispatch for every execution mode (`core/SessionRouter.js:187–193`). The source position therefore remains exposed until local price recovery, even though the native broker can execute a market liquidation.

For native live execution the supplied mark is not the fill-price owner. `OrderExecutor._buildExitPlan` derives exit quantity from the position's saved `remainingOrderQuantity`, rather than recalculating it from the current price (`core/OrderExecutor.js:2765–2789`). Live dispatch submits `type: 'market'` with that quantity and no price (`95–100,3848–3850`). `OrderRouter` passes `null` to the adapter's limit-price argument for a market order (`core/OrderRouter.js:180–183`). Alpaca's payload contains quantity, side and market type, with no `limit_price` (`brokers/AlpacaAdapter.js:495–524`); the Kraken wrapper likewise passes market type/native quantity (`brokers/KrakenIBrokerAdapter.js:181–209`). Validated broker filled notional and quantity replace the context price before actual fill application (`core/OrderExecutor.js:215–258`). The existing positive old mark can serve logging/equity context (`3227–3239`); there is no native execution need for its freshness.

Consequence: a data-feed outage can suppress the intended live risk-reducing close and retain market exposure through or beyond the session boundary. This is introduced by applying the new freshness rule to the common method without separating simulated price ownership from native broker fill ownership. The original source accepted a positive stored mark for this route. Preserve paper's fresh-price requirement while retaining the native broker's ownership of execution and fill evidence. Do not invent a replacement market price or weaken actual broker-reconciliation holds.

The code evidence is sufficient to establish the new pre-dispatch block; no broker or network probe was run. The isolated paper cases below do not establish live-order acceptance. Webhook submission also sends market quantity (`core/OrderExecutor.js:932–944`), but its fill-proof helper does not return broker fill price (`1010–1058`); this review does not extend the native broker accounting conclusion to that different route. A corrected candidate must state and verify that route boundary.

## Findings resolved and behavior confirmed

The first candidate could dispatch the same stale saved mark that runner hydration had rejected. The common source-close owner now requires a positive price with a finite observation timestamp and age within the existing configured limit (`core/SessionRouter.js:154–161,187–209`). The runner quarantine caller uses that same owner (`run-empire-v2.js:1687–1701`), and startup completion remains after connection, saved-order reconciliation and native REST hydration (`2038–2078`). The source-price callback that allowed a separate unqualified fallback is removed.

The v2 correction prevented stale dispatch but wrote a durable failed-liquidation event even when it had attempted no order. Final candidate lines `core/SessionRouter.js:294–303` preserve `current_exit_price_unavailable` in the returned failure list and emitted trace while excluding that explicit data rejection from `SESSION_SOURCE_FLAT_FAILED`. Actual/unconfirmed execution failures still produce that event. Its mapping and lock refusal are unchanged (`core/session-router/TransitionStore.js:15,452–458`). The fix changes the event producer, not the durable recovery gate.

The independent probe confirmed:

| Boundary | Observed result |
| --- | --- |
| Valid saved owner after calendar crossed to crypto | Stocks ownership remains eligible; entries are blocked before readiness. |
| Failed REST plus two-hour-old saved mark | Hydration is degraded, the symbol remains halted, and the source trade remains present. |
| Startup completion using that stale mark | Zero execution attempts; source session and trade retained; wind-down incomplete; entry block retained. |
| Durable journal after the no-dispatch hold | Prior `TARGET_ACTIVATED`, epoch 1; no `SESSION_SOURCE_FLAT_FAILED`, no new recovery requirement. The router's own entry hold remains active. |
| Fresh price 101, observed one second ago | The real boundary-readiness method dispatches one close to the synthetic fill sink, reaches zero source positions and reports flatten completion. |
| Next real transition-lock owner | `_beginTransitionContext` successfully acquires epoch 2; the fixture releases the lock through the real method. Full target activation is outside this probe. |
| Missing timestamp, future timestamp, age 120,001 ms | No execution dispatch. |
| Age exactly 120,000 ms and fresh timestamp | Price accepted at the existing configuration boundary. This is mechanism proof, not calibration. |
| Current-price dispatch leaves the position open | Explicit `source_exit_not_complete`; runner records a close failure; bulk/wind-down do not report flat success. |
| Unconfirmed execution and independently thrown execution | Each real journal reaches `RECOVERY_REQUIRED`; later lock acquisition is refused. |
| Pre-existing operator recovery followed by stale mark rejection | Original recovery reason and lock refusal remain intact; no recovery is cleared. |
| Short source position | `COVER` dispatch retains side semantics. |
| Force-close disabled | Failure returned with no exit attempt. |

The full production caller search found only the runner quarantine call and the SessionRouter bulk/transition consumers. Both calendar transition branches now stop on a nonempty returned failure list before broker handoff (`core/SessionRouter.js:1715–1716,1841–1842`). Boundary readiness also requires unsettled execution orders to be absent (`608–631`), and wind-down retains pending-order failure evidence (`566–579`). These branch/source checks complement the executed method boundaries; the independent probe does not claim that every full transition branch was dynamically exercised.

## Verification, coverage and limits

The parent granted the serialized helper slot. This command ran once and exited **0**; its full output was read:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/pinned-source-v3.json --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration-v3.cjs -- node ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration-v3.cjs
```

[Full output](degraded-hydration-v3.log), [fixture](fixtures/degraded-hydration-v3.cjs), [pinned sources](fixtures/pinned-source-v3.json).

The fixture hash-verifies complete candidate sources and extracts exact method bodies with Acorn. Calendar/config dependencies and the real TransitionStore/AtomicWrite are pinned and loaded only inside the disposable snapshot. The real store writes disposable `/tmp` journals. StateManager price methods are real; trade/halts maps, REST failure, trace delivery and execution results are explicit fixtures. The successful execution sink removes only the synthetic position; it does not exercise OrderExecutor fill/fee/balance persistence. Full runner construction, broker activation, broker reconnect and operator recovery tooling are not executed here.

Read coverage builds on the exact ranges in [REVIEW-v2.md](REVIEW-v2.md) and [README.md](README.md), whose unchanged source hashes were verified. For this correction, both complete diffs and SessionRouter 747–850 were read in full; all changed lines were included. Runner source is byte-identical to v2. Live qualification additionally read OrderExecutor 68–305, 910–970, 1000–1070, 2725–2855, 3020–3665, 3700–3865; OrderRouter 140–203; AlpacaAdapter 475–535; KrakenIBrokerAdapter 175–220; StateManager 770–820 and 875–910. A combined response truncated some executor output; the relevant dispatch, intermediate routing and plan sections were retrieved separately. Long caller files were not read in their entirety. The earlier limitation on a positive natively produced unsettled simulated broker-order restart remains: this review confirms scope/hold mechanics, not that such a record is produced by the ordinary direct paper-fill path.

There were no production edits, index changes, commits, provider calls, PM2 operations, host-state changes, settings changes, branch switches or worktrees. Existing unrelated dirty sources remain with their owners. This reviewer did not perform or authorize runtime activation. Parent-owned lifecycle evidence, delivery records and any future controlled paper rehearsal remain separate evidence classes.
