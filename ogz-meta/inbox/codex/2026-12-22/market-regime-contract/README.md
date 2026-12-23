# MarketRegime directional contract — 2026-12-22

The enabled MarketRegime registration discarded the live detector's directional output. This candidate repairs that contract inside `core/StrategyOrchestrator.js`. It preserves the launch-profile switches, numeric settings, existing accepted aliases and confidence calculation. Independent review and delivery remain with the parent agent.

## Source and causal evidence

- Base checkout: branch `codex/archive-legacy-env`, HEAD `c652b6e95458336dffddf9153fc762eeb2b70efa`, HEAD tree `d3ba3a7d164316a4a0fc1f143e74d96b532f1489`.
- Before source SHA256: `4035caf00d29d922bde011198df5cd79dbfb479018e5010658e680fc04003f14`.
- Candidate source SHA256: `0f223ea6648d4da13fd0cb0044ba8bd9c2a7c295d264117b5ae16b2c192645e9`.
- `core/RegimeDetector.js:247-285` emits `trending_up`, `trending_down`, `volatile` or `ranging`. Both strong and moderate directional branches use the same two directional strings. Insufficient history emits `ranging` with confidence zero and unavailable provenance at lines 65-75.
- `core/TradingLoop.js:2106-2121` calls that detector and carries its `regime` field unchanged as `currentRegime`. This is the active producer. The older `core/MarketRegimeDetector.js` is not called on this path; the stale orchestrator JSDoc naming it was corrected.
- `core/indicators/IndicatorEngine.js:869-911` produces SuperTrend `up` or `down`; `getSnapshot()` carries it as `superTrendDirection` at lines 456-457. `core/TradingLoop.js:2016-2018` assigns it unchanged to `indicators.trend`, with null for absent evidence.
- Before this change, the MarketRegime registration recognized neither current regime labels nor current SuperTrend labels. The corrected mapping is `core/StrategyOrchestrator.js:1753-1762`. The existing confidence calculation remains `regimeConfidence * confidenceScale * alignmentMultiplier` at lines 1764-1776.
- Existing consumer paths exercised: configuration toggle and retained registration; strategy evaluation and base-confidence capture; higher-frame entry confirmation; ranking threshold and winner selection; public percentage conversion; sizing attribution; `ExitContractManager.createExitContract`; and copying the detector input into the MarketRegime exit contract's `regimeChange` field. Current source locations include orchestrator lines 2099-2137, 2228-2330, 1350-1403, 2680-2716, 2770-2781 and 2854-2861.

All production bytes outside the MarketRegime registration and corrected source JSDoc were compared with HEAD and are unchanged. All eleven inherited tracked dirty-file hashes remained unchanged at handoff. Full hashes are in `source-manifest.json`.

## Executed verification

The same fixture ran against the original and candidate production source. Both commands completed with exit code 0. The original command's success means the defect reproduced as asserted; it is not a passing correctness verdict for that source.

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-22/market-regime-contract/fixtures/market-regime-contract.cjs -- node ogz-meta/inbox/codex/2026-12-22/market-regime-contract/fixtures/market-regime-contract.cjs before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-22/market-regime-contract/fixtures/market-regime-contract.cjs -- node ogz-meta/inbox/codex/2026-12-22/market-regime-contract/fixtures/market-regime-contract.cjs after
git diff --check -- core/StrategyOrchestrator.js
```

The `before` command was executed before the production edit, at its recorded source hash. It intentionally fails against repaired source because it asserts the original null-candidate defect. The `after` command is the current-candidate verification command.

The fixture uses actual `IndicatorEngine.updateCandles/getSnapshot`, `RegimeDetector.detect`, the registered MarketRegime closure, `MultiTimeframeAdapter` ingestion/capture through the orchestrator, full `StrategyOrchestrator.evaluate`, and the actual exit-contract manager. It does not replace strategy callbacks or detector outputs with fabricated return values. Each input candle is an explicitly synthetic test fixture with a symbol, timeframe, scope and completion timestamp. The TradingLoop field projection is reproduced in the fixture; the full TradingLoop/runner is not executed.

| Case | Original outcome | Candidate outcome |
|---|---|---|
| Upward strong trend, SuperTrend up | No candidate; HOLD | Buy candidate 0.8; selected BUY at 80%; three completed higher-frame confirmations |
| Downward strong trend, SuperTrend down | No candidate; HOLD | Sell candidate 0.8; selected SELL at 80%; three confirmations |
| Moderate up/down trends | No candidate; HOLD | Corresponding candidate 0.64; selected at 64%; three confirmations |
| Ranging or volatile without direction | No candidate; HOLD | No candidate; HOLD |
| Insufficient regime history | Unavailable detector input; HOLD | Same unavailable input; HOLD |
| Regime argument absent | No candidate; HOLD | No candidate; HOLD |
| SuperTrend not yet available | No candidate; HOLD | Partial-alignment multiplier retained; candidate approximately 0.56; zero confirmations, three unavailable checks |
| Higher frames absent | No candidate; HOLD | Candidate 0.8; zero confirmations, three unavailable checks |
| Higher frames oppose base direction | No candidate; HOLD | Candidate 0.8; zero confirmations; checks say not confirmed |
| Real price reversal: upward regime with SuperTrend down; downward regime with SuperTrend up | No candidate; HOLD | Conflict multiplier retained; candidate approximately 0.171012; below unchanged 0.35 threshold; HOLD |
| MarketRegime disabled before and after an enabled evaluation | HOLD | HOLD; no emitted candidate in the orchestrator result |

There are 15 cases in each run. `comparison.json` contains exact numerical results and confirmation receipts. Complete stdout/stderr are retained in `before.log` and `after.log`, including full case JSON. Source hashes for the nine relevant current files are printed by each run and reproduced in the manifest; only StrategyOrchestrator differs between runs.

The fixture directly calls the retained registration to inspect its raw vote even in the disabled cases. That diagnostic return is separate from the actual orchestrator result, which contains no candidate while disabled. The real `ConfigLoader.saveSettings` path changes the sandbox switch false → true → false, and the same retained orchestrator observes the updated configuration fingerprint. All numeric trading-setting leaves were compared with the copied original settings and remained unchanged; only the sandbox settings revision advances.

Two setup failures are preserved as `setup-failure-01-*` and `setup-failure-02-*`. The first exposed expected credential validation inside the credential-free sandbox. The second confirmed current ConfigLoader ignores inherited credential environment by default. The final fixture supplies explicitly nonfunctional credential strings through the supported `loadDotenv: false` test configuration API. No broker client is constructed, no real credential is read, and the launcher excludes network access.

## Limits and existing values

This is source and isolated production-method evidence, not market replay, natural paper runtime, broker execution or customer-visible proof. No full competing-strategy run or full TradingLoop run was performed. The untouched production bytes and the actual disabled-switch cases establish the bounded change; they do not claim a new whole-bot regression result.

The current launch profiles all keep MarketRegime disabled. This candidate does not enable it. No PM2 restart, environment change, runtime state/journal write, paid model call, staging, commit or push was performed by this agent.

Existing values remain: `confidenceScale=0.8`, `aligned=1`, `conflict=0.4`, `partial=0.7`, strategy ranking threshold `0.35`; entry confirmation checks `1h/4h/1d`, minimum confirmations `0`, score bonus `0`, base size multiplier `1`, size bonus `0`. With minimum confirmations zero, missing or opposing higher-frame evidence does not block an otherwise qualified candidate; receipts still distinguish unavailable/not-confirmed/confirmed. The ten-candle unavailable-SuperTrend fixture proves the strategy's existing partial-evidence calculation, not that the full runner's independent warmup gate would admit an entry at ten candles. No calibration or new policy was introduced.

The parent owns CHANGELOG/catalog integration, independent review, atomic delivery and any separately authorized runtime verification. Review status at this handoff: pending.

## Parent delivery disposition — December 23 UTC

The independent [review](../market-regime-review/README.md) is clean for the pinned label-consumption change under Trey's Mercury exception. It independently executed the actual TradingLoop projection and native producers on exact base/candidate source, with disabled normal routing preserved. The author's enabled-sandbox checks separately exercise confirmation, selection and exit-contract creation. No strategy was enabled in production and no numeric value changed. Runtime source activation remains outstanding; the live disabled strategy cannot supply a natural enabled-entry receipt.

Complete commands, logs, comparisons and source manifests are compressed in `execution-evidence.zip` with checked member hashes. Extract it in this packet to open linked raw evidence. In the independent packet, `fixtures/prepare-sources.py` accepts the delivered MarketRegime commit as an optional argument on fresh clones; all other source is restored from the original base. Generated source-copy payloads are excluded from delivery. This packaging does not add new execution or browser evidence.
