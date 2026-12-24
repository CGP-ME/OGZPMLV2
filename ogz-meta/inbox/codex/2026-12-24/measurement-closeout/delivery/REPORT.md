# Stop 3 item 6: zero and unavailable measurement execution checkpoint

Documentation-only delivery copy. The findings below describe the captured diagnostic source version, not later parent-owned repairs or a currently running process. The byte-identical original report, fixtures and all receipts are preserved in the [raw evidence archive](measurement-closeout-raw.tar.xz); see the [manifest and member-reading instructions](MANIFEST.md). Link presentation is revised in this copy. The later [volume recovery scope proposal](SCOPE-PROPOSAL.md) remains a proposal; this delivery grants no volume-repair or admission-policy approval.

Date: 2026-12-24 UTC. Agent: astra_measurement_closeout.

Disposition: both original measurement concerns are **reproduced in isolated current production methods**. No production repair was authored. No broker execution, running-process activation, or customer-visible incident was verified.

Source identity: branch `codex/archive-legacy-env`, HEAD `20e5db9ac4c4ba301bf39dd381fb7f3bd74529c1`. All fourteen source hashes in `production-methods-final.json` matched the host files after execution. Parent-owned Live Report changes and other agents' receipts were preserved.

Original requirement custody: `ogz-meta/inbox/codex/2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md` is the disposition source, specifically original item 6. The historical S11/S12 strategy report is a requirement/evidence lead; the results below come from new execution.

## Execution and evidence

Command, exit status 0:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/measurement-closeout/fixtures/measurement-contracts.cjs -- node ogz-meta/inbox/codex/2026-12-24/measurement-closeout/fixtures/measurement-contracts.cjs
```

- Fixture: archive member `measurement-closeout/fixtures/measurement-contracts.cjs` in the [raw archive](measurement-closeout-raw.tar.xz); SHA-256 `591a1851cb235e412cdf2222a7d35fba96ec21dadf33fa0455a1f5feb921ff7c`.
- Complete stdout/stderr: archive member `measurement-closeout/production-methods-final.log` in the [raw archive](measurement-closeout-raw.tar.xz); SHA-256 `a819a58f4068c3323950648ade6bdc807344d6c4c0d631b32d8ed3b3c8f78af7`.
- Complete structured method results, source hashes, configuration receipt and fixture identity: archive member `measurement-closeout/production-methods-final.json` in the [raw archive](measurement-closeout-raw.tar.xz); SHA-256 `1b88fbaba27375f79356cda3c23583951f1c2e1dafe0a0a2c2ed09e4c2d09bd5`.
- Compact review surface: archive member `measurement-closeout/RESULTS.json` in the [raw archive](measurement-closeout-raw.tar.xz), derived from the complete receipt rather than replacing it.

The launcher excluded host state, journals, credentials, home, PM2 and networking. The fixture asserted isolation before imports. Configuration validation received explicitly nonfunctional credential strings through `loadDotenv: false`. No provider was instantiated or called. No canonical settings were changed and no settings API was called.

The executable path used real `IndicatorEngine.updateCandle/getSnapshot`, the built-in EMA strategy through `StrategyOrchestrator.evaluate`, real native-frame ingestion and decision capture, real `VolumeProfile.update/getProfile`, real `CandleHelper`, real `normalizeOhlc`, and real exit-contract creation. Other built-in strategies were removed through the production `removeStrategy` API to keep the signal producer bounded. There were no injected strategy votes or mocked ranking/ATR/profile methods.

Inputs are synthetic TSLA 15-minute candles. Default cases used the current file-backed configuration loaded inside isolation: ATR filter enabled, global minimum `0.4` percent, EMA strategy ATR override `null`, shared ATR period `14`, and selection threshold `0.35`. These are isolated configuration observations, not a claim about a live process's loaded configuration.

## S11: measured zero skips the positive ATR minimum

Current owner evidence:

- `core/indicators/IndicatorEngine.js:615-644` calculates shared ATR; snapshot production at `437-438` preserves finite zero and uses null when absent.
- `core/StrategyOrchestrator.js:2440-2498` reads the shared ATR. The positive-only condition at `2452` bypasses threshold comparison for measured zero, then publishes `passed: null, reason: atr_zero`.
- Winner selection occurs at `2714-2717`; exit-contract creation at `2910-2914`; BUY/SELL output at `2939-2950`.
- Current strategy/consumer wiring is `core/TradingLoop.js:1030-1059,1402-1421`: frame snapshot and profile are captured and passed to the orchestrator.

| Executed input | Actual ATR | Actual result |
| --- | ---: | --- |
| 240 flat candles at price 100, shared default period 14 | 0 | Real EMA SELL, public confidence 49.8360655737705, exit contract created; ATR contributor `passed: null, reason: atr_zero` despite minimum 0.4 percent |
| Rising history ending with a flat candle at the preceding close, explicit constructor period 1 | 0 | Real EMA BUY, public confidence 80, exit contract created; same bypass |
| Same trend-then-flat history, default period 14 | 0.9285714285714286 | BUY; measured 0.8863797523591338 percent explicitly passes the 0.4 minimum |
| Narrow-range rising history, period 1 | 0.02009999999999934 | HOLD; actual candidate rejected as `ATR 0.019% below 0.4%` |
| Ordinary rising history with nonzero ranges, default period 14 | 1 | BUY; measured 0.9543806069860661 percent explicitly passes |

The zero input therefore admits a strategy/exit-contract result while a small positive input is rejected by the configured minimum. This is a reproduced eligibility consequence, not merely a source concern.

The all-flat signal is also explicit in the raw receipt: `ema200` is `100.0000000000001`, while the other recorded moving averages are 100; the real EMA module reports bearish alignment. This observation was retained, not expanded into a separate EMA audit. The period-1 trend-then-flat case independently establishes the ATR contract without relying on that all-flat signal detail. Period 1 is an explicit constructor input; its domain is admitted by the current setting definition at `foundation/ConfigLoader.js:2995-3009`. No operator value was changed.

Zero and unavailable remain distinct observations. An empty real IndicatorEngine returns `atr: null`, while populated flat history returns zero. Two separately labeled consumer-boundary contrasts supplied null/absent ATR alongside a finite fallback volatility of 1: the real orchestrator returned BUY and recorded `atr_unavailable`, not `atr_zero`. Those contrasts do not assert that the empty engine naturally produced the populated-history strategy signal.

Minimal repair owner: the existing ATR eligibility calculation in `StrategyOrchestrator.evaluate`. A finite zero measurement must take the same configured threshold comparison as other finite measurements. Preserve disabled-filter behavior, strategy/timeframe threshold ownership, and the separate unavailable-data meaning. Do not replace zero with an epsilon, change calibration, throw at a valid zero, or make an upstream indicator invent volatility.

The current missing-ATR policy is explicitly **log and skip the ATR gate**, retaining `passed: null, reason: atr_unavailable`; a finite fallback volatility can still permit exit-contract creation. The narrow zero-ATR repair must not silently change that policy. This checkpoint documents its behavior without declaring it universally safe or opening a separate missing-ATR policy repair.

## S12: profile authority is manufactured from zero or unavailable volume

Current owner evidence:

- `foundation/ohlc-normalize.js:95` maps missing/null/unparseable object volume to zero.
- `core/CandleHelper.js:57,76` maps missing volume to zero for reading/normalization.
- `core/VolumeProfile.js:240` substitutes 1 for zero/missing volume; `263` adds the resulting weighted volume; `276-301` derive POC/value area; `342-368` publish the profile.
- `core/CandleProcessor.js:539-548` updates the frame's profile. `core/TradingLoop.js:1059,1412` passes its snapshot onward.
- `core/StrategyOrchestrator.js:2624-2680` turns published levels into configured ranking changes and reorders candidates.

For the current profile lookback of 96 bars within a rising 240-bar history, all-zero, all-missing, and all-null volume each produced the same weighted `totalVolume` of `166.69538011695906`, POC `104.265`, VAH `104.584`, and VAL `103.134`. The real EMA candidate's score changed from `0.8` to `0.96` through the `aboveVAH` multiplier `1.2`; public confidence changed from 80 to 96. With no profile supplied, the identical candidate remained at 80.

An ordinary positive-volume control (100 per bar) produced weighted total `16669.538011695906` and the same scaled histogram shape/levels. The weighted total is the module's existing histogram measure, not a claim that its weighting algorithm conserves raw exchange volume. Only the invention of positive weight from zero/unavailable input is evaluated here.

The actual `normalizeOhlc -> VolumeProfile -> StrategyOrchestrator` method chain was also executed. Missing, null, and malformed object volume became zero at normalization and then produced the same fabricated profile/score change. This is isolated reachability through the current methods; the full broker transport and native ingress coordinator were not executed.

Mixed input provides a contrasting consequence:

- Twenty low-price bars had known volume 0.1 each; 76 high-price bars had zero, missing, or null volume. The profile matched the explicit-unit-volume control: POC `109.982`, weighted total `104.1022222222227`, and `atPOC` multiplier 0.85. Real EMA score `0.675 -> 0.57375`, public confidence 57.375.
- Keeping identical prices and using a small positive measured volume `1e-8` for those 76 bars placed POC at `100.018`, weighted total `3.5288898946222256`, and current price above VAH. Real EMA score `0.675 -> 0.81`, public confidence 81.
- Both candidates passed the unchanged ATR minimum. The distinction is therefore observable at the actual profile/ranking consumer, not masked by another filter.

This does not propose `1e-8` as a substitute for zero. It is an ordinary finite-positive contrast showing the discontinuity caused by the exact-zero substitution.

## Same volume contract: stale profile survives a zero-volume window

A stateful producer check began with positive-volume history and then appended 106 actual flat zero-volume bars, maintaining a 96-bar window and the current recalc interval of 5. All original positive-volume bars rolled out.

At the end, current input volume was 0 and current price range was 0, but the published profile retained weighted total `361.56862745098044`. `barCount` was 107 and `lastProfileBar` was 106, while the profile's `calculatedAt` remained 96. The real EMA consumer still applied the old profile's `atPOC` multiplier: score `0.675 -> 0.57375`, public confidence 57.375, BUY output.

`VolumeProfile._buildProfile` returns at line 223 when the new range is flat without replacing/clearing the authoritative current profile; `update` advances the rebuild marker at line 80 regardless. Removing only `|| 1` would leave this stale-authority case intact.

Minimal volume repair scope must account for:

1. The input producer preserving unavailable volume separately from measured zero. The current object normalizer collapses that distinction before VolumeProfile receives it. A blanket global CandleHelper change would require actual affected-consumer verification; it is not prescribed here without that work.
2. VolumeProfile adding no weight for measured zero and never inventing a price-density profile under the volume-profile name.
3. A current profile with no valid volume evidence publishing an explicit unavailable/zero-volume state and no usable POC/value-area authority. A prior profile must not remain presented as the current window's profile when rebuilding cannot produce valid current levels.
4. The existing ranking consumer receiving only valid current profile authority. Fix the producer and its contract; do not hide fabricated levels behind a downstream gate while leaving producer/public consumers incorrect.

Positive-volume weighting, configuration values, and unrelated strategy math are outside this repair recommendation. ATR and volume are separate logical changes, even though they share original item 6.

## Bounded source reading for this execution assignment

The alignment reads are separately recorded in the task conversation. Task-specific source coverage below is exact; unspecified portions were not claimed read. No full-repository source audit was performed.

- `core/StrategyOrchestrator.js`: 34-95, 300-354, 369-390, 760-871, 930-983, 1190-1225, 1487-1620, 2134-2175, 2185-3000, 3010-3045; focused symbol/reference search elsewhere.
- `core/VolumeProfile.js`: 1-428, complete.
- `core/CandleHelper.js`: 1-104, complete, including recovery after an earlier combined output truncated.
- `core/indicators/IndicatorEngine.js`: 36-245, 320-455, 610-650; targeted ATR/config/snapshot reference search.
- `core/IndicatorCalculator.js`: 235-325, distinguishing its API from the executed shared IndicatorEngine producer.
- `modules/EMASMACrossoverSignal.js`: 245-425; targeted constructor/config/confidence reference search.
- `foundation/ohlc-normalize.js`: 1-112, complete.
- `core/TradingLoop.js`: 1008-1066 and 1395-1436.
- `core/CandleProcessor.js`: 515-558; targeted profile, normalization and volume references.
- `core/CandleStore.js`: 1-105 and 270-345. Its finite-volume native-cache restriction was identified as a persistence boundary, not falsely treated as a general addCandle rejection.
- `core/SymbolTradingContext.js`: 55-90.
- `run-empire-v2.js`: 419-443; targeted indicator/profile construction and wiring references.
- `modules/MultiTimeframeAdapter.js`: 1-80 plus method-definition locations; actual native ingest/capture methods were executed, not replaced.
- `foundation/ConfigLoader.js`: 321-410, 2320-2440, 2590-2678, 2983-3009, 3930-3952, 4680-4708, 4880-4925; targeted configuration/credential/editable-domain references. Relevant current JSON settings were read explicitly; no claim of a full ConfigLoader audit.
- `scripts/test-isolated.py`: 1-114, complete; `test/helpers/require-isolation.cjs`: 1-17, complete.
- `test/strategy-orchestrator-confidence-attribution.test.js`: 1-235 as a historical harness lead. Its older config/mock assumptions were not copied into this current fixture.

`core/ExitContractManager.js` is hashed because the real orchestrator invoked its contract creation. The file was not separately source-audited in this lane, and no new claim about its internal implementation is made.

## Outcome classification and limits

- Original S11 zero-ATR/minimum contract: **reproduced**.
- Original S12 zero/missing-volume/profile-ranking contract: **reproduced**.
- Finite positive ATR comparison: **observed working in these ordinary/contrast inputs**.
- ATR zero vs unavailable diagnostic label distinction: **already present**, but zero still bypasses its numerical minimum.
- Ordinary positive-volume profile computation/ranking: **observed executing**, not a calibration or mathematical-design endorsement.
- A claim that these concerns are fully repaired: **contradicted by these current isolated executions**.
- Current broker loss, live order admission, PM2-loaded source, and customer-visible occurrence: **unverified and not exercised**.

The final probe completed with diagnostic assertions confirming the stated reproduced predicates. Its exit status does not stand in for the receipt details above.

Earlier attempt receipts are retained: initial configuration validation excluded host credentials; v1 showed explicit fixture credential values required `loadDotenv: false`; v2 exposed an omitted required MTF decision input in the fixture; v3 first reproduced the contracts; v4's mixed case was correctly stopped by the positive ATR floor. The final fixture supplies the actual native-frame capture input and a wider valid mixed OHLC range so that the profile-ranking control reaches its intended consumer. Those fixture corrections did not change production files.

WHAT I DID: executed current producer/consumer methods in mandatory isolation, retained ordinary/contrasting outcomes and source hashes, and identified authoritative owner scope.

WHAT I DID NOT DO: author production edits, alter settings, calibrate parameters, call providers or broker APIs, stage/commit/push, operate PM2, or open a broad audit.

WHAT I ASSUMED: synthetic OHLCV is a reproducible input to the current methods, not a claim of an observed customer incident. Parent retains review, disposition, repair and delivery custody.
