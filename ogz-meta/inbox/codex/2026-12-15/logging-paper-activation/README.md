# Paper activation of the delivered logging changes

Observed December 15, 2026, 4:39–4:46 PM Pacific (December 16 UTC), on
`codex/archive-legacy-env` at `541b7f95b05436471446c89f89c2ada4a12630fc`.
Trey authorized paper startup and verification first, followed by the whole
Stop 3 review: “do it in that order.”

**The new logging configuration loaded and structured failure events reached an
authenticated dashboard connection. Normal trading did not resume.** Startup
entered `RECOVERY_REQUIRED` before the runner connected its market feed. PM2
online status is therefore not a successful trading acceptance result.

## Activation and preservation

The exact operation was
`pm2 restart ecosystem.config.js --only ogz-prime-v2 --update-env`, with its parent
environment built from the canonical PM2 launch environment and PM2 home. It ran
once, returned zero, and started PID 3597167 at 4:40 PM Pacific. The other three
service PIDs and restart counts were unchanged. The actual bot `PROFILE` equals
the canonical `paper` launch profile; startup prints `EXECUTION_MODE=paper`.

- [Before](before.json) and [after](after.json) identify the process, source,
  configuration, state and bounded log observations. All 857 recorded source
  hashes remained unchanged; both configuration files and `.env` were unchanged.
  The source includes the already-disclosed inherited working edits, not a clean
  HEAD-only build.
- The complete saved paper-state file remained byte-identical. Its two simulated
  positions, NVDA short and RIOT long, and all 2,109 closed-trade records were
  preserved. The existing COIN/MARA symbol halts were unchanged.
- None of the 3,661 protected data files disappeared. Transition events and the
  supervisor ledger appended; transition state changed to record the actual hold.
  The stock pattern file and backup were rewritten by the running bank. The
  backup exactly matches the prestart main file, all 10,000 pattern records and
  1,412 outcome count agree, and only `savedAt`/`lastPruneTime` differ in the main
  snapshot. This is not a claim that every data file stayed byte-identical.
- No positions were flattened, journals cleared, recovery state manually edited,
  production source changed, or second restart attempted. PM2's saved main and
  backup lists still describe the earlier stopped bot; no `pm2 save` was issued
  to label this held startup as an accepted operational baseline.

## What the actual transport proves

[The four-minute authenticated observation](startup-dashboard-observation.json)
ran from 4:40:28 to 4:44:28 PM Pacific. It used the existing dashboard session and
WebSocket ticket protocol, read-only; credentials and private messages are not
published. Sixteen successful settings responses followed one prestart
`bot_unavailable` response. The bot reported its own configuration fingerprint
and all four new logging controls exactly matched their canonical values:

| Control | Observed value |
| --- | --- |
| Developer console trace detail | false |
| Combined console cleanup target | 268,435,456 bytes (256 MiB) |
| Observed-prefix retention | 7 days |
| Full console policy | expire_old_diagnostics |

The authenticated connection received `SESSION_ROUTER_FAILED_SAFE_HALT` and
`SESSION_ROUTER_STARTUP_HOLD` while detailed console tracing was disabled. The
new bot stdout window contained 93,290 bytes and zero detailed
`[EVAL-TRACE][...]` lines. Stderr still reported the startup problem and one
incomplete-scope warning. This demonstrates visible failure reporting without
the old detailed console duplication; it does not prove normal trade/exit
event delivery or every StateManager failure event in production.

The relay also supplied market/price messages, but those are not proof the bot's
own feed connected. There were **zero natural `signal_analysis` messages**.
This observation is authenticated transport evidence, not browser rendering,
customer screenshot evidence or a newly completed paper trade. The retention
target is periodic cleanup, not a hard instantaneous disk quota. Available disk
space at the after observation was 142,388,912,128 bytes, approximately 132.6 GiB.

## Startup failure: current producer and consumer

[Sanitized transition facts](startup-scope-trace.json) show:

1. The last successful activation was stocks/Alpaca on December 14 at
   14:30:33 UTC. Both saved positions belong to that paper stock scope.
2. `core/SessionRouter.js:308-316` selects the startup target from the current
   market phase. This invocation selected crypto/Kraken.
3. `_activateCrypto` calls reconciliation with no source adapter at
   `core/SessionRouter.js:1841-1849`.
4. The paper restore consumer requires the previous active session, broker,
   account and asset class to equal that new target
   (`core/SessionRouter.js:1369-1408`). The stock/crypto mismatch alone is sufficient
   to reject this invocation; no claim of a missing API key is needed.
5. Event 1692 records `startup -> crypto`, with
   `paper simulated positions=2 (prior_session_scope_mismatch)`.
   `run-empire-v2.js:2006-2024` then sets the runner inactive, skips broker connection
   and reports the hold. The exception is an existing reconciliation path, not
   a throw added by this activation.

The target selection predates the logging changes: blame identifies July 12
commit `becd6ad4b` for the current clock-based choice. SessionRouter source was
not changed during logging delivery or this observation. A successful
same-session restore does not cover a process stopped with stock positions and
restarted during the scheduled crypto period.

The next source investigation/repair belongs at startup session ownership:
reconcile saved position ownership before selecting a different scheduled
session, then use the existing authorized wind-down/flatten/reconciliation
lifecycle for any transfer. Removing the mismatch guard, rewriting saved scope,
deleting positions or repeatedly restarting would not repair that producer.
The exact resume/transition implementation still requires scoped review and
behavior verification; it is not implemented or accepted in this packet. The
current durable recovery record also needs an explicit supported recovery path,
not a manual JSON reset.

## Evidence custody and delivery boundary

Raw state, authenticated messages, source/protected-file manifests, log windows
and inherited documentation bodies remain local in `private/` with restrictive
permissions. Published receipts contain counts, hashes and selected nonsecret
scope facts. The read-only observer is retained in `fixtures/`; it does not
import or run trading modules and is an authorized runtime observation, not an
offline test bypass. No Jest test, paid Mercury call, new independent reviewer,
RAG rebuild or browser run occurred in this activation.

The author checked the receipt arithmetic, state equality, source identities,
actual response values and current producer/consumer path. Existing independent
reviews of the delivered production patches remain separate. This documentation
does not claim a fresh adversarial verdict or Stop 3 completion.
