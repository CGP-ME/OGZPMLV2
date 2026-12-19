# Paper activation receipt — LiquiditySweep LIMIT repair

Source commit `16d683460f8d68a22623ae2e52f38f6241e8d224` was confirmed on remote
`codex/archive-legacy-env` and activated under Trey's existing restart/reload
permission. Only `ogz-prime-v2` restarted through canonical `ecosystem.config.js`
with `--update-env`, at 23:40:09–23:40:11 UTC on December 19, 2026.

[Delivery](delivery.json), [activation command](activation-command.json),
[before](runtime-before.json), [after](runtime-after.json),
[observed](runtime-observed.json) and [measured results](RUNTIME-RESULTS.json)
retain the distinction between delivery, activation and observed behavior.

- The bot changed from PID 505727 to 535323. Supervisor, WebSocket and Stripe PIDs
  remained 3002739, 3002740 and 3002741. All four were online at the final capture,
  and the bot PID remained stable. PM2's bot restart count increased once, from 1
  to 2, for this authorized activation.
- All 679 retained source hashes matched before, after and observed captures. The
  five repaired files matched the independently reviewed working build. Only
  those five source files differed from the preceding price-repair activation;
  `previousActivationComparison` in the measured results retains the exact hashes.
  Both canonical configuration files and the credential-file hash were unchanged;
  actual process environments matched their canonical launch owners. Authenticated
  settings responses succeeded and returned the same configuration fingerprint.
  This preserves established provenance; it is not a new every-consumer config audit.
- The saved BTC-USD long paper position retained identity, entry, remaining quantity
  0.006534369264599361, owner, timeframe, exit contract, frozen policy and scope.
  The 14 named custody fields matched through the final capture. Completed-position
  count stayed 2186. Canonical before/observed hashes confirm both existing halt
  records were retained unchanged, without publishing their contents. SessionRouter
  remained `TARGET_ACTIVATED`, crypto, with `freezeNewEntries=false`; no pause reason.
- All seven broker-native histories restored: 1m, 5m, 15m, 30m, 1h, 4h and 1d.
  The authenticated dashboard observation ran 23:39:53–23:43:53 UTC, spanning the
  restart. Its timestamp-filtered post-restart subset contains three natural
  analyses, 13 exit-monitor starts and eight state/position updates with current
  market prices. Full-window counters include pre-restart events and are not
  attributed wholesale to the new process.
- The bounded log capture found no uncaught/fatal/exception markers. Its only stderr
  line reports a dashboard WebSocket closure; it has no timestamp or emitting PID,
  so it is not attributed to the old or new process. Subsequent authenticated state
  traffic demonstrates resumed delivery. The observer reported
  no connection errors, unavailable settings responses or dashboard error messages.
  This is a bounded observation, not a claim that every repository error is resolved.
- Private observation was approximately 83 KB of selected dashboard messages and
  169 KB of log deltas. Raw state, account identifiers, credentials and private
  diagnostics were excluded from delivery. Disk had about 134 GiB available.

No natural LiquiditySweep order, LIMIT fill, cancellation or expiry occurred during
this window. Those repaired behaviors were executed in mandatory isolation against
actual production modules, with independent exact-candidate and qualified-working
review. No order or market outage was forced to obtain a receipt. Real broker fills,
rendered-browser acceptance and whole Stop 3 acceptance are not established here.

Hammer next-candle timing still awaits the pending operator clarification. The
separate TradeReplayCapture schema still omits entry instructions. Existing
percentage exit contracts can move absolute stops/targets when a favorable fill or
venue rounding changes entry. The previously documented position serializer still
reports a null strategy despite the preserved EMATrendRetest owner; this task did
not alter that separate serializer. These gaps remain explicit.

All eleven inherited tracked modifications remain unstaged and preserved. No
numeric setting, strategy selection rule, fee policy, saved historical position or
learned bank was changed. Mercury was not called under the permitted independent
Astra exception; no fresh Mercury index claim is made. GitHub still reported the
previously observed 122 default-branch dependency alerts; this repair did not change
dependencies.
