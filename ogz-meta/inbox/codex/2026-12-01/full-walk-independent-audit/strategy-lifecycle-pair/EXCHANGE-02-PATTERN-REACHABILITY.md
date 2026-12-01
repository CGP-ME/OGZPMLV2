# Shared evidence exchange 2 — neutral-pattern reachability

Both original packets remain frozen at the identities recorded in `EXCHANGE-01-SIZING.md`. Selected reviewers are A and B, with one equal vote each and no final judge. This is a separate, single-behavior research question; do not combine it with the sizing decision.

**One question:** Does the current enabled producer path establish that CandlePattern loses an otherwise eligible directional candidate because a higher-scored neutral or hold pattern is selected first?

The same evidence is supplied to both reviewers:

- A's frozen `REPORT.md:67` states that a highest neutral/hold pattern can preempt a lower directional pattern because the wrapper chooses the best before checking direction eligibility.
- B's frozen `REPORT.md:189` records an injected neutral-.9/bullish-.8 observation, but says current raw doji confidence is .4 and filtered below .7, and that no current reachable high-confidence neutral producer was established. It does not promote that synthetic input to an active defect.
- The current consumer is `core/StrategyOrchestrator.js:1839-1860`. Producer and intake evidence is available in `core/CandlePatternDetector.js`, `core/EnhancedPatternRecognition.js`, `core/TradingLoop.js` and `core/UnifiedPatternMemory.js`, with current hashes in both packets. A local evaluator accepting an invented input does not alone establish that a current producer can emit it. Conversely, a missing example in one report does not prove impossibility.
- Preserve the separate feature-schema and learned-direction findings; this question only concerns the neutral/hold preemption claim.

Each reviewer should independently inspect the same evidence, state the actual producer-to-consumer path or missing evidence, and cast one vote on promoting the stated claim as a current reachable defect: **supported**, **unsupported**, or **unresolved**. Explain the meaning and limits of the vote. Preserve the frozen packet; write a separate `POST-FREEZE-PATTERN-REACHABILITY.md` in the reviewer's own directory. Do not read the other's response before submitting yours. No production edits, new diagnostic runs, external calls or additional investigation lane.
