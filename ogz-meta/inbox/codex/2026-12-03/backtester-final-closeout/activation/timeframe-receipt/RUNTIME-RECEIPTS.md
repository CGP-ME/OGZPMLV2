# Final paper verification of timeframe notification repair

Source commit `7233d13b76d13ef13a20bf311bb5c4d0f49e75af` was pushed before this activation. Trey's existing approval authorized the bot-only `pm2 restart ecosystem.config.js --only ogz-prime-v2 --update-env`, completed at **15:53:07 UTC on December 3**. The all-four reload and its actual paper entry/exit receipts remain separately recorded in [the parent activation receipt](../RECEIPTS.md).

The exact activated TradingLoop working bytes have SHA-256 `65fe4c168fcf383bcd3778169278f9c8d534a30fcce3a232cda5bd1c8cf9e2aa`. This checkout retains inherited changes; it is not described as identical to the committed tree. All 853 source paths were checked against the separately exercised working-build manifest: only the recorded changelog and these two notification fields differed. The focused isolated before/after and exact staged-file checks are in [README.md](README.md); the clean independent source review is [REVIEW.md](REVIEW.md).

## Observed behavior

The fixed log window ends at **15:55:31 UTC**; the last state/process capture is **15:55:32 UTC**. The new bot PID is 710674 with restart count 2. Supervisor 702353, WebSocket 702342 and Stripe 702351 retain their prior PIDs and restart count 1. All four are online with canonical launch environments. No alternate dotenv or backtest descriptor override is present.

There are **15 complete natural analysis traces: ten 1m and five 5m**. Every reviewed `STRATEGY_DECISION` and `DECISION_AUTOPSY` timeframe equals its `ANALYSIS_START` timeframe and its actual persisted autopsy row. There are zero mismatches and zero incomplete analysis traces in the fixed window. Execution fields are retained separately: an exit can legitimately belong to a position with a different owning timeframe. The two-minute check does not certify every trace producer or every timeframe. This is direct running-process evidence, not a new replay.

Fresh history hydration reports 35 ready symbol/timeframe pairs, zero unavailable and zero pending. The new process reconnects the bot and StateManager to the dashboard relay. Its configuration fingerprint remains `e49a044156b05b7fbc50eab02d1a00825bf4acc779bfd06dd9d43d3010ff3fb4`; the relay reports the same bot-owner fingerprint, settings revision 24 and internals revision 15. Source hashes and config file bytes remain unchanged from the preceding activation. The receipt shows paper mode, live trading false, Alpaca paper and TTP disabled. This is not a claim that every service exposes a complete independent in-memory configuration snapshot.

## State and journal preservation

Before and after reload, RIOT retains its 15-share long position and MARA its 11-share long position. Entry identity, quantities, prices, times, paper/account/broker/timeframe scope and frozen exit policies remain equal in the private captures. All 1,445 prior complete closed-trade records compare exactly as parsed objects. There are no symbol halts or session entry freeze in the final snapshot.

All 2,316 original journal paths still exist and all 46 append-only JSONL prefixes are preserved. Thirteen JSON replay snapshots changed by the final capture; those are mutable post-exit recording artifacts under `replays`, not append-only trade journals. This existing writer behavior is defined in `core/TradeReplayCapture.js:352-389`. The earlier immediate capture recorded two such changed snapshots. No state or journal was deleted or manually repaired. The dotenv file's bytes and 0600 permissions are unchanged. [preservation-scope.json](preservation-scope.json) states the exact distinction.

## Retained observations and limits

Two 5m short signals were refused before order submission: NVDA's $103.00 budget was below its $150.04 share price, and COIN's $98.83 budget was below its $99.78 share price. Both could afford zero whole shares against a configured two-share minimum. The current budget/share-limit calculation and refusal are at `core/OrderExecutor.js:2458,2511,3380`. This is a visible refusal, not a fill; no sizing limits were loosened to manufacture activity. Broader confidence/sizing policy remains its own walk work.

Two external ntfy trace notifications returned HTTP 429. These alert deliveries failed; they are not hidden behind an all-clear claim. The fixed window also contains one WebSocket-close line around reload, followed by the observed bot/state/relay reconnections. The other three service stderr windows are empty. No new fill occurred in this final short window; the earlier parent receipt contains independently reconciled natural paper entry and exit evidence.

Adjacent failure-event labels and `EXIT_ONLY_START` remain outside the two reviewed notification emitters. A successful before/after trace check does not close remaining strategy, sizing, TRAI, alert delivery or whole-bot acceptance. No additional production edit, model API call or Jest run was made for this activation.

## Inspectable receipts

- [Restart command](restart.json), [before](before-boundary.json), [immediate after](after-boundary.json) and [final boundary](final-boundary.json).
- [Per-trace verification](live-timeframe-verification.json), [runtime observations](runtime-observation.json), [fixed log custody](log-windows.json) and [retained refusal/notification observations](retained-observations.json).
- [Independent runtime review](RUNTIME-REVIEW.md). Its producer/consumer and private-state checks are separate from the parent's collector.

The read-only collectors are under `fixtures/`. Raw logs, original state, journal-prefix manifests and source preservation copies stay local under `private/`; only selected non-secret fields and hashes are published. This receipt documents the authorized operation and verification; it does not authorize a further behavior change.
