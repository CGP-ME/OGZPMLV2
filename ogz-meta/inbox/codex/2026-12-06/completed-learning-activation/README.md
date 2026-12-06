# Completed-position learning repair: paper activation receipt

Activation completed on December 6, 2026 at **01:00:12–01:00:14 Pacific** (09:00:12–09:00:14 UTC). Delivered repair: `e7c14e9fe9428cbe394dada2149f997470365292`, branch `codex/archive-legacy-env`.

Trey authorized restarting the bot as needed. His earlier authorization also covers necessary service restarts and canonical environment reloads. Both canonical configuration catalogs had changed since the previous activation, so the restart refreshed `ogz-supervisor`, `ogz-websocket`, `ogz-stripe` and `ogz-prime-v2` through `ecosystem.config.js --update-env`. The launch environment came from the canonical configuration. No production source, configuration, trading policy or saved state was edited for this activation.

## Observed result

| Evidence | Result and boundary |
| --- | --- |
| Process identity | All four intended scripts run from the repository, online with new PIDs and their canonical launch environment. The bot remains paper; live and backtest modes are false. |
| Working source | 854 inventoried paths match from immediately before restart through the final runtime capture. This is a working-source manifest, not a claim that the inherited checkout equals HEAD. |
| Saved position | The same BTC long remains open with quantity `0.0011560820732216155`. Identity, entry terms and frozen exit policy match. |
| Accounting | All 1,740 previous completed-position rows compare equal. No pause reason or symbol halt is present; SessionRouter is `TARGET_ACTIVATED`, crypto, without an entry freeze. |
| Journal | All 2,905 previously inventoried paths remain. Two replay JSON prefixes differ across captures. A follow-up retains their post-exit candle data and metadata; one file was saved again after the fixed window. Original bodies were not copied, so exact field-level preservation and change timing for those two files are not established. |
| Native history | All seven frames, 1m/5m/15m/30m/1h/4h/1d, report 250 requested and delivered bars, ready, with no recovery pending. This does not establish unique contiguous historical coverage. |
| Natural paper activity | Through 01:06:04 Pacific: 419 native ingress events per frame, seven entry analyses reaching strategy decisions and saved autopsies, plus 21 exit-only passes. Each analyzed symbol/timeframe/mode/configuration matches its persisted receipt. No trade was forced. |
| Configuration receipt | Bot startup, persisted decisions and relay request configuration agree on the effective fingerprint and both current canonical JSON hashes. Four-role OS launch-environment checks are separate from this bot/relay snapshot comparison. |
| Transport and diagnostics | Zero observed Kraken no-data reconnects, dashboard heartbeat timeouts or trace-backpressure warnings. Supervisor recorded one HTTP 502 health transition followed by recovery. The sole stderr line concerns dashboard closure within the preflight-to-first-after capture; it lacks a timestamp/PID, so exact attribution is not established. No stderr growth occurred between the first post-restart capture and the final capture. Browser rendering was not inspected. |
| Completed learning | Zero new completed-position outcome events in this window. The prior BTC position has not closed. Source loading is established; natural completed-position learning acceptance remains pending. The prior isolated 18-case verification remains separate evidence. |

## Pattern-bank preservation is qualified

The later bank capture at 01:07:40 Pacific retains the actual before/observed files privately. All 10,000 stock pattern records match. The crypto bank remains at 10,000 records, with 22 older observations removed and 22 added; shared records compare equal. Every removed observation has no recorded outcomes, wins or losses. All 282 prior crypto and 151 prior stock records carrying outcomes compare equal, and their outcome counters remain 478 and 1,177 respectively.

Existing age/cap retention and pruning remain active (`core/UnifiedPatternMemory.js:600–644`); the restart log records pruning. This is preservation of recorded outcomes during the measured interval, not preservation of every observation or approval of the retention policy. Existing retention ordering also uses `statusOrder[status] || 2` at line 630, which maps the intended promoted rank zero to two; that pre-existing ordering issue is not repaired or certified here.

## Source identity and inherited work

The previous activation was recorded against `eb6d44515c782b99e08666e921d12375215c4b8f`. Its `dashboard-delivery-pressure/activation/private/final-source.json` stores observed hashes in **`currentSha256`**; its separate `sha256` field retains an earlier baseline. The previous collector computes and verifies that distinction at `fixtures/capture-boundary.py:61–71`. Twenty-five inventoried paths changed from the observed previous activation. Their owners and the exact prior manifest identity are recorded in `source-custody.json`: delivered gauntlet/competition/fee-option work, equity/capacity/occupied-symbol receipts, completed-position learning, documented representation-only restoration, unused-validator restoration, and CHANGELOG.

Reconstructing the prior version with the residual inherited diff in a separate temporary Git index matched eight applicable inherited paths exactly. The whole apply returned 1 because OrderExecutor conflicted; it is not reported as a successful whole-tree reconstruction. For that file, retained before/after source identities instead connect the previous activation through the reviewed equity, capacity and learning repairs. The real index and working production files were not changed by this check. This establishes source continuity, not retroactive review or delivery of unrelated inherited work.

## Supporting artifacts

- `activation-command.json`: authorization, actual command, timestamps and exit status.
- `before-boundary.json`, `after-boundary.json`, `final-boundary.json`: process, configuration and preservation observations.
- `runtime-verification.json`, `log-windows.json`: fixed startup/decision/relay evidence and raw-artifact hashes. Raw logs and matched decision rows stay private.
- `bank-preservation.json`: exact pattern-record comparison and its limits.
- `journal-followup.json`, `diagnostic-summary.json`: qualified replay-file follow-up and the observed transient health/closure messages.
- `source-custody.json`: source manifest identities, inherited-source continuity and reviewed delta attribution.
- `REVIEW.md`: independent Astra artifact review under Trey's Mercury exception. No paid review was called.

`fixtures/capture.py` performs explicitly authorized read-only runtime collection without importing trading code. `fixtures/verify-activation.py` is the unchanged December 4 activation artifact reader; it imports only standard libraries and uses Node built-ins to hash data-only JSON. These are runtime receipt checks, not live trading probes or isolated replay tests.

The log window begins at the retained preflight offsets. Verification selects the new bot startup checkpoint, and relay stdout selects the new listening marker; the omitted old relay byte count and full raw log remain retained. Verification covers the recorded interval, not an indefinite health guarantee. Old learned samples, direction/strategy qualification, feature attribution, direct-writer duplicates and accounting-to-learning interruption remain open as documented in the delivered repair packet.
