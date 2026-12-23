# Independent review: dashboard WebSocket bot identification

Date: 2026-12-23. Reviewer: `astra_stop3_delivery_review`.

**Disposition: no blocker reproduced in the supplied candidate within the assigned behavior.** A connection authenticated only with a dashboard session ticket can no longer identify as the trading bot. The actual production bot client still authenticates with its raw credential, identifies successfully, and answers the server's automatic settings request. The change distinguishes credential types; it does not prove which operating-system process holds the shared raw token.

Neutral question: **How does the proposed source change affect which authenticated WebSocket connections can identify as the trading bot?** Evidence was chosen independently from the supplied source. No author fixtures, results or conclusions were read. No unrelated authentication redesign was investigated or proposed.

## Exact reviewed source

- Base: `587ebfc6340c13802df99817b0cfbaa4933d70ac`.
- Changed file: `ogzprime-ssl-server.js` only.
- Base server SHA-256: `17db39d7768c517bcabc66a88c2375994824f5ea9c84e870dc1ff12bc9e62bd2`.
- Candidate server SHA-256: `ecbd1706ebcb553db231ec3e6dc600778e97469eab67528420efcc5c2e8c6062`.
- Supplied patch was applied to the base in a temporary directory and its bytes matched the supplied candidate exactly.
- Each run restored and hash-verified **856 eligible base source files**, then overlaid only this candidate server when requested. Current timing, EMA and other concurrent changes were excluded.
- Exact dependency hashes are retained in `source-manifest.json`. The read-only installed dependencies reported Node `v22.22.1`, `ws` `8.18.3`, and Express `4.22.1`.

The working server was already different from this supplied candidate at review start and remained SHA-256 `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159`. The verdict is therefore not a review of the entire working server. Parent work advanced HEAD from the base to `5f9468478a4b6bb1e685419535bd76edeaf8e02d` and changed observed StateManager/OrderExecutor bytes; `preservation.json` records these separately. The reviewer did not edit any of those files.

## What executed

Both variants ran the **complete real server as a child process inside `python3 scripts/test-isolated.py`**, using real local HTTP and WebSocket sockets in its disposable network namespace. No authentication, session, server message handler, ConfigLoader, WebSocketManager or settings consumer was stubbed.

The fixture created fictional credentials only inside isolation. It used the actual HTTP session endpoint, the cookie-only ticket-renewal endpoint and the actual server WebSocket authentication handler. The real `core/WebSocketManager` performed the ordinary bot handshake, consumed the automatic `get_settings` request and published its actual ConfigLoader settings receipt to a session-authenticated dashboard. Synthetic state frames were then sent through that real connection to distinguish trusted cached state from session-client input. These frames are explicitly test data, not observed customer positions.

There were **12 cases per source variant**, with **124 passing execution assertions** (61 base, 63 candidate) and **37 passing cross-variant comparisons**. The additional candidate assertions establish that denied clients remain usable as ordinary dashboards. Both full server processes shut down successfully. Final receipts and comparison output were read completely.

| Path or consequence | Base | Candidate |
|---|---|---|
| Real WebSocketManager: raw token → authentication → bot identification | Accepted | Accepted |
| Automatic settings request → actual bot settings receipt → dashboard | Successful | Successful |
| Session-ticket connection identifies as bot before choosing a role | Accepted | `Bot authentication required` |
| Session-ticket dashboard later identifies as bot | Accepted | `Bot authentication required` |
| Session-only claimant supplies `botAuthenticated`, `authenticated`, and `clientType` fields in its identify payload | Bot role granted by unguarded base path | Fields do not grant the role |
| Session-only claimant sends marked `state_update` | Relayed and cached as bot state | Not relayed or cached as bot state |
| Dashboard sends a journal request while claimant is connected | Request reaches claimant | Request does not reach claimant |
| Existing settings-read relay targets session-only claimant | No | No |
| Claimed-bot session disconnects while real bot remains connected | Clears cached state | Trusted cached state remains |
| Refused claimant identifies as dashboard and requests real bot settings | Not applicable to base acceptance | Successful on the same connection |
| Raw-token-authenticated dashboard later identifies as bot | Accepted | Accepted |
| Session connection subsequently authenticates with valid raw token, then identifies as bot | Accepted | Accepted |

The ordinary authentication boundaries are unchanged in the executed contrasts: wrong HTTP credential and ticket issuance without a session cookie return 401; unauthenticated bot identification, wrong raw token, a ticket without a cookie, missing/wrong Origin, and a consumed ticket are rejected and the socket closes with 1008. Valid cookies renew tickets without sending the raw token again.

## Reachable consequence and meaning

In the base, obtaining a valid dashboard session and ticket is enough to reach the unguarded bot-identification assignment. The tested session-only socket then becomes eligible for generic bot-to-dashboard relay, snapshot caching, journal-request relay and bot-disconnect cache clearing. The relay stamps the accepted connection's identity onto submitted position data. This means an authenticated session client can substitute data at the relay and displace the real bot's cached snapshot; disconnecting that client can also remove the cached snapshot while the genuine bot remains connected.

The candidate refuses that role assignment before any registration response or role change. Executed state fanout, snapshot replay, journal routing and disconnect behavior match the refusal. An already identified dashboard retains its dashboard use; an authenticated connection without a role can choose dashboard afterward. The existing settings-read routing already required raw-token authentication in both versions and was not newly secured by this change.

These are reproduced relay consequences in a synthetic local environment. A misleading snapshot could affect an operator's understanding of positions or bot status. This review does not claim a live attack, an affected customer, actual rendered misinformation, a financial loss, or unauthorized trading execution.

## Source evidence

Server line numbers below refer to the supplied candidate; the base has the same authentication producer and four fewer lines after the inserted guard.

- `ogzprime-ssl-server.js:214-250`: the real HTTP producer verifies the raw token to issue a session and ticket, and permits a valid session cookie to renew a ticket.
- `server/dashboard-session-auth.js:39-90`: session and ticket records have their configured expiry, and consuming a valid ticket removes it. This actual module ran; expiry timing itself was not exhaustively tested.
- `ogzprime-ssl-server.js:1890-1940`: non-auth messages require authentication; ticket authentication requires same-origin request headers and a valid session cookie. `rawTokenAuthenticated` alone produces `ws.botAuthenticated`.
- `ogzprime-ssl-server.js:1958-1973`: candidate checks that server-owned flag before assigning `ws.clientType = 'bot'`, acknowledging identification and requesting settings.
- `ogzprime-ssl-server.js:1975-2006`: dashboard identification and cached snapshot replay remain available.
- `ogzprime-ssl-server.js:2100-2111,2124-2147`: the settings read/receipt consumers already require a raw-token-authenticated bot connection. Actual `get_settings` routing and the normal bot receipt were executed; settings saves were not invoked.
- `ogzprime-ssl-server.js:2166-2214,2227-2238`: journal routing, generic bot-to-dashboard relay/cache, and bot-disconnect invalidation consume the assigned role. All four consequences above were exercised over actual sockets.
- `core/WebSocketManager.js:159-190,235-258,322-324` and `140-151`: the production bot sends its configured raw token, waits for authentication success, identifies as `trading_bot`, and handles settings requests. This actual path ran unchanged in both variants.
- `public/js/websocket.js:237-253,388-420`: the browser source normally obtains a session ticket, authenticates, and identifies as dashboard. This is source evidence; the fixture used actual server endpoints and protocol clients, not a browser DOM run.

## Limits

This is a bounded source and isolated integration review of bot identification. It is not a complete authentication audit, credential-compromise defense, session revocation/reauthentication audit, browser compatibility run, production deployment check or live incident reproduction. It does not authenticate a distinct machine or process: a client with the shared raw token still passes, including a client that initially calls itself a dashboard. That unchanged behavior was explicitly executed.

No live environment, credentials, sessions, broker account, customer state, PM2 process or public endpoint was accessed. The production server's unrelated market-feed startup and dashboard price refresh attempted network operations inside the isolated namespace and logged unavailable-network errors; they could not reach external services. No paid-model route was invoked. No trading order or settings save was sent. The ordinary bot client was given a synthetic context and the real ConfigLoader/StateManager inside isolation; the complete trading runner was not started.

Assertions about absent relay delivery use WebSocket ping/pong barriers after message processing, not a claim based solely on an arbitrary short timeout. Cache observations use new authenticated connections after the relevant operation. The source payload overlays exact base code; host dependency directories remain read-only and their installed package versions are recorded. TLS/nginx behavior and a real browser's Secure-cookie enforcement were not exercised by these local HTTP requests.

## Reproduction and compact preservation

Final evidence is `base-final.log.gz`, `candidate-final.log.gz` and `comparison.json`. Earlier `*-initial.log.gz` receipts are superseded successful runs before ticket-renewal and dashboard-continuation assertions were added. There were no reproduced production blockers or failed final cases. Compression was byte-roundtrip verified.

The full source payload may be omitted from delivery. Rebuild it from the published base and retained patch:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/dashboard-bot-identity-review/fixtures/rebuild-source.py
```

Reconstruction was executed and matched SHA-256 `840d6e97100b7e3dd53147d5a0bc485bb157cf8c780148db9b1168ee5915a609`. It uses Git reads and a temporary directory under this packet; no Git/index mutation is required.

Execute either `base` or `candidate`:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/dashboard-bot-identity-review/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/dashboard-bot-identity-review/fixtures/source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-23/dashboard-bot-identity-review/fixtures/review.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-23/dashboard-bot-identity-review/fixtures/source-variant.py \
  candidate node ogz-meta/inbox/codex/2026-12-23/dashboard-bot-identity-review/fixtures/review.cjs
```

Verify retained receipts without importing production code:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/dashboard-bot-identity-review/fixtures/compare.py
```

Direct summary output:

```json
{"casesPerVariant":12,"comparisonChecks":37,"executionChecks":124,"verdict":"No blocker reproduced within the supplied bot-identification behavior"}
```

Only this assigned review directory was written. No production/shared-document, Git/index, host runtime, broker or paid-model writes were made. No previously delivered packet was changed. See `MANIFEST.md` for preservation hashes and purpose.
