# Independent candidate review — same-schema coordinate matching

**Bounded verdict: no material failure reproduced against the approved like-for-like contract.** The candidate compares each named coordinate with itself, retains the existing numerical scale and thresholds, and preserves the tested scope, evidence, direction and sizing boundaries. The complete controlling execution passes **25/25 comparisons**. This is source/isolated-method acceptance, not profitability calibration, activation, natural customer proof or whole-learning acceptance.

The reviewer inspected the candidate source/diff and independently chose contrasts without reading other candidate findings. The earlier independent baseline report and artifacts remain unchanged. Base HEAD is `2c4daab661ef74ac53be27507b1cb92898059354`; the candidate is the manifest at `learning-coordinate-matching/candidate-source.json`, whose bytes hash to `eeadca24d3ea4c8e34ab5340ed1a18b78e9718951517da2356f518ce9949d28c`. No staged tree identity is claimed.

## Source and contract

| Changed source | Executed SHA256 |
| --- | --- |
| `core/UnifiedPatternMemory.js` | `bee64680936209edd301b2a8e30f06686d59d5176a04e9e8a5eca178beb2764a` |
| `core/TRAIDecisionModule.js` | `64625f271d606f9834c4b2cb6bf4ccbb1c6f7ddedc72ff0bb8e64fc109f4278b` |
| `foundation/ConfigLoader.js` | `83c88aa2ef3c1327c66a22006bd4786db674cc2c934d84575550bbebe1b6b9cc` |
| `config/internals.json` | `763f1ae25d0327ccb488e502c74fb3e814ab5ab99fce42b691556b7e72e5aa16` |

`core/UnifiedPatternMemory.js:71` now sums absolute differences at the same index and uses the existing divisor `coordinate count × 1.8`; there is no cross-index alignment or per-vector minimum/maximum normalization. `_findSimilarMatch` at `:572` and `findSimilarPatterns` at `:1248` share that computation after their existing scope/schema/length conditions. Exact lookup still precedes similarity at `:414`. Exact quantization, completed-outcome selection, promotion/quarantine, retention and writes are outside the diff.

The existing lookup threshold remains `patternMemory.dtwThreshold=0.62`, query threshold 0.8 and fuzzy candidate minimum three win/loss outcomes. The obsolete DTW window is removed; no used numeric value is replaced. `config/settings.json` is byte-identical to base, SHA256 `c17e76cd9688589df057f7fc9338986254eb1bdfee80bbdd2fd91c006c64dc86`. Learned sizing stays disabled, with existing minimum ten completed outcomes, minimum similarity 0.8, direction filter and provisional tiers intact.

Active nonexact reasons become `similarity_*` at `core/UnifiedPatternMemory.js:454` and `:467`; existing `shouldAvoid`/`isPromoted` consumers at `:485`/`:497` and the TRAI confidence method at `core/TRAIDecisionModule.js:503`/`:508` consume the new success/failure names. The checker receives `LEARNED_PATTERN` at `core/UnifiedPatternMemory.js:1234`. The persisted `dtwMatches` counter and editable `dtwThreshold` key deliberately remain compatible; the settings label changes at `foundation/ConfigLoader.js:2889`. Current executable-source search found no remaining consumer of the retired `dtw_success`, `dtw_failure`, `dtw_neutral`, `dtw_insufficient` or `DTW_MATCH` labels. EPR's old local `findBestDTWMatch` has only its declaration, no call or export in current source; it was not treated as an active second matcher or expanded into cleanup.

## Executed evidence

The fixed baseline contrast uses real FeatureExtractor output with controlled canonical indicators and valid synthetic bars. Stored/current vectors differ in volatility level 0.5→0.8 and body/range approximately 0.8→0.5. Both have the same current schema; twelve synthetic completed wins are recorded through actual owner methods.

| Contrast | Candidate result |
| --- | --- |
| Former shifted-coordinate pair | Similarity **0.9629629629629631**, historical score **0.9814814814814816**; no longer the baseline's effectively perfect match |
| Affine-shifted measurements from actual FeatureExtractor | Similarity **0.9567901234567903**; changed levels are no longer erased by vector renormalization |
| Competing record differing only by 0.1 in current volatility | Similarity **0.9938271604938271**; the nearer record wins in both lookup and sorted list, even when its twelve synthetic outcomes are losses |
| Exact stored record | Exact learned evidence retained |
| Different account/schema, absent schema, empty bank | No match |
| Only two stored win/loss outcomes | Excluded from nonexact confidence lookup |

The competing record returns `similarity_failure`; the actual avoidance/promotion methods agree. The successful pair returns `similarity_success` and the opposite helper classifications. Actual EPR analysis preserves `historical_outcome_score`, neutral direction and `directionAuthority: none` with the new name/reason. The actual TRAI `calculateConfidence` method returns **0.9814814814814816** on the success case and **0** on the failure case. Its constructor/initialization and provider path were not invoked; this checks the changed local consumer branch, not full TRAI operation or authentication.

An additional ordinary producer contrast uses one fixed 220-bar synthetic OHLCV sequence, not a search for exceptional histories. Actual IndicatorEngine configuration, chronological update methods, snapshot validation and FeatureExtractor produce the two final records. Both are available under schema `b60af8e95731b0526f2765859da4c3f7da01edf15aef1342e33b9c2c9d33ff1f`. Their query returns `similarity_success` and similarity **0.98670041919602**, agreeing with corresponding-coordinate differences. Actual TradingLoop `_gatherData` preserves that produced vector and records the current observation. The later query returns exact `insufficient_data` with zero completed outcomes. These indicators were computed from the bars; they were not hand-supplied like the diagnostic baseline contrast. The bars and all derived records remain in the receipt; no natural market incident is claimed.

## Sizing consequence and preservation

The whole current `StrategyOrchestrator.evaluate` runs with a controlled RSI-named BUY candidate through its existing public registration API, actual MTF capture and unchanged sizing/confirmation code. This controls the entry signal; it is not a natural RSI setup or full strategy-selection campaign.

| Same fixed candidate | Learning factor | Result |
| --- | ---: | --- |
| Current disabled setting, direct similarity query | **1×** | `disabled_by_customer_setting` |
| Existing enable flag changed only in disposable copy, direct similarity query | **2×** | Existing tier 3 still qualifies |
| Actual gather records current signature first, then enabled sizing | **1×** | Exact record has zero completed outcomes |

BUY direction and 90 confidence remain equal in those controls. The new matcher **does not make every previously similar pair ineligible**: 0.963 still exceeds the unchanged 0.62/0.8 requirements. This is consistent with the approved preserved-scale/threshold scope. Changing how permissive those values are would be calibration, which this review neither performs nor recommends as a prerequisite to this bounded correction.

The ordinary observation-first qualification remains material: `core/TradingLoop.js:2033` queries evidence, `:2087` records current features, then the orchestrator query at `core/StrategyOrchestrator.js:506` independently obtains exact current evidence. Similarity does not authorize direction or ranking at `:455`, and only the qualified multiplier enters the size request at `:2894`. The baseline's contrary ordering evidence is retained, not replaced by the isolated 2× result. Downstream order dollars/caps remain source-only here (`core/OrderExecutor.js:2928`, `:2945`); no broker instruction or loss was executed.

## Receipts, failures and limits

The controlling command, recorded with hashes and exit status in `attempt-3-command.json`, is:

```text
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/independent/candidate/fixtures/candidate-review.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/independent/candidate/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/independent/candidate/fixtures/candidate-review.cjs
```

`attempt-3.json` completes 25 checks, zero failures, no caught fixture exception and command exit 0. `SOURCE-CHECK.json` verifies all **59 loaded repository files** against the candidate manifest or unchanged base and against current bytes: zero mismatches. All ten explicit manifest files match. The four tracked changes remain coordinator-owned; no reviewer production mutation occurred.

Two failed receipt attempts are retained with exact fixture copies, commands, stdout/stderr and collector-error records. Attempt 1 exited before its large stdout record drained, truncating JSON at 65,516 characters. Attempt 2's attempted synchronous write encountered `EAGAIN` on the nonblocking pipe and also left incomplete JSON. Attempt 3 changes only final output handling to exit in the stdout callback. No test body, expectation or production assertion was repaired. Neither incomplete attempt is counted as a clean verdict or a complete loaded-source receipt. The earlier baseline's independent MTF/regime setup faults remain in its separate unchanged packet.

All writes were confined to this review packet or the disposable isolation workspace. Inside isolation only the existing sizing enable flag was contrasted and restored; other settings/thresholds were unchanged. Memory was empty/synthetic, using the canonical paper profile's empty stock storage path with explicitly scoped synthetic BTC/crypto records; this is not production-bank prevalence or bank-switch proof. No real credentials, bank copies, paid calls, PM2/browser actions, host configuration changes, Git mutations or extra agents were used.

Named limits: no paper activation or customer frame; no order planning/execution, enabled natural boost, monetary outcome, profitability measurement or full provider integration; no malformed restored-bank, recipe, crash/durability or broad learning audit. The source supports equal-length same-schema vectors generally, but the execution uses the full nine-coordinate definition, not a separate eight-coordinate flat-candle campaign. Exact-quantization precedence and provisional thresholds remain existing policy. The optional EPR shortcut and DynamicPositionSizer were not activated as new consumers. These limits do not supply a reproduced candidate defect or authorize additional scope.

`ARTIFACT-INDEX.json` records the final evidence sizes/hashes. The reviewer reads this complete report before freezing delivery.
