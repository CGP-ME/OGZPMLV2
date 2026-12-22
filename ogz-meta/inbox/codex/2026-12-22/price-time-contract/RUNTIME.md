# Price observation repair — activated paper evidence

December 22, 2026 UTC. Source repair `a15e470b68b1514d0a3f8fa92c00bdd422258074` was independently reviewed, committed and confirmed on remote `codex/archive-legacy-env` before activation. This record completes its authorized paper activation and ordinary-runtime observation; Stop 3 remains open.

## Activation and custody

Used Trey's existing restart authorization. The only PM2 action was:

```sh
pm2 restart ecosystem.config.js --only ogz-prime-v2 --update-env
```

The command used the canonical deployment launch environment and completed successfully at 04:57:08 UTC. Bot PID 882994 became 1098700. All four configured services remained online; the supervisor, WebSocket and Stripe service PIDs/restart counters were unchanged. No additional bot restart occurred during observation.

Before, after and final captures match all 679 recorded source files, both canonical configuration hashes and the credential-file hash. Exactly the three delivered production files differ from the prior activation. The new process's runtime configuration proof identifies paper mode and matches the authenticated dashboard settings fingerprint. Existing inherited working edits remain explicitly included in the runtime source identity and excluded from this repair's commit.

The saved BTC paper long retained all eighteen checked custody/entry/quantity/exit-policy fields. All 2,228 prior closed records and both existing symbol-halt records are unchanged. No new completed position or additional fill is claimed. The session router reports `TARGET_ACTIVATED`, active crypto session and `freezeNewEntries: false`; state has no pause reason.

## Observed behavior

An authenticated, read-only dashboard connection ran from 04:56:48 to 05:00:48 UTC. The following counts include only messages received after the replacement bot's recorded start time:

| Check | Observed result |
| --- | --- |
| Accepted native price observations | 1,155; every event timestamp is positive and at or before its recorded observation clock |
| Native frames | 1m, 5m, 15m, 30m, 1h, 4h and 1d |
| Boot REST marks | Seven completed historical marks; each older than the already accepted native mark, and none rewound it |
| Account state snapshots | Eight; position unrealized P&L and total equity independently recompute with zero equity discrepancy |
| Account-bearing price payloads | 1,155; top-level and nested equity, P&L and integrity agree |
| Ticker-only price payloads | 416; counted separately because their producer supplies market prices without account valuation |
| Unavailable account snapshots | Zero in this window |
| Connection errors | Zero |

The observer also counted six natural strategy analyses across its complete window, which began before the restart. These counts do not establish a new order/fill or strategy acceptance. Raw operator messages stay private; the [verification receipt](runtime-verification.json) retains counts, source identities and the raw-file hash. The [observer summary](activation-dashboard-observation.json) records its exact window and message categories.

The bounded log interval includes startup's explicit entries-enabled message and the matching configuration proof. No uncaught/unhandled exception, TypeError, ReferenceError or fatal marker occurred in that interval. The single stderr WebSocket-close line is retained without unsupported attribution to the old or new PID; eight later account frames demonstrably reached the observer. [Log receipt](runtime-log-verification.json).

The diagnostic snapshot also reports `REGIME_SOURCE_NOT_ATTACHED`; its initial post-start snapshot reports `PRICE_NOT_READY`. Later account transport is priced and reconciled, but that does not certify the separate snapshot/regime attachment. These messages are recorded as a remaining observation, not erased or converted into a claim of an error-free whole bot.

## Verification correction and reproducibility

The first read-only reconciliation attempt stopped with `KeyError: 'equity'`: it incorrectly treated every `price` message as an account-bearing packet. Current `ogzprime-ssl-server.js` ticker producers intentionally emit market-only packets; `core/CandleProcessor.js` supplies account-bearing packets. The verifier now counts fully market-only packets separately while still requiring every valuation field on any account-bearing packet. No production change was made for this fixture correction. The helper also uses the immediate activation-start saved state for custody comparison. [Attempt record](runtime-verifier-attempts.json).

With the retained private snapshots present, the read-only reconciliation is reproducible through:

```sh
python3 ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures/verify-runtime.py
```

It imports no trading modules and performs no broker, PM2 or state mutation. Its output recomputes saved-position custody, configuration/source identity, observed clock ordering and account arithmetic. Fresh capture commands intentionally retain separate immutable snapshots; do not overwrite this historical window to create a different result.

## What this completes and what it does not

This source repair is pushed and running in paper. Ordinary native/REST admission and valuation are directly observed. Future-timestamp refusal, affected-symbol flatten/refusal/recovery, saved-mark repair and earlier historical reset were executed in isolated actual production methods and independently reviewed; no malformed observation or forced trade was injected into the running bot. The completed base/candidate production replay remains 256 candles and 40 positions, not a two-year gauntlet.

This is authenticated dashboard transport evidence, not browser-rendering proof. It does not close all Stop 3 findings, certify real broker fault behavior or choose calibrated trading values. Existing stale-mark policy, stored-halt action-flag visibility, forming-only REST readiness, unmapped session-close reasons and the snapshot/regime observation remain separately recorded. Mercury was not called under Trey's independent-Astra exception, and no RAG freshness claim is made.
