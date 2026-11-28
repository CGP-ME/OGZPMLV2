# Stop 3 confidence repair: approved paper activation

Date: 2026-11-28. Evidence timestamps are UTC; restart completed at 11:31:48 a.m. Pacific.

**Follow-up at 20:29 UTC:** Natural paper candidates have now exercised the repaired serializer with different original and adjusted confidence values. The initial startup observation below remains unchanged. See the follow-up evidence at the end of this record.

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

## Initial acceptance boundary at 19:37 UTC

**Restart, environment reload and saved-position preservation are verified. Fresh live confidence-candidate verification remains pending.**

The source repair already has isolated before/after execution and independent source/evidence review in [the repair packet](../stop3-confidence-receipt/RECEIPTS.md). This activation establishes the new process and unchanged approved source/configuration at startup, but does not turn a no-signal paper decision into proof that the changed serializer has executed with a candidate.

The receipt records a source-hashed pre-activation history prefix. Its most recent candidates occurred in hourly evaluations through 19:00 UTC. The next hourly close after this observation is 20:00 UTC/noon Pacific; that is an evaluation opportunity, not a guaranteed signal. No strategy settings were changed and no candidate or order was injected to manufacture a receipt. Historical entry ledgers remain untouched.

To finish this repair's live acceptance, inspect a natural post-restart candidate-bearing record and compare `strategySignals[].baseConfidence` with `decisionAttribution.baseConfidence`, retaining adjusted public confidence and the selection score separately. A candidate whose adjusted score differs from its original gives direct evidence distinguishing the repaired behavior. Entry-fill verification and the remaining Stop 3 selection-policy work stay separate.

The [completed independent Astra review](astra-review.md) reproduced the fixed decision window and event counts, checked all 58 source hashes and compared the complete saved position, closed-trade collection and halt records. It supports restart/preservation and keeps live candidate verification pending. Two wording corrections were resolved without changing any numeric evidence: standalone keyword matches and the unattributed socket-close line. Raw state, process environment, logs and the local standard-library observation helper remain in the private local evidence directory. This delivery contains curated observations and documentation only; it adds no runtime source change.

## Natural candidate follow-up at 20:29 UTC

[The follow-up receipt](live-candidate-receipt.json), SHA256 `9e6472d953e206e9a3cacf1c2fc6de3cd9f0e33757bb2a29e5c0eb6edf793df3`, pins the next complete decision-file window: bytes `16627717..17428434` (exclusive end), SHA256 `251c70dc3fb5284e81d9f78adb10fe7ce123185d780a848c287009005f65cd0c`. It contains 260 paper records through 20:26:40.876 UTC: 64 trading-loop decisions and 196 exit-only observations. Two records contain one candidate each. All 260 retain the established configuration fingerprint.

| Natural candidate | Original confidence recorded | Adjusted public confidence | Final selection score | Final decision |
| --- | ---: | ---: | ---: | --- |
| BTC-USD, EMASMACrossover, 1h, 20:00:00.596 UTC | 0.8 | 0.8739999999999999 | 0.8739999999999999 | HOLD: asset_already_open |
| BTC-USD, EMASMACrossover, 4h, 20:00:00.686 UTC | 0.675 | 0.64125 | 0.64125 | HOLD: asset_already_open |

The originals match nested `decisionAttribution.baseConfidence` exactly and differ from their adjusted values. The competing-strategy adjusted values also match the attribution's public confidence. The recorded score changes independently explain the results: the 1h candidate applies 1.15 then 0.95 to 0.8; the 4h candidate applies 0.95 to 0.675. The separate MTF annotation is not counted as another numerical multiplication. Both candidates suggested SELL, but the final decisions preserved the existing BTC position and skipped new entries. These rows exercise the corrected common serializer via the actual paper autopsy writer; they do not establish a new entry fill or a newly created position ledger.

At the 20:29:30 UTC runtime/state check, all four processes retained their activation PIDs, start times and restart counts. Canonical launch environments and both configuration files match. All 58 activation-manifest source files match, including the repaired working TradingLoop with its preserved inherited edits. The same BTC position remains; only the four normal market marks identified in the earlier review differ from pre-restart state. All 1,228 closed records and the existing symbol-halt records are unchanged. The active session remains crypto/TARGET_ACTIVATED without a global pause or entry freeze.

The first read-only observer attempt looked for `competingStrategies` at the record root. Its assertion stopped publication. Inspecting the actual autopsy schema established the field belongs under `orchestratorDecision`; the corrected observer uses that path. This was an observation-script error, not a production change. No source, trading settings, signals or orders were changed to obtain these receipts, and no further restart occurred. The original 19:37 runtime receipt remains byte-for-byte unchanged.

The [completed independent follow-up review](live-candidate-review.md) reproduced the exact window, both full candidate objects and row hashes, numerical score changes, all 58 source hashes and the saved-position comparison. It found no contrary candidate evidence or material correction to the bounded claim. Combined with the existing isolated before/after evidence and approved activation, these natural receipts complete live acceptance of the original-confidence receipt repair. The malformed-input error path retains its isolated evidence; fresh entry fills and the rest of Stop 3 remain separate and open.
