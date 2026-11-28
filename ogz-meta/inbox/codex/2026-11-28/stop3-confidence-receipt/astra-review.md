# Independent Astra review: confidence receipt provenance

Date: 2026-11-28 UTC. Reviewer: `/root/astra_native_review`, the existing Astra reviewer. The parent accepted its refreshed full alignment before release: all 76 previously read guidance files remain byte-identical to the accepted baseline. Sorted guidance-manifest SHA256: `1cdd365dc48b31950152a96af3d57955049ad0b9652c66cd29708a683d7c4f8c`. This refresh does not substitute for the previously completed full reads.

Pinned tree: `deb7c3639097bfffba00bd0b5a875f2085ab8d87`; base: `02e6e66c6c5d2da9b587295308204730b78c2767`. Only `core/TradingLoop.js:318,369` changes. The reviewer used the pinned Git source, independently investigated before viewing the parent's verification evidence, and made no writes, tests, paid requests or runtime changes.

Question: candidate base-confidence provenance in entry and autopsy receipts — how can this behavior fail or cost money in production? The initial request specified source identity and the one behavior without supplying a diagnosis or desired verdict. It required reachable producers/consumers, error-path evidence, Fourth Shape implications and execution consequences.

**Code outcome: `no_break_found`; no blocking reachable defect identified.**

- Every admitted candidate is validated and receives fresh base attribution in `core/StrategyOrchestrator.js:2347–2387` before the sole ordinary insertion at `2460`. Attribution is assigned after spreading strategy output, so that output cannot override it. Both HOLD and winner returns preserve it (`2848`, `3014`).
- Attribution creation and ranking updates retain the strategy's original output separately (`265–303`); public conversion publishes the adjusted/capped score (`320–326`). The shared TradingLoop serializer now takes the original for both entry and autopsy records (`318`, `363`, `1806`). The error receipt uses the same provenance and retains null/error/raw evidence (`365–372`).
- No current selection, sizing or risk consumer of the receipt's outer base field was found. Adjusted competitor confidence and execution confidence/handoff remain separate (`TradingLoop.js:337,1382,1810,1904`). The schema, StateManager, journal bridge, journal and replay capture preserve the evidence. The demonstrated old defect could mislead diagnosis and tuning; no historical financial loss was established.
- No new throw, validator, default, gate or configuration is introduced. The existing normal serializer check now rejects missing attribution instead of borrowing public confidence, but the reviewer found no reachable current production candidate producer that omits attribution. This does not certify all inherited validators or malformed-input handling.
- Base remains the strategy's completed output before common orchestrator adjustments, not the seed inside its own formula. Internal contributor itemization remains separate Stop 3 work; for example, the EMA wrapper may incorporate Fibonacci confidence before returning its result (`StrategyOrchestrator.js:1599–1613`).

**Verification assessment:** the reviewer read the complete fixture, source identity, curated behavior evidence, receipt description and all three local logs. All 19 capsule files matched their pinned Git bytes and declared hashes; all nine candidate execution hashes matched the tree. Each curated run exactly matched its full log receipt, and all log hashes matched. Penalty, boost, capped-boost, unchanged-score, malformed-reason and empty-result observations support the stated bounded claims. Candidate inputs and adjusted competitor values remain unchanged; actual autopsy write/readback preserves the signals and error evidence. Working-source and pinned-source observations agree. No material correction or additional rerun was requested.

Independently verified SHA256:

- Pinned TradingLoop: `b8830ef91dfe83374f2bb721b816925dcea1b00c4c20248e276e6c9019b9818a`.
- Pinned StrategyOrchestrator: `3517dbea182aa895160fae51778ac150950d0f16ab7e47710ad83fe39bf4257a`.
- Observation fixture: `44cd9369a790e56599e9f74a6b343fd34568757ece75fb5057f8a10e0ff4858a`.
- Curated behavior: `d34bd2540db78487128c48ea3ca2f4a512a278d6a18b6a8be4d9a0637c1c9a17`.

The fixture does not execute a complete strategy evaluation, StateManager trade birth, broker order or live paper cycle. Historical receipts remain unchanged. This completed independent Astra review uses Trey's Mercury exception; it is not a Mercury verdict or full-panel agreement. Loaded-source paper verification and Stop 3 acceptance remain outstanding.
