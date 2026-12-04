# Inherited entry-sizing verification — defects reproduced, group not cleared

Source baseline: `codex/archive-legacy-env` at `fabe7f5a02605e00ddfa467430f28b5c29854316`.
Verification date: 2026-12-04 UTC and PST.

Trey requested verification of the inherited changes against the committed behavior before their disposition. This packet covers entry sizing, capital reservations, concurrent entry requests, position limits and the broker-order handoff. It does not clear the other inherited file groups or close the full historical backtesting gauntlet.

## Result

The current sizing changes have demonstrable benefits, but this group cannot be accepted unchanged. An independently aligned Astra reviewer identified a new saved-order compatibility failure. The parent reproduced it for long and short fills. Both investigators also found that the proposed account-wide position limit loses ownership of an unfilled order's slot after the submission call returns.

No production source, configuration, runtime process, state, branch or inherited edit was changed by this verification. All 20 inherited tracked-file hashes matched the starting baseline before this packet's own changelog entry was added. Local host state and credentials were excluded from the helper namespaces. The `live` execution mode appearing in synthetic receipts selects the local broker-routing branch inside the isolated helper; it is not a live order or runtime activation.

## What was compared

- Committed and working `OrderExecutor.js`, holding canonical settings/internals and all other dependencies constant. The real StateManager, exit-contract builder, PolicyBuilder, sizing methods, executor admission checks, broker-order persistence, evidence validation and reconciliation ran. The production pre-order EvalRuleEngine was replaced by the explicit fixture collaborator described below.
- Both TradingLoop variants were supplied to the sandbox and reviewed as source. This fixture does **not** execute TradingLoop or generate strategy signals.
- Canonical paper configuration: $10,000 explicitly initialized synthetic equity, 1% base, 5% maximum position setting, 7.5% absolute cap, 25% total entry-capital limit, three maximum positions, two-share stock minimum, zero configured stock fees and 0.05% simulated slippage. Those values were identical in both variants; this is not approval of every inherited policy choice.
- Both canonical configuration file hashes and the reported effective trading values match. Full configuration fingerprints differ because each sandbox uses a different disposable synthetic dotenv path; this packet does not assert full fingerprint equality.
- Requests with open longs, open shorts, mixed marks, loss-reduced equity, pending and partially filled orders, share minimums, short rounding and fractional crypto quantity. Expected capital was calculated independently from each explicit position and unfilled order remainder.
- Concurrent requests exercised the actual executor up to its existing asynchronous pre-order gate. That fixture collaborator deliberately declined after capturing each plan.
- The broker-lifecycle cases exercised the actual executor through submission, saved-order updates and reconciliation, using explicit accepted/unfilled or filled replies from a synthetic network-facing router. No broker service, credentials or network was available.

Full observations: [RESULTS.json](RESULTS.json). Fixture: [verify.cjs](fixtures/verify.cjs). Exact source transport and hashes: [source-variants.json](fixtures/source-variants.json). The transport contains source text for offline comparison, not a proposed production patch.

## Verified benefits and correction of the earlier concern

`currentBalance` in the executor is the result of `StateManager.getAvailableCapital`, not raw cash balance (`core/OrderExecutor.js:3231–3232`). The producer reserves positive entry capital for both long and short positions and the unfilled portion of broker orders (`core/StateManager.js:880–898`). Equity minus that available capital therefore reconstructs reserved entry capital while available capital remains positive. It is not a claim about marked-to-market gross exposure, and the caller refuses entry if available capital is exhausted.

The old concern that the subtraction inherently fails for shorts was not substantiated by the traced producer or the checks. Both variants' real StateManager returned the independently expected equity and available capital in all thirteen capital scenarios.

| Identical input | Committed executor | Current working executor |
| --- | --- | --- |
| $2,200 reserved in a long or a short; $300 remaining aggregate budget | Plans $300 before simulated slippage; no aggregate-budget receipt | Correctly reports $2,200 reserved and $300 remaining; plans two shares costing $200.10 including simulated slippage |
| Loss brings existing reserved capital above the configured 25% ceiling | Plans another $300 | Zero quantity; no new entry budget |
| $100 requested stock budget, two-share minimum, $100 quote | Enlarges the order to $200 | Refuses the impossible combination rather than exceeding the budget |
| Same asset requested concurrently in opposing directions | Both requests reach the pre-order gate | Second request is refused as `asset_entry_in_progress` |
| Four distinct requests awaiting the same gate, limit three | All four reach the gate | Fourth is refused as `max_positions` |
| Three already-open assets and a fourth request | Fourth reaches the executor's pre-order gate | Fourth is refused as `max_positions` |
| $2,450 reserved and a new fractional crypto request | Plans $377.50 despite $50 remaining aggregate budget | Plans $50 |

The committed-vs-working plan table measures planning, not hypothetical fills for the committed simulated-slippage cases. The broker-lifecycle observations below do exercise actual local fill accounting.

Seeded partial-fill, settled-fill and in-flight states also produced the expected single reservation in the current plan. Positions and broker orders are constructed through actual StateManager methods; in-flight reservations are inserted directly into the executor's pending map. These cases do not exercise a partial-fill transport lifecycle. No lost or duplicated **dollar** reservation was established in those seeded states. Reservations were released when the pre-order gate declined. The separate saved-order comparisons below exercise actual complete-fill accounting.

## Defect 1 — saved order context no longer matches the fill consumer

**Introduced compatibility defect; reproduced for BUY and SELL_SHORT.**

The committed executor passes no top-level `currentEquity` in the context sent to `_submitBrokerExecution` (committed `core/OrderExecutor.js:3793`). That context is serialized into the broker-order record at current `:64–73`. It already contains `entryPlan.currentEquity` (committed `:2647`).

The working completion consumer newly reads top-level `currentEquity` (`:3939`) and calls `.toFixed(2)` on it in the long and short receipts (`:4087`, `:4360`), before `openPosition` (`:4110`, `:4383`). Reconciliation consumes the saved context at `:219–247`.

| Order-producing source → fill-consuming source | Long result | Short result |
| --- | --- | --- |
| Committed → committed | 21 shares recorded; order settled | 21 shares recorded; order settled |
| Working → working | 21 shares recorded; order settled | 21 shares recorded; order settled |
| Committed → working | TypeError before accounting; zero shares recorded | TypeError before accounting; zero shares recorded |
| Working → committed | 21 shares recorded; order settled | 21 shares recorded; order settled |

The failing error is `Cannot read properties of undefined (reading 'toFixed')`. The saved plan still contains equity of $10,000; no missing market value needs to be invented. The order remains unsettled with `broker_execution_processing_failed`, and `appliedQuantity` remains zero despite the fixture broker reporting the fill. A real occurrence could leave broker exposure absent from local position-based exit management.

This demonstrates compatibility of genuinely produced and saved order contexts across fresh executor instances. It does not claim an OS restart was tested, that the committed variant previously ran on the operator's account, or that an affected real order currently exists. The independent reviewer additionally traced StateManager's restore path (`:4417–4460`).

**Source-level repair direction:** use the original captured equity already owned by the immutable entry plan consistently for entry receipts and accounting attribution. Remove the redundant context dependency rather than supplying a fabricated value or suppressing the exception. Verify all four writer/reader combinations again, for both directions.

## Defect 2 — broker acceptance preserves dollars but loses the position slot

**Incomplete new enforcement; the committed variant also lacks protection.**

The current account-wide limit counts open trades plus the executor's in-memory pending entries (`core/OrderExecutor.js:3204–3212`). An accepted but unfilled order returns `broker_order_pending` (`:283–284`), after which the outer `finally` removes the in-memory entry (`:3033–3036`). Its persisted broker order remains outstanding.

The next asset sees neither an active position nor that in-memory reservation. TradingLoop's check also counts only active trades (`core/TradingLoop.js:1646`). `StateManager.saveBrokerOrder` protects the same symbol/account/broker (`:1249–1258`), not the account-wide count across assets.

With `maxPositions: 3`, the actual working executor submitted four sequential synthetic broker orders, each $210 / 21 shares. Each returned accepted and still unfilled. After every call the local pending-entry map was empty; persisted outstanding orders increased from one to four, while active positions remained zero. Available capital correctly fell to $9,160. Thus the **dollar reservation remained intact** while the **slot count failed**. The same lifecycle also dispatched four orders under the committed variant.

**Source-level repair direction:** preserve one asset's slot ownership as the request moves from in-memory submission to persisted broker order to open position. Count each occupied asset once, release only the retired reservation, and make producer/consumer receipts use the same count. Do not add another watchdog, parallel store, wrapper, arbitrary default or new trading halt. Confirm the configured count's account-wide meaning before treating its inherited policy change as approved.

## Policy and verification limits

- Equity-based base sizing differs from available-capital-based sizing. With a $1,000 existing short and 90% confidence, the actual entry request's base was $189 under committed code versus $210 under working code. The maximum-position ceiling still uses available capital. These are observable policy differences, not authorization established by a successful probe.
- `ConfigLoader.js:3340` still describes the count as “positions per symbol,” while the inherited execution changes make it account-wide. One trade per ticker and an account-wide maximum are separate rules. This packet does not silently resolve that discrepancy.
- The 25% calculation concerns reserved entry notional. It does not establish a marked-to-market risk cap or a guarantee of maximum live fill cost. Native broker submission uses quantity-based market orders (`OrderExecutor.js:83–88`); actual market movement can change final fill cost in either variant.
- No claim of complete strategy, exit, profitability, multi-year gauntlet, dashboard, journal delivery or paper/live acceptance. Journal transport was absent in the saved-fill comparison; those cases verified real local position accounting and retained undelivered receipts.
- No automatic rollback or production commit of the inherited group. Verification failure is evidence for the next scoped repair, not permission to discard the useful changes or unrelated work.

## Reproduction and retained records

Run each variant through the repository isolation launcher; do not invoke the fixture with raw Node on the host:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-04/inherited-sizing-verification/fixtures/verify.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-04/inherited-sizing-verification/fixtures/source-variants.json \
  -- node ogz-meta/inbox/codex/2026-12-04/inherited-sizing-verification/fixtures/verify.cjs committed

python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-04/inherited-sizing-verification/fixtures/verify.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-04/inherited-sizing-verification/fixtures/source-variants.json \
  -- node ogz-meta/inbox/codex/2026-12-04/inherited-sizing-verification/fixtures/verify.cjs working
```

The fixture checks the supplied common-source and current variant hashes before importing trading code. A future source mismatch is evidence drift, not permission to remove those checks. The two version files are replaced only inside the disposable sandbox. Both final commands exited zero after emitting their completion marker: that means the diagnostic completed, **not** that the production variants passed acceptance.

Full stdout/stderr is retained locally in `private/committed-final.log` and `private/working-final.log`, with hashes in RESULTS.json. Prior attempts remain locally preserved. Initial attempts exercised the capital and request boundary; the next added the broker lifecycle; the final fixture added the independently identified saved-context comparison and clarified the scope descriptions. No replay was killed or time-capped. Results, source identities, fixture and review are the shareable evidence; full private logs and the inherited-file baseline are not included in delivery.
