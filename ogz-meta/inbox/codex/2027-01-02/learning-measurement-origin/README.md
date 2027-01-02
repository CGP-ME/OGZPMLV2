# L-06 — Preserve and disclose learned measurement origin

Authorized January 2, 2027 on `codex/archive-legacy-env`. This is the bounded origin-disclosure repair following [the executable L-06 investigation](../../2027-01-01/learning-recipe-provenance/README.md), not a new trading policy. The original eight-item Stop 3 disposition remains authoritative.

## Problem and owner correction

Previously the indicator owner could correctly recalculate after an RSI-period Save, while learned records and their customer explanation retained no indicator settings. Feature schema identifies the coordinate layout and normalization; it never established a common indicator recipe. There was no reproduced wrong trade or monetary loss in that investigation.

`IndicatorEngine.getSnapshot` now captures its actual RSI, ATR, Bollinger Bands, MACD and SuperTrend settings with the indicator values. SuperTrend truthfully identifies its own warmup period and the ATR period it actually consumes. `FeatureExtractor` keeps this origin beside, rather than inside, the existing schema/signature; it also identifies the supplied candle sample and last-trade direction input. Existing featureDefinition retains the normalization settings. Missing historical origin stays unknown; nothing reads today's configuration to fill in yesterday's missing settings.

The existing gather, checker, memory, saved trade, journal, closed-outcome and learning-receipt paths carry this metadata. A memory record identifies the settings behind its stored representative vector. Each retained outcome independently preserves the entry origin. Multiple settings may contribute to one existing quantized signature; the disclosure groups their retained indicator settings without changing the population. It explicitly describes retained outcomes, not lifetime-history coverage. Memory/query retention and persistence cadence are unchanged.

The current Pattern Card receives this information through the existing runner/relay/socket path. Its expandable **Measurement origins** section identifies the current observation, matched stored measurement and retained-outcome settings or unknown origin. Existing historical-score/no-direction statements remain. No new service, wrapper, eligibility filter, history partition, bank migration, trading control or configured value is introduced.

## Recorded measurement ownership

| Feature coordinate | Existing authoritative input | Preserved explanation |
| --- | --- | --- |
| rsiNormalized | Engine RSI | RSI period; definition normalizes RSI to 0–1 |
| trendStrength | Engine SuperTrend direction | SuperTrend warmup, actual ATR period and multiplier; definition directional normalization |
| volatilityLevel | Engine ATR as a percentage of price | ATR period; definition volatility ceiling |
| bbPosition | Engine Bollinger percent-B | Band period and standard-deviation multiplier; existing percent-to-fraction conversion |
| momentumScore | Engine MACD minus signal | Fast, slow and signal periods; definition delta range |
| volumeProfile | Supplied candle volumes | Candle sample count/endpoints; definition volume lookback and ratio ceiling |
| priceAction | Current candle body/range | Candle sample endpoint; zero-range partial schema remains separate |
| structureType | Current versus preceding candle close | Candle sample endpoints; definition change multiplier |
| directionBias | Supplied last-trade direction, otherwise neutral | Exact direction input or null; definition directional values |

The origin is disclosure, not a complete tick-by-tick replay archive or a fingerprint of all bot code. Existing scope and feature-definition fields retain their separate purposes.

## Executed evidence

- [Final production flow](flow-final-result.json): existing indicator engine; supported unchanged and changed RSI Saves; extractor; observation/memory/checker; actual gather, registered orchestrator and runner broadcast; public scripts in an isolated DOM/socket host. All eleven comparisons pass. RSI14 measures 65.6914052137991 and RSI7 measures 80.04571036350801 on the same synthetic candles. The current frame shows 7 while its pre-observation historical match retains 14.
- [Behavior comparison](behavior-comparison.json): all 33 selected measurement/schema/definition, winner, action, confidence, sizing, contributor and filtered/unavailable-result comparisons agree with the retained pre-repair run. This establishes unchanged behavior for those inputs, not general profitability or all possible strategies.
- [Custody execution](custody-final-result.json): actual executor closed-outcome method, memory compatibility writer/save/cold reload, and TradeJournal entry/cold reload/exit. Both long and short completed outcomes retain RSI14 after a supported Save7. One deliberately constructed shared bucket discloses two RSI14 outcomes, one RSI7 outcome and one unknown outcome; old representative origin remains unknown after a new observation. Nine checks pass. Settings 7 is confined to disposable fixtures.
- Commands, complete stdout/stderr and source pins are retained beside these results. Fixtures run only through `scripts/test-isolated.py`; no host trading imports, real bank fixture or real broker call.

[Candidate source identity](candidate-source.json) pins eleven production files against base `e0ff8f04`. The production diff is one logical metadata-custody/disclosure correction. An initial flow run is retained separately from the final readable-display/fast-path-projection version. Preflight is read-only: all four services online in paper mode, canonical environment, unchanged configuration, no unexplained source drift; disk 59% used at capture.

## Review and runtime status

[Independent executable Astra review](independent/REVIEW.md) completed under Trey's Mercury replacement, with no reachable defect reproduced in the scoped behavior. Its own final fixture completed eighteen checks, including native state/journal/bank reload, outcome custody, retained-window/legacy contrasts, native strategy evaluation and the public card consumer. All eleven candidate source hashes match before, during and after execution. Its baseline comparison preserves numeric behavior; incomplete fixture attempts and the full entry/fill and real-browser limits are retained. The coordinator read the full review and independently checked the source hashes and selected baseline comparisons.

Source `1e377991` is committed, pushed and activated in the paper bot. [Actual runtime and browser receipts](runtime/README.md) establish six fresh current-origin reports across initial load and page refresh, unchanged canonical settings and preserved saved-state custody. No matched-origin report or new completed trade occurred in that window; mixed/unknown historical origins and entry/outcome reload retain isolated proof. The bounded disclosure repair is delivered; Stop 3 remains open. No provider restoration is part of this repair.

## Limits and original requirement custody

Synthetic completed economics are supplied to the real executor close method; they are not broker fills or full entry/execution acceptance. The shared-bucket contrast deliberately uses distinct metadata with one vector; it does not claim those two particular natural RSI vectors quantize equally. Public scripts in an offline host are not actual browser proof. Existing old positions and old bank records cannot acquire missing historical settings. Outcome retention can discard old origins under the unchanged configured window. No learning enablement, calibration, migration, durability-policy or whole-Stop-3 acceptance is established. The original eight items and L-01–L-11 decisions/observation limits remain accounted for in the existing disposition.
