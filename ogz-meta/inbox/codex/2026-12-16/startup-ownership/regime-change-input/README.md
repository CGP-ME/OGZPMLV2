# Regime-change input ownership — author receipt

Date: 2026-12-16. Author: `startup_ownership_repair`. Status: bounded five-owner source repair frozen; corrected isolated author proof passed; independent review and delivery belong to the parent. This receipt does not claim runtime activation.

The configured `regime_change` exit previously read `trade.entryIndicators.regime` and `indicators.regime`. Neither is the actual producer's field. TradingLoop already records the entry label as `decision.regimeAtEntry`, and OrderExecutor persists it on the active trade. The repair carries the detector's actual measurement and definition through the existing frozen exit contract, then compares that entry evidence with a current measurement from the saved trade's timeframe. The classifier's calculations, thresholds and strategy policy are unchanged.

The corrected helper exited **0**, with **11 baseline cases and 25 repaired cases**. The real RSI2 entry remained identical. When the actual detector later changed from `trending_up` to `ranging`, the baseline coordinator held and both baseline exit callers emitted no exit. The repaired coordinator returned an invalidation exit and both real TradingLoop exit callers handed off a TSLA `SELL` for the saved `5m` timeframe. These are captured exit instructions; the fixture did not execute a broker liquidation.

## Source identity and ownership

The exact delta is [owned-change.patch](owned-change.patch), SHA-256 `5fdfd5c4d28664391ed63b2b083c4d964b93adbd2c488fa96b00266967880198`. It is relative to the recorded working baseline, not a reconstruction from HEAD. The baseline was captured while HEAD was `5e9327ab91b33503e92de0d510ff7d61b4f90402`; the author source pin records subsequent proof-base HEAD `0d71d26dc56a3f76e04306a80cd594bccf73ee9b`. Existing EMA hunks and unrelated inherited changes were preserved.

| Authorized owner | Frozen author source SHA-256 |
| --- | --- |
| `core/RegimeDetector.js` | `f423ec44cf9b3bb748b8d63e1dd01e62eeee32a18f997627110716328fd189d9` |
| `core/TradingLoop.js` | `e56dc223bb65aec44a2e568969ec903d0a68c8d84ffcfb0fac4467fa81667e98` |
| `core/StrategyOrchestrator.js` | `e592ee7f428d4502a89eff1ce01e73456517e0b959472bc00a0e4e2e01b39767` |
| `core/PolicyBuilder.js` | `f95dfff5a035188fffbc21ad60e42add73c91074a8ba3fa63b4100c23b35fdca` |
| `core/ExitContractManager.js` | `f694ebb2ee3e62036a5417cf7c0c828d0c299e4385097f003e1c7034bfa53e0a` |

[source-manifest.json](source-manifest.json) records all 16 pinned source files, all 63 loaded repository module hashes in each phase, the exact command, before/after owner hashes, and the differences from the parent's independent review tree. Between the two author phases, the only loaded production-source differences are these five authorized owners.

The parent's independent review identity is tree `9bf6668d386c1fb5ee9c39b11b0311a1961f7911`, base `30705bd99edfbcc1cd35e830021e38a5e8d2adbf`, in [review-source-identity.json](review-source-identity.json). Its StrategyOrchestrator SHA is `76dd46ee334af594bfed291945499a7c8b27e579fc943065afb33be2da95d17b`; its sole difference from the author's pinned StrategyOrchestrator is the separate SMS author's two callback arguments. The other four regime owner files match that review tree exactly.

The author helper also uses inherited working versions of settings, ConfigLoader, StateManager and OrderExecutor, plus the separately authored SMS module. Those six context differences are enumerated with both hashes in the source manifest. In particular, the actual Executor used here is `0607c6a11264f194230b9c88a6e811195deb56295b2a408f6baca74f23cd9b33`; the clean review tree has `25d3a5a60cdda7e5f84388e22e344b574c4cbd416754887487634999f3df03cd`. This author result is not presented as an exact clean-review-tree execution.

## Producer and consumer evidence

| Ownership boundary | Verified current source |
| --- | --- |
| Actual detector definition and observation | [RegimeDetector.js:50](/opt/ogzprime/OGZPMLV2/core/RegimeDetector.js:50): records the configured classifier, actual directional minimum, timeframe, the last supplied row's `etime`, history length and result. Entry capture and current exit history have their existing separate update rules; this change does not establish a completed-candle-only exit policy. Insufficient input remains explicitly unavailable. |
| Actual volatility branch | [RegimeDetector.js:161](/opt/ogzprime/OGZPMLV2/core/RegimeDetector.js:161): retains the existing positive `IndicatorEngine.atrPercent / 100` branch; otherwise retains the existing manual true-range mean calculation. The receipt identifies which branch was actually used and its actual ATR period or lookback. |
| Captured entry indicators and ATR definition | [TradingLoop.js:1031](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1031): snapshots indicators, then captures the engine's actual ATR period after snapshot refresh. [TradingLoop.js:2113](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:2113) passes that captured definition to the same detector and carries its input receipt. |
| Existing entry label | [TradingLoop.js:1719](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1719) stamps `decision.regimeAtEntry`; [OrderExecutor.js:4364](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4364) and [OrderExecutor.js:4640](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4640) persist it for the existing directions. No Executor change belongs to this repair. |
| Frozen strategy contract | [StrategyOrchestrator.js:2853](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2853) carries the measurement only when the winning contract already requests `regime_change`; [PolicyBuilder.js:239](/opt/ogzprime/OGZPMLV2/core/PolicyBuilder.js:239) preserves it in the existing hashed/frozen policy. |
| Current observation from saved trade frame | [TradingLoop.js:1111](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1111) resolves the active trade's timeframe; [TradingLoop.js:1130](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1130) measures that frame's history and indicators. Both exit contexts pass the measurement at [TradingLoop.js:1208](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1208) and [TradingLoop.js:1593](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1593). |
| Comparison and unavailable evidence | [ExitContractManager.js:550](/opt/ogzprime/OGZPMLV2/core/ExitContractManager.js:550): compares only available, supported, same-frame, same-definition measurements whose frozen entry label agrees with `trade.regimeAtEntry`. Missing legacy provenance, insufficient data and definition changes emit the existing `EXIT_POLICY_ALARM` and leave this condition unevaluated. Other exits continue. |

The producer adds evidence to its existing result; it does not select a different volatility formula. No new control value, global EMA/ATR configuration, strategy timeout, threshold, throw, wrapper or module was introduced. The root-cause correction connects the actual producer to its existing consumers instead of supplying guessed `.regime` defaults.

## Behavior proof

The fixture uses the mandatory isolation launcher, synthetic candles and the existing canonical paper configuration helper. It selects RSI2MeanReversion through a fixture-only solo filter. It runs actual IndicatorEngine, RegimeDetector, StrategyOrchestrator, TradingLoop entry evaluation, PolicyBuilder, OrderExecutor completion, StateManager save/load, TradeJournalBridge, the ExitContractManager coordinator, and both TradingLoop exit callers. The global market-data fixture deliberately belongs to `OTHER` at price `9999`; the actual trade context is TSLA `5m`.

The entry consists of 240 synthetic five-minute candles. The actual RSI2 module emits a BUY with RSI `1.0349288486417123`, trend SMA `155.701`, and confidence `85.86028460543315`. These outputs match exactly before and after. The probe supplies an explicit two-share synthetic fill to `_completeTradeExecution`, then verifies the saved frozen policy survives StateManager save/load with the same policy hash. It bypasses sizing and broker dispatch at that stated boundary.

| Case group | Actual corrected result |
| --- | --- |
| Seven classifier controls | Trending up/down, ranging, volatile, both manual-TR controls and insufficient history retain exactly the baseline labels, confidence and numerical details. |
| Same-regime control | Available matching entry/current measurements hold without an invalidation exit. |
| Entry ownership and persistence | Real RSI2 decision → winning contract → frozen policy → synthetic execution completion → saved/restored trade. Entry label, timeframe, configuration and actual ATR period survive; entry journal recorded, zero visibility failures. |
| Changed regime | Twenty flat candles produce the actual `trending_up` → `ranging` transition. Full coordinator returns invalidation; exit-only and candle-driven callers each hand off one TSLA SELL in `5m`. Baseline holds in all three places. |
| Eleven unavailable cases | Missing entry provenance; missing current measurement; wrong current timeframe; entry-label disagreement; unsupported definition version; insufficient current/entry history; changed classifier setting; changed actual engine ATR period; engine/manual branch change; missing engine ATR definition. Each returns explicit unevaluated evidence, emits one existing alarm in the focused check and leaves the saved record unchanged. |
| Matching manual-TR definitions | The existing manual branch can compare its actual entry/current labels when definitions match. It is not silently substituted for an engine-ATR entry. |
| Legacy protection | A legacy record with no frozen regime provenance still exits through the existing stop-loss path at the fixture's loss price. |

The hot-ATR fixture also captures an entry input before changing the engine period, triggers the actual engine refresh/rebuild, and confirms the queued old input retains its original period definition. Fixture-only changed settings are never written to production configuration.

The first helper also exited 0 but full log reading exposed a fixture boundary omission: direct `_completeTradeExecution` bypassed `executeTrade`'s normal `decisionId` producer at [OrderExecutor.js:3252](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3252). TradeJournalBridge correctly refused its incomplete entry reporting record. [first-attempt/receipt.json](first-attempt/receipt.json), the original fixture, complete log and phase results retain that observation. The corrected fixture adds an explicit synthetic decision identity at the stated simulated-fill boundary, then verifies it survives save/load, that the real journal contains the entry, and that no visibility error was produced. Production code was not changed to fix this fixture omission.

Both corrected phase outputs and all 176 non-JSON runtime log lines were read. Comparing the entire first and corrected structured results found only the fixture hash, added reporting receipts and generated exit trace suffix changed. The intentional unavailable cases produce 11 `EXIT_POLICY_ALARM` observations. There are no corrected-run entry visibility warnings.

Exact corrected command:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/regime-change-input/fixtures/regime-change-input.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/regime-change-input/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2026-12-16/startup-ownership/regime-change-input/fixtures/regime-change-input.cjs \
  > ogz-meta/inbox/codex/2026-12-16/startup-ownership/regime-change-input/probe.log 2>&1
```

Corrected fixture SHA-256: `2ccb974aef0fba26752d901d5efd399e2d2fdb627182b237525df2887d6c8372`. Source-pin SHA-256: `d53f7820cd4c8644368f3c3408ffd7c6888354f875a0eda72027843be086f741`. Both phases run sequentially inside one isolated helper; the parent-owned serial helper slot was released after exit. `git diff --check` also passed for the five owned files.

## Limits and handoff

This is source and isolated synthetic evidence. It proves the bounded input contract and captured exit instruction, not live fills, profitability, calibration, whole-runner behavior, a full backtest, paper-runtime acceptance or customer-visible dashboard delivery. The synthetic fill bypasses normal sizing/dispatch; off-path dashboard/autopsy endpoints are disabled in the fixture. The corrected journal checks cover this fixture's actual entry only.

Older saved positions do not acquire fabricated regime definitions. Their `regime_change` condition remains explicitly unevaluated while their other existing exits continue. A later configuration/ATR definition change likewise does not masquerade as a market change. Runtime deployment, state migration and clearing existing recovery holds were neither requested nor performed.

Only the five authorized production owners and this scoped inbox were edited by this lane. No settings, Executor, StateManager, runner, shared documentation/catalog/register, index, git delivery, PM2, broker or operator-state mutation belongs to this repair. No paid review was dispatched. Independent clean-source review remains the parent's next gate; its result must be recorded separately from this author proof.

## Delivery packaging

Root retained the full author logs, before/after results, source pins and first reporting-warning attempt as lossless gzip archives. [compression-manifest.json](compression-manifest.json) records both byte identities. Historical manifest hashes refer to original decompressed content; expanded copies remain local. For the recorded helper command, decompress `fixtures/source-pin.json.gz` to its original JSON filename before supplying `--fixture`. No alternate host execution source was installed.
