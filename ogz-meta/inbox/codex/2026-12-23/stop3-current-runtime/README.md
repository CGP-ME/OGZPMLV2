# Stop 3 current-batch paper activation — 2026-12-23

**The reviewed batch through `ed36aad3632a293932d3e20b154afa51e67c8766` is activated.** This is evidence of the observed paths and preserved custody, not closure of Stop 3 or every trading condition.

Trey's standing authorization covers necessary reviewed paper restarts and environment reloads. `pm2 restart ecosystem.config.js --update-env` ran from 01:11:24 to 01:11:26 UTC. All four processes restarted exactly once and retained stable replacement PIDs through the 01:15:42 check. Each process's script/cwd and actual launch environment match the canonical role settings. No additional environment override keys were present. Both configuration files and the credential file remained byte-identical throughout activation. No credential values are published.

The authenticated dashboard observation ran from 01:11:37 to 01:15:37 UTC. Sixteen settings responses expose aggregate exposure 0.25 and the five unchanged confidence-curve values 0.5/2.5/0.5/0.5/4 as editable settings owned by config/settings.json. The bot's configuration receipt matches both canonical JSON hashes and revisions 27/17. Other services have fresh-process/source/environment evidence; this packet does not invent exported in-memory snapshots for them.

## Actual running observations

- The saved paper BTC long retained all 16 compared identity/entry/instruction/frozen-policy fields and its exact remaining quantity. All 2,280 older completed-position records were unchanged. No new position/close was forced or observed, and there were no symbol halts at either boundary.
- The socket delivered 1,505 admitted native marks; all seven frames 1m,5m,15m,30m,1h,4h,1d were observed. Nine account-state equity calculations reconcile initial capital plus realized plus summed open-position P&L, and nine position-owner comparisons match saved ownership.
- Six natural signal analyses were delivered. Real candidates rejected by ATR retain their names, original/adjusted score attribution, higher-frame confirmations and precise reasons in the dashboard message. For example, two actual short candidates at 69.417% and 90% were reported as rejected by ATR, rather than described as absent or zero-confidence. `natural-observations.json` contains the account-redacted receipts.
- The startup exercised seven native-cache restorations and fourteen history applications. REST supplied 250 or more bars on every configured frame. This proves the new loader ran in the current process; the specific short-REST/working-cache failure remains proved by the independently reviewed isolated contrasts, not invented as a live occurrence.
- No new ORDER_PLAN occurred in this finite window. The sizing repairs and instruction storage have actual isolated fill/state/journal/reload evidence plus current activation; no natural post-restart entry is claimed. Browser rendering and customer Save are also separate from authenticated transport delivery.

## Source and preservation

`source-qualification.json` identifies every difference from the previous activation and the retained inherited differences from the published commit. All 679 source hashes agree before, after and at the final observation. The preserved inherited settings/ConfigLoader/StateManager/websocket/test/harness work is not silently treated as reviewed delivery. No position, journal, history or bank was deleted. Once observation completed, subsequent authorized writers were released; later disk edits do not alter the identity recorded here.

`source-manifest.json.gz` retains those hashes. Raw account state, socket messages, credentials, log offsets and command output remain private. `runtime-verification.json` contains the sanitized reconciliations, and each capture/activation receipt identifies its exact observation time.

## Log and verification limits

Bounded log reads never flushed, rotated, truncated or deleted PM2 files. Seven streams preserve their pre-activation offsets; the bot error stream shrank during the observation and its old untimestamped tail cannot be attributed to this activation. Its historical ntfy 429 and old stock-transition messages are therefore not new incidents. This packet does not claim a complete startup-stderr audit or zero errors. The continuous bot output's sole `error` match is the existing ErrorHandler registration, not an exception; continuous streams contain no uncaught/unhandled/fatal marker. Authenticated observation had no connection errors.

The first receipt checker failed because Python and JavaScript serialize some JSON numbers differently. The corrected checker uses a builtins-only Node JSON/hash utility matching the inspected ConfigLoader canonicalization; it imports no trading module. Both source files remained unchanged. The correction and raw attempt disposition are retained; no bot fix resulted from that diagnostic issue.

Commands are in fixtures/: capture-runtime.py, activate.py, observe-dashboard.cjs, verify-runtime.py and capture-log-window.py. They are explicitly authorized runtime operations/readers, not offline trading-module tests. Do not rerun activate.py as a verification shortcut; it refuses an already-recorded activation. Current source fixtures and trading probes continue to use scripts/test-isolated.py.
