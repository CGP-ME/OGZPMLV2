# Stock native-feed recovery and historical calculation cost

December 9 update: Trey authorized the broader root-level historical handoff
repair after challenging this proposal's scope. The prefix-cache proposal below
remains unapplied and is superseded by the
[batch-handoff repair and evidence](../../2026-12-09/history-batch-handoff/README.md).
The original observations and proposal are retained as history. Initial hydration
took 171.784 seconds; the 10:55/10:56/10:57 Pacific values are clock times.

Status: investigation and isolated proposal verification. The production proposal
is **unapplied** and scoped approval is pending. No process was restarted for this
investigation. Stop 3 remains open.

Source: `813168880c3f2c82014ebad0af992e4fe545049f` on
`codex/archive-legacy-env`, plus the separately identified inherited working edits.
The running bot was still PID 1909156 at the December 8, 20:51:06 UTC observation.
That process loaded the earlier session-clock repair. It did not load this proposal.

## Natural recovery observed

The three feed halts remaining in the prior clock-activation receipt cleared
automatically. No manual reset, state edit, threshold change or new repair caused
that clearance during this investigation.

| Symbol | Hydration completion UTC | Pacific | Recovery reason |
| --- | --- | --- | --- |
| TSLA | 18:58:58.454 | 10:58:58.454 | history_and_symbol_reconciled |
| MARA | 18:59:15.211 | 10:59:15.211 | history_and_symbol_reconciled |
| RIOT | 18:59:29.435 | 10:59:29.435 | history_and_symbol_reconciled |

Times come from `REST_HYDRATION_COMPLETE` trace IDs created at emission in
`run-empire-v2.js:1938`, immediately following the recovery event. These are bot
completion times, not exchange timestamps. [Recovery observation](recovery-observation.json)
records the retained raw line locations. At 20:51:06 UTC, saved paper state had
zero symbol halts, two open long positions (RIOT and MARA), and 1,892 closed rows,
two more than the prior capture. This is saved-state evidence, not a reconciliation
of every fill or the account balance.

The contiguous follow-on [log windows](post-activation-windows.json) contain three
`NATIVE_FEED_RECOVERED` events, twelve REST-backed `verified_quiet` observations,
and zero further `Data stream went silent` warnings. The stdout and stderr byte
boundaries begin exactly where the earlier activation captures ended. These
bounded observations do not establish uninterrupted feed health thereafter.
The initial stderr tail includes older warnings and is not used as a fresh window.

## Reachable cause of expensive startup work

The aligned independent Astra reader traced the source before receiving this
investigation's fixtures, results or proposed fix. Its bounded conclusion is
recorded in [REVIEW.md](REVIEW.md).

- Runner starts SessionRouter before history hydration (`run-empire-v2.js:1979`,
  `:2077`). Stock activation already attaches the native OHLC callback
  (`core/SessionRouter.js:1926`). Alpaca can emit two recent larger-frame bars from
  one native-triggered fetch (`brokers/AlpacaAdapter.js:1287`).
- Hydration publishes history individually into that populated engine
  (`run-empire-v2.js:1848`). Extended rows use `retainOnly`; the final 250 working
  rows reach IndicatorEngine through `core/CandleProcessor.js:492` and `:573`.
- The existing shortcut handles a missing candle immediately before the latest
  candle. With two newer candles already present, older inserts fail that shortcut
  and repeatedly replay the growing history (`core/indicators/IndicatorEngine.js:239`).
- Calculations and checkpoint copies are synchronous. Socket callbacks and
  timer-driven exit management cannot run during that work. Source inspection
  proves this exclusion; it does not prove a particular missed exit or loss.

The retained startup [timing observations](startup-timing.json) contain individual
5m publication segments of 21.508 seconds (NVDA), 20.431 seconds (COIN), and
22.718 seconds (RIOT), without interleaved `CANDLE_INGRESS` events inside those
segments. Their times are derived from each candle's newly created boot trace ID.
They establish synchronous publication intervals, not socket packet arrival times
or the sole cause of earlier disconnections.

## Isolated before/proposal comparison

Actual IndicatorEngine code ran through `scripts/test-isolated.py`, with synthetic
candles and fixture-only credentials. The host bot, state, brokers and network were
excluded. Both versions produced the same final snapshot and chart render packet
as chronological insertion.

| Newer native bars supplied first | Existing candle applications | Proposed candle applications | Existing callback delay | Proposed callback delay |
| --- | --- | --- | --- | --- |
| 0 | 250 | 250 | 253.6 ms | 204.6 ms |
| 1 | 499 | 499 | 497.6 ms | 464.2 ms |
| 2 | 31,373 | 745 | 15,012.2 ms | 852.4 ms |

These are individual measured runs, not a latency guarantee. The callback was
queued before the synchronous insertion. There was no timeout or early stop.
[Existing results](indicator-before.json), [proposed results](indicator-proposed.json),
and [comparison fixture](fixtures/indicator-history.cjs) preserve the measurements.
The legacy measurement key `fullReplays` counts invocations of
`_replayRetainedCandles`; with the proposal those invocations can reuse a prefix,
so that key does not mean 248 complete-history recalculations in the proposed run.

A separate [exact old/new comparison](parity-proposed.json) checked all original
own fields, including accumulator state, render series and retained checkpoints,
after each of 461 events. It covered two/four newer bars, historical revisions,
mixed insertion order, the existing one-bar shortcut, chunk rollover and exact
capacity. A further 54-input batch-reset case compared final complete state and
verified the proposed auxiliary checkpoint cleared; intermediate parity was not
claimed for that reset case. These checks establish equivalence for the exercised
inputs, not every possible stream or correctness of every pre-existing indicator.

The independent source review identified configuration rebuilds as another
verification boundary. A [separate 47-event comparison](settings-parity.json)
used actual ConfigLoader reloads after changing EMA, RSI and Bollinger settings
inside the disposable snapshot. Every original engine field matched after each
event; changed and unchanged settings reloads, subsequent history insertion,
latest revision and forward update all completed. The prefix was null after the
first post-reload forward update. Both the reset and forward paths clear it in
source, so that observation alone does not isolate the moment of clearing, despite
the result field named `prefixClearedBySettingsRebuild`. Reset invalidation is
supported separately by inspected source and the direct batch-reset comparison.
[Run receipt](settings-parity-run.json) records exit 0.

## Exact proposed production scope

The [candidate diff](candidate.patch) changes only
`core/indicators/IndicatorEngine.js`. It retains the calculated state for an
unchanged historical prefix and recalculates the affected suffix. A prefix is
reused only while history remains in the first retained chunk and its candle
objects still match. Forward candles, latest-candle revisions, reset and the
existing multi-chunk replay path clear the auxiliary state. Existing accumulator
ownership and the established full-replay path remain in place.

- Current engine SHA256:
  `8bb8bd856fb96ea87bf3f0b350d2803c4d9db815d13870c1823b9c47418ed340`.
- Proposed engine SHA256:
  `6ff2d08ce9d3a693a132a8cdb802f0429bdafef688abd8dbd2ce193d39d8eb29`.
- No wrapper, dependency, configuration setting, watchdog threshold, throw,
  catch, entry/exit rule or halt-clearance rule is proposed.

The source payload was supplied only to disposable verification processes. The
candidate is not installed in the shared source tree. Approval is required before
production editing under `ogz-meta/AGENTS.md:29`; a clean independent source review,
delivery and paper-runtime verification remain separate steps.

## Remaining work and limits

- Independent candidate source review found no introduced blocking defect; the
  subsequent artifact reconciliation found no blocking documentation mismatch.
  Production approval remains pending. No production delivery or activation is claimed.
- Extended-history retention still performs repeated CandleStore selection work;
  the retained 1m startup segments take roughly 10–14 seconds. This proposal does
  not change that separate producer. End-to-end startup responsiveness remains open.
- Mature, multi-chunk history uses the established full replay. The proposal does
  not claim to accelerate every recovery or to eliminate every event-loop delay.
- The reader also identified an unverified boundary: an absent candle at or before
  the retained accumulator prefix can fall through to forward append. Reachability
  from current valid recent-history responses was not established here. Keep this
  lead separate from the reproduced multiple-newer-candle workload.
- Existing two watchdog owners, thresholds and symbol recovery conditions are
  unchanged. There is no proof here that all recorded reconnects shared one cause.
- Raw logs, state, full source payloads and inherited snapshots remain in private
  local evidence. Public receipts omit account identity and credentials. See
  [artifact custody](artifact-custody.json) for hashes and source boundaries.
