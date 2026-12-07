# Native SmartMoneySweep profile history

Authorized December 7, 2026 UTC. Source base `b9ee35cb6d46e22a2ed9995d6cdbdfab64c4e9be`;
production candidate `a7c3304cef7a9611df38f75cbab6ca7c1724e199`.
This producer/consumer repair follows the native-timeframe and sweep-identity
corrections. It does not choose new profitability values or session semantics.

SmartMoneySweep declares its configured profile count and cash-clock predicate.
The existing CandleStore retains that native history alongside its ordinary
250-bar working view. The runner requests the declared history from the active
broker. Older rows enter retention without replaying into the ordinary indicators,
EMA, structure, volume-profile or MTF calculations. The real shared TradingLoop
capture freezes completed rows from the matching broker through the decision
candle; live and replay retain this same production decision path.

SMS now calculates a profile only from the full requested qualifying input.
It records required, available, qualified and selected counts, native scope,
source and cutoff. Its registered unavailable receipt clears on adequate input
without a manual reset. Other strategies and the transport recovery state are
not halted by an SMS profile shortage. Hydration's top-level status continues to
refer to transport recovery; the nested strategyHistory result is the profile
readiness authority.

The existing cache now stores completed native observations by broker, symbol
and timeframe. All retained slots are saved periodically and on orderly shutdown.
Restore happens after the active broker is known, inside the existing fenced
hydration. It supplies older retained profile history, without warming ordinary
strategy state or advancing the native feed watermark. Restored historical age
is not represented as fresh delivery. The old 200-bar save cap and four-hour
historical age discard are removed, as is the half-profile/off-session substitute.
Their three now-unused canonical internals keys are removed with their readers.

Version 2 cache contents lack durable native origin and completion metadata.
They are retained under legacy evidence during publication, not relabeled as
verified native history. Malformed JSON remains intact and produces explicit
read/write failure receipts. New cache rows record the broker-native/REST origin,
observation time and completed status. Inactive valid slots are preserved;
active slots merge by candle time and observation time before bounded retention.
The existing temp-file/rename helper provides atomic publication, not a new
fsync or power-loss guarantee. Abrupt death can still lose candles since the last
periodic save; this repair does not claim crash-flattening or fill durability.

## Actual isolated verification

The mandatory launcher executed real production methods with synthetic candles
and credentials; it had no host runtime, state, banks or network access. The full
log is local; its hash and source/fixture identities are in RESULTS.json.

- Seven native frames: all six intraday inputs reach the actual profile calculation
  with exactly the requested matching rows. Their profiles equal direct qualified
  controls. The existing automatic daily zero count explicitly reports unavailable.
- A real registered SMS shortage returns a detailed unavailable receipt with zero
  selected rows. Adequate native history recovers it without resetting the module.
- After every one of 250 actual CandleProcessor warmup updates, ordinary OHLC,
  IndicatorEngine, EMA, MA/SR and VolumeProfile outputs match a control without
  extended history. Only IndicatorEngine snapshot wall-clock time is excluded;
  prices, indicator values and candle times remain compared. MTF calculations and
  candle input also match, excluding their observation timestamps.
- Actual TradingLoop capture stays byte-identical after a later candle enters.
  Its extended rows are complete, broker-matched and bounded by the decision cutoff.
- Actual save/restore preserves old qualified history, inactive slots and legacy
  evidence; excludes wrong venue and forming candles; retains malformed files.
- Actual runner hydration, with an explicit controlled provider and production
  CandleProcessor/strategy owners, requests 8,640 1m rows. A subsequent restart-style
  restore with a 721-row provider reply remains profile-ready. The same 721-row
  reply without a cache records 390/1,950 qualifying bars and selects none. This
  synthetic scenario is not a measurement of today's broker response.
- All 854 tested working-source hashes match before and after. Ten inherited
  dirty bodies remain outside the candidate and have not been changed.

Fixture development corrected its export lookup, missing interval owner and
comparisons of changing observation clocks. Independent review also caught an
OHLC-inconsistent synthetic future row; the corrected full run uses valid OHLC
and emits no candle-contract warning. Those were probe setup failures,
not production successes. A hydration receipt missing its broker identity was
corrected before the final run and review; no runtime was activated during this
work. No Jest tests or paid Mercury calls were added/run.

## Limits and activation

A request count does not establish provider coverage. Kraken's existing recent
OHLC endpoint cannot supply arbitrary older bars. SMS may remain unavailable on
short frames until enough qualifying native history accumulates. Alpaca also
caps requests. Current cash-clock/DST/session interpretation and IVB reconstruction
are separate existing questions. Native daily automatic history remains unsupported;
no alternative day or session meaning was invented. The pre-existing full Pine
parity load refusal is unchanged. Existing Jest cache-interface fixtures still
describe the retired API and were not used as acceptance evidence.

Runtime activation is pending separate fresh preflight and direct paper receipts
under Trey's explicit restart approval. This is not whole-bot or Stop 3 acceptance,
natural-fill proof or a profitability result.

Reproduce with the source identities in fixtures/source.json and:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/shared-history/fixtures/source.json \
  --fixture ogz-meta/inbox/codex/2026-12-07/smart-money-history/shared-history/fixtures/history-contract.cjs \
  -- node ogz-meta/inbox/codex/2026-12-07/smart-money-history/shared-history/fixtures/history-contract.cjs
```

Do not reset host sources to reproduce old evidence. A later source identity needs
fresh verification. Raw logs and operator state stay private/local.
