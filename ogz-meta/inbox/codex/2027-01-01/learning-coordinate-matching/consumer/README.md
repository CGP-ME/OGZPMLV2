# L-01 current comparison consumer evidence — 2027-01-01

The current comparison can assign nearly identical similarity to different **named measurements**. Its direct sizing consequence is conditional: the actual `TradingLoop._gatherData` observation write occurs before the orchestrator's lookup, and the changed-key cases here therefore reach sizing as a new exact record with zero completed outcomes. The fixture does **not** demonstrate those DTW matches increasing sizing through that natural order. An exact-history positive control does increase sizing when the fixture enables the existing control.

Source is `2c4daab661ef74ac53be27507b1cb92898059354` on `codex/archive-legacy-env`. The isolated execution exited 0 at 18:58:35 UTC. All 14 explicit source/config pins and all 56 loaded JavaScript source hashes match the unchanged current files. Tracked status remained clean. This lane writes only this consumer packet; no production, real configuration, bank, runtime, Git, provider or model action occurred.

## Actual execution and results

The fixture executes current `IndicatorEngine`, `FeatureExtractor`, `UnifiedPatternMemory`, `EnhancedPatternChecker`, `TradingLoop._gatherData`, and all 15 current configured `StrategyOrchestrator` registrations. It supplies 300 synthetic native TSLA/15m candles with explicit paper/Alpaca fixture scope and ten synthetic completed long wins through the actual outcome producer. No real learned bank is loaded. Only `positionSizing.learningSizing.enabled` changes inside the disposable snapshot, false/true; every numeric setting and strategy registration remains unchanged. Original settings bytes are restored and rehashed.

| Contrast | Direct UPM similarity | Direct registered sizing, disabled → enabled | Actual gather then registered sizing, disabled → enabled |
| --- | ---: | --- | --- |
| Identical candle-derived feature vector | 1 | Combined 2 → 4; learned component 1 → 2 | Combined 2 → 4; ten completed outcomes remain available |
| Last candle volume +10%; all indicators/features recomputed | 0.9970818234894734 | Lookup control only | Not separately evaluated |
| Last candle high +0.3, low −0.3, volume divided by 10; all indicators/features recomputed | 0.9709174531977922 | Combined 2 → 4; learned component 1 → 2 | Combined 2 → 2; new exact record has zero completed outcomes |
| Separately controlled DTO: volatility coordinate 0.2 → 0.85 and volume coordinate 0.5 → 0.2 | 0.9999999999999916 | Combined 2 → 4; learned component 1 → 2 | Combined 2 → 2; new exact record has zero completed outcomes |

Every evaluated comparison selects the actual registered `EMASMACrossover` BUY at confidence 92. Enabling learned sizing changes neither the winner, direction nor confidence. Different account, timeframe and schema controls each return no match. The reported confidence from learned history is a historical outcome score, not a probability or direction authority.

The ordinary changed-candle features differ in volatility (0.11375744182712429 → 0.13714330862936125) and volume (0.5 → 0.05235602094240838). A high similarity alone is **not** classified as a defect. The separate controlled case proves a narrower identity problem under a coordinate-preserving interpretation: current features have different volatility and volume measurements but receive essentially unit similarity. Its RSI, trend, normalized ATR and BB DTO fields are controlled inputs, **not** all derived from the candle engine; its raw coordinates, schema and exact construction are retained. This is not a claim that this combination occurs in the real bank or market. At execution the intended matching-contract decision was pending. After the baseline completed, Trey approved the like-for-like contract ("yes fourth shape"); the parent owns the correction. The controlled result conflicts with that now-approved coordinate identity. This lane chooses no replacement metric, weights or thresholds, and has not executed a candidate.

## Caller order and minimal affected path

- `core/FeatureExtractor.js:47` defines nine ordered, labeled measurements; `:140` assembles them and `:196` identifies the schema. They are distinct measurements, not successive times of one series.
- `core/UnifiedPatternMemory.js:71` rescales each vector independently. `:78` permits horizontal/vertical DTW transitions, so distinct indices can align. `_findDTWMatch` at `:584` requires the same scope, schema and vector length, then uses that comparison at `:598`. In the controlled vectors, repeated 0.85 and 0.2 values can align across trend/volatility and volatility/BB/volume positions despite the changed labels' values.
- `core/EnhancedPatternRecognition.js:196` evaluates learned history and returns the feature vector plus `historical_outcome_score` / `directionAuthority: none` metadata. The actual gather result preserves the DTW historical score in both changed-key cases.
- `core/TradingLoop.js:1399` calls `_gatherData` before orchestrator evaluation at `:1403`. `_gatherData` calls EPR at `:2034`, then the actual `recordObservation` producer at `:2087`, before returning. Each natural-order fixture records exactly one observation; retained records grow from one to two for a new key, while completed outcomes remain ten in the old record.
- `core/UnifiedPatternMemory.js:430` gives an existing exact key precedence. Its new record returns `insufficient_data` at `:434`; this occurs before the DTW branch at `:457`. The later actual strategy lookup therefore sees zero completed samples for the changed key. This observation/precedence behavior is evidence, not a separately authorized repair.
- `core/StrategyOrchestrator.js:480` builds the learned snapshot, `:455` qualifies completed evidence, and `:2894` applies only the winner's qualifying learned sizing component. Current real configuration leaves learned sizing disabled. Enabling it was a fixture contrast only.

The direct branch calls EPR then the actual registered orchestrator without `_gatherData`'s observation write. It is explicitly an isolated consumer contrast. The natural branch invokes the actual `_gatherData` method and then the actual orchestrator in the current source order. It supplies the actual captured MTF view and same native candle history. The broadcast sink only retains produced DTOs. Neither branch executes complete runner admission, broker/order handling or fills.

## Reproduction and custody

From the repository root:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/consumer/fixtures/current-comparison.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/consumer/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/consumer/fixtures/current-comparison.cjs
```

- [SUMMARY.json](SUMMARY.json): compact derived results and post-execution source verification.
- [current-attempt1.json](current-attempt1.json): complete parsed executable result, raw feature coordinates, direct and natural-order lookups, registered outputs and loaded source identities.
- [current-attempt1.command.json](current-attempt1.command.json): exact executed command, timestamps, exit and fixture/pin hashes.
- [current-attempt1.stdout](current-attempt1.stdout) and [current-attempt1.stderr](current-attempt1.stderr): complete unchanged output. The warnings include `SmartMoneySweep`'s `native_history_unavailable`: this fixture does not supply its separate native profile history. It runs that registration without claiming all-strategy eligibility.
- [fixtures/current-comparison.cjs](fixtures/current-comparison.cjs): executed fixture SHA256 `2d8679f309e6425ea3480a72aad366a4e30e4fd6c358fca0c3df8d93697fd524`.
- [fixtures/source-pin.json](fixtures/source-pin.json): source/config identity SHA256 `46176d95ff308913182fb8f91bd164d6b9b5595f3cf191840599fa11040ebefb`.
- [setup-attempt.json](setup-attempt.json): retained metadata-only setup failure from an incorrect DTO filename, corrected from the actual import before execution. It is not a production failure or native probe.

Completed result SHA256: `9f0dec8b37075cea1a705221b7a5d7d44ac482fe648058eaef32febafe4cecb9`. The first native execution completed; no broader suite or search campaign ran. This is current isolated consumer evidence, not independent review of a fix, real-bank prevalence, customer-visible runtime proof, strategy profitability or calibration. No new numerical control was introduced or calibrated, and no enablement, persistence, observation-order or matching repair was made.
