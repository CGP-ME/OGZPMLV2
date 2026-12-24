# Independent control-panel Save review — initial disposition

**One reproduced P2 display discrepancy; selected-owner Save routing, value confirmation and refusal behavior held in the executed cases. Customer-facing timing acceptance remains open.** This report is frozen against `e2a0f090a62105f58d12985b1680b22f51936038`. It does not include the subsequently proposed timing-label repair.

Question: does the public control-panel Save interaction preserve the selected bot's configuration identity and truthfully report the resulting values/application status?

## Finding CP-SAVE-1: mixed effects are labeled “New trades only”

`public/js/panels/configuration-settings.js:141–152` classifies any descriptor containing `new_trade` into one exclusive `new` bucket. The resulting badge says **“New trades only”** and the field is absent from the **“Next evaluation”** filter (`:160–162`). The exact descriptor remains visible in its tooltip/Details, so the detailed text and prominent label contradict each other.

The current producer describes `strategies.EMASMACrossover.fastPeriod` and `slowPeriod` as `next_EMASMACrossover_observation_and_new_trade_reversal_policy` (`foundation/ConfigLoader.js:3267–3272`). An existing `EMASMACrossoverSignal` instance reads its configuration provider on each `observe`/`update`, before the warmup check, and applies the new period (`modules/EMASMACrossoverSignal.js:208–229,241–252`).

**Executed trigger:** through the actual HTML boot, frontend Socket/panel, HTTP session and WS relay, WebSocketManager and ConfigLoader in isolation, select owner A and Save fast period **9 → 10**. The returned value is 10. The UI still says “New trades only”; its Next evaluation filter excludes the control. The already-created production detector adopts fast period **10 on its next `observe()`**, with supplied synthetic candles and no entry. The customer can therefore be told that a setting affects only new trades when it also changes the next strategy observation. This can mislead the operator about when a selection rule has changed; no real loss or live changed-value incident is claimed.

The parent's retained real Chromium `browser-first.json` independently shows this same visible badge for **both** EMA periods. This observation supports the rendered mismatch; it did not change live periods. Repair should preserve every timing scope expressed by the descriptor, including its filter membership. No replacement trading policy is proposed.

## Executed Save behavior

`fixtures/review.cjs` uses the existing `test/fixtures/canonical-config-snapshot.js` and the fake-DOM approach from the existing frontend lifecycle test, with no Jest execution. It loads current production HTML inline boot, `public/js/core.js`, `websocket.js`, the configuration panel, the full isolated relay server, WebSocketManager, ConfigLoader/AtomicWrite and EMA consumer. The environment contains fictional credentials only. A second authenticated synthetic bot returns a fixed view to challenge connection routing and independent drafts.

The final isolated run exited **0**, retaining **28 assertions across seven recorded cases** in `results.json` and exact output in `run-3.log`:

- Explicit owner selection is required. A Save carries that owner's relay connection ID, revision and canonical settings hash. Only that bot receives it; another owner's unsaved draft survives.
- A changed minimum-confidence Save reaches the real writer's active launch-profile path, the cached value, application callback, reply and displayed identity. No unrelated profile is overwritten.
- Typing `0.5200` after saving `0.52` yields a genuine `changed:false` confirmation with no revision increase or second application callback.
- Another customer's real Save advances the owner identity. The stale UI Save is refused as `settings_revision_changed`; its draft survives. Refresh alone does not rebase it; explicit review permits the preserved edit to be submitted against the new identity.
- A genuine applied reply is withheld at the synthetic transport boundary. A different authenticated bot cannot confirm it even by supplying owner A in its payload: the relay replaces the owner. Timeout says **unknown**, sends no automatic retry and preserves edits. The late genuine receipt confirms the earlier request without discarding a newer draft.
- A disconnected selected bot produces `settings_owner_unavailable`; the draft remains, and success is not displayed.
- Actual ConfigLoader reload with unchanged bootstrap provenance preserves the values, revision, settings hash **and fingerprint**.

Source: relay ownership/routing `ogzprime-ssl-server.js:2098–2147`; owner handler `core/WebSocketManager.js:140–151`; validation, concurrency check and publication `foundation/ConfigLoader.js:4491–4547,4664–4684`; UI acceptance/refusal `public/js/panels/configuration-settings.js:436–548`. The parent runner's broader application callback was inspected at `run-empire-v2.js:1122–1145`, not executed by this fixture.

Two harness corrections are retained, not production findings. `run-1.log` stopped when its artificial read deadline expired before the second bot reply; the final fixture waits for both. `run-2.log` passed the behavior cases but showed a reload fingerprint difference because the harness switched credential provenance from injected process inputs to a dotenv file. Run 3 uses the same bootstrap provenance and verifies equal fingerprints. The retained final fixture reproduces run 3.

## Retained customer-browser joins

`check-browser-receipts.py` reads only the two named private parent JSON receipts; it imports no trading code and makes no runtime or network call. **55 checks pass**, including a check that confirms CP-SAVE-1 is present. A passing check count is not a clean overall verdict.

The evidence supports twenty distinct, present, enabled controls whose rendered values equal the bot's returned fields; authenticated settings reception; control HTML status 200 with no-store; all four relevant JS/CSS response digests equal their committed bytes; and unchanged settings/internals file hashes. The invalid draft sends zero requests. The single live Save has matching request/response IDs and owner, uses the displayed revision/hash, submits numeric fast period **9**, and receives `success:true, saved:true, applied:true, changed:false`. Configuration identity is identical before Save, in the reply, after Save and after browser reload; the displayed value is 9 and Save is disabled. The review text retains typed **9.0**.

This is **real-browser no-op Save/reload evidence**, not proof that a live changed policy propagated to a next trade. Two recorded HTTP/console 401 events are startup requests to session-ticket and supervisor recovery; the receipts have zero page exceptions. No error-free-console claim is made. Raw account-bearing browser evidence remains in the parent's private packet; this packet retains only its hashes and sanitized comparisons.

## Reproduction and limits

Run from the repository root:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/fixtures/source-pin.json --fixture ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/fixtures/review.cjs -- node ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/fixtures/review.cjs
python3 ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/check-browser-receipts.py
```

The first command requires the pinned source bytes and stops if they differ; the second requires the retained private JSON at its original path. Fifteen input files are hashed in `fixtures/source-pin.json`; the final result also records loaded production-module hashes. The fixture's DOM and cookie-aware Node adapters do not prove browser layout, TLS/cookie policy, or every field's downstream application. The isolated server's external-feed attempts cannot leave its network namespace; none supplied test market data. The actual runner, PM2, brokers, operator credentials, state and learned banks are excluded.

Remaining customer proof is an observed corrected badge/filter and continued Save/reload interaction after an independently reviewed repair. Changed-value application is established here only inside isolation, with one real EMA consumer. No all-controls calibration, all-consumer application guarantee, or customer profitability claim is supported. No production/config/state/runtime/Git/shared-document writes were made; all writes belong to this review packet or the disposable helper workspace.
