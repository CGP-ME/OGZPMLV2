# Unexpected-crash recovery: Trey's decision

Recorded 2026-11-30 against HEAD `5f4e08827ae98cc928f523da530973e5d6652697`, branch `codex/archive-legacy-env`. This is a decision record and source trace, not an implemented or activated repair.

## User instruction

> i think that flattening whenever the bot crashes is the smartest thing to do because theres no telling why it crashed or whow long its going to take to get it back up

For an unexpected crash, the intended recovery outcome is flattening the bot's exposure. This supersedes the earlier preserve-versus-resume question for crash recovery. It does not select behavior for intentional operator stops, unrelated manual positions, or every possible mode change. It does not authorize the bot to initiate its own shutdown.

## Current implementation evidence

The following files match HEAD at this observation. They are source evidence, not proof of the running process's loaded bytes.

- `run-empire-v2.js:4003-4021`: SIGINT/SIGTERM and an uncaught exception invoke shutdown. Runtime unhandled rejection instead records the error and continues.
- `run-empire-v2.js:3879-3989`: shutdown stops scheduling, settles tracked operations, disconnects adapters, persists state and exits. It does not initiate position flattening. An already-running operation can finish; that is not a new flatten instruction.
- `core/SessionRouter.js:1952-1969`, `brokers/AlpacaAdapter.js:293-334`, `kraken_adapter_simple.js:1416-1475`: router stop and broker disconnect perform cleanup without requesting liquidation.
- `scripts/supervisor-daemon.js:243-249,319-326,538`: the bot-specific escalation requests an advisory stopped-bot notice, not broker execution.
- `run-empire-v2.js:1678-1764`: a separate feed-fault path attempts closure of affected positions while the program runs. Missing current price or an unconfirmed close leaves an explicit unresolved position. This is not a process-crash flatten mechanism.

The uncaught-exception shutdown is also inconsistent with the no-automatic-shutdown doctrine at `ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md:7-11`. The relevant error producers and failure routing need investigation before changing that behavior.

## What the repair must establish

These are implementation and proof requirements derived from the decision, not claims that a mechanism already exists:

- Closing authority stays tied to the original bot order, broker, account and real execution. A paper restart cannot turn a real close into a simulated fill.
- Original entry/exit orders and actual remaining exposure must be reconciled before recovery submits anything. An outstanding entry or an already accepted exit must not create a second position or a duplicate closing order.
- A close request is not proof of a flat broker account. Confirm bot-owned remaining quantity and unresolved orders; record failures and outstanding exposure explicitly.
- A caught failure may leave enough execution time to request closure. A forcibly terminated process cannot perform cleanup; an unavailable VPS cannot run either the bot or a supervisor on that VPS. The component that remains able to act, and its actual broker permissions, are still to be established. No independent protection or guaranteed immediate fill is asserted.
- Detecting an unexpected crash must be distinguished from an intentional stop. Existing operator control and the approved PM2 recovery policy remain unchanged by this record.

No broker-wide liquidation of unrelated positions, new supervisory trading authority, new external service or automatic mode switch was implemented. The current fill-accounting repair remains unactivated until its recovery behavior is corrected, independently reviewed and demonstrated.

## Source identities and verification limits

| Source | SHA-256 |
| --- | --- |
| run-empire-v2.js | a196f8a598e98773351922268b3761429117093a1d299a6ede0b4d2ecb7796d8 |
| core/SessionRouter.js | 75c6285df4c9db67f41589d3f3e1da6ee7c6a4e73caa19256d029141a6c8f563 |
| scripts/supervisor-daemon.js | 4da0a416174ab0aa9e4ef496215a4980db04cc5c82f91ab2a469e20e4cf4048c |
| kraken_adapter_simple.js | 4078a049b53a52ec7b235dacf857b47ca92ef5bcff5d3617fb566cd25e7fc5bf |
| brokers/AlpacaAdapter.js | c42ad3486f914d43c4056461de0659b3d796ba9595aafd10d509c8ede555d78d |

Author review checked the complete shutdown routine and its relevant cleanup callees, the separate feed-fault close path, the supervisor bot branch, and the quoted user instruction. No production code or configuration was edited. No crashes, PM2 actions, trading-module imports, broker calls, real-account queries or paid-provider calls were performed. The earlier component reproduction remains bounded as described in [RECEIPTS.md](RECEIPTS.md). This record supplies no new runtime verification or completed-stop claim.
