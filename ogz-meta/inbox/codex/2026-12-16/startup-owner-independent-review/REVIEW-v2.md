# Independent startup re-review — rejected candidate v2

Date: 2026-12-16. Reviewer: aligned strategy-input agent. Question: **How can scheduled paper startup with saved execution state fail or cost money?**

Candidate `bb3a9cffaf7ba50749af04e908a598711383098b` fixes the prior stale-mark dispatch, but it still converts a price rejection before any order attempt into durable failed-liquidation recovery. This remaining P1 finding prevents acceptance of this candidate. The parent owns the correction. This report preserves the failed candidate separately from the original [review](README.md) and any later corrected version.

## Pinned source and independence

Base commit: `0374364ac55189c2a09eaddd1a8e0c771e2e6798`. Candidate tree: `bb3a9cffaf7ba50749af04e908a598711383098b`. Only `core/SessionRouter.js` and `run-empire-v2.js` differ: 137 additions and 42 deletions. The complete diff and all production callers of the changed source-close methods were examined. No author fixture or author test result was used to form this finding.

- SessionRouter: 2,130 lines, 89,898 bytes, SHA256 `c13583bde08e5b02bff190c2dcb2bbd28d76ef3a80f2ac034eee6bf274fe2af1`.
- Runner: 4,016 lines, 189,539 bytes, SHA256 `82aaef44b73dc49428a2945fd4eecce9fa2455a5445ba03302b75f14aaecc0a3`.
- TransitionStore is unchanged: SHA256 `534cd8b626287720feaa9d44fa403ca5e07d238127ba12758e2b175674fec524`.

[source-manifest-v2.json](source-manifest-v2.json) pins consulted sources and receipts. The working checkout contains unrelated dirty sources; they are not this review's candidate.

## P1: a rejected mark creates a durable execution-failure hold

Reachable trigger: a scheduled paper restart restores a valid saved stocks position after the calendar has moved to crypto; native REST hydration fails and the only saved mark is stale. No invalid trade or broker response is needed. The original review established the saved-owner and runner route. In this candidate the common price owner now correctly rejects this mark before calling execution (`core/SessionRouter.js:154–161,187–193`).

However, the bulk close owner appends that explicit `current_exit_price_unavailable` result to `failures` (`277–280`) and records `SESSION_SOURCE_FLAT_FAILED` for every nonempty failure list (`294–299`). The real journal maps that event to `RECOVERY_REQUIRED` with new entries frozen (`core/session-router/TransitionStore.js:15,342–350`). Its lock owner correctly refuses subsequent acquisition while that state is present (`452–458`). Session transition requires that lock (`core/SessionRouter.js:761–771,1807–1814`).

Consequence: a temporary lack of usable market data becomes an operator-recovery requirement even though no liquidation was attempted. A later fresh mark can qualify an exit, but cannot by itself restore the ability to switch sessions. The subsequent lock failure routes into the existing failed-safe path. This can unnecessarily stop scheduled operation and its next session. Do not weaken the durable gate: the producer must distinguish a pre-dispatch data hold from an attempted or unconfirmed execution failure. The parent confirmed that this distinction is in the authorized correction scope.

The real-store probe observed zero attempted exits and one retained source trade immediately after `completeStartup`, followed by:

| Receipt | Observed value |
| --- | --- |
| Last event | `SESSION_SOURCE_FLAT_FAILED` |
| Journal state | `RECOVERY_REQUIRED` |
| Entry freeze | `true` |
| Journal epoch | `2` |
| Active source | `stocks` |
| Later lock acquisition | `success=false`, `recoveryRequired=true` |

The fixture explicitly attempts a later lock and separately supplies fresh marks to the real close method. It does not claim to exercise a successful fill followed by the full broker transition in this candidate. The journal refusal, and the production transition's requirement for that lock, establish the blocked handoff.

## Resolved prior finding and result propagation

The previous P1 stale dispatch is resolved in this pinned source: rejected stale, missing-timestamp, and future-timestamp marks produce no execution calls. The existing configured 120,000 ms freshness limit is preserved, including acceptance exactly at the boundary and rejection one millisecond beyond it. Current marks dispatch `SELL` for a long and `COVER` for a short.

If the execution boundary leaves the trade present, the owner returns `closed=false`, `source_exit_not_complete` (`core/SessionRouter.js:211–216`). The runner quarantine caller records that result in `closeFailures`, not `closedTrades` (`run-empire-v2.js:1687–1701`). Bulk close, wind-down, and both transition consumers retain/check those failures (`core/SessionRouter.js:277–280,578–588,1711–1712,1837–1838`). The probe exercised the common owner, runner quarantine, bulk close and wind-down with an execution sink that deliberately does not fill. Source review checked both full transition callers. Disabled force-close also retains failure results without dispatch.

The native-price producer writes observation timestamps rather than a future candle end (`run-empire-v2.js:937–942`). `StateManager.updateLastPrice` writes paired price/time maps and rejects an older observation (`core/StateManager.js:1006–1016`); both maps are restored (`4457–4466`). Boot and liveness REST producers supply the completed candle timestamp (`run-empire-v2.js:1892–1903,3049–3064`). This review does not calibrate the freshness limit.

## Isolated verification and limits

The parent granted the serialized helper slot. This command ran once, exited **0**, and its complete output was read:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/pinned-source-v2.json --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration-v2.cjs -- node ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration-v2.cjs
```

[Full output](degraded-hydration-v2.log), [fixture](fixtures/degraded-hydration-v2.cjs), [pinned source](fixtures/pinned-source-v2.json).

The probe extracts exact production method bodies from hash-verified candidate sources with Acorn, uses the real pinned calendar, real StateManager mark methods and real TransitionStore/AtomicWrite in disposable `/tmp`, and overlays pinned dependencies only within the isolated snapshot. Trade maps, external REST failure, trace delivery, halt persistence and the execution sink are fixtures. It does not run the full runner constructor, real broker activation or real executor fill. No real account, host journal, learned bank or credential is used. The fixture's general opening comment about synthetic storage refers to the remaining state/halts; the transition journal is real code writing disposable state.

Additional source read coverage for this re-review: complete base/candidate and rejected/corrected diffs; SessionRouter 150–305, 315–473, 550–632, 698–790, 1020–1090, 1630–1665, 1700–1723, 1778–1850, 1908–1932; runner 900–960, 1675–1715, 1885–1910, 2038–2090, 3030–3067; StateManager 1000–1035 and 4440–4470; TransitionStore 1–28, 38–140, 326–520. The earlier review records unchanged executor/activation source coverage. A combined tool response shortened part of the fixture read; lines 140–218 were retrieved separately in full. No claimed section remains unread because of output truncation. Long files were not read in their entirety.

No production edits, index mutation, commit, provider call, branch change, worktree, PM2 action, runtime activation, or host trading-state change was performed. This review establishes the described source behavior and isolated method/journal evidence. It does not certify whole-bot readiness, paper activation, real fills, reconnect behavior, or durable recovery through the operator tool. A new pin must prove both fresh-data retry and continued recovery requirements for actual/unconfirmed execution failures.
