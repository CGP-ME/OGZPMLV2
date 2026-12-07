# SmartMoneySweep native-history investigation

Status: reproduced and independently checked; production repair not implemented.
Base commit: `7aba424c2e3a535d279e8ca743f008702ba46064`, branch
`codex/archive-legacy-env`. Ten inherited modified file bodies remain outside
this investigation. The baseline manifest identifies the exact 854-file
working source, rather than claiming that HEAD alone identifies this run.

## What the actual methods did

`fixtures/history.cjs` runs the actual CandleStore and SmartMoneySweep methods
through `scripts/test-isolated.py`. It uses synthetic candles and credentials
inside the disposable sandbox. It does not start the bot or execute orders.
All 854 source hashes match before and after execution. `BASELINE.json` retains
the outputs; `RESULTS.json` identifies the fixture and private raw log.

| Case | Supplied / retained candles | Required profile candles | Observed behavior |
| --- | ---: | ---: | --- |
| Current store, 1m | 350 / 250 | 1,950 | Returns before profile calculation |
| Current store, 5m | 350 / 250 | 390 | Returns before profile calculation |
| Current store, 15m | 350 / 250 | 130 | 64 candles match the cash clock; substitutes the unfiltered 130-candle tail |
| Adequate supplied 1m / 5m / 15m histories | 1,950 / 390 / 130 | 1,950 / 390 / 130 | Actual profile calculation receives all supplied qualifying candles |
| Explicit all-hours 15m control | 250 | 130 | Uses the unfiltered 130-candle tail as explicitly configured |

The substituted 15m input contains 26 matching-clock candles and 104 outside
that clock. Its calculated profile equals the explicit all-hours control even
though the tested setting is `vpRthOnly: true`. Synthetic matching-clock prices
are near 100 and outside-clock prices near 200: the resulting point of control
is 200.96, versus 100.04 for the 64-row matching-only contrast. This demonstrates
input contamination; the incomplete 64-row contrast is **not** a proposed valid
replacement for the required 130 rows.

The sufficient-input controls deliberately supply their own five-session
history. Their last session is December 7 and their cutoff is later than the
continuous baseline's December 7 08:15 UTC cutoff. They prove that those supplied
rows reach calculation, not that hydration could obtain them at the baseline
cutoff. No natural signal, entry, fill, profitability or end-to-end replay
acceptance follows from these controls.

Two directly relevant boundaries were also exercised:

- The module infers interval from spacing, despite declared native metadata.
  A 1m pair separated by two native intervals becomes 5m. A weekend-separated
  stock 1m pair becomes 15m. A correctly spaced 1d pair also becomes 15m. The
  receipt includes all seven native frames and the doubled-spacing cases.
- The actual cache round trip begins with 250 synthetic 15m candles, saves 200
  under the current setting and restores 15 under the current four-hour
  per-candle age filter. REST subsequently supplies its own bounded history in
  the live path; the cache test does not claim the running bot retains only 15.

## Producer and consumer ownership

| Owner | Current source evidence | Consequence |
| --- | --- | --- |
| Strategy settings | `config/settings.json:3376-3377,3409-3410`; `foundation/ConfigLoader.js:3417-3433` | Five-day profile setting, explicit bar override zero |
| Native ingress | `core/CandleProcessor.js:435-456,530-544` | Declared symbol/frame enter the correct native store key |
| Retention | `core/CandleStore.js:40-68`; `config/internals.json:1056-1059` | One scalar 250-bar cap per key |
| Frame view | `core/SymbolTradingContext.js:114-116` | Reads that store, with no larger SMS source |
| Decision capture | `core/TradingLoop.js:1020-1044,1365-1383` | Freezes history and carries explicit native timeframe |
| SMS registration | `core/StrategyOrchestrator.js:1822-1842` | Passes the frozen history to SMS; local minimum is not a history request |
| SMS lookback | `modules/SmartMoneySweep.js:154-171,959-976` | Re-infers interval and computes the required bar count |
| SMS selection | `modules/SmartMoneySweep.js:339-355`; `config/internals.json:2720` | Below half the requested qualified bars, substitutes all-hours bars; at/above half, accepts a short qualified profile |
| Hydration | `run-empire-v2.js:1853-1874,1962-1976` | Requests 250; transport completeness does not establish strategy readiness |
| Replay | `core/BacktestRunner.js:453-524` | Uses the same ingress, retained history and frozen decision input |
| Cache | `core/CandleStore.js:269-303,323-355`; `run-empire-v2.js:1599,1624` | Saved/loaded history has independent smaller limits |

No strategy-to-history requirement contract was found on this path. More replay
prehistory alone cannot overcome the store cap. The MTF service has separate
retention, but SMS does not consume that history; rerouting to it would introduce
another history owner rather than repair the existing path.

The Pine source also expresses `vpDays` through a bar-count conversion
(`pinescript/SmartMoneySweep-v4.pine:9-17`). Neither that conversion nor the
current JavaScript proves five complete session dates on every native frame.
The current cash-clock predicate uses candle starts, not whole-bar containment,
and approximates daylight saving by month (`SmartMoneySweep.js:1014-1048`).
Those meanings must be explicit rather than silently redesigned as part of
increasing retention.

## Provider boundary

Kraken's current official OHLC contract supplies up to 720 committed recent bars
plus the current forming bar. An older `since` cannot retrieve older history.
Verified December 7, 2026 against the [official endpoint documentation](https://docs.kraken.com/api-reference/market-data/get-ohlc-data).
The local implementation makes one OHLC request
(`kraken_adapter_simple.js:333-385`). Raising a requested count is therefore not
proof of adequate crypto history. Native bars already collected must be retained
truthfully, or a separately approved native archive source is needed for an
immediate cold start. Alternate-venue prices, aggregation and invented bars are
not authorized substitutes.

## Proposed repair boundary

This is a shared-history correction, beyond the previous four-field trace repair.
No production changes below have been applied. The intended sequence is:

1. **Use native timeframe identity.** In `modules/SmartMoneySweep.js` and its
   registration in `core/StrategyOrchestrator.js`, use the explicit native
   timeframe already supplied by the producer. Remove spacing-based guessing
   and the 15m substitution. Prove contiguous, missing-interval and stock-session
   boundaries without changing entry-trigger frames.
2. **Make the configured requirement reach its owner.** SmartMoneySweep declares
   its required profile input from its current settings. Its existing registry
   carries that requirement to `core/CandleStore.js` and the hydration/persistence
   wiring in `run-empire-v2.js`. Keep one owner of native OHLC. Keep other
   strategies' existing working inputs unchanged; increasing their global
   window without checking their calculations is not an acceptable shortcut.
   Extend the existing frame view / frozen capture in
   `core/SymbolTradingContext.js` and `core/TradingLoop.js` only as needed to carry
   the requested SMS history at the actual decision cutoff. Replay must use
   that same contract through its existing production entry path.
3. **Honor the requested input and expose readiness.** In SmartMoneySweep and
   its registry result, remove the off-session substitution and implicit
   half-window acceptance. Record required, available and selected native
   candles, source, timeframe and cutoff. A history shortage is visible for the
   affected strategy/frame and clears when sufficient valid input exists. It
   must not create a global bot halt, silently lower the lookback, or alter a
   different strategy's candidate. Existing position management continues.
4. **Preserve valid history across restart.** Update the existing store's
   persistence with its request/retention owner so it does not discard the
   newly required history on save or reload. Admission must retain native venue,
   symbol/frame and timestamp provenance; historical age is distinct from the
   freshness of a current trading price. This does not authorize importing an
   unverified old cache or claiming unavailable broker coverage.

The requirement contract needs explicit approval before shared production edits.
Do not duplicate SMS formulas in the runner, add a wrapper, create another
configuration file, select new profitability thresholds or add a fallback.
The implementation must keep the existing `vpDays` / explicit-bar setting
meaning visible; changing to a different calendar/session definition requires
its own decision. The internal half-window substitution is specifically part
of the proposed removal, not an unmentioned policy adjustment.

The index-based sweep identity at `SmartMoneySweep.js:157,240-244,281-282`
also needs a focused replay before capacity changes are accepted: increasing
capacity can postpone the same rolling-window boundary without solving it.
Session-clock correctness and SMS initial-volume-breakout (IVB) range/session-state reconstruction are separate
identified concerns; they are not claimed repaired by this history proposal.

## Acceptance evidence

- Before/after actual strategy calls for full, short and explicitly all-hours
  histories; no outside-session rows under the session-only setting.
- Correct native frame and cutoff through ingress, store, frozen decision,
  strategy, result and receipt; no future/forming bars admitted to decisions.
- Other strategies' frozen inputs and candidate calculations compare unchanged.
- A short history reports the shortfall, then becomes ready with valid native
  history; no global entry freeze and no duplicate execution.
- Save/reload and configuration changes retain/recompute the correct request,
  with a visible provider shortfall rather than fictitious completeness.
- Live/paper and production replay use the same corrected mechanism. Isolated
  behavior verification and independent Astra review precede each atomic source
  commit/push; authorized paper activation and natural receipts follow delivery.
- Stop 3 remains open until that evidence exists. This investigation alone is
  not implementation, activation or acceptance.

## Reproduction

Only in a matching source snapshot, through mandatory isolation:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/fixtures/base-identity.json \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/fixtures/history.cjs \
  -- node ogz-meta/inbox/codex/2026-12-07/smart-money-history/fixtures/history.cjs \
  ogz-meta/inbox/codex/2026-12-07/smart-money-history/fixtures/base-identity.json
```

The manifest deliberately fails on a changed source snapshot. Preserve inherited
work; do not modify the host checkout to imitate this historical result.
