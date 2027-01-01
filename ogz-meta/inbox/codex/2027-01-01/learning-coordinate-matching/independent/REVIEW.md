# Independent current-code matching-contract evidence

Source: `2c4daab661ef74ac53be27507b1cb92898059354`, branch `codex/archive-legacy-env`. This is a diagnosis/evidence review; no production candidate or replacement matching policy was supplied or selected. The reviewer did not read the other lane's or coordinator's matching findings/fixtures before reaching these conclusions.

The current matcher can give effectively perfect similarity to same-schema feature records with different measurements at named coordinates. Real FeatureExtractor, UnifiedPatternMemory and EnhancedPatternChecker methods reproduce this with controlled inputs. A controlled query into the existing qualified-sizing consumer can apply the matched record's completed outcomes when the customer switch is enabled. **That direct result does not establish an ordinary production sizing increase:** the current switch is disabled, and actual TradingLoop gathering records the current signature before the subsequent sizing query. That ordinary ordering changes this case to exact, insufficient evidence and keeps the learning multiplier at 1.

## Source contract and affected path

- `core/FeatureExtractor.js:49`, `:64`, `:110`, `:141`, `:205` define named coordinates, normalize the individual measurements and hash their ordered labels/normalization into the schema. These coordinates are RSI, trend, volatility, Bollinger position, relative volume, candle body/range, change, MACD and prior-trade direction; they are not successive timestamps.
- `core/UnifiedPatternMemory.js:71` normalizes each whole vector again by its own minimum/maximum. `:78` computes DTW with horizontal/vertical moves, so matching is not restricted to equally named coordinates. `:584` excludes a different immutable scope, schema, length and fewer than three win/loss outcomes, then returns the highest similarity above the configured threshold. The tested current settings are window 20, distance scale 1.8 and threshold 0.62. The same formula is used by `findSimilarPatterns` at `:1263`.
- `core/UnifiedPatternMemory.js:426` checks the quantized exact signature before fuzzy matching. A present but outcome-sparse exact record returns immediately; it does not fall through to a better-populated fuzzy record. Exact signature construction at `:98` quantizes to two decimal places. This review does not change or calibrate either rule.
- `core/EnhancedPatternRecognition.js:175` calls the existing memory evaluator and preserves `historical_outcome_score`, neutral direction and `directionAuthority: none`. `core/UnifiedPatternMemory.js:1223` supplies that meaning. The historical score is not a strategy direction or a calibrated probability.
- `core/StrategyOrchestrator.js:434` selects the first available candidate/pattern feature record. `:480` queries the same owner with the current scope/schema and completed-outcome direction/strategy selection. `:455` qualifies similarity, completed sample count and success-rate tier. `:2894` multiplies the resulting learning factor into the sizing request, without changing ranking or direction.
- `core/TradingLoop.js:2033` extracts and queries current evidence, `:2087` records the current observation, and `:2115` broadcasts the already obtained pattern result. `_gatherData` returns before the orchestrator call at `:1399`. The actual execution below tests this ordering rather than assuming the earlier fuzzy result is reused for sizing.
- Downstream financial consequence is source-qualified: `core/OrderExecutor.js:2905` consumes the orchestrator's sizing multiplier; `:2928` applies it to requested dollars, then `:2945` applies position, cash and remaining-exposure caps. No OrderExecutor execution, broker instruction, fill or dollar loss was attempted here.

## Fixed measured-coordinate contrast

One pair was constructed through the actual FeatureExtractor using valid synthetic OHLC, positive volume and controlled canonical indicator measurements. The schema is identical: `b60af8e95731b0526f2765859da4c3f7da01edf15aef1342e33b9c2c9d33ff1f`.

| Coordinate | Stored A | Current B |
| --- | ---: | ---: |
| RSI normalized | 0.2 | 0.2 |
| Trend strength | 0.5 | 0.5 |
| Volatility level | **0.5** | **0.8** |
| Bollinger position | 0.8 | 0.8 |
| Relative volume | approximately 0.8 | approximately 0.8 |
| Candle body/range | **approximately 0.8** | **0.5** |
| Price change, MACD momentum, direction bias | 0.5 each | 0.5 each |

The raw receipt retains full floating-point values, input bars and indicator measurements. This is **not** an IndicatorEngine-produced market replay: the fixture supplies the indicator measurements. It proves acceptance and behavior of the actual feature producer/owner with a fixed controlled input, not the frequency or natural occurrence of this exact pair. No pathological-history search was performed.

Twelve synthetic completed, winning long outcomes were written to A using real `recordObservation`/`recordOutcome` methods. B had no exact record. Actual `getConfidence(B)` and `findSimilarPatterns(B)` returned similarity **0.9999999999999998**; `getConfidence` returned `dtw_success`, confidence **0.9999999999999999**, and A's twelve completed wins. Thus this similarity is not evidence that each named measurement agrees. The broad numeric shapes can align after moving across coordinate positions. The EPR result carries that score as historical evidence with neutral direction.

## Consumer results and contrary cases

The whole current `StrategyOrchestrator.evaluate` method was executed through its public register/remove API with a controlled RSI-named BUY candidate. Its signal producer was deliberately controlled; this is not a natural RSI setup or a claim about actual strategy selection. The actual `captureDecisionMtf` owner supplied the absent-higher-history snapshot. All ordinary sizing/confirmation/exit-contract code remained current.

| Execution | Historical evidence used by sizing | Learning multiplier | Result |
| --- | --- | ---: | --- |
| Current customer setting, before observing B | A's 12 completed wins, fuzzy similarity approximately 1 | **1** | `disabled_by_customer_setting`; BUY, confidence 90 |
| Only existing sizing enable switch changed in disposable copy, before observing B | Same A evidence | **2** | `qualified_completed_history`, existing tier 3; same BUY/confidence |
| Actual `_gatherData(B)` first, then the enabled consumer | B's newly recorded exact signature, **0 completed outcomes** | **1** | `insufficient_completed_outcomes`; same BUY/confidence |

Actual gathering still broadcast the earlier fuzzy historical score with neutral direction, while current signature maturity was `New`/one observation. Its later sizing query independently returned exact `insufficient_data`, confidence 0.5. This establishes differing evidence populations/timing in the current path; it does not establish that the customer received a new frame in this review, or reopen the prior reporting repair.

Contrary cases passed: different account scope, different/missing schema and empty memory returned no match; exact A retained exact learned evidence; a stored record with only two outcomes was excluded from fuzzy queries. The current configuration requires ten completed outcomes and minimum similarity 0.8 for enabled learned sizing, with `sameDirectionOnly=true`, `sameStrategyOnly=false`; those values were preserved. No threshold was optimized.

## Consequence and limit

The demonstrated risk is over-interpreting similarity as agreement of named measurements, then attributing another coordinate configuration's historical performance to current evidence. If such a fuzzy query reaches enabled qualified sizing without a current exact record, the existing consumer can request twice the base sizing contribution in this fixed winning-history example. Order caps still apply. **No natural enabled sizing boost, real-bank prevalence, live trade or financial loss is proved.** In the tested normal observation-before-sizing ordering, the direct fuzzy-sizing consequence does not occur. The currently disabled setting also prevents it.

Whether cross-coordinate shape matching is intended, and which same-schema differences should count as similar, remains Trey's existing matching-meaning decision. The evidence does not authorize a new metric, threshold, normalization policy, bank migration, trading gate or persistence change. Global affine invariance follows from the source normalization formula; no separate affine-vector execution is claimed.

## Execution, failures and custody

The retained command receipts contain the exact argv, exit code, elapsed time and executed fixture hash. Both runs used:

```text
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/independent/fixtures/matching-review.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/independent/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/independent/fixtures/matching-review.cjs
```

- `attempt-1.json` / command / stdout / stderr are unchanged. Direct producer/matcher cases succeeded; consumer assertions failed because the fixture omitted the captured MTF input, and gathering stopped because the fixture supplied null instead of its regime input context. These are fixture setup faults, not reproduced production incidents. Its exact fixture bytes are retained as `fixtures/matching-review-attempt-1.cjs`. The initial equality check on the two HOLD results is not evidence of successful downstream preservation.
- `attempt-2.json` completes **11/11 explicit comparisons**, exit 0, no fixture exception. It corrects only those inputs: actual `captureDecisionMtf` and a supplied timeframe context. This is one fixed-pair bounded review, not exhaustive matcher/strategy acceptance.
- `SOURCE-CHECK.json` verifies all **54 loaded repository files in each run** against both pinned HEAD and current bytes: zero mismatches. All ten explicit pin files also remain unchanged. No production bytes were edited. Review-only material stays beneath this independent packet. `ARTIFACT-INDEX.json` records retained evidence sizes and SHA256s.
- Disposable initialization used the canonical paper profile's empty stock storage path with an explicit synthetic BTC/crypto scope for the matching records; no real bank or saved record was read/copied. That path is not proof about production bank contents or a scope-switch workflow. The only settings contrast was the existing enable flag inside the isolated copy, restored before exit; all measurement and qualification values stayed unchanged. Fake credentials were sandbox bootstrap literals, with no network/provider calls.
- No raw host trading-module imports, production/configuration/runtime/private-bank changes, PM2/browser actions, Git mutations, model calls, additional agents, persistence redesign or further fault hunting occurred. A few read-only `rg` searches named nonexistent guessed file paths; they produced explicit missing-file output and were replaced by current-source discovery, not silent substitute implementations.

Key source hashes: UPM `520ce3edf2a8858ae4fe629801c732995f7366bfa34ede9c25c3e1174ac76d00`; FeatureExtractor `8a547b317527309e7c9fe3eda4428e41b54f9ba8b002bedccd6660f9fd6c2022`; EPR `fdfa10975e8c30124064e9176e9f945e0b08b2f7f3ac367ff474c4f1bef60635`; orchestrator `447f46398acac61c63ef9dc70a325ca103e807884ff8a87ad16259ed49931454`; TradingLoop `7c51268e6a0a1ae6f0957b1b490fe4ef44061d90bf500b996ece1ca65cb63828`. The complete direct pin and loaded-file identities are in the linked JSON receipts.
