# Nonflat simulated-paper startup recovery rehearsal

December 16, 2026. The existing TransitionStore/SessionRouter path supports the bounded recovery; no production source change was needed. One mandatory isolated helper completed with exit 0 and all six cases passed. This packet prepares the parent-owned operation; it does not perform real recovery or establish running-paper acceptance.

Source: HEAD `ee43d4fbbe0e31024996a1b928816b2ab5ac578a`, branch `codex/archive-legacy-env`, qualified current working files. [Source pin](fixtures/source-pin.json) records the exact inputs, including inherited StateManager, ConfigLoader and settings. SessionRouter SHA256 is `6aaedf145ebcb95869a38028877cb038787eb355afc53bc10a6d32411dbb05ff`; TransitionStore is `534cd8b626287720feaa9d44fa403ca5e07d238127ba12758e2b175674fec524`.

## Existing operation and its limits

`TransitionStore.recordTransitionEvent('SESSION_BROKER_RECONCILED', details)` appends a journal event and projects state through the existing writer (`core/session-router/TransitionStore.js:392`). The event maps to `BROKER_RECONCILED`, with new entries still frozen (`:11`). `from: 'operator_recovery'` is explicitly recognized by the nonflat paper restore consumer (`core/SessionRouter.js:1474`). Do not append a false `SESSION_TARGET_ACTIVATED`, assert flatness, edit JSON flags, replace the last activated scope, or reuse the old flat-only recovery script.

**This is an operator-evidence assertion API, not an evidence-validating recovery service.** The caller must establish the facts before recording reconciliation. Startup then independently selects the last activated owner when saved paper positions/orders exist (`SessionRouter.js:248`), obtains fresh adapter REST/account evidence (`:1427`), validates the prior scope, every saved trade/order, and every latest intent (`:1469`), and either activates that owner or records another durable refusal (`:1523`). A dishonest event does not pass those checks; the negative fixture cases prove that downstream boundary, not authorization to append dishonest events.

## Parent-owned procedure

1. Finish the separately assigned combined Executor integration acceptance. Pin the exact source/configuration that the bot will load. Quiesce the bot's transition/state writer under the existing runtime authorization; confirm no other writer or transition lock is active. Preserve timestamped copies and hashes of paper state, transition state/events/intents and related original evidence. Do not restore backups over current state or remove original records.
2. Re-read the current durable failure and latest successful activation. The previously inspected failure is epoch 521/event 1693; these are comparison facts, not constants to force onto a changed journal. Require readable state/events/intents, no lock, matching prior stock/Alpaca/paper ownership, valid configured symbols/frames, no unresolved exit intent, and every latest transition broker intent `COMMITTED`. Preserve saved simulated orders as orders; do not assume they belong to the native broker. Any changed or unresolved fact needs reconciliation before this bounded operation proceeds.
3. Establish fresh account and broker REST evidence for the **saved stock owner**, including native positions/open orders and account identity. Reconcile it with every saved simulated position/order and the prior activated scope. The parent's [20:56:47 UTC observation](../initial-paper-account-observation.json) found the matching ACTIVE paper account, zero native positions/orders and unchanged local state with two simulated stock positions. That is a dated parent observation, never a fixture input or proof of continued freshness. Refresh at the actual operation boundary; retain raw evidence privately. Zero native positions does not mean the two local simulated positions are flat.
4. Construct the existing TransitionStore with the canonical resolved `internals.sessionRouter.transitionStoreDir` and `transitionStoreStaleLockMs`, as the runner does at `run-empire-v2.js:849`. After the preceding checks, the minimal write is:

   ```js
   store.recordTransitionEvent('SESSION_BROKER_RECONCILED', {
     transitionId: uniqueRecoveryReceiptId,
     from: 'operator_recovery',
     to: 'startup',
     activeSession: null,
     reason: 'Prior startup ownership failure reconciled; saved simulated holdings retained; normal startup must validate and restore their owner',
     recoveryEvidence: verifiedParentEvidenceReceipt
   });
   ```

   These variables are parent-verified inputs, not provided runtime defaults. Omit `epoch` so the existing owner allocates the next epoch. Re-read status: `BROKER_RECONCILED`, `from=operator_recovery`, `freezeNewEntries=true`, no active session/lock. Check the prior event/intent bytes remain an unchanged prefix and paper-state bytes remain unchanged. The original failure remains in history. Unexpected results stop the operation; no manual flag repair follows.
5. Start only the intended paper bot with its canonical launch environment. Observe real stock-owner reconciliation and activation before any clock-selected destination. Normal startup connects that broker, reconciles orders/exits, hydrates history, then calls `completeStartup()` (`run-empire-v2.js:2034-2066`). The existing owner can resume its matching `session_router_wind_down` pause (`SessionRouter.js:665`); no blanket pause or COIN/MARA halt clearing is part of this procedure. If a scheduled transfer is needed, the normal lifecycle owns it and paper fills still require current price evidence. Retain actual positions/orders, fill receipts, pattern target, OHLC fence, scope and dashboard evidence. Neither the recovery event nor PM2 online means this acceptance is complete.

No runnable host recovery script is supplied. Real mutation, credentials, broker responses, process control and fresh evidence remain parent-owned. This packet introduces no runtime wrapper or new recovery subsystem.

## Six observed cases

The fixture uses actual TransitionStore event/state/lock/intent methods, SessionRouter startup, and StateManager position/order/halts/save/reload methods. It creates synthetic NVDA short and RIOT long positions, distinct saved frames/scopes, and COIN/MARA native-feed halts. It supplies no current market mark. The clock selects crypto; a valid saved stock owner must still restore first.

| Case | Observed result |
| --- | --- |
| Existing hold, no recovery receipt | Refused before any adapter call; durable recovery retained. |
| Valid nonflat recovery | Stock owner activated; both saved positions retained; no crypto snapshot used to establish stock ownership. |
| Valid recovery with a saved simulated order | Same restoration; the saved order and both positions retained unchanged. |
| Fresh account mismatch | `prior_session_scope_mismatch`; durable recovery restored before registration/subscription. |
| Prior broker intent left unresolved | `broker_intent_reconciliation_required`; durable recovery restored before registration/subscription. |
| Wrong prior owner | `persisted_trade_scope_or_exit_mismatch`; stock positions were not relabeled as crypto. |

All six retained complete protected position/order/halts/balance/closed-record data through actual save/reload, unchanged prior event/intent prefixes, and no leftover transition lock. The recovery write alone left the paper-state file byte-identical. Valid activation resumed only its matched synthetic wind-down pause; all symbol halts survived. After activation, entry permission still reported `session_router_startup` because runner readiness had not occurred; an early scheduled check made no additional adapter calls. The four refusal paths emitted their expected explicit errors. No unexpected warning or assertion occurred.

The fixture deliberately stops before runner connection, history hydration and `completeStartup()`. Account/REST responses are synthetic; pattern-memory and risk-ledger callbacks are recorders. Route registration/subscriptions are synthetic adapter methods, not provider actions. The fixture does not run OrderExecutor, settle the saved order, execute a trade, certify pattern-bank contents, render a dashboard, or prove actual runtime recovery. The runner is source-pinned/read but not executed. Existing isolated handoff/price receipts retain their separate limits.

## Reproduction and retained result

The parent granted the serial slot; the command exited 0 and the slot was released immediately. Complete [output](rehearsal.log) has 293 lines/24,836 bytes, all read including the complete final JSON. SHA256: `cad5395a62f69f6fb483633914a9e16944afd1367b2156d597190f20e5322da6`. [Extracted result](result.json) preserves every case; there was one run and no failed attempt.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/stop3-paper-verification/recovery-rehearsal/fixtures/source-pin.json --fixture ogz-meta/inbox/codex/2026-12-16/stop3-paper-verification/recovery-rehearsal/fixtures/nonflat-recovery.cjs -- node ogz-meta/inbox/codex/2026-12-16/stop3-paper-verification/recovery-rehearsal/fixtures/nonflat-recovery.cjs
```

Source hashes are asserted before imports. All helper state is disposable; no real state, journal, account response, credential, PM2 socket or network is provided. No production edit, runtime operation, paid review, commit, push or delegation was performed by this author. Parent owns independent review, delivery and any real activation.
