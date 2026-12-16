# Read-only ownership map for the next strategy-input repairs

Recorded 2026-12-16 after the isolated candle-pattern trend repair. This is a
source map for parent coordination. No file listed below was changed by this lane,
and no EMA/regime probe or implementation has begun. These are two separate
logical repairs, not additions to the candle-pattern commit.

## S04: EMA reversal inputs

The configured `EMASMACrossover` invalidation is `ema_cross_reversal`
(`config/settings.json:1801`). The consumer requires both entry and current
EMA9/EMA20 and skips the condition if any are missing
(`core/ExitContractManager.js:484-506`).

The generic IndicatorEngine iterates `this.config.emaPeriods`
(`core/indicators/IndicatorEngine.js:559-582`). Current configured periods are
20/50/200 (`config/settings.json:38-42`), while the DTO explicitly publishes
missing EMA9 as null (`IndicatorEngine.js:430`). OrderExecutor saves those
generic indicators on both long and short trades (`:4151`, `:4427`).

The actual strategy independently calculates its moving-average values with
SMA-seeded EMA (`modules/EMASMACrossoverSignal.js:406-443`). Its `ema9_20` pair
is explicit at `:157`; `signal.maValues` is exposed at `:391` and retained in
the orchestrator's `signalData` at `core/StrategyOrchestrator.js:1518-1523`.
Those values are not currently the EMA invalidation consumer's input.

The generic engine seeds early history differently (`IndicatorEngine.js:567-576`),
and its periods are live settings. Adding 9 to global settings alone would leave
definition, seed and hot-reload ownership unresolved. The existing exit condition
specifically means EMA9 versus EMA20; this repair must not silently broaden it to
every pair used in entry scoring.

The bounded strategy-owned contract approach needs coordination of these exact
files before edits:

| File | Existing responsibility and required repair boundary |
| --- | --- |
| `modules/EMASMACrossoverSignal.js` | Actual EMA calculation owner and its declared 9/20 pair; expose/reuse its measured input definition without a second formula. |
| `core/StrategyOrchestrator.js` | Carries strategy signal data and creates the winner's exit contract at `:2776-2845`; parent-owned. |
| `core/PolicyBuilder.js` | Normalizes the frozen contract at `:161-239`; currently no EMA input definition/entry reading is preserved there. |
| `core/ExitContractManager.js` | Consumes the stored entry measurement and current same-definition measurement for the selected reversal condition. |

Both normal candle exits and exit-only checks already supply trade-timeframe
`priceHistory` through `TradingLoop._getTradeExitContext` (`:1093-1127`) and its
callers (`:1184-1204`, `:1569-1588`). That transport should be reused rather than
introducing global indicator settings as exit ownership. Whether any additional
transport edit is necessary must be established from the agreed contract before
expanding file ownership.

Acceptance must include real long and short entry-to-reversal paths, unchanged
alignment, insufficient measured history, preserved period/definition identity,
and a later global indicator-period update that does not remove the trade's
required exit inputs. Existing-trade migration or fabricated entry values are not
authorized by this map.

## S05: regime invalidation inputs

The configured `regime_change` condition appears on RSI2MeanReversion and
MarketRegime (`config/settings.json:2885`, `:2298`). The latter strategy is
currently disabled. The exit consumer compares `trade.entryIndicators.regime`
and `indicators.regime` (`core/ExitContractManager.js:509-515`), but those fields
are absent from the canonical indicator snapshot.

The actual producer is `core/RegimeDetector.js:48-87`. TradingLoop calls it with
the decision history and publishes its separate result at `:2089-2103`, stamps
`decision.regimeAtEntry` at `:1700`, and OrderExecutor already saves the label as
`trade.regimeAtEntry` on both long and short paths (`:4175`, `:4451`). Neither
the consumer nor the fresh trade-timeframe exit snapshot uses that existing entry
field. `_getTradeExitContext` does not currently calculate regime.

The next repair therefore requires coordination of:

| File | Existing responsibility and repair boundary |
| --- | --- |
| `core/TradingLoop.js` | Entry regime producer and trade-timeframe exit-context producer; ownership must be coordinated explicitly. |
| `core/OrderExecutor.js` | Existing persistence of the entry regime label; parent-owned, and any added definition handoff must cover both directions. |
| `core/PolicyBuilder.js` | Frozen policy/configuration identity, if the agreed regime definition is preserved in that contract. |
| `core/ExitContractManager.js` | Actual invalidation consumer; use typed, same-definition entry/current facts. |

`core/RegimeDetector.js` is the reusable calculation owner; no reason to change
its classification algorithm has been established. `core/dto/FrozenExitPolicy.js`
already generically clones, hashes and freezes supplied policy contents; this
read did not establish that it needs editing. None of this authorizes a new
regime threshold or reinterpretation of a saved trade after settings change.

Acceptance must distinguish unchanged versus changed regime on the trade's own
timeframe, known versus unavailable input, and an actual market change versus a
changed detector definition. Existing stop/target/trailing/time exits remain
separate. This map proves source defects, not incident frequency, P&L impact,
completed repairs or runtime acceptance.
