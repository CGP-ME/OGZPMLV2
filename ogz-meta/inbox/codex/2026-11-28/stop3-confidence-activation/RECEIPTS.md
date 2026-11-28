# Stop 3 confidence repair: approved paper activation

Date: 2026-11-28. Evidence timestamps are UTC; restart completed at 11:31:48 a.m. Pacific.

Trey explicitly approved restarting only `ogz-prime-v2` through `ecosystem.config.js` with `--update-env` for pushed repair `00dfb9cb710e8ba85e0c3787f6bf60da673acce4`. The [fresh preflight](preflight.json) rechecked local/remote identity, all 58 activation-manifest paths, both canonical configuration hashes, four process environments, saved position and session state. It found no unexplained drift. Private snapshots retained the pre-restart position/state, transition state and log offsets; raw private evidence is not published.

The [activation command](activation-command.json) ran with the launch environment from `config/internals.json`, targeting only the approved bot. It exited successfully at `2026-11-28T19:31:48.655487+00:00`.

## Observed runtime

[The fixed runtime observation](runtime-receipt.json) ends at `2026-11-28T19:37:45.336011+00:00`:

- Bot PID changed from `3364704` to `3509128`, with exactly one restart. Supervisor, WebSocket and checkout PIDs/restart counts remained unchanged. All four were online with canonical launch environments. The bot reports paper mode; no alternate dotenv path is present.
- The loaded configuration fingerprint is `99fe2ac60d6cdebe891843b5c4899528ec036bc1c7cbe08333df29c6b27e94f4`, matching the established configuration. Both canonical configuration files and all 58 source-manifest files match preflight.
- One saved BTC position remains under the same identity. Entry price, fee, timestamp, original/remaining order quantity, broker/account scope, strategy, exit contract, frozen policy and existing decision ledger match the pre-restart state. Closed-trade count remains 1,228. The existing symbol halt is unchanged. Normal market-driven position marks may update while the bot runs.
- The saved session remains crypto, `TARGET_ACTIVATED`, without global pause or new-entry freeze. Dashboard reconnection and the native-feed watchdog startup are present in fresh logs.
- Fresh traces show 1,708 broker-native candle events: 244 each for 1m, 5m, 15m, 30m, 1h, 4h and 1d. The same window records 420 boot REST-hydration candles and hydration completion. These counts establish receipt of events; they do not represent 244 newly completed candles per frame.
- The decision-file window contains 29 paper records: seven trading-loop decisions and 22 exit-only observations. All recorded actions are HOLD. There are no strategy candidates in that window and therefore no exercised live base-confidence field to compare.
- No new startup error was observed. The single stderr line records a dashboard WebSocket closure during the restart window; it has no PID, so it is not attributed to a particular process. Fresh startup stdout confirms the new process connects. The only non-trace standalone error/halt/failure word match in startup stdout describes PositionTracker's existing halt-on-mutation policy, not a triggered halt. The captured trace event set contains no failure event.

## Acceptance boundary

**Restart, environment reload and saved-position preservation are verified. Fresh live confidence-candidate verification remains pending.**

The source repair already has isolated before/after execution and independent source/evidence review in [the repair packet](../stop3-confidence-receipt/RECEIPTS.md). This activation establishes the new process and unchanged approved source/configuration at startup, but does not turn a no-signal paper decision into proof that the changed serializer has executed with a candidate.

The receipt records a source-hashed pre-activation history prefix. Its most recent candidates occurred in hourly evaluations through 19:00 UTC. The next hourly close after this observation is 20:00 UTC/noon Pacific; that is an evaluation opportunity, not a guaranteed signal. No strategy settings were changed and no candidate or order was injected to manufacture a receipt. Historical entry ledgers remain untouched.

To finish this repair's live acceptance, inspect a natural post-restart candidate-bearing record and compare `strategySignals[].baseConfidence` with `decisionAttribution.baseConfidence`, retaining adjusted public confidence and the selection score separately. A candidate whose adjusted score differs from its original gives direct evidence distinguishing the repaired behavior. Entry-fill verification and the remaining Stop 3 selection-policy work stay separate.

The [completed independent Astra review](astra-review.md) reproduced the fixed decision window and event counts, checked all 58 source hashes and compared the complete saved position, closed-trade collection and halt records. It supports restart/preservation and keeps live candidate verification pending. Two wording corrections were resolved without changing any numeric evidence: standalone keyword matches and the unattributed socket-close line. Raw state, process environment, logs and the local standard-library observation helper remain in the private local evidence directory. This delivery contains curated observations and documentation only; it adds no runtime source change.
