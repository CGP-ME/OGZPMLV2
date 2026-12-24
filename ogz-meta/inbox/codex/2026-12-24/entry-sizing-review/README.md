Disposition: **Clean within the executed isolated display-custody scope. No blocking candidate finding.**

The candidate preserves the executor's saved entry-sizing receipt, the projected position identity and the relay-assigned bot identity in the cases executed here. This is independent production-method and renderer execution, not authenticated browser or activated-runtime proof.

Review source is base `e2a0f090a62105f58d12985b1680b22f51936038`, with only these candidate files:

| File | Candidate SHA-256 |
| --- | --- |
| `core/StateManager.js` | `40a2f7b7464b3793fb368353ba3aeb69820abf6a33f0cca3302b866f7812db23` |
| `public/js/panels/size-preview.js` | `17f5fab7b1053b0eca68d7dcc658abde0789f90aaef56a9950a68018f2ac3701` |

The candidate was generated inside isolation from the two parent-supplied source fixtures. The base projection hash is `7e4ad4e6128d552e2c8dd58928052d31bedcd6759254cdb1eb0a180dd9811166`; the base panel hash is `5152fd3fbe9e44eb43effa69a3c7ec5c6346f72175d09055da402ab7fb26d3ff`. The review did not read parent results or expectations. Parent alignment refresh was accepted before task work. The separate timing-label delivery moved shared HEAD to `9a08431b5f9f3b917585ff0166c6172cbc36780d`; every executed dependency came from the immutable base overlay instead.

The actual source chain is `OrderExecutor.executeTrade` and its entry plan (long receipt `core/OrderExecutor.js:4563`, short receipt `:4841`) -> `StateManager.openPosition` ledger skeleton (`core/StateManager.js:1474`) -> saved state/cold load -> `_buildScopedDashboardPositions` (`:5008`, candidate receipt field at `:5084`) -> `broadcastToDashboard` (`:5120` in base) -> server-owned identity/cache/fanout (`ogzprime-ssl-server.js:2187`) -> actual `Socket` dispatch (`public/js/websocket.js:402`) -> candidate panel (`stop3-customer-browser/fixtures/size-preview.candidate.js:30`, handler at `:113`). The existing clone helper is JSON-based (`core/StateManager.js:254`). The panel formats the saved values; it performs no sizing-policy calculation.

| Executed contrast | Actual outcome |
| --- | --- |
| Actual long and short paper entries, real indicator data, actual entry plan and saved ledger | TSLA long entry `$240.12`; NVDA short entry `$149.93`. The candidate showed the saved values, confidence/combined factors, entry equity/allocation, requested/limited/rounded amounts and saved limits in the correct trade rows. All thirteen displayed numeric cells and the saved formula were checked against the real receipt. |
| Partial long close | Remaining position notional became `$120.06`; the entry receipt and display correctly remained `$240.12`, explicitly labeled as recorded entry evidence. |
| Deep projected-row mutation | Mutating the projected nested cap did not change the saved trade receipt. |
| Full long/short closes, legacy close, empty snapshot | Each closed trade disappeared; the final empty snapshot showed no current entry receipt. |
| Legacy position opened through StateManager without ledger sizing | The row remained correctly identified and explicitly said its sizing receipt was unavailable. No amount was invented. |
| Native save and new-process StateManager load | The serialized trades, sizing receipts and scope survived. Fresh Socket/panel instances hydrated from the actual cached-replay source block, with all three saved rows restored. |
| Price, confidence, equity and selected-chart updates | The candidate retained the original receipt/rows. The base module independently calculated a `$30,000` hypothetical position under the supplied later inputs and had no saved-entry rows. This contrast does not judge the historical hypothetical formula as a trading policy. |
| Different bot owner, empty replacement, supplied false owner | Actual relay source replaced supplied identity with connection identity; the panel replaced the preceding snapshot/rows and showed the latest bot. It did not combine owners. |
| Actual Socket close, reconnect and replay | Close cleared rows; reconnect alone retained the waiting state; a later replay restored the saved receipt. |
| Actual bot-close cache invalidation block and fresh page | No cached state was replayed; the new panel stayed waiting. |
| Direct missing-owner, missing-array and unavailable-number inputs | Prior rows cleared or fields showed `Unavailable`. These are renderer-contract contrasts, not claims that native producers emitted malformed frames. |

Both final runs exited **0**, each with **161 local required modules** matching the source pin and **11 cold-reload imports** matching it. Nine native snapshots were checked per variant; the candidate captured 23 display states (base 22). The real saved entry receipts and the selected accounting/position values across all nine snapshots were identical between base and candidate. The fixture disables external TRAI/dashboard/notification services and selects the static paper stock session equally in both variants; it changes no numeric sizing setting. Exact overrides and all evidence are in `verification-summary.json`.

Exact reproduction commands from the repo root:

```text
python3 ogz-meta/inbox/codex/2026-12-24/entry-sizing-review/run.py base base-complete-attempt2
python3 ogz-meta/inbox/codex/2026-12-24/entry-sizing-review/run.py candidate candidate-complete-attempt2
```

`run.py` invokes `python3 scripts/test-isolated.py` with explicit `--fixture` arguments and then the native Node fixture. The complete underlying argument vectors, timestamps, exit codes and fixture hashes are retained in the two `*-complete-attempt2.command.json` files. No Jest, paid call, broker call, host trading-module import, runtime mutation, production/config edit or Git/index mutation was performed. The real Bot constructor, executor, StateManager and indicators ran only in the disposable namespace; the runner was not started.

The first base/candidate attempt stopped at the same reviewer-fixture assertion: it compared in-memory `Infinity`/`undefined` fields against their ordinary JSON reload representation. That was not a candidate defect. The completed fixture snapshots the serialization boundary and independently retains the original entry receipt. Original attempt logs, decoded results and original fixture bytes remain unchanged locally and are retained in `raw-attempt-evidence.tar.gz`; exact hashes and the retention reason are in `raw-evidence-manifest.json`.

Limits: the complete frontend modules ran with a minimal DOM and synthetic WebSocket/timers. Relay/cache/replay and bot-close logic ran as exact pinned source blocks with synthetic bindings, not as an authenticated full server. No browser layout, public authentication, activation or customer-visible observation is claimed; parent owns those checks. The display represents the **latest received bot snapshot**, with its timestamp, not an aggregate all-bot portfolio or proof that the bot is still connected. The wire retains accountId/scopeKey; the panel visibly labels bot, symbol, side, strategy, timeframe, broker, execution mode and trade ID, without printing accountId/scopeKey. Sizing arithmetic/calibration, entry selection and broker execution are outside this display-custody review. There is no assertion that an entry allocation is a new order or guaranteed maximum loss.

Evidence is frozen after these completed cases. Source bundle `fixtures/source.json` is ignored and regenerable from the immutable Git base using `regenerate-source.py`; its 210 file hashes and exact bundle hash are in `fixtures/source-pin.json`. The readable report, successful command receipts, summary, fixtures and compact raw-evidence archive preserve the review without publishing a second production tree.

At final preservation inspection, shared HEAD was still `9a08431b5f9f3b917585ff0166c6172cbc36780d` and the parent had applied the exact two reviewed candidate hashes to the host tree while preparing delivery. Earlier host checks had confirmed base bytes. The reviewer made no host production edit; `preservation-receipt.json` records this concurrent transition instead of claiming the entire shared tree stayed unchanged.
