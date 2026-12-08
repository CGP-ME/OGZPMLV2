# Independent paper activation evidence review

December 8, 2026. Reviewer: `/root/astra_backtest_commands`, using the accepted
full alignment record documented in the [source review](../REVIEW.md). The parent
requested a read-only reconciliation of the captured activation claims against
their source, state, raw logs and saved decision records. No provider call, new
replay, runtime mutation or additional observation window was requested.

Delivered production commit:
`6edd04c556a08755ddd3c86e26b618f9e7ad5b43`.
Reviewed production source tree:
`47dc678765f0b9c4dd8db3a4eb8c1ff4d9bae374`.
The two production blobs match both identities. The running checkout also
includes the ten explicitly qualified inherited working changes; it is not
represented as an otherwise clean commit checkout.

## Independent reconciliation

- All eight retained log windows match their hashes, lengths and offsets.
  Old-process stdout was excluded at the new environment checkpoint.
- All 854 boundary source-manifest entries agree. The runtime configuration and
  saved decisions agree with canonical configuration hashes and paper mode.
  Only the approved bot PID/restart count changed; the other services retained
  their process identities.
- All 26 unique analysis IDs match stdout autopsies and 26 exact retained saved
  autopsy rows. Scope, status, action and configuration agree: 18 warmup HOLDs,
  seven hold-direction HOLDs and one MARA native-feed-blocked HOLD. This window
  contains no verified new fill or completed trade.
- Eight scoped SMS history receipts join their analysis. All 35 hydration slots
  reconcile: 30 ready intraday histories and five explicitly unavailable daily
  histories. Eight native-history save events are present.
- Both retained authenticated dashboard history payloads match backend facts
  exactly. The served report-panel bytes match the local source. Browser
  rendering was not observed.
- Retained private state copies preserve all 1,890 closed rows and remain flat.
  Differences are price/time, `lastUpdate` and the two naturally cleared halt
  entries. The session transition epoch advances from 504 to 505 while retaining
  stock scope.

Exact saved-row artifact: local `private/matched-autopsy.jsonl`, 26 unique rows.
SHA256: `b01f0041f64ebab66bf9141c8597910c22c58ad39d50db070ce24d2be5202c6c`.
Runtime verification SHA256:
`f6aa5f9b10ab4e5d44fa51aa94faf96b9534b5ee3dff02b0292ba1d969060951`.
The [dashboard join](dashboard-join.json) references this corrected runtime
receipt and the separate dashboard-observation hash.

## Review findings corrected before documentation delivery

The first runtime receipt carried a copied limitation sentence asserting replay
files changed, despite a zero count and an empty list of changed prefixes. That
sentence was corrected. The first check also read saved autopsies from the live
journal without retaining the exact matched lines. Those 26 raw lines are now
retained privately and were independently reconciled; the receipt records their
hash. Updating the runtime receipt required refreshing the dashboard join's hash.

The preservation statement is bounded to the final state/source capture at
18:58:01 UTC. Logs extend to 18:58:38 UTC. Journal path/prefix preservation is a
capture-tool observation, not an independent comparison of retained before/after
journal bodies. The private state copies and selected autopsy rows are separate,
retained artifacts that the reviewer did compare directly.

The README also discloses two StateManager dashboard-close lines and two relay
warnings about no trading bot connections. Relay logs include later reconnects;
the review does not attribute every disconnect to the planned restart. Those
individual lines lack timestamps; offsets and capture boundaries limit timing.

## Outcome and limits

No additional source-identity, state-preservation or natural decision/dashboard
contradiction was established in this bounded review. This is evidence of the
delivered clock repair operating in paper, not whole-bot acceptance or a proof of
profitable trading or successful learning updates.

The captured runtime remains degraded with TSLA, MARA and RIOT halted. Daily SMS
history availability, feature-input skips and native feed/recovery behavior remain
open. Seasonal boundary correctness comes from the independently reviewed
historical timestamp fixtures, not this December runtime window. Stop 3 remains
open. Private raw records and account-bearing state are retained locally and are
excluded from this documentation commit.
