Read-only helper review and authorized evidence linkage, 2027-01-01.

The independent review read all six prepared helpers: `activate.py`,
`capture-runtime.py`, `capture-log-window.py`, `browser-reasons.cjs`,
`verify-runtime.py`, and `integrated-history.cjs`. The reviewer did not activate,
restart, call a provider, change production source, or change configuration or
saved trading state. The coordinator subsequently authorized the limited edits
to the capture, browser, and verifier helpers described below. Those edits need
the coordinator's review before use; this is not an independent approval of the
reviewer's own helper changes.

The original review established these source-level boundaries:

- Activation targets only `ogz-prime-v2` through the canonical paper PM2 launch.
  Its checks cover delivered source, canonical configuration and credential-file
  hashes, existing daemon/process identity, and paper positions. The dispatch
  receipt is written before the restart command, preserving an incomplete or
  failed attempt. Source inspection does not establish a successful restart.
- Runtime capture reads the four named PM2 roles, source/configuration hashes,
  saved paper state and transition state. The named environment checks do not
  establish equality of every environment variable or monitor all other processes.
- Log capture reads bounded windows; it does not truncate or rotate logs. A
  detected shrink/rotation produces an explicit continuity limit. Marker counts
  are context, not proof that no runtime error occurred.
- The browser uses the actual authenticated page, natural WebSocket messages and
  rendered heatbar. It does not fabricate a decision or force a strategy. Starting
  it after restart can prove an observed post-start condition, not the literal
  first decision. The coordinator corrected that wording.
- The original verifier checked fresh paper frames and warmup timing, but did
  not correlate their owner with the restarted process. Its captured `botId`
  could not close the gap: this production decision path supplies no such field.
- The integrated fixture's JSON cloning covers selected serializable state;
  NoWick Map/Set bookkeeping becomes `{}` through that clone. Separate independent
  NoWick custody/lifecycle evidence covers those structures. The coordinator
  records this limit in the integrated summary. This helper review does not claim
  a separate final combined-source execution.

The bounded identity trace found the existing surfaces, without new instrumentation:

- `core/TradingLoop.js:773` constructs broker/account/asset/mode/symbol/timeframe
  scope; `:2253` and `:2292` send it on decisions. There is no PID, `botId`, or
  relay `ownerId` on these frames.
- Kraken account identity comes from the broker's API-key information response
  (`brokers/KrakenIBrokerAdapter.js:137`); Alpaca captures its account payload
  (`brokers/AlpacaAdapter.js:102`). The runner promotes that identity at
  `run-empire-v2.js:2377`. Account identity is not process identity.
- Existing `get_settings` requests reach connected authenticated bot clients
  (`ogzprime-ssl-server.js:2100`). The relay supplies the returned connection owner
  at `:2140`; its read API has no end-of-owner-list marker. `ConfigLoader.js:4467`
  returns profile, configuration identity and fields, not a PID.
- The relay also attaches its owner to `state_update` (`ogzprime-ssl-server.js:2190`),
  whose runtime scope comes from `core/StateManager.js:5136` and `:5206`.
  Current paper state has no runtime scope and had zero active trades at inspection;
  `data/session-router/transition-state.json.runtimeScope` supplies the saved scope.
- A read-only `ss -Htnpe '( sport = :3010 or dport = :3010 )'` inspection found
  the preflight bot PID 3794034/fd23/inode242654939 at loopback port57862 connected
  to relay PID1781712/fd24/inode242655566 at port3010, with exact reverse tuples.
  Server registration/configuration logs identify the relay connection but do not
  log its TCP peer or FD, so a direct ownerId-to-FD log mapping is unavailable.

The authorized helper correction adds this finite correlation:

- Capture records OS boot identity and `/proc/PID/stat` start ticks alongside
  existing PM2 PID/start values. It selects one established bot-to-relay socket
  and the relay's reverse tuple, validates both live FD symlinks against inodes,
  and rechecks process start ticks after capture. It stores only this selected
  pair, not unrelated sockets. Transition scope is allowlisted and account ID
  becomes a SHA-256 hash; raw account ID and account-bearing scopeKey are omitted.
- The browser makes two existing read-only settings requests around its natural
  observation, retains the response windows, and records one observed settings/
  state owner, matching paper profile and local canonical configuration hashes.
  It observes disconnect events. All stored scope projections omit raw account
  IDs. Natural decision identity joins to the owner's state by broker, account
  hash, asset class and execution mode. Symbol/timeframe remain recorded; natural
  MTF frames need not equal the router's base frame.
- Verification requires the captured PID/start identities and TCP pair to remain
  equal across the post-start snapshots, with the browser window bracketed by
  those captures. It joins the observed relay owner and fresh state/decision
  identity to the saved transition scope. It separately records whether a state
  frame with the same symbol/timeframe was observed.

This is a socket/process/owner/account correlation across recorded observations.
It is not a PID carried on each frame, continuous socket surveillance, or a
complete census of silent/nonresponding owners. Multiple observed owners,
disconnects, changed socket snapshots, or missing joins refuse acceptance. Natural
MTF frame identity is preserved without inventing a new trading policy.

Validation: the three edited helpers passed Python AST parsing / Node syntax
checking through `scripts/test-isolated.py`, with all three supplied explicitly
as fixtures. The same isolated shape check accepted IPv4 and mapped-IPv6 reverse
socket tuples, rejected missing/duplicate/wrong-owner tuples, and confirmed that
the saved scope projection contains only allowlisted values and an account hash.
No trading imports, production execution, browser visit, activation, or provider
call occurred in that check. Actual runtime receipts and coordinator review remain
pending; the earlier preflight receipt predates these new evidence fields.

Coordinator completion: read the complete revised capture, browser and verifier
helpers and this review, checked their frozen hashes, and accepted the bounded
read-only linkage for the already authorized activation. The archive and helper
records distinguish this coordinator review from the independent source reviews.
No new production instrumentation or configuration change is included.
