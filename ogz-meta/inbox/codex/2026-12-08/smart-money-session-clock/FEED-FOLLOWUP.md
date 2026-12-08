# Existing stock-feed condition observed before clock activation

This is a read-only follow-up lead, not a delivered feed repair. No timeout,
subscription, recovery, halt, saved position or configuration was changed.

The [fixed observation window](PREACTIVATION-RUNTIME.json), from 18:47:38 to
18:49:02 UTC on December 8, captured one Alpaca stream-silence reconnect. Paper
state was flat at both ends and five stock symbols had `native_feed_unavailable`
halts. The candidate clock repair was not loaded. Private matched lines and byte
offset/hash identities are retained; the initial state-shape collection attempt
failed in the read-only collector and was corrected before this receipt was made.

Independent aligned source review distinguishes two owners:

- `foundation/ResilientWebSocket.js:328` updates its application-message clock
  before parsing. Control/error messages can refresh it. At `:512`, the current
  Alpaca 60-second silence setting is checked on a 30-second poll; an open socket
  is terminated after the threshold. `config/internals.json:898` disables its
  heartbeat/pong checks. The socket decision does not consult session phase,
  expected bar cadence or REST evidence.
- `core/SessionRouter.js:1926` subscribes the stocks through native candles;
  `brokers/AlpacaAdapter.js:806` requests bars/updatedBars. Its REST verifier at
  `:764` explicitly permits intervals without qualifying trades. Thus application
  message silence exceeding one minute can occur without an unusable connection.
- `brokers/AlpacaAdapter.js:1170` and `core/OrderRouter.js:431` trace and re-emit
  the stale event. The reviewer found no production listener on OrderRouter's
  `brokerTruthUnavailable` that directly creates the observed native-feed halt.
- `run-empire-v2.js:2823` computes a separate native allowance (150 seconds for
  1m with this configuration). At `:2852` and `:3068` it considers scoped native
  observations and REST evidence, or sampled prolonged disconnection. Outcomes
  distinguish verified quiet, missing/revised delivery, resumed delivery and
  unavailable verification. Ordinary REST hydration does not advance the native
  observation clock (`core/CandleProcessor.js:986`, `:1105`).
- Native failure handling at `run-empire-v2.js:1631` / `:3120` blocks symbol
  entries and attempts flattening using a sufficiently current price. Without
  that price, flattening can fail explicitly. Recovery at `:1720` also requires
  fresh native observations, scope ownership, history and broker reconciliation.

Reachable risk: premature socket reconnection can interrupt delivery and repeat
authentication/subscription/history work. This source trace does not prove that
it caused each current halt. The observed current reasons are
`connection_unavailable`; causal verification needs timestamped socket/auth and
subscription events, scoped native event/receipt clocks, `NATIVE_FEED_EVIDENCE`,
and the associated halt/recovery records. Event-loop delay remains unmeasured.
Do not clear halts or change a timeout merely from these warnings.

Source base: `86bdd276babc9972fb0a4d4e6e24443aa500c532`; reviewed watchdog, adapter,
runner and routing source match that base. Preserved inherited configuration
remains part of the working runtime qualification. Principal hashes:

- RWS: `aa3ceb00c034dd43496f6c62d3aa541cc7058459eae6f70bb5ff6d1751612d72`.
- Alpaca: `c42ad3486f914d43c4056461de0659b3d796ba9595aafd10d509c8ede555d78d`.
- Runner: `a99c5ba6640289995c8a5d6a3baf526381095a89a08b36d94ff7fdb4135a70ab`.
