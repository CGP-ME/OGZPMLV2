# Independent account-header disconnect review — 2026-12-24

**Conclusion: no blocking finding in the authorized account-figure disconnect/reconnect behavior at the source versions below.** Eleven isolated behavioral cases passed. The relay invalidates the disconnected snapshot owner, existing viewers clear their account fields while their dashboard sockets remain open, new viewers cannot replay that disconnected owner's cache, and a real bot reconnect callback publishes changed figures under a new connection owner. The older-owner-close ordering and notification write-error branch also behaved correctly. This is an isolated source/behavior review, not runtime activation or actual customer-browser proof.

The independent question was: **“How can account-header availability across a bot disconnect and reconnection fail or mislead a customer in production?”** There was no required defect or desired verdict. Scope was the server bot-close notification, the account-header consumer, and fresh snapshot recovery. Trading, accounting, configuration and unrelated connection behavior were not repair targets.

The source baseline was `1eec358495e1f57df17c7c87110d22d6b7b6e295` on `codex/archive-legacy-env`. At review, only the two authorized production files differed from HEAD: server `+20/-6` lines and header `+4/-0` lines. Neither was edited by this reviewer. Both hashes were checked before execution and after the successful run.

| Source file | SHA256 |
| --- | --- |
| `ogzprime-ssl-server.js` | `5bbd322462532925e4d38b5006f672692083c6845aecd4eb666094e1ed217ad2` |
| `public/js/panels/header-strip.js` | `5a4596a78a3d3cfd5259d04088e1cf10a8ba8530ad79e55a3e9319abb47d6a57` |
| `public/js/websocket.js` | `349c9be860e77dd503cf29dd1f88a393428dc52d43b8e1aa06cd25584bcdf532` |
| `core/WebSocketManager.js` | `318df3b733589c19862a36edd4e19189120e780e88ae8b8b8fe1a8777df7e98b` |
| `core/StateManager.js` | `40a2f7b7464b3793fb368353ba3aeb69820abf6a33f0cca3302b866f7812db23` |

Alignment was completed and the parent accepted the checkpoint before task-source investigation or execution. [alignment-inventory.json](alignment-inventory.json) records the 43 complete files, current relevant ranges in five rolling records, 8,523 read lines, hashes, authority/scope rules, and named gaps. The required disposition, current changelog and previous header-review README exposed the prior H5 disconnect finding. **This review was independently executed but not perfectly blinded.** The author's `header-disconnect` fixture/results and the prior header review's fixture/results were not read. Historical ZIP memory was guidance only; archived source was not analyzed as current code. One oversized filename-discovery query returned archive names, not archive contents.

The authoritative path is consistent across producer and consumer:

- The relay generates each connection ID and owns it at `ogzprime-ssl-server.js:1866`. It stamps that ID on account snapshots before cache/fanout at `2190–2199`. This avoids trusting an owner label from the bot payload.
- Dashboard identification replays existing snapshots at `1975–1998`. The changed close handler at `2228–2253` clears the cache only when the cached account owner is the disconnected connection or there is no account snapshot. It emits that disconnected owner to authenticated, open dashboard clients. A callback write error is logged and the affected dashboard socket is terminated at `2246–2249`.
- `public/js/websocket.js:443–448` dispatches registered message types without requiring them to be data-watchdog types. Thus `bot_disconnected` reaches the header even though it is not a price/data heartbeat. Its normal socket-close path also emits `socket_disconnected` at `451–467`.
- `public/js/panels/header-strip.js:907–909` clears only the displayed owner's fields. Existing `handleStateUpdate` at `797–833` replaces equity, P&L, initial balance, trade count and win/loss inputs together; its loss calculation yields `WAIT` when the account inputs are unavailable (`736–748`). Rendering uses explicit unavailable text and placeholders (`584–665`). A price event only affects its price history/DATA light (`783–792`).
- A bot connection close arms the existing reconnect callback at `core/WebSocketManager.js:198–225`. Successful authentication identifies the new connection, then calls `StateManager.setDashboardWs` at `236–265`. That real method immediately broadcasts with reason `dashboard_connect` (`core/StateManager.js:4901–4915`). Its real broadcaster creates the account snapshot at `5121–5220`. Recovery therefore does not require a trade or a later account mutation.

The fixture executes the complete current relay connection listener, its cache declaration and independent market fanout, selected complete current StateManager/WebSocketManager methods, and the full unmodified browser Socket/HeaderStrip scripts. AST node bounds and hashes are retained in [result-run2.json](result-run2.json); production logic was neither rewritten in the fixture nor replaced with an expected implementation. Real `ws` clients and server exchange messages over loopback inside the mandatory isolated network namespace.

| Case | Observed outcome | Classification |
| --- | --- | --- |
| Cold dashboard, no bot snapshot | Account amount, P&L, counts and loss meter unavailable | PASS: honest absence |
| Bot auth → identify → StateManager connection publication → relay → browser/header | `$12,600.00`, `+$2600.00 (+26.00%) since start`, 8 trades and 75% win rate under relay owner A | PASS: real publication/consumer path |
| New dashboard with active snapshot | Same owner A and figures replayed from current cache | PASS: active hydration |
| Another bot, which never supplied the displayed account snapshot, closes | Owner A and its numbers/cache retained | PASS: unrelated owner cannot invalidate displayed account |
| Displayed owner closes while two dashboard sockets stay open | Both account displays cleared; owner and cache cleared; dashboard sockets remained connected; unauthenticated/unidentified clients did not receive notification | PASS: required stale-figure repair |
| Independent market price continues, and a new dashboard connects while bot is offline | DATA light could pulse while account figures stayed unavailable; new viewer had no stale snapshot | PASS: market data does not fabricate account availability |
| Actual bot reconnect timer/authentication callback; controlled account values changed before reconnect | New owner B, `$9,300.00`, `$-700.00 (-7.00%) since start`, 9 trades, 67% wins and 7% loss meter | PASS: fresh values replace old owner snapshot |
| Replacement owner C publishes before old owner B closes | Existing and new viewers retained C's `$10,450.00`; cached owner C survived B's close | PASS: close ordering |
| Browser socket closes while bot stays active; browser reconnect callback executes | That browser first cleared; bot cache survived; reconnect restored owner C | PASS: existing browser lifecycle contrast |
| One recipient's disconnect-notification write callback reports an error | That recipient terminated and cleared through socket-close path; another dashboard stayed connected and received owner invalidation | PASS: explicit transport-error outcome |
| Reconnected publisher supplies unavailable equity | Equity/P&L/loss stayed unavailable while current trade count and owner updated; no stale-dollar reconstruction | PASS: unavailable producer data remains unavailable |

The successful command, exit status 0:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-24/header-disconnect-review/fixtures/review-lifecycle.cjs \
  -- node ogz-meta/inbox/codex/2026-12-24/header-disconnect-review/fixtures/review-lifecycle.cjs
```

Standard output is [result-run2.json](result-run2.json); standard error is [result-run2.stderr](result-run2.stderr). The output SHA256 is `b79704506279586162266d4b5bca79252a378547d385b21290519a9bbc389a5e`. Successful fixture SHA256 is `e8ef4a425a0d9b63f4522e6bc7dec747d8c27c7f560e37b55c14287006dd1bd4`. All eleven case assertions passed with zero captured handler errors. The one injected write failure produced the expected explicit relay error and recipient termination. No external service was contacted.

The first invocation is preserved in [result-run1.json](result-run1.json), [result-run1.stderr](result-run1.stderr) and [fixtures/review-lifecycle-run1.cjs](fixtures/review-lifecycle-run1.cjs). It stopped after six successful cases because the fixture object spread accidentally replaced its bot timer bank with its StateManager timer bank; the intended reconnect timer was therefore not found by the helper. It also logged an unrelated history-route seam missing `DASHBOARD_STOCK_DATA_CONFIG`. These were **helper defects**, not evidence of a production lifecycle failure. The fixture now keeps the two timer banks distinct, explicitly waits for bot close to arm reconnect, supplies the missing inert history configuration, and rejects captured history module errors. The full eleven-case sequence was then rerun successfully. The failed run is not counted as a production defect or erased from the record.

The seams and remaining limits are material:

- Authentication uses a synthetic fixture token and a controlled equality verifier. This is not an authentication/security review. No operator credentials, real account state, journals, learned banks, PM2 sockets or broker services enter the fixture.
- The header and Socket scripts run in a VM against a minimal DOM that records text/classes. This establishes behavior of their actual functions, not a rendered page, browser asset delivery/cache, CSS layout, public-hostname behavior or customer experience. The parent owns actual browser observations.
- StateManager's connection and publication methods run, but account getters/position projection/runtime scope/statistics use controlled synthetic records. No accounting, balance reconciliation, pricing, trade execution or profitability conclusion follows from these values. The intent is to prove which snapshot crosses reconnect and reaches the display.
- Bot heartbeat/posture/settings/history callbacks are inert fixture seams; stock-history classification is a controlled false result to prevent external fetches. Timers are explicit fixture clocks. The actual existing reconnect callbacks run, but no wall-clock latency SLA, external-network timing or long-running soak result is established.
- One write error is deliberately injected at the recipient transport boundary. Successful writes and termination use real `ws`. No claim is made that every possible TCP failure is covered or that a successful write callback is an application-level delivery acknowledgement.
- The new path begins when the relay observes a bot `close` event. This work does not establish a time bound from an external bot failure or silent stall to that event. A still-connected, stalled producer remains outside the repaired trigger.
- Account-number availability is the reviewed surface. The unchanged account clear method does not reset `botState` or status-light state; posture rendering lives separately at header lines `714–731`. This review did not run the production posture emitter or assess its independent lifecycle. Do not describe this result as invalidating every status/banner in the header. This limitation was reported to the parent.
- The repair must be activated in the serving relay and the browser must receive the changed header script before customer behavior can be claimed. No deployment, PM2 restart, provider call or production runtime observation was performed by this reviewer. No statement that Stop 3 or the broader eight-item mission is complete follows from this review.

WHAT I DID: independently inspected the pinned current producer/consumer/reconnect paths, built and ran the isolated lifecycle probe, preserved every invocation and its classification, checked final source hashes, and wrote only this review packet. The accepted full alignment inventory is attached. This is one independent Astra review under the standing user exception, not a Mercury-provider run or a multi-model voting panel.

WHAT I DID NOT DO: edit production files, stage, commit, push, restart PM2, change configuration, contact a broker/provider, read the author's fixtures/results, run a broad new audit, reconcile the parent's eight-item evidence set, or claim customer-visible deployment proof.

WHAT I ASSUMED: the user-approved scope is account-figure unavailability after an observed bot close and restoration from a new authoritative snapshot. The controlled input account records and explicit fixture seams are only behavioral stimuli. The parent remains responsible for final exact-source delivery, runtime activation and actual browser proof under existing authorization.
