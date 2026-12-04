# Paper activation of the indicator history repair

Commit `c186dc2b1e653e16fd2c593ded04fdd5bb6d0ee7` was confirmed on the named
remote branch before activating only `ogz-prime-v2` through `ecosystem.config.js`
with `--update-env`. Trey's existing restart/reload authorization covers this
activation. The other three services retained their PIDs and restart counts.
The command ran at 07:01:23–07:01:24 UTC on December 4, 2026.

The specific history repair is demonstrated. **Clean dashboard/runtime acceptance
is still blocked:** a later dashboard heartbeat timed out after its outgoing
queue grew. The initial successful observations below do not override that failure.

## Observed history and decisions

All seven configured BTC frames—1m, 5m, 15m, 30m, 1h, 4h and 1d—returned the
requested 250 broker-native candles. The hydration receipt has no unavailable or
recovery-pending entries. The span between the first and last of 1,750 history
publication events was **6,207 ms**, versus **118,600 ms** in the retained prior
activation. These are measured processing spans, not total process startup time
or a universal latency guarantee.

The original fixed window ends at 07:03:11 UTC. It contains two complete natural
1m paper analyses, each using 250 history bars and linked through strategy
decision, decision autopsy and the matching persisted autopsy row. It also contains
five exit-only starts and native ingress for every configured frame. The raw
matched autopsy rows are retained privately with their hashes. No trade was forced
for this observation, and no profitable-trading claim follows from it.

The bot, relay configuration receipts and saved decisions agree on fingerprint
`06a0802f47ec58af72e0c75018823d6a682925cefc9a46a08fec872b440f485c`,
settings revision 24 and internals revision 15. The canonical settings and internals
hashes were independently recomputed from the two configuration files. Mode proof
reports paper execution, live trading false and backtest false.

## Preservation and runtime boundaries

- All four canonical processes were online at the final 07:08:21 UTC boundary.
  Only the bot restarted, exactly once, from PID 849330 to 856370. Its saved state
  has one paper position, no symbol halts and no pause; SessionRouter is on crypto
  with new entries unfrozen.
- All 854 captured working-source identities match across the before, immediate
  after, observed and final boundaries. This is a manifest of the actual shared
  checkout, including inherited work; it is not a claim of a pristine checkout.
  The two canonical configuration files and dotenv identity stayed unchanged.
- The position present before reload survived the immediate after/observed
  boundaries with its identity, entry terms and frozen exit policy unchanged.
  By the final boundary it has a matching closed record and another paper position
  is open. All 1,497 prior closed rows remain equal as parsed values; the final
  state has 1,498. This records natural lifecycle activity, not a full accounting
  audit of that trade.
- All 2,419 captured journal prefixes matched immediately after reload and at the
  observed boundary. At the final boundary, 2,414 still match and no file is missing;
  five existing trade-replay JSON files have changed. Their current saved content
  includes the 07:05 closed 5m candle in `postExitCandles`, with save times at
  07:05:02 UTC. `core/TradeReplayCapture.js:331–389` owns post-exit candle updates
  and persistence. Current copies and metadata are retained privately. The capture
  retained earlier hashes, not earlier JSON bodies, so exact field-by-field
  preservation of those five rewrites is not established. They are not labeled
  corruption, and all-byte preservation through the final boundary is not claimed.

## Failure retained for the next repair

The original window has no Kraken data-watchdog reconnect or dashboard heartbeat
timeout, but it does have two trace-delivery backpressure warnings: buffered byte
counts **1,345,647** and **392,419,085** exceed the existing 1,048,576-byte limit.
The contiguous follow-up window ends at 07:05:11 UTC and records:

> [Heartbeat] TIMEOUT - no pong in 38s - forcing reconnect

The dashboard reconnect and configuration exchange follow in the saved logs. No
Kraken data-watchdog reconnect appears in either fixed window. Those observations
separate the reduced history-processing stall from the still-failing dashboard
delivery path. Warning suppression means two log warnings are not a count of every
skipped trace event.

Source leads, not a completed causal diagnosis: `core/CandleProcessor.js:1137–1220`
builds a price message containing candle history and render overlays for each
native update, including both top-level and nested copies. `core/TraceSpine.js:278–312`
skips trace sends when the shared dashboard socket is buffered, while
`core/WebSocketManager.js:381–428` places application heartbeats on that socket.
The relay parses and fans out bot messages at `ogzprime-ssl-server.js:2186–2220`.
The next investigation must identify and measure the producing message path;
raising heartbeat/buffer limits or shrinking required strategy history is not a
completed source repair. No dashboard source change was made in this activation.

## Evidence and limits

`delivery.json`, `activation-command.json`, the four boundary files,
`preservation-verification.json`, `log-windows.json`, `runtime-verification.json`,
`followup-log-windows.json` and `extended-observation.json` retain the scoped
results and custody identities. `runtime-verification.json` describes only its
original window; `extended-observation.json` records the subsequent failure.
The independent aligned Astra review is in `REVIEW.md`. No paid Mercury call was
made under Trey's existing exception.

Raw logs, account-scoped journal paths, saved state and autopsy bodies remain in
the private evidence directory and are not published. Collection/verification
helpers read files and PM2 metadata; they do not import trading modules or change
runtime/state. No Jest or new trading fixture ran during activation.

The numeric parity fixtures remain separate evidence. The live trace does not
emit a natural SMA200 value, prove every strategy is ready, establish unique or
contiguous history solely from counts, or close Stop 3. Older interior insertions
and mature/multiple chunks still use full replay. Ntfy remains with Trey.
