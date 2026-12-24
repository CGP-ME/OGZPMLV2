# Account-header bot-disconnect repair — December 24, 2026

Trey approved correcting the existing server bot-close notification and affected dashboard consumer, proving that an open dashboard clears stale account figures and that a new bot snapshot restores them. Trading, accounting, settings and unrelated connection behavior are outside this change. The broader eight-item Stop 3 reconciliation belongs in the existing [disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md), using existing receipts rather than another audit.

## Reproduced problem and authoritative repair

Baseline `1eec358495e1f57df17c7c87110d22d6b7b6e295` clears the server's cached snapshots when the bot socket closes, but does not notify a dashboard whose own socket remains open. Actual server close/relay/replay code, StateManager projection, Socket and HeaderStrip executed in mandatory isolation. With a synthetic $1,000 account, the retained page still showed $1,000 and SAFE after the bot close and after two simulated minutes of independent market/pong traffic. A newly opened page correctly waited for a snapshot. This is a producer-to-existing-consumer gap, not a change to account arithmetic.

The server's existing close handler now publishes `bot_disconnected` with its already assigned connection owner. It clears the cached snapshot only if it belongs to that owner (or there is no account snapshot). The existing header consumer clears all account fields together using its existing unavailable rendering, only when the notification names its current owner. A later ordinary `state_update` restores figures from the new owner. A delayed old connection close cannot erase the replacement owner's figures or replay cache. No new watchdog, timer, configuration, wrapper, accounting calculation, trading gate or throw is added.

Notification recipients remain authenticated open dashboards. A send callback error is recorded and that failed recipient transport is terminated, allowing its existing browser-disconnect behavior to clear stale figures. This concerns failure to deliver this notification; normal connection management is unchanged.

## Executed evidence

The author probe records ten observations for baseline, inert candidate and actual edited production source:

1. Initial real StateManager account projection.
2. Bot disconnect while the dashboard transport stays connected.
3. Continued market-only traffic beyond the ordinary data-watchdog interval.
4. A new page while the bot is absent.
5. A replacement bot snapshot with a different result and owner.
6. A delayed close from the prior owner.
7. A new page receiving the replacement owner's retained snapshot.
8. The replacement owner's own disconnect.
9. A second fresh connection with a loss instead of a gain.
10. Ordinary browser disconnect behavior.

The repaired phases show unavailable account fields/WAIT during the actual-code bot-close path; synthetic +$75 and -$25 snapshots restore their exact values afterward. The dashboard remains connected in the bot-only close cases. Anonymous viewers, bot peers and closed viewers receive no notification. These are exact-code observations with synthetic account/DOM/WebSocket/clock boundaries, not natural paper events or actual browser proof.

Run from the repository root:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/header-disconnect/fixtures/disconnect-observe.cjs -- node ogz-meta/inbox/codex/2026-12-24/header-disconnect/fixtures/disconnect-observe.cjs
```

The source identities are embedded in every retained result. Corrected server SHA-256: `5bbd322462532925e4d38b5006f672692083c6845aecd4eb666094e1ed217ad2`. Header SHA-256: `5a4596a78a3d3cfd5259d04088e1cf10a8ba8530ad79e55a3e9319abb47d6a57`. StateManager, Socket, ConfigLoader, FeeModel and the isolation launcher match across the baseline and repair observations. The author reused the prior header-review DOM fixture and labels that reuse; it is not the independent review.

## Review, delivery and runtime boundary

The fully aligned independent Astra independently executed eleven lifecycle cases with real isolated WebSocket transport and found no blocking defect in the approved behavior. Its complete [review packet](../header-disconnect-review/README.md) identifies exact source hashes, executed callback boundaries, all successful cases and its preserved initial helper failure. The parent read the complete review and eleven receipts, verified matching source identities, and accepted the scoped result. Required alignment exposed the earlier H5 report; that historical exposure is disclosed rather than described as perfect blinding. The reviewer does not receive this fixture or the author's answers before investigating. Mercury is unavailable and is not called under Trey's clean-Astra exception.

At the preflight/source-delivery checkpoint, all four canonical processes were online, paper mode was explicit, one BTC paper position remained saved, and both canonical configuration hashes matched the prior activation. No restart had yet occurred at that checkpoint. Delivery preceded the separately authorized relay activation and bot-only restart with an open public dashboard. The subsequent actual-browser sequence and preserved-state/process comparisons are recorded below.

This scope is the account figures/counters/loss display in the header and its existing shared transport notification. The separate bot-posture banner and status-light lifecycle are unchanged and are not covered by this result. It does not certify freshness of every separate dashboard panel, detect a bot that remains connected but hangs, change strategy decisions or certify the whole of Stop 3. No new provisional trading number exists. The runtime proof below retains those limits.

## Actual delivery, activation and public-browser result

Source repair **`dad3177d5aca4cc295d111737c51eacfc54a0c3b`** was committed and pushed; local HEAD and the remote branch matched before activation. Under Trey's standing necessary-restart authorization and explicit browser-verification approval, the canonical ecosystem restarted only `ogz-websocket --update-env` at 06:25:04 UTC, then only `ogz-prime-v2 --update-env` at 06:25:30 UTC to exercise the real bot-close path. The supervisor and checkout process identities did not change. No settings, credentials, positions or journals were manually modified.

[Actual public-browser receipt](browser-verification.json), using Chromium 156.0.8078.4 and `https://ogzprime.com/unified-dashboard-v2.html`:

| Observed UTC | Same open customer dashboard | Account result |
| --- | --- | --- |
| 06:25:19.148 | Initial snapshot, connection-1 | $6,317.82; -$3,682.18 (-36.82%) since start |
| 06:25:31.257 | Real `bot_disconnected`, viewer still connected | `$--.--`, account P&L unavailable, counts/unrealized/baseline cleared, loss display WAIT |
| 06:25:34.195 | Fresh snapshot, connection-2 | $6,317.62; -$3,682.38 (-36.82%) since start; every inspected value equals that new frame |
| 06:26:04.350 | Subsequent natural snapshot, connection-2 | $6,317.59; -$3,682.41 (-36.82%) since start; every inspected value still equals its frame |

Connection names above are stable public aliases; exact relay identities remain private. **One dashboard WebSocket opened and zero closed throughout the sequence.** The new figure therefore did not depend on reloading the page or reconnecting its socket. The served header SHA exactly matches the reviewed source, the page returned 200/no-store, and no page exception occurred. No source override, fabricated frame, setting Save or forced trade was used. The disconnected and recovered rendered header screenshots were visually inspected; hashes are retained in `browser-artifacts.json`, with the originals kept private.

[Runtime preservation verification](runtime-verification.json) checks 679 source/config identities, matching canonical launch environments, unchanged configuration/credential hashes, one preserved BTC paper long of `0.006619647931353077`, sixteen saved entry/owner/policy fields, unchanged entry sizing and all 2,310 prior completed-record hashes. All four services were online and stable in the observed window; the existing three symbol halts remained. The session remained `TARGET_ACTIVATED`, crypto, entries unfrozen, with no global pause reason. No new fill or completed trade is claimed by this short observation.

[Bounded log capture](log-window.json) records two expected StateManager dashboard-socket-close notices from the two controlled restarts and no other new stderr bytes in the inspected streams. Bot/relay stdout shrank during observation, so those historical tails are excluded and complete continuous startup stdout is not claimed. These helpers read bounded log regions; they did not truncate, rotate or delete any process log. Disk remained at 58%, about 133 GiB available. GitHub again reported its existing 122 default-branch dependency advisories; this repair did not investigate or change that separate inventory.

**Disposition:** the approved observed-bot-close/account-header clearing and fresh-recovery repair is delivered and actually demonstrated on the customer page. The other scope limits above remain. This does not close all of Stop 3 or certify every separate dashboard/status panel.

[Independent closeout receipt comparison](RECEIPT-REVIEW.md) verified the published/private captures, screenshots, process changes and preserved-state claims. Its ancillary command-evidence gap and the parent's explicit command-observation record remain disclosed.
