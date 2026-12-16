# Independent startup review — final candidate v4

**No actionable defect was found in the examined startup ownership, source-close price, result-consumer and durable recovery boundaries of this exact candidate.** The three defects established in the earlier candidate reviews are resolved within the source and isolated evidence described here. This is a bounded review, not a whole-bot verdict, runtime activation approval or claim that every startup case was executed.

Question: **How can scheduled startup with saved execution state fail or cost money?**

- Date: 2026-12-16 UTC.
- Base: `366a2f144066740c6a7000477c525acb7849750d`.
- Candidate tree: `16f06a35b4a6bc48212c76b94352c1fce9af665e`.
- Only changed files: `core/SessionRouter.js` and `run-empire-v2.js`.
- SessionRouter SHA256: `6faa9952df20243949f4c9c0bc132025d2a118cd052c6b6d83f7027bc8780726` — 2,145 lines / 91,377 bytes.
- Runner SHA256: `68213a778a35afb98adc4fc1c543e25e57393e22093bda9f3eaf88981f1c5483` — 4,011 lines / 189,254 bytes.
- Manifest: [source-manifest-v4.json](source-manifest-v4.json). Prior reports, failed candidates and receipts remain unchanged.

The reviewer first read the complete base-to-candidate diff and the complete v3-to-v4 diff, then traced actual producers/consumers and ran the independent probe. The author's separate 17-case fixture/results were not read before this conclusion and are not substituted for this reviewer's evidence. The candidate's OrderExecutor is the base implementation, SHA256 `7b6ed0f39552b1c3d6f25039980d4c7022728dba06e2fb0836eef1c65e85cb16`; unrelated LIMIT edits in the shared working file were not loaded by the fixture.

## Resolved findings and current behavior

| Prior finding | Current evidence and boundary |
| --- | --- |
| v1: hydration rejected a stale mark, but completion dispatched it as a paper exit | The common source-close owner reads the canonical state price and timestamp and applies the configured freshness bound for paper/non-native routes (`SessionRouter:154-162,182-204`). Both ordinary wind-down and the runner's data-failure caller use that owner. The probe observed zero paper dispatches after degraded hydration and startup completion with a two-hour-old mark. |
| v2: a price rejection before dispatch became a durable failed-liquidation hold, blocking fresh-data retry | Price-prerequisite refusals carry `executionAttempted: false`. The bulk source-close producer excludes only these no-attempt results from `SESSION_SOURCE_FLAT_FAILED` (`SessionRouter:302-315`). With the real TransitionStore, the initial stale hold leaves `TARGET_ACTIVATED`, then a new native mark permits the boundary-readiness close and a new transition lock. |
| v3: the common freshness rule blocked a native live market exit during a feed outage | The current owner distinguishes a saved native live position and a matching native live executor (`SessionRouter:188-204`). Such an exit may use a finite positive historical reference; the real executor submits saved quantity as a market order and replaces the reference with broker-derived fill price. Paper/webhook/unproven routes do not gain that exception. |

Source ownership restoration remains narrow. `_startupSessionChoice` restores the last activated owner only for scheduled paper execution with saved positions/orders (`SessionRouter:248-265`). The existing transition-store safety gate runs before this choice (`346-350`). Fresh account/position reconciliation and `_paperStartupRestoreCheck` still require the saved paper broker/account, allowed symbol/timeframe, prior reconciliation and resolved broker intents; new pending-order validation checks the same owner (`1466-1517`). The calendar destination is considered only after the restored owner is connected, reconciled and hydrated. The runner calls `completeStartup` after broker connection, saved-order reconciliation, exit-intent reconciliation and REST hydration (`run-empire-v2.js:2041-2074`). Entries remain blocked until readiness and while a wind-down hold is active (`SessionRouter:725-735`).

Pending source execution orders are reconciled/canceled before flattening, and the boundary switch requires both zero positions and zero unsettled orders (`SessionRouter:576-641`). This was source-reviewed here; the follow-up helper does not claim a full pending-paper-order startup activation.

## Native live effect, qualified explicitly

The freshness exception requires **all** of the following at `SessionRouter:193-195`: saved `executionMode === 'live'`, saved `executionRoute === 'broker'`, executor mode `live`, executor backtest and paper flags exactly false, and no enabled webhook adapter. These are actual produced fields: the runner constructs the executor context from resolved mode at `1322-1330`, and OrderExecutor produces/stores the native route and execution mode at `3124-3129,4153-4161`.

For that route, the current feed price is not an input to the broker market-order price. `_buildExitPlan` derives quantity from the stored remainder (`OrderExecutor:2765-2789`); `_submitBrokerExecution` sends `type: 'market'` with quantity and no requested execution price (`95-100`). `_reconcileBrokerExecution` validates broker identity and cumulative quantity/notional, derives the incremental fill price at `231`, and forwards it as both accounting context and result price at `255-258`. The real long and short accounting consumers pass that price to `StateManager.applyFill` (`4825-4835` and `5431-5441`). The follow-up helper executes the exact native submission/reconciliation methods; those final real accounting consumers were inspected in source rather than executed by this reviewer.

The native result demonstrates the distinction: a stale reference of **100** accompanies a market request for ten shares with **no price**; broker evidence of ten shares / 970 notional yields accounting input **97**. The source-close result retains `referencePrice: 100`, `exitPriceEvidence.current: false`, and the execution result independently. The log labels its reference and execution-receipt price separately instead of presenting the reference as a fill (`SessionRouter:294`).

Limits of that behavior are explicit:

- Native exits still require a finite positive reference value. With none, the owner returns `exit_reference_price_unavailable`, dispatches nothing and retains the position. The patch does not invent a price or claim price-free accounting support.
- Saved paper positions, paper runtime, webhook execution, and an unproven executor still require a current timestamped mark. The webhook route is not promoted to native broker-fill truth.
- This change does not add automatic restoration of an existing native live broker position during startup. The native REST non-flat activation refusal remains at `SessionRouter:1555-1559`. The common-close correction applies to the native exit consumers that already reach it.
- An accepted order or a partial fill is not a completed source close. If the position remains, the result is `closed: false` with `executionAttempted: true`; durable failed-liquidation recovery remains in force.

## Independent isolated verification

Exact command, executed once, exit **0**:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/pinned-source-v4.json --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration-v4.cjs -- node ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration-v4.cjs
```

Full receipt: [degraded-hydration-v4.log](degraded-hydration-v4.log), **1,807 lines / 52,340 bytes**, SHA256 `771827f7554f05b6dbddd152abfdda87b0ac367adf2dad19b3217b8fbe46f3c5`. The complete output was read in four contiguous portions: 1-500, 501-1000, 1001-1500 and 1501-1807. No receipt portion was omitted or truncated. The legacy receipt flag `stalePriceDispatchPrevented` describes the paper case; the explicitly labeled native cases permit a stale reference without using it as fill evidence.

Observed cases:

- Saved paper stocks owner was selected while the calendar target was crypto; owner eligibility and pre-readiness entry blocking held.
- REST hydration failure with a two-hour-old mark left the paper position open and recorded an explicit close failure. Startup completion made no stale-price dispatch and retained the stocks owner.
- The real journal stayed `TARGET_ACTIVATED`, with no `SESSION_SOURCE_FLAT_FAILED` from that no-attempt price hold. A fresh 101 mark then allowed the real boundary-readiness method to close through the synthetic execution sink and acquire/release a real TransitionStore lock.
- Missing timestamp, future timestamp and age 120,001 ms failed the paper freshness requirement; age 120,000 ms and a newer mark passed it. Those are the candidate's existing configured 120,000 ms bound, not a calibrated value selected by the reviewer.
- Unconfirmed execution and a thrown execution failure each wrote `RECOVERY_REQUIRED` in separate real journals and prevented another transition lock. A pre-existing operator recovery hold was retained unchanged after a later stale-price no-attempt result.
- Short-side source close retained COVER semantics. Disabled force-close performed no dispatch. The runner's data-failure consumer recorded an unclosed current-price attempt as failure, with the position still visible.
- Route matrix: stale native live reference allowed; missing native reference blocked; native reference without a timestamp allowed only for the qualified broker route; saved paper, paper runtime, enabled webhook, saved webhook route and unproven executor all refused stale dispatch.
- Exact native submission/reconciliation, with controlled external evidence: a full ten-share fill at 97 closed only after the final accounting sink removed the actual quantity; zero fill retained ten shares and one unsettled order; four-share partial fill retained six shares and one unsettled order. Both incomplete cases produced the real durable `SESSION_SOURCE_FLAT_FAILED`/`RECOVERY_REQUIRED` state. All three requests were market orders for the saved quantity with no supplied price.

The fixture hash-verifies eleven pinned source files and extracts unmodified production method bodies with Acorn. It uses real TransitionStore/AtomicWrite journals in disposable `/tmp`, real calendar code, real price update/read methods, real saved-order methods, real native submission/reconciliation and FeeModel. External candles/venue responses, broker owner lookup, position state, final accounting, trace delivery and state-file writes are explicit fixture boundaries. No actual broker request, account ledger mutation, full broker activation, full `executeTrade` invocation, real `StateManager.applyFill`, live process or PM2 operation occurred. The helper slot was released immediately after completion.

## Read coverage and remaining gaps

This continuation read all changed hunks against both the supplied base and prior v3. It also read the complete prior v3 fixture before extending it. Targeted v4 source coverage included:

- SessionRouter changed owner/price/result methods and readiness/startup/boundary consumers; `1460-1575`, `1710-1743`, `1838-1870` rechecked restoration and both transition consumers. The exact production methods extracted into the fixture are named in `fixtures/degraded-hydration-v4.cjs`; extraction is additional repeatability evidence, not a claim that every line of the whole source file was re-audited.
- Runner `1304-1352,1660-1710,2010-2090,2778-2827`, plus all changed hunks and exact hydration/data-failure methods exercised by the fixture.
- OrderExecutor `68-310,1160-1195,2740-2835,3100-3150,3835-3858,3942-4030,4120-4165,4622-4705,4800-4865,5254-5310,5407-5470`, tracing native route/quantity, cumulative broker-fill price and both real accounting consumers.
- StateManager `1250-1310`, plus its exact price and saved-order method bodies; unchanged TransitionStore and calendar source identity verified against the earlier fully inspected/reproduced versions. Their complete source and SHA256 values are pinned in this receipt.

No new defect was established within these boundaries. Unverified by this reviewer's helper: full startup broker activation, every restoration rejection combination, pending paper-order restart lifecycle, full native `executeTrade`/`applyFill`/journal path, network uncertainty or real broker responses, actual PM2-loaded source, browser/dashboard behavior, and market/calibration performance. The author's separate broader proof may support additional delivery claims only on its own merits. Prior rejected versions remain rejected; this conclusion applies only to v4's exact tree.

No implementation, shared docs, index, commit, setting, operator state, PM2 process or provider was changed by this reviewer. Only scoped inbox evidence was written. Parent owns final delivery and any separately authorized activation.
