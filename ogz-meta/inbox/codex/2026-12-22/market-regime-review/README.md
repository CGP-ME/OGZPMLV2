# Independent MarketRegime label review — 2026-12-22 assignment

Completed 2026-12-23 00:00:20 UTC. Evidence remains in the parent-assigned 2026-12-22 inbox lane.

**Scoped verdict: clean. No candidate-introduced blocker was reproduced.** The candidate correctly consumes the directional labels produced by the current RegimeDetector and IndicatorEngine. This is isolated producer/consumer verification with the existing strategy switch left off. It is not approval to enable the strategy, a profitability result, or proof of a deployed trading outcome.

The independent question was: **MarketRegime entry strategy consumes live regime/indicator directional outputs. How does that behavior fail or cost money in production?** Evidence was selected and executed before reading the author's results or conclusions. No author result fixture or conclusion was read during this review.

## Source identity and authority

- Base: `c652b6e95458336dffddf9153fc762eeb2b70efa`.
- Candidate Git tree: `276327f74f4d745b55cff9b2e7cf42638b23b994`.
- Authorized difference: only `core/StrategyOrchestrator.js`, 7 insertions and 5 deletions. The change recognizes `trending_up`/`trending_down` and `up`/`down`, retains existing aliases, and corrects the input documentation.
- Parent pin: `../market-regime-contract/review-source-pin.json`, SHA-256 `d90dd8774fb55daa861f321c2b59cfc196ad99e7eb994a3c079ddf7b7aee6668`.
- Base StrategyOrchestrator SHA-256: `4035caf00d29d922bde011198df5cd79dbfb479018e5010658e680fc04003f14`.
- Candidate StrategyOrchestrator SHA-256: `0f223ea6648d4da13fd0cb0044ba8bd9c2a7c295d264117b5ae16b2c192645e9`.
- Unchanged settings SHA-256: `c9fd2126c7dedb499341e3ede0519b077c5d3c454c942d0ca1a3ba24657a648e`.
- Unchanged internals SHA-256: `07298e42eca88f463ba81459919dfd34135aae67bfd86c4540c7568eed06925c`.
- Both resolved configuration fingerprints: `609403cd0c65f12e7d87ae6a21c39a01b4d1e525d877f983b785407a32bf4050`.

`source-manifest.json` records SHA-256 for all 856 eligible source files in each version. The sandbox wrapper restores and verifies every one of those files before loading production modules, preventing inherited or concurrent WORKTREE edits from entering the comparison. Source hashes were also checked before and after fixture execution. Shared HEAD was `e11ab451516ca3540d46b6ca9acd23d74b7fc59f` on `codex/archive-legacy-env` during this review; that working tree was not substituted for the supplied candidate.

## Executed producer/consumer path

The fixture loads canonical `backtest-all` configuration through ConfigLoader with a typed synthetic run descriptor. It does not edit settings, internals, pipeline switches, strategy multipliers, confidence thresholds, or indicator/detector periods. All seven saved launch profiles retain `enableMarketRegime=false`.

For each of ten native cases per source:

1. Feed synthetic, timestamped, finite OHLCV candles through the actual `IndicatorEngine.updateCandle` and `getSnapshot`.
2. Execute actual `TradingLoop.captureDecisionInput`, preserving the indicator DTO, timeframe, and actual ATR period.
3. Execute actual `TradingLoop._gatherData`, including actual `RegimeDetector.detect` and its projection into `currentRegime`, `confidence`, and `input`.
4. Invoke the real MarketRegime evaluator retained in `StrategyOrchestrator.registeredStrategies` directly, without putting it in the enabled strategy list.
5. For the steady rising and falling cases, additionally execute unmodified normal `StrategyOrchestrator.evaluate`, with a call-count wrapper around the dormant MarketRegime evaluator. It receives zero calls, is absent from results, and the normal result is identical between versions.

The market histories, account label, run descriptor and persistence paths are synthetic. Pattern-memory lookup returns no learned patterns; broadcast and volume-profile collaborators are inert, and optional Fibonacci/TPO context services are absent. Those collaborators do not compute the regime or directional indicator under review. The actual candle-pattern detector and FeatureExtractor execute inside `_gatherData`. No runner loop, order executor, external broker or host service is started.

## Observed behavior

The final fixture has **23 cases per source: 10 native producer/consumer cases and 13 consumer-boundary cases**. The paired result checker passed **106 assertions**, in addition to the assertions executed by the Node fixture. Authoritative final commands both returned exit code 0: `base-run-1-command.json` and `candidate-run-3-command.json`.

| Native history | Actual projected regime / trend | Base vote | Candidate vote |
| --- | --- | --- | --- |
| Steady rising | `trending_up` / `up` | None | `buy`, 0.8, aligned |
| Steady falling | `trending_down` / `down` | None | `sell`, 0.8, aligned |
| Moderate rising | `trending_up` / `up` | None | `buy`, approximately 0.64, aligned |
| Moderate falling | `trending_down` / `down` | None | `sell`, approximately 0.64, aligned |
| Low-range sideways | `ranging` / `up` | None | None |
| High-range sideways | `volatile` / `up` | None | None |
| Rising history followed by sharp downward reversal | `trending_up` / `down` | None | `buy`, 0.2902024291497976, conflict |
| Falling history followed by sharp upward reversal | `trending_down` / `up` | None | `sell`, 0.2902024291497976, conflict |
| Eight candles, insufficient detector history | `ranging` / null; input unavailable | None | None |
| Ten candles, SuperTrend still warming | `trending_up` / null | None | `buy`, approximately 0.56, partial |

Producer regime records and SuperTrend directions match exactly across base/candidate. The candidate changes the consumer response to those records, not the observations or computed detector confidence.

The ten-candle case is direct boundary evidence only: the unchanged TradingLoop warmup requirement is 15 candles, so this vote is not evidence of a naturally reachable warmup trade. The source warmup gate is at `core/TradingLoop.js:1353-1386`; this review did not execute a full analyze-and-trade tick through that gate.

Boundary cases preserve the six checked legacy regime/trend combinations, including aligned/conflicting `bullish`, `bearish`, `uptrend`, `downtrend`, `accumulation` and `distribution`. Legacy bullish/bearish regimes paired with the actual `up`/`down` indicator labels now receive alignment rather than the previous unknown-trend partial multiplier. Unknown or absent regimes remain null. A canonical directional regime with an explicitly absent trend receives the existing partial multiplier.

Normal orchestration remains unchanged: the rising history selects DonchianBreakout in both versions; the falling history holds in both versions. MarketRegime is never called in either normal-path case. The direct evaluator votes above are not claims that MarketRegime won an entry or placed a trade.

## Trigger, consequence, and review disposition

The preexisting contract mismatch is concrete: RegimeDetector emits `trending_up`/`trending_down` at `core/RegimeDetector.js:251-269`; TradingLoop preserves those labels at `core/TradingLoop.js:2107-2121`; the base MarketRegime evaluator recognizes neither. In the base, every native directional history in this fixture loses its MarketRegime vote. The candidate recognizes the emitted labels at `core/StrategyOrchestrator.js:1753-1758`.

IndicatorEngine produces `up`/`down` at `core/indicators/IndicatorEngine.js:887-911` and exposes the direction at line 457. TradingLoop projects that field into `indicators.trend` at `core/TradingLoop.js:2015-2018`. The candidate applies the existing alignment/conflict/partial policy to these actual strings at `core/StrategyOrchestrator.js:1760-1783`.

If MarketRegime were later enabled through an authorized configuration change, the candidate would restore directional votes that the base dropped. It also correctly distinguishes actual opposite SuperTrend direction from unavailable direction. The existing values are unchanged: aligned 1.0, conflict 0.4, partial 0.7, confidence scale 0.8 (`config/internals.json:12-17`). Whether those values produce profitable entries requires calibration and separate enabled-path evidence. This review does not label their existing policy a candidate defect or silently require a new policy.

The supplied configuration excludes MarketRegime through `_applyPipelineToggles` (`core/StrategyOrchestrator.js:2100-2137`). The normal entry strategy selection honors that exclusion at lines 2206-2219. Consequently this candidate does not activate MarketRegime or demonstrate a present production money loss. No concrete reachable candidate-introduced blocker was reproduced within the assigned label-consumption behavior, and there are no actionable inline comments.

## Reproduction and evidence limits

From the repository root, create the source-only fixture payload:

```bash
python3 ogz-meta/inbox/codex/2026-12-22/market-regime-review/fixtures/prepare-sources.py
```

Then run the candidate through the mandatory isolation launcher:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-22/market-regime-review/fixtures/source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-22/market-regime-review/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-22/market-regime-review/fixtures/regime-review.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-22/market-regime-review/fixtures/source-variant.py \
  ogz-meta/inbox/codex/2026-12-22/market-regime-review/fixtures/source-variants.json candidate \
  node ogz-meta/inbox/codex/2026-12-22/market-regime-review/fixtures/regime-review.cjs candidate
```

Use `base` for both positional variant arguments to reproduce the base. The complete exact argument arrays, exit codes and final fixture hash are preserved in the command JSON receipts. `REGIME_REPORT` in each final log is the complete captured result. `base-results.json` and `candidate-results.json` are parsed copies of those records; `fixtures/verify-results.py` checks those captured files without importing production code.

The generated 46,410,636-byte source payload is not retained in the evidence packet; it is reproducible from the pinned Git objects. Its SHA-256 is `3af3ba51541ec487b207d0fb6366c67c8b6bc092e5c8cae767b979268af7d49c`. The isolation launcher uses a disposable source snapshot, separate namespaces and read-only installed dependencies. Node reported v22.22.1. The source manifest identifies tracked source content; it is not an independent byte manifest of installed `node_modules`.

Development receipts are preserved honestly: `candidate-run-1` failed before any case because the fixture initially used a named import for TradingLoop's default export. That fixture-only mistake was corrected. `candidate-run-2` succeeded but its 12-candle short-history case already had SuperTrend available; the final case was changed to ten candles and both final source variants were rerun. Neither development observation is a product defect or the authoritative final comparison.

Not covered: enabling MarketRegime in normal arbitration, downstream entry sizing/order/fill behavior for its votes, profitability or parameter calibration, full historical replay, all possible malformed/external inputs, deployment, PM2 state, paper runtime, broker interaction, dashboard rendering, or customer-visible proof. No paid model was called, no production/shared document was edited, no Git/index mutation was performed, and no runtime switch or numerical setting was changed. The parent retains delivery ownership.

## Parent delivery disposition — December 23 UTC

The independent [review](../market-regime-review/README.md) is clean for the pinned label-consumption change under Trey's Mercury exception. It independently executed the actual TradingLoop projection and native producers on exact base/candidate source, with disabled normal routing preserved. The author's enabled-sandbox checks separately exercise confirmation, selection and exit-contract creation. No strategy was enabled in production and no numeric value changed. Runtime source activation remains outstanding; the live disabled strategy cannot supply a natural enabled-entry receipt.

Complete commands, logs, comparisons and source manifests are compressed in `execution-evidence.zip` with checked member hashes. Extract it in this packet to open linked raw evidence. In the independent packet, `fixtures/prepare-sources.py` accepts the delivered MarketRegime commit as an optional argument on fresh clones; all other source is restored from the original base. Generated source-copy payloads are excluded from delivery. This packaging does not add new execution or browser evidence.
