# Independent evaluation-window follow-up

Reviewed 2026-12-04 under Trey's clean independent Astra exception. One question: can current evaluation-window admission and execution reporting claim completion with no eligible entry-frame data, or admit trades outside native-close `[startTimeMs,endTimeMs)`? The intended experiment is a fresh account and fresh strategy state with indicator prehistory. Continuous pre-start strategy observation is not required or claimed.

**Disposition: no remaining defect established in this bounded behavior.** The revised admission closes the original all-warmup success case, including a bundle whose only in-window data belongs to observation-only frames. Source tracing establishes the same close-time interval for admission, entry scheduling and replay execution timestamps. This is a source review, not an executed replay result.

## Exact source

Carrier: `16c0e100178115f0560213b8d7d92da00d76a1ea`, branch `codex/archive-legacy-env`. Reviewed working files, rehashed unchanged after investigation:

| Path | SHA256 |
| --- | --- |
| `core/BacktestRunner.js` | `9dd5561ac9910330c77ab3fd80c6d033409ccedb088b29c9a276a81773f0e189` |
| `foundation/ConfigLoader.js` | `9156a0746c9fd78bd49862712f722cd83492238eb5e9170ffc69d779e79cb4cd` |
| `core/TradingLoop.js` | `65fe4c168fcf383bcd3778169278f9c8d534a30fcce3a232cda5bd1c8cf9e2aa` |
| `core/OrderExecutor.js` | `a68aa6be17ea44dc04b04b7fb47d82e97987013747b10a2c5ac68f11314e2732` |
| `core/StateManager.js` | `4dfea14ea7fe4428f20a33de5ac53680c1086f0c58c682ec87b5a75a430baa3a` |
| `core/ReplayClosedCandleBoundary.js` | `dae0b940c1f11321326472449cdb78fa2271ea00e8af5dea0e9943d8d292657e` |
| `run-empire-v2.js` | `6ecfb5ebee85c44c16e20252c04572ebcc57435a37cb8a93d51e9977a9fbbe8b` |

ConfigLoader and several dependencies include inherited working changes; these hashes identify the source actually examined, not a claim that all of it is in the carrier commit or belongs to this repair. Its new window key, propagation and validation remain the same as the initial review. The original `WINDOW-REVIEW.md` remains frozen at SHA256 `8bfc2fa16dc551ab079ae185c2c51ae579ebbfd4812475f434c1f8d086eba9cf`. No author fixture results or planner implementation were read for this follow-up.

## Admission and report ownership

1. ConfigLoader accepts the optional typed window, records its descriptor provenance and validates two positive, representable integer timestamps with `start < end` before returning frozen configuration (`foundation/ConfigLoader.js:800,959–962,1844–1852,2351–2353,2384–2389`).
2. Row admission validates native interval duration/order and rejects every supplied close at or beyond `endTimeMs`; a rejected stream contributes no admitted candle array (`core/BacktestRunner.js:183–216`). All streams must first be accepted (`386–394`).
3. The new aggregate check then requires at least one admitted candle with `etime >= startTimeMs` in an actual entry frame (`395–402`). Because upper-bound admission already succeeded, that candle is inside `[start,end)`. The check uses the same `entryOrder` as scheduling: configured entry frames for a bundle, or the declared frame for a single-file experiment (`318–324,498–500`). An observation-only bundle close cannot satisfy it.
4. Missing eligible entry data produces explicit `empty_evaluation_window`, rejected aggregate admission and a nonzero error count (`395–403`). The replay loop cannot begin (`456`), `candlesComplete`/`executionComplete` cannot be true (`599–602`), and successful report writing cannot turn that result into success or exit 0 (`826–840`). The report retains aggregate admission and the counters (`688–727`). Per-stream structural admission may remain accepted; aggregate admission is the run-level authority.

Thus the original reachable trigger—structurally valid nonempty streams consisting entirely of pre-start history—now fails explicitly before ingestion. A dataset with only observation-frame closes inside the window fails in the same way. No new throw, silent filtering or substituted trading value was added by this correction.

## Trade-time boundary traced through consumers

Replay orders batches by `etime`. Pre-start batches feed history/marks but skip both decision capture and trading/exit cycles; a batch exactly at the start is eligible (`core/BacktestRunner.js:456–535`). The closed-candle scope/deduplication check remains in the capture path (`504–507`; `core/ReplayClosedCandleBoundary.js:12–29`). A supplied close exactly at the end rejects the entire input before any trading, rather than being trimmed or executed.

For eligible decisions the runner assigns `executionEventTimeMs = batchTime` and awaits the production cycle (`core/BacktestRunner.js:508–525`). The production dispatcher passes that captured input into TradingLoop and then OrderExecutor (`run-empire-v2.js:3312–3359`; `core/TradingLoop.js:1883–1893`). OrderExecutor uses this close-availability time for backtest execution, including entry timestamps and long/short exit timestamps (`core/OrderExecutor.js:3525–3529,3967–3968,3998,4661,5286`). The earlier candle-start timestamp retained in market data is not substituted for the replay fill time.

Observation-only exits use the current symbol mark and its native event time: the runner writes the mark before exit checks (`core/BacktestRunner.js:488–490,530–535`), StateManager retains the supplied time (`core/StateManager.js:996–1005`), and TradingLoop forwards it as replay execution time (`core/TradingLoop.js:1103–1121,1160,1226`). Terminal closes likewise use the symbol's last supplied close and pass its event time explicitly (`core/BacktestRunner.js:416–449,540–550`). No supplied close can reach the end boundary. Fresh backtest account state (`run-empire-v2.js:1211–1222`) means warmup exhaustion has no restored position to close; the live interval cycle starts only in the non-backtest branch (`2084–2147`). No reachable out-of-window trade was established in these paths.

## Bounded coverage and verification limitations

- Admission proves at least one eligible entry-frame candle somewhere in the run. It does not prove evaluated data for every configured symbol/frame, every expected market session or the whole calendar interval. A bundle with one eligible entry stream and other streams containing only prehistory can still pass this aggregate condition. The report exposes per-stream warmup/evaluation counts (`core/BacktestRunner.js:735–746`); full gauntlet coverage remains the dataset/planner contract.
- Completeness still means successful processing of `provided_rows`, with required position reconciliation (`599–602,717,748`). A sparse input may finish before the requested end, and terminal closing remains at its actual last supplied close. This is a preserved coverage limitation, not a demonstrated bypass of the native-close boundary.
- Eligible data is not evidence that a strategy generated a candidate, executed a trade or was profitable. `entryEvaluationCount` counts returned cycle calls (`524–525`), which can return a deliberate entry block (`run-empire-v2.js:3320–3327`). Zero trades can be a valid experiment result. Do not interpret successful scheduling as universal strategy readiness.
- Under the clarified fresh-strategy contract, the original review's continuous-observation distinction is not a blocker. Indicator prehistory is supplied without claiming pre-start strategy setups or positions persist.

No tests, replays, trading imports, provider calls, runtime requests, production/config/state edits, staging or delegation were performed. Only this follow-up report was written. Actual replay behavior, source custody of those runs, calendar coverage and unchanged parameters across completed gauntlet runs require separate evidence.
