# Pinned L-01 candidate consumer execution — 2027-01-01

The candidate passes the bounded consumer checks against `candidate-source.json`, based on `2c4daab661ef74ac53be27507b1cb92898059354`. This is consumer verification, not the separate independent adversarial review. The isolated native run completed with exit 0. All 17 explicit source/config pins and 58 actual loaded JavaScript hashes match the candidate. The ten frozen baseline members remain byte-for-byte unchanged.

## Changed and unchanged results

| Input | Baseline similarity | Candidate similarity |
| --- | ---: | ---: |
| Exact candle-derived features | 1 | 1 |
| Ordinary last-volume +10% | 0.9970818234894734 | 0.9970824887906148 |
| Ordinary wider-range/lower-volume candle | 0.9709174531977922 | 0.9709240835888995 |
| Separately controlled DTO: volatility 0.2 → 0.85, volume 0.5 → 0.2 | 0.9999999999999916 | 0.941358024691358 |

The complete extracted feature records are equal to their frozen baseline counterparts. The candidate scores equal the approved sum of same-coordinate absolute differences divided by coordinate count and the retained scale of 1.8 (`core/UnifiedPatternMemory.js:71`). Different account, timeframe and schema controls still return no match. Fuzzy source tags now read `similarity_success` rather than `dtw_success`.

The controlled case is no longer essentially identical, but **still qualifies under the unchanged thresholds**. No rejection or calibration claim follows from this mechanism correction. Direct registered sizing remains combined 2 → 4 when the fixture enables the existing learned-sizing setting; the selected strategy remains EMA BUY at confidence 92. Exact-history behavior also remains unchanged.

The actual gather-before-selection boundary remains unchanged. For the changed-key ordinary and controlled cases, EPR receives the similar-history score, `_gatherData` records the new current observation, and the later orchestrator lookup returns `insufficient_data` with zero completed samples. Combined sizing remains 2 with learning enabled. The exact-history positive control remains combined 2 → 4. No observation order, exact-match precedence, entry condition or policy was changed by this lane.

## Additional existing consumers

- **UPM source tags:** actual `shouldAvoid` and `isPromoted` (`core/UnifiedPatternMemory.js:485`, `:497`) return false/true for exact and similar successes, and true/false for exact and similar failures.
- **Local TRAI confidence:** actual `TRAIDecisionModule.calculateConfidence` (`core/TRAIDecisionModule.js:481`) consumes the actual UPM singleton. Exact success returns 1; similar success returns 0.9854620417944497; exact and similar failure both return 0. The normal constructor executes, but initialization, `processDecision`, and provider calls do not. `traiCore` remains null and initialization false. This is local method evidence only.
- **Existing customer threshold:** with learned sizing enabled only inside isolation, `patternMemory.dtwThreshold` changes from its existing 0.62 to fixture-only 0.99. The ordinary changed vector stops matching, and its direct learned component changes 2 → 1 / combined 4 → 2. Near and exact controls still match; winner/direction/confidence remain unchanged. The setting is restored to 0.62. The test value is not a proposed calibration.
- **Eight-coordinate sibling:** an actual valid zero-range latest candle produces the existing partial feature schema with `priceAction` absent (`core/FeatureExtractor.js:165`). Its changed-volume match scores 0.9689136125654451, exactly the same-coordinate formula with eight coordinates. Exact similarity is 1; the nine-coordinate schema does not match. Direct and actual gather-order sizing contrasts preserve the same behavior described above.

## Reproduction and retained evidence

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/consumer/candidate/fixtures/candidate-comparison.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/consumer/candidate/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-coordinate-matching/consumer/candidate/fixtures/candidate-comparison.cjs
```

[candidate-attempt1.command.json](candidate-attempt1.command.json) retains the exact command, timestamps and exit. [candidate-attempt1.json](candidate-attempt1.json) is the complete parsed native result; [candidate-attempt1.stdout](candidate-attempt1.stdout) and [candidate-attempt1.stderr](candidate-attempt1.stderr) retain full output. [SUMMARY.json](SUMMARY.json) compares that result to the immutable baseline. Its retained-evidence summarizer is [fixtures/summarize-candidate.py](fixtures/summarize-candidate.py); it imports no production module and executes no new native case.

Fixture SHA256: `98450c5f64b84907830d184fa2c2a4e3183eac87d36e2090ee7682c66a5b496d`. Result SHA256: `b89d023e426e46257c4b18c3b0b4b2a529268938280120b2d0ac523d41373913`. Source hashes and parent pin are embedded in [fixtures/source-pin.json](fixtures/source-pin.json); [FROZEN.json](FROZEN.json) records all retained members.

The first native run completed; no native rerun was needed. [setup-receipt.json](setup-receipt.json) preserves a pre-execution tool orchestration syntax error. [summary-attempt1.json](summary-attempt1.json) preserves a derived-summary error caused by assuming unfiltered source-tag lookups include selected completed evidence; the summary was corrected without native re-execution or production edits.

All candles, scopes and completed outcomes are synthetic. No real bank, source/configuration host file, runtime, provider, Git or trading order was changed or accessed by this lane. Real learned sizing remains disabled. The isolated optional TRAI pattern pack is absent; the tested confidence branches return from actual UPM before using it. SmartMoneySweep reports its separate native profile history unavailable. Neither warning is concealed, and this packet claims neither complete runner admission nor all-strategy eligibility. There is no real-bank prevalence, customer runtime, profitability, new numerical calibration or live enablement claim.
