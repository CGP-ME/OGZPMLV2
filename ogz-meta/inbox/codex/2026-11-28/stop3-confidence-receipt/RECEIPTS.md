# Stop 3: original confidence in decision receipts

Date: 2026-11-28 UTC. Trey explicitly approved the two-field source repair in `core/TradingLoop.js`, then requested further producer/consumer investigation and Fourth Shape compliance. Trading selection and runtime activation are separate.

## Source and cause

The production candidate is tree `deb7c3639097bfffba00bd0b5a875f2085ab8d87` against commit `02e6e66c6c5d2da9b587295308204730b78c2767`. Only two field expressions in `core/TradingLoop.js` differ. [Source identity](source-identity.json) distinguishes the pinned candidate from the shared working source; [the baseline](baseline.json) records inherited changes without staging them.

File:line references below use the pinned candidate. The orchestrator's existing base is the confidence emitted by a strategy before common orchestrator adjustments. It is not the initial seed inside a strategy's own formula, and it is not a calibrated probability of profit.

- `core/StrategyOrchestrator.js:2347` validates the emitted numeric 0..1 confidence. Nonpositive values do not become candidates. Both constructors attach original attribution after spreading the strategy result: the filtered candidate at `2355` and ordinary candidate at `2381`; an upstream object cannot override the captured base. The only ordinary candidate insertion is `results.push(candidate)` at `2460`.
- `createDecisionAttribution` at `265` records that original value. `recordRankingScoreChange` at `294` changes selection score; `refreshDecisionAttribution` at `248` changes the final score/public confidence, retaining the base. `publicResult` at `320` publishes adjusted/capped confidence and a copy of attribution. The no-qualified-signal and winner outputs both publish these results at `2848` and `3014`.
- `core/TradingLoop.js:318` previously copied published adjusted confidence into the field named `baseConfidence`. Its existing normalization-error record made the same source mistake at `369`. Both now read `result.decisionAttribution.baseConfidence`; the error path retains its existing optional access, null marker, `normalizationError` and raw input record.
- The common receipt method feeds the autopsy at `TradingLoop.js:363` and entry ledger at `1806`. The competing-strategy adjusted value remains unchanged at `337`. Trading confidence is separately read from the orchestrator at `1382`; this repair does not change its input or the candidate object.
- The DTO requires a numeric 0..1 base at `core/dto/DecisionLedgerSchema.js:33`. StateManager passes strategy receipts into that ledger at `core/StateManager.js:1311`. TradeJournalBridge, TradeJournal and TradeReplayCapture clone/preserve the evidence (`core/TradeJournalBridge.js:161`, `core/TradeJournal.js:784` and `941`, `core/TradeReplayCapture.js:185`). The tracked runtime/utility consumer search found no decision or sizing calculation reading this receipt's base field. Existing reporting utilities count signals and their attribution contributors.

Fourth Shape conclusion: the incorrect receipt originates in this shared serializer's field selection. The upstream orchestrator already preserves the required source for every current candidate path. Correcting the shared serializer fixes both receipt consumers at their producer. No additional validator, throw, fallback score, configuration, gate, or alternate strategy path is introduced. Missing/malformed attribution is not a supported output of the current candidate producer; no substitution of adjusted confidence is added to conceal it. The broader legacy validators and malformed-candidate handling are not represented as comprehensively repaired by this change.

## Actual isolated behavior

[The observation fixture](fixtures/observe.cjs) executes exact production attribution functions extracted by AST, the actual imported TradingLoop receipt methods, the actual strategy-signal schema and the actual autopsy writer. It does not implement a replacement confidence calculator. Inputs are expressly synthetic. The helper launcher excludes host credentials, state, journals, PM2 and network; no broker orders or live bot activation occurred.

| Scenario | Original score | Adjusted public score | Base recorded before | Base recorded after |
| --- | ---: | ---: | ---: | ---: |
| Penalty | 0.8 | 0.782 | 0.782 | 0.8 |
| Boost | 0.6 | 0.72 | 0.72 | 0.6 |
| Boost capped for public confidence | 0.8 | 1.0 (selection score 1.2) | 1.0 | 0.8 |
| No adjustment | 0.65 | 0.65 | 0.65 | 0.65 |

Both entry and autopsy serializers agree. Both directions are represented. The existing malformed-reason path now retains original `baseConfidenceRaw: 0.8` instead of adjusted `0.782`, while retaining the explicit reason error and complete input. Empty candidate lists remain empty. Inputs, nested attribution and adjusted competitor values remain unchanged. Schema validation accepts each normal receipt. The actual autopsy writer persists the complete generated signals to its primary path inside the disposable sandbox, and a file read verifies their values and error evidence.

The before run reproduced the source defect. The after run was executed both with the preserved shared working changes and with the staged candidate versions substituted only inside the isolated snapshot. Their observed results agree. [Curated values, source hashes and complete-log hashes](behavior.json) distinguish all three runs. Full local output is retained in `before.log`, `after-working.log` and `after-candidate.log`; those logs and the generated source capsule are not part of the commit.

Commands, from the repository root:

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/observe.cjs -- node ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/observe.cjs before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/observe.cjs -- node ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/observe.cjs after
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/observe.cjs --fixture ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/candidate-source.json -- node ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/observe.cjs after ogz-meta/inbox/codex/2026-11-28/stop3-confidence-receipt/fixtures/candidate-source.json
```

The `before` command requires the pre-repair source. The local capsule pins all inherited dirty source/config paths to their staged versions; it is applied only after the isolation assertion. No real runtime data is included. These checks prove the bounded receipt methods and persistence, not full strategy evaluation, broker execution, trading performance or live paper acceptance. No Jest suite was added or run.

## Review and activation

The fully aligned independent Astra reviewer completed its source investigation before examining the execution evidence. Its code outcome is `no_break_found`, with no blocking reachable defect identified. It then independently checked all 19 capsule files against Git, all nine reported candidate source hashes, all three full logs against the curated receipt, and the fixture and persistence assertions. No material correction to the bounded claims was required. [Review and limits](astra-review.md). Mercury has no fresh completed verdict; this uses Trey's previously authorized clean-Astra alternative without claiming Mercury or panel agreement.

[The read-only restart preflight](preflight.json), captured at 15:25 UTC, found all four canonical processes online with their expected launch environments, the bot in paper mode, one saved position and no unexplained drift across the 58-file activation manifest. Only the approved TradingLoop repair differs from the previously activated source. Both canonical configuration hashes match. The existing COIN `native_feed_unavailable` halt is identical to the previous activation snapshot and remains untouched. There is no global pause or entry freeze in the observed saved state.

The candidate has not been activated. Historical records remain unchanged. Live acceptance requires a separately approved restart and a fresh candidate-bearing paper receipt showing the original/adjusted values from the loaded source. Stop 3 remains open for selection-policy and other documented receipt work.
