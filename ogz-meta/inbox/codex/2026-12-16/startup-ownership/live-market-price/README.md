# Native broker exit reference-price ownership

Date: 2026-12-16. Author: startup_ownership_repair. Parent authorized only `core/SessionRouter.js` production edits for this correction and owns the runner consumer, shared records, independent review and delivery.

The reviewed startup candidate `f6d30d68f86a947b18909a21c599c7cadad51c79` required a current feed mark before every source liquidation. That is necessary when the execution engine simulates a fill from the supplied mark. It also prevented a native live broker market exit from being submitted when the feed was stale but the broker order channel was healthy.

The actual consumer trace establishes the boundary:

- `core/OrderExecutor.js:2882-2933` derives native exit quantity from the position's saved remaining quantity and its unit. It does not recalculate quantity from the supplied reference price.
- `core/OrderExecutor.js:96-103` submits that quantity as a market order with `price: null`; no stale limit price is sent.
- `core/OrderExecutor.js:304-339` computes the incremental fill price from broker filled notional divided by filled quantity, replacing the original context price before completion.
- `core/OrderExecutor.js:4967-4978,5580-5591` passes that execution price into the common fill object and actual `StateManager.applyFill`. The returned execution receipt exposes its price at lines 5938-5952. Journal exit receipts read `fill.fillPrice` at lines 212-223.
- In contrast, the simulated branch at `core/OrderExecutor.js:3952-3989` directly applies configured slippage to the supplied mark. It therefore still needs a current mark.
- A positive reference remains required even for the native route: the existing executor consumes it for request context and display, including `price.toFixed` at line 3344. This correction does not invent a substitute when the mark is missing.
- Actual route selection is owned by the executor at lines 1256-1257,3241-3243,3620 and3952-3992. The runner injects the corresponding resolved mode flags at `run-empire-v2.js:1317-1330`; the router checks that exact executor context rather than trusting only the trade's mode label.

The corrected common close owner permits a stale positive reference only for a saved `executionMode: live`, `executionRoute: broker` trade whose actual executor context is live, has both paper/backtest flags false, and has no enabled webhook route. All other routes retain the current-mark requirement. The returned `referencePrice` and `exitPriceEvidence` are separate from `executionResult`; the close log labels the reference and execution receipt price separately. A successful partial execution remains `closed: false` while the saved position remains present.

Price rejections carry `executionAttempted: false`, so the bulk owner does not write an uncertain-execution event for a request it never dispatched. Pending/unconfirmed execution and thrown execution still create `SESSION_SOURCE_FLAT_FAILED`; no TransitionStore rule, recovery status, or recovery lock was changed. Existing recovery is never cleared. This is a correction to the price prerequisite and event producer, with no new throw, price fallback, execution-mode override, wrapper, or configuration change.

The parent removed the runner's duplicate unconditional freshness pre-gate. Current `run-empire-v2.js:1685-1698` records the observed mark and calls the common route-aware owner for each trade, then consumes `closed` and the explicit failure. That runner source was read and pinned; it was not edited by this subagent.

Verification completed on 2026-12-16 at 10:16:14 UTC: the parent-granted serial helper exited 0 and all 17 cases passed. The helper pins the earlier Router source and current Router/executor/state/runner identities. It executes real `OrderExecutor.executeTrade`, planning, dispatch, reconciliation, completion, and `StateManager.applyFill`/persistence against synthetic broker responses. Broker transport, journal sink, notifications and performance consumers are explicit fixture dependencies. The native cases use Alpaca stock/share and Kraken crypto/base scopes; the actual broker adapters and provider networks are not exercised by this probe.

| Cases | Observed result |
| --- | --- |
| Earlier candidate, live stale mark | Reproduced: no dispatch and position retained. |
| Corrected Alpaca and Kraken scopes, long and short (4) | Saved quantities of 2 shares or 0.02 base sent as market orders with `price: null`; real fill accounting and journal receipt used synthetic broker prices 105/95 or 10500/9500, distinct from stale references 99/9900. All four positions closed. |
| Paper stale; paper current (2) | Stale mark retained the position without dispatch. Current 99 mark produced the configured simulated fill 98.9505 with no broker request. |
| Native missing reference; actual paper/replay flags; enabled webhook; unsupported saved route; absent executor context (6) | Explicit unclosed result, no dispatch, no fill, and no new `SESSION_SOURCE_FLAT_FAILED`. |
| Native accepted but pending | One market request, no fill, position retained, `closed: false`, durable recovery. |
| Native partial fill | Market request for 2 shares, confirmed fill of 1 share at 105, actual remaining quantity 1; executor receipt `success: true` and `brokerFillStatus: partially_filled`, but Router result `closed: false` and durable recovery. |
| Execution throws after dispatch | Position retained and durable recovery recorded. |
| Existing recovery plus stale paper mark | No dispatch and no new source-flat failure; original recovery reason/status preserved. |

The original log has 501 lines / 132,476 bytes, including the complete structured result on the final line. All case outcomes, returned execution/fill receipts and diagnostic log lines were inspected. Result-display clipping was recovered with narrower case and log reads; full synthetic state payloads remain in `result.json`. The only non-execution diagnostics were the fixture's intentionally absent dashboard socket and pattern consumers. The inherited executor also narrates a partial fill as “Trade closed” / “Closed position” (`probe.log:448,458`); this was reported to the parent. The structured partial-fill receipt, saved remaining quantity and Router outcome remain truthful. This correction does not certify those unrelated narration strings.

Pinned source identities asserted inside the helper:

| Source | SHA256 |
| --- | --- |
| Earlier Router from `f6d30d68f86a947b18909a21c599c7cadad51c79` | `d588b4de0eba47588541591698617f41b6271395747aecb8d3a0be849ad7cb60` |
| Corrected `core/SessionRouter.js` | `6faa9952df20243949f4c9c0bc132025d2a118cd052c6b6d83f7027bc8780726` |
| `core/OrderExecutor.js` | `a54c3ad3a96fc3ea57fda3ab31a580d2c52026b53e31e3ffd049c922cef75f67` |
| `core/StateManager.js` | `1339368d9e7c2b469fd90c9add92160772880cf2d1c4a1cc07ff98ed5b74ebb7` |
| `core/session-router/TransitionStore.js` | `534cd8b626287720feaa9d44fa403ca5e07d238127ba12758e2b175674fec524` |
| Parent-owned `run-empire-v2.js` | `19f3b9eb3c4edab1fd6080c7109c338673dcd6220788e0d5b902d6a5ad1472f1` |

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/live-market-price/fixtures/source-pin.json --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/live-market-price/fixtures/live-market-price.cjs -- node ogz-meta/inbox/codex/2026-12-16/startup-ownership/live-market-price/fixtures/live-market-price.cjs
```

Supporting artifacts: [result.json](result.json), [complete probe log](probe.log), [source manifest](source-manifest.json), [incremental owned correction](owned-change.patch), [fixture](fixtures/live-market-price.cjs), and [source pin](fixtures/source-pin.json). Independent review of the corrected candidate and parent delivery remain pending; this author receipt is not an independent verdict.

The helper uses the current exact working executor bytes, including unrelated inherited entry-sizing edits, rather than the parent's isolated entry candidate. Its exit-only cases do not exercise or certify those sizing changes. The runner consumer was read and hash-pinned; this fixture invokes the common Router bulk owner rather than constructing/running the entire runner. No real broker acceptance, full runner activation, operator state, deployment or trading performance is claimed. No paid review, runtime operation, PM2 change, journal recovery, index operation, staging or commit was performed by this subagent. Runtime activation remains separately controlled and requires the existing paper rehearsal and explicit PM2/env approval.
