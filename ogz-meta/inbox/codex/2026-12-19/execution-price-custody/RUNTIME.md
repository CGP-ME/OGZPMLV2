# Paper activation receipt — 2026-12-19

**Delivered and activated:** source commit `54eaed7795ac97da8a186f6b9f854d45d5b3e846`,
confirmed on remote `codex/archive-legacy-env`. Only `ogz-prime-v2` was restarted,
using `pm2 restart ecosystem.config.js --only ogz-prime-v2 --update-env` under Trey's
existing activation authorization. [Delivery](delivery.json), [command](activation-command.json)
and [measured results](RUNTIME-RESULTS.json) preserve the facts and limitations.

## What actually happened

- At 22:23:07–22:23:09 UTC, the bot changed from PID 3843146 to 505727. Supervisor,
  WebSocket and Stripe PIDs did not change. All four remained online, and the bot
  stayed on this PID through the observed capture at 22:27:10 UTC.
- Before, after and observed captures matched all 679 source hashes. The six repaired
  production files matched the independently reviewed qualified working source.
  Both canonical configuration files and the credential file retained their hashes;
  all four actual process environments matched their canonical launch owners, with
  no tested alternate override keys. This preserves established provenance; it is
  not a new complete audit of every configuration consumer.
- The saved BTC long paper position retained its identity, entry, quantity,
  strategy ownership, timeframe, exit contract, frozen exit policy and execution
  scope. Remaining quantity stayed 0.006534369264599361. Completed-position count
  stayed 2186. The two existing symbol halts were retained. Session state remained
  `TARGET_ACTIVATED`, crypto, with `freezeNewEntries=false` and no pause reason.
- The boot restored broker-native history for all seven frames: 1m, 5m, 15m, 30m,
  1h, 4h and 1d. Authenticated dashboard transport ran from 22:22:51 to 22:26:51 UTC,
  spanning the restart. Its post-restart raw receipts contain four natural analyses,
  13 exit-monitor starts and eight position updates with changing market prices.
  The full window counted 959 ingress events and one completed REST hydration.
  Those full-window counts include the brief pre-restart portion and are not all
  attributed to the new PID. Settings responses succeeded with unchanged returned
  configuration fingerprints; there were no observer connection errors.
- Seventeen post-restart persisted BTC exit-autopsy records were found in the
  bounded recent ledger read, recording HOLD/no-exit-condition decisions. This
  sampling was later than the dashboard window; its count is not a comparison to
  the 13 captured monitor starts. Selected fields and record hashes are retained.
- The captured stderr delta contained the expected old-process dashboard WebSocket
  closure during restart. The new authenticated state traffic verifies resumed
  delivery. The bounded log read found no uncaught/fatal markers and no execution-
  price refusals. This is not an assertion that every error in the repository is fixed.
- Disk still has roughly 134 GiB available. Only this bounded observation was captured:
  about 83 KB of private dashboard records and 157 KB of private stdout delta.
  Raw account records, state backups, journals, credentials and private logs are
  excluded from Git delivery.

## What remains unproved

No natural order handoff, fill or price refusal happened during this window. The
new executor price-age fields are therefore not yet observed on a naturally triggered
paper fill. The stale/fresh, delay, LIMIT, broker-contrast and replay behavior is
established by the separate executable proof and independent review, not by merely
seeing an online process. No trade or outage was forced to manufacture a receipt.
No real broker execution or rendered-browser acceptance is claimed. Stop 3 remains open.

The persisted state file's old price timestamp was not treated as a live quote probe:
it remained the startup snapshot while real dashboard position marks continued to
change. Disk persistence age and the current in-memory market observation are different.

## Separate observed display gap

The dashboard position payload had `strategy: null` at 22:22:51 UTC **before** the
restart and in its eight post-restart updates. The preserved trade's `entryStrategy`
and exit contract's `strategyName` both say `EMATrendRetest`. The current position
serializer at `core/StateManager.js:5030` selects `trade.strategy || trade.source`,
omitting that stored owner. This is a concrete existing Stop 3 display-custody gap,
not a new price-custody regression; no separate source repair is bundled here.

Hermes's four independently reported strategy blockers and broader learned-outcome
custody remain separate open work. The push also reported 122 default-branch dependency
alerts (2 critical, 42 high, 67 moderate, 11 low); this repair did not investigate or
change dependencies. No Mercury freshness or whole-bot acceptance is claimed.
