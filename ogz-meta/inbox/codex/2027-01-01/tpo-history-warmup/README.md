# REST history versus TPO warmup — January 1, 2027

**Finding: reproduced, unrepaired.** Trey asked whether REST history should prevent waiting for new fifteen-minute candles. It should. The existing startup receipt shows that history arrives, but the registered TPO strategy does not initialize its own oscillator history from it. This investigation changes no production code, configuration, runtime, state or trading rule.

## Actual running evidence

[The compact runtime observation](RUNTIME-OBSERVATION.json) identifies the retained January 1 startup and actual browser evidence by hash. REST loaded 576 BTC-USD/15m candles, plus the other six configured frames. The actual customer frame for BTC-USD/1m still reported `TPO warming up (1/30 candles)`. These are different timeframe observations; the fifteen-minute consumption case below was executed separately in isolation.

## Executed cause and provenance

[Independent execution](review/REVIEW.md) invokes the actual registered OGZTPO closure with 250 synthetic, pre-existing fifteen-minute candles. It retains one sample and is not ready. Repeating the same bar still retains one; supplying one later bar retains two. Sequentially presenting the same available history makes the oscillator ready. The outer history gate starts updates at prefix 30; readiness occurs at prefix 59, after 30 owned observations. The endpoint retains 200 samples under the unchanged maximum.

The history handoff is incomplete at `core/StrategyOrchestrator.js:1872-1893`: the closure receives the history but passes only its last candle into a fresh symbol/timeframe integration. `core/OgzTpoIntegration.js:243-275` counts that integration's own samples. Runner REST hydration at `run-empire-v2.js:1816` and CandleProcessor historical ingestion at `core/CandleProcessor.js:450` do not seed this scoped TPO instance.

The same fixture executed the exact orchestrator/integration bytes from `5144317f310c4d6c482b0d0b5ca2bd25c2ded0b4`, before explanation repair `37d56d41`. All six state/count/oscillator comparisons match; older code returned null where current code provides the reason. Thus this behavior predates the explanation repair. The explanation receipt made it visible; the coordinator should have challenged the warmup against successful hydration at that checkpoint.

At fifteen-minute intervals, 29 further distinct observations imply a nominal 7 hours 15 minutes after the first sample. This is arithmetic from the measured behavior, not a measured wall-clock delay or proof of missed trades. No assertion is made that every strategy has this defect.

## Recommended next correction and boundary

Initialize TPO's existing strategy-owned state from already available, valid native history in chronological order, then evaluate the current candle normally. Preserve symbol/timeframe isolation, existing settings and live entry rules; historical initialization must not dispatch historical orders or count the current bar twice. This is a proposed production correction, not a repair performed in this question-only investigation. Its implementation needs the agreed scope boundary resolved before editing.

This finding belongs to the existing native-history/strategy-input requirement in item 4 of the [eight-item disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md). Item 7's actual explanation delivery retains its completed credit. No ninth item, new audit, calibration, deletion or deferral is introduced. Stop 3 remains open.

## Receipts and limits

- [Review, commands and setup-failure disclosure](review/REVIEW.md).
- [Current receipt](review/current-receipt.json), [pre-repair receipt](review/baseline-receipt.json), and [source identity/comparisons](review/SOURCE-AND-COMPARISON.json).
- Reproducible fixture and pinned source bytes are under `review/fixtures/`. All commands use the repository isolation launcher; initial fixture setup failures are retained alongside the final outputs.
- Parent checked the fixture, paired numerical results, source handoff and existing runtime projection. Current investigation HEAD is `8596d32ad922cbadd78f0629e6c15c1fe4f5a21c`; no production differences were introduced. Actual runtime evidence is retained observation, not a new restart or fault injection. Independent execution is bounded synthetic code evidence, not a full runner replay or broker-fill certification.
