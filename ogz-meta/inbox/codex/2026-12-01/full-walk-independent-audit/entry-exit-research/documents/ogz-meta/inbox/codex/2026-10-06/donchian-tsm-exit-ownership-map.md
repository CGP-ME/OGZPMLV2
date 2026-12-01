# Donchian / TSM exit-ownership map

Read-only map against committed `3e5411a50e086551ccb2577cd889c6e479398a80`.

## Actual entry-to-contract route

Both modules are configured from `strategies.<name>` by the root and per-symbol constructors in `core/StrategyOrchestrator.js:876-878,2171-2182` (Donchian) and `2235-2249` (TSM). They emit `exitContractHint` at `modules/DonchianBreakout.js:128-150` and `modules/TimeSeriesMomentum.js:147-176`. The winner path normalizes that hint and passes it into `ExitContractManager.createExitContract` at `core/StrategyOrchestrator.js:2925-2984`. `ExitContractManager` first seeds from `exitContracts.<strategy>` (`core/ExitContractManager.js:274-325,965-1039`), then the hint overrides the supplied fields for the newly constructed trade contract. Thus the duplicated strategy exit values are the live values for a module-produced new trade; the matching `exitContracts` values are the no-hint seed and remain the contract fallback for legacy/malformed/no-signal call paths (`checkExitConditions` also calls `getDefaultContract` only when a trade has no frozen contract, lines 359-365).

## Current values and effective consumers

| Strategy | Strategy values | Matching `exitContracts` values | Actual consumer / result |
| --- | --- | --- | --- |
| Donchian | `atrStopMult: 2.5`, `stopType: structural`, `trailType: channel`, `trailChannelBars: 10`, `tpMode: off`, `maxHoldMode: off`, `partialExit: {false,1,0.5,terrain}`, invalidation `donchian_channel_reentry` | Same metadata; seed `stopLossPercent: -2.5`, `takeProfitPercent: null`, no percent trail/hold; `useStructuralExits: true` | Module calculates actual entry stop as `-(2.5 * ATR(20) / price * 100)` at `DonchianBreakout.js:98-101`, then emits it with channel upper/lower. ECM uses upper/lower for re-entry invalidation (`ExitContractManager.js:449-464`) and `trailChannelBars` for the channel trail (`581-623`). The fixed `-2.5` seed is not the emitted ATR-derived stop. |
| TSM | `atrStopMult: 2`, `stopType: atr`, `trailType: atr`, `trailAtrMult: 1`, `tpMode: off`, `maxHoldMode: off`, `partialExit: {false,1,0.5,atr}`, invalidation `tsm_return_flip` | Same metadata; seed `stopLossPercent: -2`, `takeProfitPercent: null`, no percent trail/hold, `minConfidence: .6` | Module calculates actual entry stop as `-(2 * ATR(14) / price * 100)` at `TimeSeriesMomentum.js:147-175`. ECM's managed trail reads `trailAtrMult` from the frozen trade contract (`ExitContractManager.js:742-772`); return-flip invalidation reads emitted `tsmLookback` (`467-485`). `tsmEntryTrailingReturn` is copied into the contract but has no current exit consumer beyond contract transport/policy metadata. |

## Fields that must remain with entry calculation

- Donchian `entryPeriod` is the entry-channel lookback (`DonchianBreakout.js:93`) and determines emitted channel-price snapshots. Existing trades use those `donchianChannelUpper/Lower` snapshots, not a later period value. `atrPeriod` supplies both warmup and the ATR used to calculate a new-trade stop (`71,98-101`). `allowShorts` is entry-only.
- TSM `lookback` is both entry return measurement (`TimeSeriesMomentum.js:115-130`) and is copied as `tsmLookback` for the frozen trade's return-flip exit (`ExitContractManager.js:467-485`). `trendPeriod`, `minReturn`, `allowShorts`, and confidence values are entry-only. `atrPeriod` is shared by warmup/entry evaluation and the ATR-derived new-trade stop (`106,120-127,147-149`).

## Smallest coherent migration

Use existing `exitContracts.DonchianBreakout` and `exitContracts.TimeSeriesMomentum` as sole owners for duplicated exit parameters, without strategy aliases or defaults between blocks.

1. Remove only exit-owned duplicates from each `strategies` block: Donchian `atrStopMult`, stop/trail/TP/hold modes, `trailChannelBars`, `partialExit`, and invalidations; TSM `atrStopMult`, stop/trail/TP/hold modes, `trailAtrMult`, `partialExit`, and invalidations.
2. Leave entry fields above in `strategies`, especially TSM `lookback` and both ATR periods. At each next module evaluation, read the strategy block for entry computation and the matching existing exit-contract block for exit metadata and dynamic ATR stop multiplier. Do not merge/copy them into a synthetic configuration object.
3. Close four existing constructor/evaluate call sites in `StrategyOrchestrator` with two canonical providers; retained per-symbol modules use fresh providers only on their next evaluation. An already-created trade retains frozen channel levels, TSM lookback, ATR-derived stop, and trail multiplier.
4. Keep `exitContracts.<strategy>.stopLossPercent` as the seed for no-hint/default-contract paths. It must not be presented as the actual stop for a normal Donchian/TSM signal because the hint replaces it at new-trade construction.

Proof for that separate migration should show new signals carry exit values from `exitContracts`, `createExitContract` receives them and still uses the calculated percentage stop, and a pre-save retained trade contract remains unchanged.
