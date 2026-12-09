# Historical candle batch handoff

Status: source repair delivered as `51926cf786f4907e470568368e995e6d3241b81e`
and activated in paper mode. Source and isolated evidence reviews are complete.
The [separate natural runtime receipts](activation/README.md) record the running
build, timing, preserved position and dashboard delivery; their evidence review
is recorded separately.

Trey authorized recording the corrected diagnosis and making the root-level
repair after questioning the proposed IndicatorEngine prefix cache. That earlier
proposal remains unapplied. Its isolated results are retained in
`../../2026-12-08/stock-native-recovery/`; they do not establish that the historical
loader itself was repaired.

## Observed problem

The December 8 process started at 18:54:49.864 UTC. Its initial
REST_HYDRATION_COMPLETE was emitted at 18:57:41.648: 171.784 seconds later.
The 35 history-publication segments total 146.592 seconds after each symbol's
responses were available. Later symbol recovery completed by 18:59:29.435.
The earlier 10:55/10:56/10:57 Pacific values were clock times, not ten-minute
download durations. These are retained run observations, not current telemetry.

Before this repair, `run-empire-v2.js` published each historical candle separately. CandleStore scanned
its requested retention on each row. The final working rows reach IndicatorEngine
individually, even when native ingress has already populated newer candles.
Multiple newer candles cause repeated replay of the growing indicator history.
The previous isolated 250-row example required 31,373 candle applications.

## Authorized owner-level repair

- Use the existing CandleStore batch operation for an actual ordered merge and
  one retention selection, rather than a loop of single-row retention scans.
- Give CandleProcessor a historical-batch operation. Keep immutable scope,
  working-versus-extended history, consumer routing and receipts at this owner.
- Apply the batch to each existing IndicatorEngine in one chronological replay
  from its retained checkpoint, preserving accumulated state. Do not add the
  proposed prefix cache, reset a running engine to the visible working window,
  or delay/disconnect the live subscription.
- Have the runner's startup/recovery loader and saved-history restoration use
  the batch handoff. Preserve the native symbol/timeframe/OHLCV and configured
  history requirements. A newer observation already received while REST was
  pending must remain visible, with its disposition recorded.
- Give event-loop work a turn between complete frame publications, checking the
  existing session/epoch ownership again before the next publication.

Verification must exercise the actual production methods, compare numerical
outputs and retained histories, include cold initialization and recovery of an
already populated engine, and establish the amount of work performed. Live paper
activation follows independent review, atomic commit/push and a fresh preflight.
No fees, strategy settings, trading thresholds, watchdog timing or configuration
values are part of this repair. Ten inherited tracked modifications remain owned
by prior work and are excluded from delivery.

## Actual verification

All probes ran through `python3 scripts/test-isolated.py`; full logs were retained.
They execute real CandleProcessor, CandleStore, root/frame IndicatorEngine,
EMA/MA/volume-profile, liquidity and MTF consumers with synthetic native candles.
The separate runner probe executes the actual extracted hydration, normalization
and cache-restoration methods with synthetic broker/account collaborators.
No Jest suite, provider call, real order or host-state import was used.

| Case | Before | Revised | Indicator applications, before -> revised |
| --- | --- | --- | --- |
| Cold 250-row history | 645 ms | 525 ms | 500 -> 500 |
| Two native rows before 250-row history | 28,823 ms | 419 ms | 62,746 -> 500 |
| Native tail beyond history response | 28,544 ms | 431 ms | 63,750 -> 504 |
| 8,640-row extended history, two native rows first | 31,530 ms | 644 ms | 62,746 -> 500 |

Counts include both root and frame engines. These are individual isolated timing
observations, not latency guarantees. All 14 compared output fields and three
subsequent native updates match for each case, including indicator/render state,
retained OHLCV/classification, signals, root signals and MTF state. A separate
32-row chunk-capacity case checks recovery and subsequent updates without losing
the pre-chunk accumulators. A pending REST response previously replaced a newer
native observation; the revised handoff retains it explicitly, and repeat
hydration preserves its indicator result.

The first candidate failed independent source review: its previous-row flag could
promote an old strategy-retained native candle back into working calculations.
The reproduction uses 5,001 ordinary native inputs and the actual 2,000-row
indicator capacity. Of 1,506 old native rows retained for strategy history, 780
precede the replay checkpoint. The rejected candidate processes 1,756 signal
inputs, falsely counts 1,506 old rows as new and changes both indicator snapshots.
The corrected producer uses membership in the current working window: the first
recovery has 250 signal inputs, zero new rows and unchanged root/frame indicators.
The repeated hydration separately asserts the unchanged frame indicator; it does
not separately assert the root snapshot or new-row count. The revised result's
`signalCalls: 500` includes two calls; it is not
the first-call count. Neither rejected candidate nor the old prefix-cache proposal
was committed or activated.

The runner probe verifies two native frames (8,640 and 1,728 rows), preserves both
newer native observations per frame, matches the market snapshot to retained
latest data, and receives scoped `CANDLE_HISTORY_APPLIED` receipts. A queued
callback executes between completed frame publications; changing the existing
session epoch there stops the next publication. Actual cache save/load restores
1,951 older rows without changing working candles, indicators or save counts.

## Source, review and limits

- Base commit: `63b104f4f14bd8d7fddc93d0db2a9acf38cea46a`.
- Rejected tree: `57d4b2717f76fde997c4b589262b8c179240d79a`.
- Revised source-review tree: `342615afdf0ba1cf8dddfdd8cdba4f616d3c772d`.
- [Results and source hashes](RESULTS.json), [independent review](REVIEW.md),
  [commands and exit codes](RUNS.json), [artifact custody](artifact-custody.json),
  [dependency census](source-census.json).

The four changed source blobs are pinned in isolated runs. Other dependencies
come from the shared source snapshot, including separately inventoried inherited
working edits; this does not claim the entire clean Git tree was executed.
The baseline-final run used the retained earlier fixture body; its only later
change makes all supplied source payloads explicit inside the disposable snapshot.
Source, fixture and full-output hashes distinguish those versions.

Each frame still executes synchronously. This repair removes the repeated
growing-prefix work; it does not establish a universal stall-free deadline.
Liveness backfill and gap backfill keep their existing single-candle routes.
The new batch method relies on its existing producers' current-history contract;
arbitrarily stale broker responses preceding the retained checkpoint have not
been proven safe. No strategy profitability or whole-bot acceptance is claimed.
The new batch timing receipt measures execution directly. Per-candle boot trace
IDs are now prepared before application and must not be interpreted as individual
application durations. Raw logs, source bodies and state remain private.

CHANGELOG.md remains the primary record. Runtime evidence is under `activation/`.
