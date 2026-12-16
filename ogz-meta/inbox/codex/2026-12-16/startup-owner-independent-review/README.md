# Independent saved-owner startup review — 2026-12-16

Reviewer: aligned strategy-input agent. Independent of the startup author; no author reports, fixtures or conclusions were read before this assessment.

Question: How can scheduled paper startup with saved execution state fail or cost money in production?

**One actionable P1 defect is established in candidate `886c1ab640a10ebf389bf7df0fd2df2449c08032`: startup completion can dispatch a paper liquidation using the same stale saved price that startup hydration has just rejected. The candidate is not ready for delivery until this path is corrected and reviewed.** The parent owns the implementation correction. This reviewer has not edited production code or shared docs/index.

## Source identity

Base commit: `b059a78d04b8181803bc3eae70321157ba934d4b`, base tree `0f5e182aa8d91c62ca69ec10f11d4c08528ebb78`.

Candidate tree: `886c1ab640a10ebf389bf7df0fd2df2449c08032`. Only `core/SessionRouter.js` and `run-empire-v2.js` differ from the base: 99 insertions, 5 deletions total. The complete diff was read.

- Candidate SessionRouter: 2,121 lines / 89,224 bytes; SHA256 `12153c75117d92451664930fe737d7c635dfe15ab7832e474968b84b5523a57d`.
- Candidate runner: 4,024 lines / 190,131 bytes; SHA256 `b07ac9237dadb51d78889fc560bc46a9d468fa8b7c6df57538703aa343fd4c6e`.
- [source-manifest.json](source-manifest.json) records all consulted source identities and receipt hashes. Other dirty working sources were not used as the candidate evidence.

## P1: startup completion bypasses the source price freshness decision

A reachable trigger is a scheduled paper restart after the calendar has moved from the saved stocks session to crypto, with a correctly scoped saved paper position, a stale last-known symbol mark, and unavailable or invalid native REST history. REST failure is an external condition; the saved trade and account scope need not be malformed.

The source chain is:

1. `_startupSessionChoice` selects the last recorded activated session when saved paper execution state exists (`core/SessionRouter.js:235–248`). `_paperStartupRestoreCheck` permits an otherwise valid same-owner simulated paper trade (`1444–1481`). `_start` activates that saved source even when the current calendar points to the other session (`330–356`).
2. The runner connects and reconciles orders, then invokes native REST hydration (`run-empire-v2.js:2054–2082`). A REST exception is handled by symbol quarantine (`1823–1828`), which deliberately retains the position when its saved mark is not current (`1686–1702`). The configured freshness limit is 120,000 ms (`config/internals.json:882`). The method returns a normal receipt with `status='degraded'` (`1938–1941`); it does not reject the startup promise.
3. The new runner call discards that receipt and unconditionally calls `completeStartup` (`run-empire-v2.js:2084–2086`). That method sets `startupReady=true` and invokes `_checkTransition` (`core/SessionRouter.js:421–427`). The saved source differs from the calendar, so `_readyForBoundarySwitch` tries to flatten it (`459–461,597–620`).
4. `_windDownForceFlatten` invokes the ordinary source-close path (`542–595`). `_resolveSourceExitPrice` accepts any positive configured or saved mark without checking its time (`155–164`). The runner's configured `getTtpExitPrice` similarly falls back to candle history or the saved price without checking freshness (`run-empire-v2.js:2797–2823`). `_closeSourceTradeThroughExecution` dispatches `SELL` or `COVER` with that price (`core/SessionRouter.js:185–207`).
5. The executor's symbol halt check is inside the entry-only branch (`core/OrderExecutor.js:3165–3195`), so the hydration entry halt does not block this exit. Its paper route constructs the simulated fill from the supplied price with configured slippage, then passes it to `_completeTradeExecution` (`3816–3853`). It does not obtain a new executable quote at that point.

Consequence: a saved paper position can be closed and its paper result calculated at an obsolete price even though the hydration owner has explicitly reported that price as unavailable for execution. This can fabricate a paper gain/loss, remove the position that was meant to remain under reconciliation, and allow a session switch after an unproven source close. No real-money order or persisted paper fill was produced by this review. The executed probe establishes the stale-price dispatch; the fill consequence is supported by the executor source above.

The price resolvers predate this diff. The candidate introduces the cross-boundary saved-owner restore/completion route that reaches them after degraded startup hydration. Correct the shared source-close price ownership rather than relying only on the successful return of a hydration promise. The parent has elected to repair that owner so startup and ordinary wind-down obey the existing native-price freshness requirement. External history failure should preserve the unresolved source position, symbol halt and trace until qualified price evidence is available; this finding does not call for a new throw.

## Isolated confirmation

The parent granted an exclusive helper slot for this command, run once:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/pinned-source.json --fixture ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration.cjs -- node ogz-meta/inbox/codex/2026-12-16/startup-owner-independent-review/fixtures/degraded-hydration.cjs
```

Exit **0**. [Full result](degraded-hydration.log), [probe](fixtures/degraded-hydration.cjs), [pinned source fixture](fixtures/pinned-source.json). The entire result was read.

The fixture uses Acorn to extract exact unchanged production method definitions from the pinned full source. It executes the real saved-owner choice/check, runner hydration/quarantine, startup-completion, transition decision and source-close dispatch methods. It uses the real pinned calendar with an after-RTH instant, and unchanged pinned data-feed/fixed-policy values. Config/calendar files are overlaid only inside the disposable sandbox. Storage, REST failure, trace delivery and the execution sink are synthetic fixture boundaries. No production method is replaced with a custom algorithm. The execution sink records the requested exit and deliberately produces no fill; full activation and persistence are not exercised.

Observed sequence:

| Boundary | Result |
| --- | --- |
| Saved owner vs current calendar | `stocks` restored while target is `crypto`. |
| Saved-owner eligibility check | `eligible=true`, `same_session_paper_restore`. |
| Before startup completion | Entries blocked; `_checkTransition` dispatches no exit. |
| Failed native REST hydration | `status=degraded`; symbol halted; saved position retained. |
| Quarantine price evidence | Price 100, age 7,200,113 ms, `current=false`; `current_exit_price_unavailable`. |
| After `completeStartup()` | `startupReady=true`; one `SELL`, `exitReason=session_close`, price 100 dispatched for the same saved position. |
| Fixture execution sink | No fill; trade deliberately remains, so the ordinary source-close path reports its unconfirmed close. |

The final failure log from that sink is expected and does not negate the finding: the invalid price has already crossed the real source-close execution boundary. This review does not claim the synthetic sink is a real executor or claim that a real trade was closed.

## Other examined boundaries and limits

The review checked initial adapter requirements, transition-store recovery refusal, saved-owner scope/account matching, pending-order holds, startup entry blocking, readiness gating, both calendar transition branches, and runner call ordering. Reconciliation checks account/broker identity and retains unresolved orders (`core/OrderExecutor.js:124–186,215–285`; `core/OrderRouter.js:217–255`). The new pending-order acceptance check requires `simulated=true`, while the current ordinary paper path directly simulates fills and the durable broker-order producer runs on the live broker path (`core/OrderExecutor.js:68–85,3088–3098,3816–3849`). Consequently, this review does not certify a positive restart scenario involving a natively produced unsettled simulated broker-order record; the source does support rejection/retention of foreign or unresolved saved orders.

Exact read coverage: SessionRouter 1–845, 945–1072, 1331–2045, 2059–2077 plus the complete diff; runner 820–900, 1600–1945, 1950–2150, 2760–2845; OrderExecutor 1–285, 3050–3220 and 3790–3860; OrderRouter 180–265; StateManager 1–160; ConfigLoader 1–95 plus the `dataFeed` owner line; MarketCalendar introduction and singleton/export section; targeted configuration entries. The long caller files were not read in their entirety. No claimed read section was left truncated.

No real broker API, paid provider, PM2 operation, host state mutation, env/settings change, branch switch, worktree, commit, or index mutation was performed. There was no full runner launch, durable state reload, order fill, broker reconnect, balance/fee persistence, or paper runtime proof. This is a defect review of the pinned candidate and examined source chain, not a blanket whole-bot verdict. The corrected candidate needs a new pinned review of the common price owner and actual runner callers before delivery.
