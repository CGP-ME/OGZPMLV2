# Post-freeze neutral-pattern reachability — investigator B

Shared exchange read in full: `EXCHANGE-02-PATTERN-REACHABILITY.md`, lines 1–14, SHA-256 `77c34a8a4f17e8c4bda8efafdf237bcaf64d0d9fee044f8e55d847c096f934ca`.

Question: **Does the current enabled producer path establish that CandlePattern loses an otherwise eligible directional candidate because a higher-scored neutral or hold pattern is selected first?**

**My one equal vote: UNSUPPORTED for promotion as a current reachable defect.** The consumer ordering permits the behavior for an injected candidate list. The current producer/intake path examined does not supply the required competing higher-scored neutral/hold pattern. This is not a statement that arbitrary future configurations, optional callers or changed producers can never trigger it.

I did not read A's response. I received only the shared evidence and the identical parent clarification that B's frozen passage is at `REPORT.md:190`, rather than line 189. I used the actual line 190 and left the exchange and frozen report unchanged.

## Actual consumer behavior

`core/StrategyOrchestrator.js:1839-1860` reduces the entire pattern list to its highest-confidence member before checking direction. At line 1849 it returns null for missing or `neutral` direction. It does **not** reject `hold` at that line: a sufficiently confident hold is returned unchanged at lines 1850–1857. Therefore:

- An injected neutral .9 followed by directional .8 yields no CandlePattern candidate, as the already-frozen diagnostic observed.
- An injected qualifying hold above a directional pattern would choose hold instead of reconsidering the lower directional member; this is a source reading, not a newly executed test.

Those consumer facts are real. Neither supplies the missing producer proof by itself.

## Current producer-to-consumer path

1. `TradingLoop.js:1994-2002` requests learned patterns from `patternChecker.analyzePatterns` with candles, indicator fields and an explicit identity scope. `_patternScope` at lines 730–756 includes symbol/broker/account/asset/execution mode/timeframe; it supplies no fast-path/scalper flag.
2. `TradingLoop.js:2008-2016` runs `CandlePatternDetector.detect`, filters **raw** patterns at `confidence.candlePatternMinConfidence`, currently **0.7**, then concatenates `[...candlePatterns, ...memoryPatterns]`. The raw filter does not also filter the learned array.
3. `EnhancedPatternRecognition.js:407-455` returns an empty list when features are unavailable, otherwise adds **one** learned-pattern object. Invalid market-data input yields one confidence-zero hold at line 410. The normal route delegates through lines 594–617 to `UnifiedPatternMemory.evaluatePattern`.
4. `UnifiedPatternMemory.js:1122-1149` emits a zero-confidence hold for harvest-only/unknown patterns. For a recognized pattern, the current compatibility thresholds map confidence **at least .6 to buy**, **at most .4 to sell**, and the interval **(.4, .6) to hold**. These thresholds are in current `config/internals.json`.
5. `TradingLoop.js:2035-2065` adds observation/features/maturity information. The directly relevant `PatternMaturity.js:72-81` writes sample-count/maturity/isNew fields, not confidence or direction. The loop returns the patterns at line 2116 and passes them to the orchestrator at lines 1344–1367. `StrategyOrchestrator.js:2275` puts that array in the evaluation context; the registration is evaluated at line 2337.

The resulting score bounds matter. Every retained raw directional pattern has confidence **≥ .7**. An ordinary learned hold has confidence **< .6**, so it cannot be higher than any retained raw directional candidate. `analyzePatterns` produces only one learned candidate per call, so the current intake does not create a higher learned hold alongside a second, lower learned directional pattern from that producer. A zero-confidence fallback or missing-result neutral cannot outrank a retained raw directional candidate either.

## Raw neutral producers checked

**Doji:** `CandlePatternDetector.js:184-197` emits `direction: 'neutral'` with the configured doji confidence **.4**. The .7 raw-pattern filter in `TradingLoop.js:2015` removes it before selection. The doji therefore does not provide the required current input.

**Wedge:** the source contains a literal neutral fallback at `CandlePatternDetector.js:553`, so a search for the word neutral alone is insufficient. Its outer convergence gate is at lines 542–551. For finite slopes, reaching the neutral ternary branch would require `lowSlope <= 0` and `highSlope >= 0`. Under those signs:

- `highSlope < 0 && lowSlope > 0` is false.
- `abs(highSlope - lowSlope) == abs(highSlope) + abs(lowSlope)`, so the alternative strict-less-than convergence test is false.

The outer gate therefore prevents returning that neutral wedge for the finite slope values computed from valid candle numbers. The other detected raw patterns return buy/sell directions, as the detector's direction-return search and prior full-file read show. This closes an explicit raw-producer question that my frozen paragraph did not spell out; it does not turn the earlier injected neutral into a natural example.

## Optional route and configuration boundary

`EnhancedPatternRecognition.js:604-606` can select `evaluatePatternFastPath` when `scalperMode` or `fastPath` is enabled. That alternative can return hold from zero average PnL while separately calculating confidence from win-rate evidence (`631-663`). Thus it is not sound to claim that every possible hold from every retained method must be below .6.

However, the current inspected `patternRecognition` configuration defines neither enabling flag. The exact `TradingLoop.analyzePatterns` argument and explicit scope also supply neither flag. A recursive field search of the current settings found no `scalperMode` or `fastPath` enablement, including launch-profile overrides. The shortcut's unmatched-pattern hold is .1 under the current configuration. No enabled caller plus qualifying exact-match state was established for a higher-confidence hold from this optional route.

This remains a **conditional route**, not evidence of the current enabled path in the question. No learned-bank contents were opened to manufacture a state example. A future enabled fast-path caller or changed raw/compatibility thresholds would need its own producer/consumer assessment.

## Meaning and limits of the vote

The demonstrated injected-input vulnerability remains valid as a local consumer observation. Promotion to a current reachable defect requires an actual enabled producer to supply both the higher neutral/hold and the otherwise eligible lower directional candidate in the same selection list. The inspected current path does not establish that condition; its threshold and single-learned-candidate structure give concrete contrary evidence.

I am not using the separate feature-schema problem to dismiss this claim: even granting successfully available features, the normal learned hold remains below .6 and cannot outrank the retained raw directional threshold. Learned-confidence-to-direction semantics also remain a separate finding and are not resolved by this vote.

No new diagnostic was run, and no natural signal, live runtime configuration, real learned bank or broker action was inspected. The conclusion is limited to the pinned current source/configuration and the enabled producer/intake path described above. **Final vote on promotion of the stated current-reachability claim: UNSUPPORTED.**

## Actual read receipt and identity

These post-freeze text reads did not modify the frozen read ledger. The final source hashes match the independent packet for the previously investigated files. PatternMaturity was additionally read solely to check whether the intake mutation changes the fields material to this question.

| Source | Actual ranges/selection in this exchange | SHA-256 |
| --- | --- | --- |
| `core/StrategyOrchestrator.js` | 1839–1861, 2270–2305, 2335–2400; bounded direction/caller search | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` |
| `core/TradingLoop.js` | 730–762, 1340–1370, 1980–2097, 2100–2138; bounded pattern/intake search | `b22380af3e28e1085a9dd490bed9fd6f201b46adb778408e2b312f806e98d200` |
| `core/EnhancedPatternRecognition.js` | 378–720; bounded pattern/direction/fast-path search | `3358f596a02c93fd2f468c5160e44493d2db38013e3f0f1d77c8e4bf5bfb9d39` |
| `core/UnifiedPatternMemory.js` | 1047–1096 and 1122–1158 | `5cb8fd7cf79f3f2b7b47872f21fb733ab5dc769f78dc540518794c26d1017fb5` |
| `core/CandlePatternDetector.js` | 1–138, 184–198, 499–599; direction/confidence/return search across the file; prior full599-line read remains in frozen receipt | `ccabedf2e3f2f744137a9bc0c2da14b2a3b6fedf10a92cff3a6151326f7914a8` |
| `core/PatternMaturity.js` | Full 1–95 | `4900b8a6e23206d305a5a9767d8d05ed5c15e283236f7c59f527057bd72ab878` |
| `run-empire-v2.js` | 3435–3515, directly relevant broadcast formatting; caller search | `d8b46386f3963305367b032e5eeb24c60e2fb4c3fb8bdc7c04b96e2e3948c437` |
| `config/settings.json` | Selected confidence, patternRecognition, pipeline presence, learning-feature fields; recursive field search for patternRecognition/fastPath/scalperMode/candlePatternMinConfidence | `f70e40496f72489bf17d832123cb193a39dedc2977558cf9b39adb890fd25cae` |
| `config/internals.json` | Selected patternRecognition, patternMemory.matching, candlePatterns.single and candlePatterns.wedge | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` |

The shared exchange and B's original report/matrix/fixtures remain unchanged. This response is outside the original independent freeze and preserves the disagreement/evidence history rather than rewriting it. No production edit, external call, new diagnostic, other reviewer's response or separate investigation lane was used.
