# Independent Astra review of learning outcome ownership

December 6, 2026 UTC. Reviewer: existing fully aligned `/root/astra_backtest_commands`, `gpt-6-astra` at max effort. Review source: WORKTREE at `8fc1172c873e926ce79c9f0bb03053d2a9b2911e`, including the explicitly preserved inherited source bodies. No paid Mercury call was made. This reviews an investigation, not a proposed production patch.

## Alignment and independence

The first renewed assignment was alignment-only. The prior complete read inventory covered 32 governing documents, all 51 linked exported-memory members and the four current Mercury rule files; its underlying 35 read-tool records were previously reconciled for missing/clipped lines. The reviewer compared 40 current file identities: 39 unchanged, CHANGELOG changed, none missing. It fully read the new changelog prefix and refreshed the current qualification report and central walk index, including a clipped interval separately. The parent independently verified all 39 unchanged hashes (including the archive and four Mercury rules) and all three refreshed file hashes before releasing task work. Historical technical exposure is not described as architectural blindness.

The source-first dispatch asked one question:

> How do completed versus partial exits become learned outcomes on the current paper and broker-reconciliation paths, and under what reachable conditions can the recorded history misstate a trade's result or identity?

It supplied source identity and boundaries, not the author's diagnosis, fixture observations, preferred fix or desired verdict. The reviewer froze its source conclusion before opening the new diagnostic packet. It did not execute probes, inspect actual banks, change files, contact providers or interact with runtime.

## Frozen source findings

1. Paper partial-exit decisions reach `OrderExecutor._completeTradeExecution`; both long/short successful fill paths call learning without requiring zero position remainder. Broker reconciliation also invokes that completion for each positive cumulative fill delta (`core/OrderExecutor.js:227`, `:256`, `:5059`, `:5692`). StateManager independently detects position completion (`core/StateManager.js:3756`, `:3829`). Multiple exit fills therefore become multiple learned samples even though only one position completed.
2. Each learned result is gross price percentage (`core/OrderExecutor.js:4669`, `:5294`), copied into both memory P&L fields (`core/UnifiedPatternMemory.js:1060`). The existing completed-position net economics include previous legs and costs (`core/StateManager.js:238`); learning does not consume them.
3. The handoff and stored outcome omit trade ID, fill ID, direction, quantity and partial/full status. Strategy is retained as row metadata but does not distinguish feature buckets (`core/OrderExecutor.js:2120`; `core/UnifiedPatternMemory.js:355`, `:937`). The history cannot independently reconstruct position grouping or direction from those rows.
4. Delayed fills preserve execution event time, but learning uses processing time and confidence decay consumes that new timestamp (`core/OrderExecutor.js:3975`, `:2125`; `core/UnifiedPatternMemory.js:357`, `:541`). This was source-only at the independent freeze; the parent subsequently executed two mirrored delayed-event cases and retained them in RESULTS.
5. Accounting persists fill progress before learning; saved broker receipt retries handle journal delivery, not learned outcomes. Periodic memory saving creates a second persistence boundary (`core/StateManager.js:3940`, `:1153`; `core/OrderExecutor.js:190`; `core/UnifiedPatternMemory.js:254`). Interruption can therefore leave learning missing after accounting is saved. This remains source-supported, without an executed crash/recovery simulation.

## Contrary evidence and limits

- Repeated unchanged broker evidence is not established duplicate delivery. Reconciliation requires positive quantity delta, and duplicate fill IDs are rejected before learning. The parent's later broker cases independently exercise unchanged pending-order polling and the settled-order shortcut, preserving identical accounting/memory.
- Missing features or required outcome metadata can explicitly skip learning; callers do not arrange a retry from the writer's rejected result. Therefore a closed-position count is not generally interchangeable with a learning count.
- Break-even results enter the recent window as non-wins while incrementing neither lifetime wins nor losses. The intended treatment is a policy question, not chosen by the review.
- Alternate TRAI outcome writing requires a correlated stored decision. The inspected main TradingLoop passes null; active duplicate learning through that route was not established. Callable `PositionTracker.closePosition` likewise was not established as the active exit route.
- Broker-flat reconciliation without verified fill evidence does not manufacture learned P&L and must remain distinct from a verified completed trade.
- The coherent repair belongs at the existing authoritative completed-position-to-learning boundary, with net result, position identity, executed direction and event time. A final-fill gate alone would leave aggregate economics and delivery accountability unresolved. This finding does not authorize a new learning policy or a recovery framework.

## Artifact reconciliation

Completed after the independent source freeze. The reviewer found no remaining material discrepancy in the corrected diagnostic packet. It verified exact raw-to-RESULTS correspondence for the identity object, all 42 ordered case objects and the completion object; all 15 pinned and 53 loaded-file hashes; all four attempt hashes; and the first run's incomplete status versus the subsequent 36/40/42 completed case counts.

It independently reconciled executed quantities/prices, remaining quantities, account realized P&L, completed-position economics and learning outcomes across all 12 paper and six broker cases. It confirmed the +$50/-$50 partial-position examples, the synthetic-expense net loss mislabeled as a learned win, the two 86,400,000 ms timestamp mismatches and the optional fast-path confidence 4.6. It also checked the memory/identity/feature/persistence/backtest controls and the unchanged fee configuration.

Two publication corrections were applied before delivery:

1. Pending-order repeats actually reread unchanged cumulative broker evidence; terminal-order repeats exercise the settled-order shortcut without another broker read. Both preserve accounting and memory. The report and changelog now distinguish these paths.
2. Exact retrieval reaches the registered CandlePattern evaluator. The DTW case separately calls memory confidence/evaluation and establishes a buy result there; it does not separately execute CandlePattern for that fuzzy result. The changelog no longer conflates those levels of evidence.

The reviewer retained the supplied-entry/exit-decision, controlled-clock, synthetic-transport, timer-disabled and explicit-save/reload boundaries. It did not rerun any probes or change files. Actual bank effects, full selection/sizing/exits, journal/dashboard delivery, real broker operation and financial loss remain unproved; the interruption finding remains source-only.

Final reviewed evidence identities, excluding this disposition update:

| Artifact | SHA-256 |
| --- | --- |
| RESULTS.json | `c1b5e6123817a4731241efa61c17ee16275a8fae1fc9e094a47b2abb22f50521` |
| fixtures/outcomes.cjs | `629adeab5f29dc7048f539a7978a3d93a82bfba7e03585cd2bce91241797b339` |
| fixtures/source-identity.json | `f2278cf2c4471e0c37dac8e08c5bac5d07f8798c44cd897d712cc01df8b59b45` |
| private/outcomes-attempt-4.log | `ee963951838e99b84143cab93caf5b51c42775802512e97db7a13347f25e182d` |

Disposition: the investigation is accurate for publication, with the limitations above. This is not approval of a production repair, a learning-policy choice or whole-bot acceptance. The parent retains responsibility for scoped staging and delivery.
