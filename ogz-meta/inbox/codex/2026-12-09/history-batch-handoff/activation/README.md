# Historical handoff paper activation

Source repair `51926cf786f4907e470568368e995e6d3241b81e` was pushed and confirmed
on `origin/codex/archive-legacy-env`, then activated under Trey's standing explicit
restart approval. Only `ogz-prime-v2` restarted through the canonical ecosystem
with `--update-env`. Source review and isolated verification preceded delivery;
this packet records the separate natural runtime observation.

## Loaded source, environment and preservation

- Bot PID changed from 1909156 to 2004744; its restart count increased once.
  Its new process start is December 9, 04:36:41.066 UTC. The supervisor, relay
  and checkout retained their PIDs and restart counts. All four roles are online.
- The 854-file source comparison against the last activation found exactly the
  four reviewed production files plus the documented changelog change. No
  unexplained source difference was found. The four production hashes match the
  revised source review and isolated runs. Ten inherited working bodies remain
  separately preserved, not newly committed by this repair.
- Canonical launch environments and paper mode were checked before and after.
  Both configuration files and dotenv were unchanged through the observation.
  Runtime configuration and both saved decisions agree on the canonical config
  hashes and fingerprint; live trading is false.
- The BTC-USD paper short remains open with unchanged immutable entry/policy
  fields and quantity. All 1,899 prior closed rows remain equal. The read-only
  collector checked 3,223 existing journal paths and prefixes; none was missing
  or changed. Full current journal bodies were not retained for independent
  byte-by-byte verification. Source and dotenv remained unchanged through the
  final 04:38:39.370 UTC state capture. Saved symbol halts remain zero.

## Natural handoff and consumer receipts

Initial hydration completed at 04:36:56.712 UTC, **15.646 seconds after process
start**, with status `ready` and no pending recovery. The active session is
crypto, with one configured BTC symbol and seven native frames. This is not a
like-for-like comparison with the earlier five-symbol stock startup.

| Frame | Received REST rows | Working rows applied | Newer native row retained | Application time |
| --- | ---: | ---: | ---: | ---: |
| 1m | 721 | 249 | 1 | 359 ms |
| 5m | 721 | 249 | 1 | 336 ms |
| 15m | 576 | 249 | 1 | 476 ms |
| 30m | 288 | 249 | 1 | 352 ms |
| 1h | 250 | 249 | 1 | 357 ms |
| 4h | 250 | 249 | 1 | 341 ms |
| 1d | 250 | 249 | 1 | 348 ms |

The seven REST publication batches total **2,569 ms** of application work. Seven
additional cache-restoration batches total **29 ms**, making **2,598 ms** across
all 14 recorded applications. These totals are separate from network and other
startup time. The seven retained newer observations match accepted native candle receipts
by symbol, timeframe, scope, end time and close. This verifies an actual pending
REST/native overlap, not merely a status flag.

Two natural analyses match two retained saved decisions and their configuration
identity. Both history-readiness events join to their analysis scope and completed
candle cutoff. An authenticated local dashboard observer received all seven exact
batch receipts and both matching readiness events, with no error message. The
served live-report JavaScript bytes match disk. This is actual relay delivery,
not a browser-rendering or external-public-hostname claim.

The fixed logs extend through 04:38:39.942 UTC. Two cache-save events occurred;
no new completed position is claimed. No named TypeError, ReferenceError,
SyntaxError or RangeError appeared in the captured bot stderr.

## Remaining visible limits

SmartMoneySweep still explicitly reports insufficient BTC 1m profile history:
780 qualifying candles against 1,950 required, with zero selected. The hydration
receipt also reports 312/390 on 5m and `profile_count_unavailable` on 1d. These
readiness limits are not hidden or cleared by this handoff repair. A
transport-ready result does not mean every strategy is ready.

Stderr contains three history-unavailable lines and one StateManager dashboard
closure across the pre/post restart window. The closure has no independent
timestamp; the new process logs its StateManager connection, and subsequent
dashboard delivery is verified. No claim of universal error freedom follows.
Stock startup latency after this repair awaits its natural session; the isolated
stock-history cases establish the calculation change separately. Liveness/gap
backfill and arbitrary stale responses are outside the proved handoff boundary.

GitHub's source-push response also reports 113 default-branch dependency alerts
(one critical). They remain untriaged and are separate from this repair, which
does not change dependencies. Stop 3 and whole-bot acceptance remain open.

## Receipts

- [Fresh preflight](source-preflight.json), [before](before-boundary.json),
  [restart](restart.json), [after](after-boundary.json), [final](final-boundary.json).
- [Runtime verification](runtime-verification.json),
  [timing and dashboard correspondence](runtime-correspondence.json),
  [dashboard observation](dashboard-observation.json), [fixed log windows](log-windows.json).
- [Independent runtime evidence review](REVIEW.md),
  [artifact custody](artifact-custody.json). Raw source/state/logs and
  matched decision rows stay under `private/`; they are not staged or published.
