# Live paper activation: native profile readiness

December 7, 2026 UTC. Trey authorized the restart and required direct runtime
verification. Source `9d64bed54f95ab82dad0419c4c83f6c98e59c17b` was committed and
confirmed on origin before activation. This packet closes runtime verification
of the native-history/receipt repair; it does not close all of Stop 3.

## Activated source and configuration

Only `ogz-prime-v2` restarted, through `ecosystem.config.js --update-env`, at
15:52:03–15:52:05. All four roles were online before and after. The bot's PID
changed once and its restart count increased once; the other three processes
retained their PIDs and restart counts. All four observed process environments
matched their canonical launch settings. The bot loaded paper mode with live
trading false. Runtime and persisted decisions carried matching canonical
settings/internals hashes and the same configuration fingerprint.

The 854-file preflight found only the reviewed orchestrator, TradingLoop and
live-report changes plus CHANGELOG relative to the previous activation. Source
and dotenv hashes remained equal across this activation window. Ten inherited
modified tracked bodies were preserved; this is a qualified working-source
activation, not a claim that the checkout was clean.

## What the running bot proved

- All five stock assets × seven broker-native frames hydrated: 35 slots. All
  30 intraday SMS history profiles had their full requested qualifying counts.
  The five daily profiles remained explicitly unavailable with required count
  zero under the existing automatic count rule; no fabricated daily profile.
- All 35 startup cache slots loaded. The bot restored 9,392 older completed
  native rows beyond the working windows, including 1,716 TSLA one-minute rows.
  Fourteen subsequent slot loads belong to two COIN recovery attempts and are
  recorded separately, rather than counted again as startup restoration.
- The frozen saved cache contains 18,112 rows in 35 slots: 18,087 REST-origin
  and 25 native-stream-origin rows. Every row has matching broker/symbol/frame,
  completion provenance, valid times/OHLC/volume and ordered unique timestamps.
  The prior legacy cache body remains equal. Nine cache saves occurred in the
  fixed bot window.
- All 33 natural analyses in the fixed window have retained decision-autopsy
  rows. Twenty-three reached strategy evaluation and each has exactly one
  `STRATEGY_HISTORY` event with matching analysis ID, broker, symbol, frame and
  completed-candle cutoff. The remaining ten are explicitly recorded warmup
  HOLD decisions. No missing decision is described as a successful evaluation.
- An actual session/ticket-authenticated dashboard client received three
  natural history events, for COIN, NVDA and TSLA. Their fields match the bot's
  trace records. The HTTP-served live-report JavaScript hash matches the
  reviewed file. This establishes local relay delivery; isolated prior evidence
  establishes panel-handler formatting. No fresh external-browser screenshot
  or public-hostname rendering proof is claimed.
- Both pre-restart positions, RIOT long 3 shares and MARA long 28 shares,
  survived restart with unchanged immutable position fields. They subsequently
  closed through recorded take-profit fills. At the final state capture, the
  bot held newly recorded RIOT short 8 shares and MARA long 51 shares. These
  are paper executions, not broker live fills or profitability acceptance.
- All 1,820 earlier completed-position rows remain equal. The capture tool
  observed all 3,066 prior journal paths retained. Eleven mutable post-exit replay JSON prefixes changed;
  no non-replay prefix changed. Their pre-window bodies were not copied, so this
  establishes path retention and unchanged non-replay prefixes, not full
  byte-for-byte preservation of every mutable replay artifact.

## Remaining warnings and limits

COIN retains its pre-existing `native_feed_unavailable` entry halt. The startup
transport receipt remains `degraded` with recovery pending for
`completed_history_not_current`. A ready SMS profile is distinct from current
feed health or permission to enter; the live log records COIN's entry refusal.
No halt was cleared manually.

The log also records configured share-range refusals for TSLA and NVDA. The window
includes a bot WebSocket closure and the relay's temporary no-bot warning. Relay
disconnect/re-identification supports the restart context, but the exact time of
the bot's untimestamped stderr line is not established. Subsequent authenticated
data delivery is directly evidenced. No new TypeError,
ReferenceError or uncaught exception was found in this fixed window. These
receipts do not establish an error-free whole bot or resolve those other rules.

The first dashboard observer authenticated but omitted the required dashboard
identification message. It consequently received prices and zero strategy trace
messages. That failed observer result is retained privately; its protocol was
corrected and the next observation succeeded. Production code was not changed
for the observer correction. An initial summary assertion also assumed only 35
cache-load records; the real log contains 35 startup plus 14 later recovery loads,
now reported separately. These are verification-tool corrections, not suppressed
runtime failures.

## Receipts

- `restart.json`, `source-preflight.json`, and before/after/observed/final boundary
  records: activation identity, configuration and state custody.
- `runtime-verification.json`, `history-coverage.json`, `decision-custody.json`:
  natural decision, history and persisted-state reconciliation.
- `native-restore-summary.json`, `cache-verification.json`: actual cache load,
  retention and native-row validation.
- `dashboard-observation.json`, `dashboard-join.json`: actual authenticated
  delivery and source-to-served panel identity.
- `log-windows.json`: fixed byte ranges and hashes through 15:56:27 UTC. State
  boundary was captured at 15:56:17; these are bounded observations, not a claim
  that a continuously trading process was frozen atomically.
- `fixtures/`: read-only runtime capture/verification commands. The dashboard
  observer imports only standard libraries, `ws` and `dotenv`, sends auth and
  dashboard identification, and sends no trading command. Private raw logs,
  state, cache, bank bodies and session material are not committed.

Completed independent reconciliation and its limits are recorded in `REVIEW.md`.
