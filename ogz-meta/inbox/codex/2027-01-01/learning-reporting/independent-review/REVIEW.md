Independent Astra review, 2027-01-01. Question: “How can this one reporting path misrepresent available pattern evidence to a customer in ordinary production use?”

The revised seven-file candidate passes the bounded reporting checks: 38/38 producer/runner/public-consumer checks and 12/12 whole-method BacktestRunner reporting checks. Two current-display errors reproduced in the earlier candidate were corrected by the coordinator and pass the final recheck. No remaining defect was reproduced in the changed statistics or score-metadata contract. This is isolated behavior evidence, not a successful trading campaign, natural customer incident, deployment receipt, or whole-dashboard correctness verdict. The retained LiveReadouts disconnect behavior is a named limitation below.

I refreshed the accepted alignment's “Carry an agreed repair” section and current STOP3-HANDOFF before mapping the source. I independently selected the cases and did not read author tests, results, or reporting conclusions. I read the complete 394-line final scoped diff. I made no production, configuration, runtime, bank, Git, or provider changes. Fixture-created credentials, files, state, and synthetic bank data existed only inside the required disposable helper namespace. Review artifacts are confined to this directory.

The source identity is a seven-file SHA256 pin against declared base `9c1d08abf9271cea93e1f4c6dd83ef2a85b2cf5a`, not an independently captured immutable Git tree. The executed final pin is preserved in [fixtures/source-pin.json](fixtures/source-pin.json). Its candidate files are:

| File | Executed final SHA256 |
| --- | --- |
| core/BacktestRunner.js | `00db8483ef5e740cefd7cacbb6cec4cd7570308c1bbc840c064d6db65ed52e7b` |
| public/js/core.js | `5894d09a5d9d7181639a06b276528f473ace42aa3e35769eecc29505a36ea3c0` |
| public/js/panels/live-readouts.js | `b0dea0653c65325c6382f74ee88cceb22295e179dca784520d13cac30c589e5d` |
| public/js/panels/pattern-card.js | `f540acad4eb8478a408d94c7dd5d2ee87d9219c0db825cf3323c2f378b6552e6` |
| public/unified-dashboard-v2.html | `0e2843da6674eb3d222f81358f181d6869c9486f0308c558336a1dc94a64515d` |
| public/unified-dashboard.html | `4f1d05294d6fa6709cd435846939999a55ca777eb07191caced239bde748bfd8` |
| run-empire-v2.js | `5754de4dc25ad2944200146fdb0f39db78d6663c9e9d509176e6e35ea4b81fa2` |

[SOURCE-CHECK.json](SOURCE-CHECK.json) records exact hashes for all imported/read source files and the post-run comparison. The public-path run records 162 sources: 155 matched the pre-execution manifest, and seven additional import hashes were captured during execution and matched the current files afterward. Those seven are `TierFeatureFlags.js`, `instrument.js`, `kraken_adapter_simple.js`, `ogz-meta/claudito-logger.js`, `src/indicators/ogzTwoPoleOscillator.js`, `trai_brain/memory_store.js`, and `trai_brain/prompt_schemas.js`. The backtest-summary run records 25 sources, all pre-pinned. Both post-run comparisons have zero mismatches; all seven candidate hashes still match. HTML identities are included as read source, not as evidence of a real browser page load.

The authoritative path and required contracts are:

- `core/UnifiedPatternMemory.js:287` and `:323` accept scoped observations and outcomes. `:1059` exposes current retained-pattern population and cumulative accepted-call counters. They do not mean unique completed trades or confirmed disk persistence. `:1189` marks its score `historical_outcome_score` and direction authority `none`.
- `core/EnhancedPatternRecognition.js:175` carries those score labels from the actual memory owner; `:468` exposes the public statistics DTO and checker-specific counters. A direct accepted memory outcome need not increment `tradeResults` on that checker.
- `core/TradingLoop.js:2032` extracts the feature record and combines actual candle detections with memory evidence; `:2058` puts candle patterns first, and `:2115` calls the runner. The first displayed item can therefore be an ordinary candle score while a later item is historical memory evidence.
- `run-empire-v2.js:3485` reads the public statistics DTO; `:3489` and `:3611` preserve score meaning and direction authority through normalization and item mapping. `:3522` labels the bank population, retains wire aliases, and explicitly marks growth rate unmeasured. This does not derive a bank growth rate from a process candle counter.
- Relay `ogzprime-ssl-server.js:2187` passes pattern frames through; public `websocket.js:402` parses and `:443` dispatches the original DTO. Relay handling was traced in source; the real public Socket dispatcher was executed with an offline transport host.
- Active v2 HTML mounts PatternCard and imports it at `public/unified-dashboard-v2.html:1138`, alongside LiveReadouts at `:1147`. PatternCard retains labels at `:635`, renders the bank summary at `:966`, and explains the score at `:1029`. LiveReadouts consumes the current name at `public/js/panels/live-readouts.js:648`. Core's legacy-ID consumer at `public/js/core.js:254` also receives the labels; those legacy IDs do not replace the mounted v2 PatternCard. Its explanation was executed separately using those legacy elements.
- `core/BacktestRunner.js:636` prints the same owner DTO; its report at `:717` preserves that DTO separately from completed-position statistics. The entire `loadHistoricalDataAndBacktest()` method was executed, not an extracted console snippet.

The earlier candidate's two reproduced findings were reported promptly:

1. After a runner-produced `pattern:null` report, PatternCard cleared, but active LiveReadouts continued to show `ML_DETECTED`. Its earlier handler only acted on non-null names. A customer could continue reading a current pattern name after the producer explicitly reported none. The final handler at `public/js/panels/live-readouts.js:654` clears the name to `--`; the same contract check passes.
2. After that explicit absence, selecting TSLA → NVDA → TSLA restored an earlier detection and its confidence as PatternCard's current pattern. The earlier selection handlers chose `history[0]`, erasing the producer's null state. The final owner separates current reports from detection history (`pattern-card.js:521`, `:652`, `:1067`, `:1096`, `:1136`); the roundtrip now remains in scanning state and retains the historical detection only as history.

The initial full execution is [candidate-final-attempt-4.json](candidate-final-attempt-4.json): 36/38 checks passed, with precisely those two failures. It used PatternCard SHA `42f9cece8e31bac94330c991502f2197b7de21dee7a0fd1a5243c8c42f68a421` and unchanged LiveReadouts SHA `e88bdcf1ffbe6b056944b71c68ac44d91762e98ef146486487dca2b1f3aeddc9`. Its null frame came from actual owners with an empty history, but that setup did not establish passage through the normal analysis warmup gate. I explicitly qualified that limitation before testing a full-history producer contrast. It must not be described as an observed natural production event.

The final public-path execution is [candidate-final-attempt-6.json](candidate-final-attempt-6.json). Its actual observations include:

- An empty isolated bank produces measured zero retained patterns, observations, and outcomes. The UI shows zero rather than fabricating unavailable evidence. Missing bank statistics and a socket disconnect show “awaiting a fresh report,” not a false zero.
- Three observations of the same scoped feature and one observation under another symbol/timeframe produce two retained patterns and four accepted observations. Thirteen accepted completed outcomes remain thirteen outcome records. The checker-specific `tradeResults` counter remains zero because the fixture used the memory owner's accepted-outcome API. The public DTO, runner frame, and rendered bank summary agree.
- Actual historical evaluation produces confidence `0.9230835877576038`, with `historical_outcome_score` and `directionAuthority:none` retained in the frame and card. Visible markup labels it an outcome-history score, states that it is not a calibrated win probability, and states that it does not choose buy or sell. Detection history says `OBSERVED` rather than inventing an `OPEN` trade.
- The actual candle detector supplies the ordinary-score contrast. Ordinary primary evidence retains the ordinary confidence label; historical secondary evidence keeps its explicit metadata in `allPatterns`. The actual TradingLoop gather method also executes its mixed-producer ordering. Broadcasting leaves upstream score objects and owner counters unchanged.
- A valid synthetic 400-bar chronological flat history with zero volume is passed through the actual IndicatorEngine, FeatureExtractor, and TradingLoop gather method. `volumeProfile` and `priceAction` are unavailable, both actual pattern producers yield no current detection, and the runner emits `pattern:null`. The final card and readout clear correctly, and a symbol roundtrip does not resurrect a detection. This establishes isolated production-method reachability for supplied valid data; it does not establish exchange/session admission, frequency of this market condition, or a natural customer incident.
- The contrary 400-bar flat history with positive volume is retained in [candidate-final-attempt-5.json](candidate-final-attempt-5.json). It produces a valid partial feature schema and `Learning Pattern`, not null. The attempted null expectation failed; this is a disproved fixture hypothesis, not another production defect.
- Actual Socket close dispatch clears PatternCard's current pattern and bank snapshot while retaining labeled prior history. The receipt also records that LiveReadouts retains its last pattern name on disconnect. Its new explicit-null handler does not implement disconnect clearing. This is an existing sibling behavior and a limit on the review's current-display claim; I do not claim every dashboard field clears offline or that a customer mistook this state in production.

The whole-method backtest receipt is [backtest-summary-attempt-1.json](backtest-summary-attempt-1.json), 12/12 checks. The first run prints 0 stored / 0 observations / 0 outcomes. The second prints 2 stored / 3 observations / 1 outcome, and `Records Accepted By This Checker: 0`; all match the real owner DTO and saved report. Both report zero completed trades and exit events. Each intentionally empty synthetic native input is rejected with one input error, zero attempted/processed candles, `success:false`, `exitCode:1`, and `reportSaved:true`. These are correct incomplete-run reports used to exercise reporting without a trading campaign. The fixture exit code is zero because its reporting assertions pass; it does not turn either backtest into a success. No trading method was called.

The exact final commands are preserved in the corresponding `*-command.json` receipts:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/reporting-review.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/reporting-review.cjs

python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/backtest-summary-review.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/backtest-summary-review.cjs
```

Failed attempts remain intact. Attempts 1 and 2 used an incomplete synthetic SessionRouter context; the actual runner refused the unscoped broadcast. Attempt 1 also lost the late diagnostic while the runtime's termination path exited before asynchronous stderr drained; attempt 2 used synchronous fixture logging and preserved the exact scope error. Attempt 3 stopped at the source-pin check before imports because the coordinator changed only the BacktestRunner summary label. None is counted as a production defect or a passing check. Earlier fixture versions and pins are retained beside the current fixtures.

The complete supplied diff changes the statistics source/labels, transmission of existing score metadata, UI explanations/current-report custody, and cache-busting script versions. It contains no scoring formula, learning write, entry rule, strategy ordering, sizing, trade execution, or configuration change. The actual upstream owners and configuration files match the captured source hashes. This preservation conclusion is source-scoped and supported by unchanged reporting inputs/counters in execution; it is not an equivalence proof for all trading paths.

Remaining boundaries: synthetic candles, indicators, accepted outcomes, and a disposable bank; minimal DOM and offline WebSocket hosts executing unchanged public scripts; no browser layout, live relay transport, natural exchange admission, operator bank, persisted-reload verification, full backtest campaign, runtime activation, or customer-visible observation. No paid model/provider call occurred. I did not broaden the task into trading policy, persistence, or a whole-dashboard audit. The coordinator owns delivery and actual runtime/customer verification.

Key artifact SHA256 values:

| Artifact | SHA256 |
| --- | --- |
| fixtures/reporting-review.cjs | `65312a23f427c79a2ec0d3a9cc555c707b493233a5e0e3d03dea5b058a0eb219` |
| fixtures/backtest-summary-review.cjs | `d5ac002c4a2449b18243c0fd5aaf6733d092b785a4b90380891e0e4cf36f371a` |
| fixtures/source-pin.json | `76a5a9195a7cb79a0c78adeff27323f992d7951857127a1c0f5bfbc3d3128882` |
| candidate-final-attempt-6.json | `f4e4154b28a6a197c0a1e04061aca4a752e44fdc2de0a07ce9e36d80b2f978a6` |
| backtest-summary-attempt-1.json | `1e7d5ee7489147b48ceac8753f8e1fef983260575b51f6053fccd3a867f57afe` |
| ../candidate-final.diff | `a335c3f48d88c31c35ff60399bed45770fc506bf859d67b017bc8af5f4f29649` |
