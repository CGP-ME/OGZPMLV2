# History supply activation — reached startup failure

Source repair `a8eae4de2638a53ea82cd74c03fd3ad474ef7bf8` was confirmed at the
remote branch before all four canonical services were restarted with
`pm2 restart ecosystem.config.js --update-env` at 06:35:56–58 UTC on December 4.
Trey's existing instruction authorized restart/reload after verification.
The two delivered production blobs match the independently reviewed candidate.

**The history repair loaded and supplied the requested data, but this activation
is not accepted as clean.** The synchronous publication of 1,750 historical
candles lasted 118.6 seconds. No native ingress event interleaved with that work.
The existing Kraken watchdog subsequently reported 121 seconds without data and
forced a reconnect; the dashboard heartbeat reported 130 seconds without a pong.
One missing 1m candle was subsequently recovered through broker REST, and two
dashboard trace messages were skipped because the send buffer exceeded its
existing limit. The loop, heartbeat limits and trace backpressure rules were not
changed by this repair. Larger history supply exposed/amplified the synchronous
loading cost; the retained window does not measure a before/after latency ratio.

The saved position was present during startup. The runner starts interval exit
management after hydration, and synchronous loading also blocks native callbacks.
This is a material startup limitation. These receipts do not establish a missed
exit or a realized financial loss. The follow-up must repair historical processing
at its producer; changing watchdog limits would not correct the blocked thread.

What the fixed observation does establish:

- All four processes started once with the canonical launch environment and
  remained online through 06:38:46. Their 854 working-source identities were
  unchanged across activation; inherited working edits remain separately owned.
- Paper execution was loaded from `config/settings.json:launchProfiles.paper`.
  The bot, relay receipt and saved decision agree on configuration fingerprint
  `06a0802f…`, settings revision 24 and internals revision 15. Canonical JSON hashes
  match both configuration files. This is not a full in-memory config dump from
  the other three roles.
- Kraken supplied 250 bars for each of BTC-USD's seven native frames. The final
  hydration receipt had zero unavailable or recovery-pending frames. Returned-row
  counts do not prove unique/contiguous/closed history or universal readiness.
- The fixed log contains 101 native ingress events per frame after startup began.
  One completed natural 1m analysis captured 250 bars and matches the saved paper
  HOLD receipt. Two exit-only cycles are also recorded. There was no new fill in
  this window; natural logs do not expose a direct SMA200 value.
- The same BTC paper position, immutable entry fields/frozen exit policy, all
  1,495 prior closed rows, all 2,415 captured journal prefixes, halt/pause state,
  account/session scope and dotenv identity were preserved. Excursion/last-price
  values continued to update naturally. No state or journal was cleared.

Evidence is in `delivery.json`, `activation-command.json`, the three boundary
files, `log-windows.json`, `runtime-verification.json` and independent `REVIEW.md`.
The verifier reports `runtimeAcceptance: blocked_by_observed_timeouts`; its
successful assertions cover history delivery and receipt consistency only.
The matched raw autopsy rows and exact bounded logs remain private with recorded
hashes. Public artifacts omit account identifiers and credentials.

An initial collector included the hydration event's account identifier in its
unpublished output; the collector now explicitly selects public fields and the
final output is sanitized. No production change was needed for that correction.
No ntfy investigation, paid-model call, Jest run or additional production edit
occurred during this activation. The synchronous-loading repair follows as a
separate logical change; Stop 3 remains open.
