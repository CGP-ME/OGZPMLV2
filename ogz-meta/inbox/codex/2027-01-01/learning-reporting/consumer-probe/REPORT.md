# L-08 current runner and active card baseline

The current source reproduces both named reporting losses. UPM/EPR supplies actual statistics and explicit historical-score meaning, but the runner reads obsolete statistics properties and removes the meaning/authority fields. The active v2 PatternCard also discards those fields and renders the learned historical score with the same generic `Confidence` label as ordinary detector confidence.

Source: `9c1d08abf9271cea93e1f4c6dd83ef2a85b2cf5a`, branch `codex/archive-legacy-env`. [The source pin](fixtures/source-pin.json) freezes nineteen relevant files; [the completed result](baseline.json) records 154 loaded production source hashes. Every overlapping pinned/imported hash matches. Canonical JSON was unchanged. The exact command is in [baseline.command.json](baseline.command.json):

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/consumer-probe/fixtures/reporting-contract.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/consumer-probe/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-reporting/consumer-probe/fixtures/reporting-contract.cjs
```

| Actual case | Authoritative producer result | Actual runner/card result |
| --- | --- | --- |
| Empty bank, unavailable feature input | Actual extractor/EPR returns no pattern; stats total/observations/outcomes are all zero. | Memory count/unique/growth are null, status `unavailable`; no current pattern on the freshly mounted card. |
| Empty bank, ordinary measured features | EPR supplies neutral `Learning Pattern`, score zero, `confidenceMeaning=historical_outcome_score`, `directionAuthority=none`. | Runner omits both meaning fields; card shows generic `Confidence 0%`. |
| Populated bank, learned historical evidence | Actual accepted writers produce one retained record, five observations and twelve outcomes. EPR score is `0.7499999999097466`, with explicit historical meaning and no direction authority. | Runner still reports null counts/`unavailable`; primary/allPatterns omit meaning and authority. Actual card state omits them and HTML labels the rounded score `Confidence 75%`. |
| Ordinary detector plus learned evidence through actual `TradingLoop._gatherData` | Actual engine/extractor/detector/EPR produces `bullish_engulfing` confidence `0.75`, followed by learned historical score `0.7273105706196343`. Stats become two retained records/seven observations/twelve outcomes. | Production ordering is retained. Both wire items lose any meaning/authority distinction; the primary detector card shows `Confidence 75%`. The learned sibling in allPatterns also lacks its supplied meaning. |

The minimal affected path is `UnifiedPatternMemory.getStats()` (1059–1075) → `EnhancedPatternChecker.getMemoryStats()` (468–476), and EPR `analyzePatterns()` (200–215) → actual `TradingLoop._gatherData()` (2033–2058, 2115) → runner `broadcastPatternAnalysis()` (3483–3531) / `normalizePatternForDashboard()` (3611–3632) → active `public/js/panels/pattern-card.js` `recordDetection()` (620–644) / `renderDetected()` (960–1014). Lines refer to the frozen baseline. The v2 shell loads that card at line 1138 and contains its mount at line 981. The runner's `.memory.patternCount` and `.memory.memory` are both undefined on the actual UPM object. No new getter, ranking rule or learning-policy meaning is inferred here.

The complete exported runner prototype is imported, rather than a copied method body. Actual UPM/EPR, indicator engine, feature extractor, mixed gather-data caller and full card source execute. Inputs are synthetic native candles and accepted historical outcomes. The runtime scope and WebSocket sink are controlled adapters; the card uses a minimal DOM adapter. This is isolated rendering evidence, not a served-browser observation, real bank prevalence, executed order, model call or learning-policy acceptance. Counts are not relabeled unique trades, durability or health.

The first execution exited zero but its final output was not flushed before process exit; it is retained as `baseline-attempt1.*` and `fixtures/reporting-contract-attempt1.cjs`, and is not counted as completed evidence. The final fixture uses synchronous receipt output, exits zero, and retains exactly one JSON result matching `baseline.json`. Its stderr contains only the isolation notice, empty disposable bank notice and expected unavailable-feature messages. No production, runtime, settings, state or Git mutation occurred. The subsequent browser helper is preparation only until the coordinator executes it under the existing runtime authorization.
