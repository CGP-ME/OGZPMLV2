# SmartMoneySweep Eastern session clock

December 8, 2026 Pacific. Source base `86bdd276`; reviewed production candidate
tree `47dc678765f0b9c4dd8db3a4eb8c1ff4d9bae374`. The working checkout also contains
ten inherited changes, preserved outside this delivery.

## Failure and correction

SmartMoneySweep previously treated every date in March through November as
daylight-saving time. On March 6, 2026, its 09:30–16:00 Eastern setting therefore
selected 13:30–19:59 UTC one-minute bars instead of 14:30–20:59 UTC. Both selections
contained 390 rows: a correct-looking count did not establish the correct hours.
The same local conversion governed history retention/selection, entry windows
and initial-volume-breakout (IVB) collection.

The two session predicates now read `MarketCalendar.getNYTimeParts`, the existing
timezone owner used by SessionRouter, CandleProcessor and EvalRuleEngine.
MarketCalendar reuses its formatter for repeated candle reads. SMS derives the
date and Eastern minute once per retained candle object and recomputes them if
its timestamp changes. This uses weak keys: discarded candles are not retained
by the derived-value cache. Session membership is not cached; current configured
boundaries are applied on every call. The formatter's
timezone comes from `config/internals.json`; SMS's configurable window boundaries
still come from `config/settings.json`. No new clock, config file, window, trading
threshold, wrapper, fallback, explicit throw or catch was introduced.

This corrects conversion of an instant into the configured Eastern clock. It does
not turn the SMS window into an exchange holiday/weekend calendar, redefine crypto
trading hours, repair IVB reconstruction after late startup, or alter daily
automatic profile counts. The separate recent-history shortage is recorded in
[the BTC investigation](../smart-money-crypto-history/README.md).

NIST documents the actual US transition rules and the 2026 transition dates:
[Daylight Saving Time Rules](https://www.nist.gov/pml/time-and-frequency-division/popular-links/daylight-saving-time-dst).
The fixture uses explicit offsets before and after those transitions, including
2024 and 2025 controls. It does not use the repaired predicate to generate its
expected session membership.

## Actual execution evidence

The [original diagnostic](fixtures/clock.cjs) and its [revised-clock version](fixtures/clock-revised.cjs) ran the real SMS update,
history requirement, selection and IVB methods, plus the shared calendar.
Synthetic candles and credentials were confined to the mandatory disposable
helper sandbox; there were no provider requests or orders.

| Observed behavior | Before | Revised working repair | Revised staged repair |
| --- | ---: | ---: | ---: |
| Incorrect clock cases out of 112 | 36 | 0 | 0 |
| Incorrect profile selections out of 28 | 12 | 0 | 0 |
| Incorrect IVB session starts out of 14 | 6 | 0 | 0 |
| Formatter constructions for 1,000 shared-clock reads | 1,000 | 1 | 1 |

The 1,000 returned shared-clock values hash identically before and after. Hot SMS
window changes, explicit all-hours history and null-date controls retain their
behavior. All 854 eligible source hashes match before and after each execution.
The exact staged run replaces the ten inherited bodies with their candidate-tree
bytes only inside the disposable sandbox; its observed results match the working
repair. No host working file is replaced by that verification.

The delivered candidate's full result objects are [before](BEFORE.json),
[revised working source](REVISED.json), and [revised staged source](REVISED-CANDIDATE.json).
The first candidate's [working](AFTER.json) and [staged](CANDIDATE.json) results
remain preserved and are not substituted for the revised candidate.
Private full logs, source inventories and
the candidate payload are retained locally. Commands and identities are listed
in [VERIFICATION.json](VERIFICATION.json). This is bounded mechanism evidence,
not a full trade, profit, broker or natural March/November execution claim.

History selection uses synthetic 1m/5m rows with `vpDays: 1` and explicit lookbacks.
Every `update` signal is null: entry-window predicates are proved, not a candidate,
order or fill. IVB cases establish fresh starts, not late-start reconstruction.
The executions use the `America/New_York` host timezone. The revised fixture also
checks timestamp correction and hot window changes on an already cached candle.

## Hydration verification caught and removed a regression

Before delivery, an additional [actual CandleStore probe](fixtures/hydration.cjs)
loaded 1,950 synthetic one-minute regular-session candles with the configured
five-day SMS request and 250-candle working window. The first clock candidate
passed the boundary checks but spent 27.032 seconds repeatedly converting the
same candle timestamps. It was never committed or activated.

| Build | Observed hydration duration | Retained / working rows |
| --- | ---: | ---: |
| Original | 0.667 s | 1,950 / 250 |
| First candidate, not delivered | 27.032 s | 1,950 / 250 |
| Revised working source | 0.490 s | 1,950 / 250 |
| Revised exact staged source | 0.399 s | 1,950 / 250 |

All four selected-timestamp hashes match. Full results:
[original](HYDRATION-BEFORE.json), [first candidate](HYDRATION-AFTER.json),
[revised working](HYDRATION-REVISED.json), [revised staged](HYDRATION-CANDIDATE.json).
These are individual elapsed observations, not a latency guarantee. Retention
still scans history. Reuse is per candle object per SMS instance: TradingLoop's
frozen clones and separately scoped instances perform their own conversions.
Timing covers insertion only, excluding final retrieval, network acquisition,
runner/indicator work, disk persistence and natural runtime responsiveness. The
probe supplies 1,950 already-qualified rows; it does not fetch the 8,640-row request.
No new persisted cache, configuration value or candle construction was added.

## Review and activation

Independent Astra source review is complete for the revised pinned tree under
Trey's Mercury exception: no introduced reachable blocker was established.
The review distinguishes the first candidate from the revised candidate and
does not claim runtime acceptance. Artifact reconciliation is recorded in
[the review receipt](REVIEW.md). Mercury was not called.

Production commit `6edd04c5` was subsequently activated under Trey's restart
approval. [The separate live receipt](activation/README.md) records source/config
preservation, natural decision/dashboard joins and the still-degraded feed state.
The [separate pre-activation observation](PREACTIVATION-RUNTIME.json) retained a fixed
18:47:38–18:49:02 UTC window: paper positions were empty, five stock symbols had
native-feed halts, and a stream-silence reconnect occurred. These conditions
predate this unloaded clock repair. The warning count does not prove the cause
of the halts; see [the separate source trace](FEED-FOLLOWUP.md). They are not
presented as repaired or cleared by this change. Stop 3 remains open.
