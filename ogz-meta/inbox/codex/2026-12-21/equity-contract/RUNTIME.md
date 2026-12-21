# Paper activation and account-valuation receipts — December 21

The repair is delivered as `7857f43110603a16c154b9cb071d4667cdf38aae` on
`codex/archive-legacy-env`; the remote SHA was independently queried and matched.
The seven committed production files match the reviewed candidate's hashes.
Under Trey's existing permission to restart after verified repairs, only
`ogz-prime-v2` was restarted through the canonical ecosystem with `--update-env`.
No settings, fees, saved positions, journals or learned banks were edited.

## Activation and preservation

- Restart command completed at 09:23:51 UTC. Bot PID changed from 535323 to
  882994. Supervisor, WebSocket and checkout process IDs stayed unchanged.
  All four services remained online through the final 09:26:57 capture. The
  bot had no further restart during the measured interval.
- All four actual process environments matched their canonical launch values.
  Both configuration files and the credential file retained their starting
  hashes. The new bot emitted a runtime configuration proof for paper execution;
  the authenticated settings response carried the same configuration fingerprint.
- All 679 production-source hashes matched between preflight, after restart and
  observation. Against the December 19 activated manifest, exactly the seven
  reviewed repair files changed. The inherited working edits remain explicitly
  qualified; this is not a claim that the entire checkout equals committed HEAD.
- The saved BTC-USD short remained present with quantity
  `0.0024678329170717537`. Eighteen ownership, quantity, entry-instruction and
  frozen-exit-policy fields matched across restart. Both existing symbol halt
  records were preserved. State remained unpaused; SessionRouter reported
  `TARGET_ACTIVATED`, `freezeNewEntries=false`, active crypto session.

## Observed behavior

An authenticated dashboard observation ran from 09:23:32 to 09:26:32 UTC, spanning
the restart. Reconciliation below includes only messages received after the restart
command completed:

- Six account state snapshots reconciled against the held position's quantity,
  direction, entry price and the current price in each snapshot. Expected equity
  was initial balance plus realized P&L plus position P&L. The maximum equity
  difference was exactly zero; the largest unrealized-P&L rounding difference
  was less than `0.000000000001` dollar.
- 497 account-bearing CandleProcessor price packets carried identical top-level
  and nested equity, total P&L, pricing status, missing-symbol list and integrity.
  Their total P&L reconciled to equity minus starting balance. Raw feed price
  frames without account fields were counted separately, not falsely treated as
  missing equity.
- Three natural strategy analyses arrived. The full window also recorded native
  history restoration/hydration completion and exit-only traversal events. No new
  entry or exit fill is claimed from this interval; the saved position remained.
- All four panel JavaScript files were served by the local dashboard with HTTP
  200 and bytes matching the reviewed working files. Their handler/render behavior
  was executed in the isolated pre-delivery diagnostics. This transport check
  does not claim a real browser rendering session.
- The bounded new logs contain no TypeError, ReferenceError, uncaught or unhandled
  exception. The bot's two stderr lines are the WebSocket close during restart and
  a temporary startup reconciliation entry refusal. Subsequent startup logging
  says entries enabled, and the observed router state confirms the hold cleared.
  The other three services wrote no new stderr during this capture.

No missing-price fault occurred naturally during this window. Its refusal,
automatic recovery and continued priced exits are established by the before/after
production-method executions and independent review, not by forcing corruption
into the running account. The future-dated mark defect remains open. Stop 3 is
not closed by this one repair.

## Receipts

- [Delivery and remote identity](source-delivery.json),
  [activation command](activation-command.json), and
  [runtime reconciliation](runtime-verification.json).
- [Before](runtime-before.json), [after](runtime-after.json) and
  [observed](runtime-observed.json) process/configuration/state summaries.
- [Authenticated observation](activation-dashboard-observation.json),
  [configuration proof](runtime-config-observation.json),
  [served panel hashes](served-panel-sources.json), and
  [bounded log summary](runtime-log-summary.json).
- [Read-only reconciliation command](fixtures/verify-runtime.py):
  `python3 ogz-meta/inbox/codex/2026-12-21/equity-contract/fixtures/verify-runtime.py`.
  It reads the retained private runtime receipts and current saved state; it
  imports no trading modules and performs no runtime mutation. A later run is
  expected to require fresh evidence if positions have naturally changed.

Raw account/WebSocket data, state copies, environment values and logs remain in
the private local evidence directory and are excluded from Git. The observation
is bounded at 180 seconds and retained approximately 28.8 MB. The filesystem
still reports 58% use and approximately 134 GiB available. The source push also
reported existing default-branch dependency alerts (2 critical, 42 high, 67
moderate, 11 low); this repair did not assess or change those dependencies.
