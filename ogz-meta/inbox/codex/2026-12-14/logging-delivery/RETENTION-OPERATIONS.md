# Developer console retention

The only removable files are the stdout and stderr streams for ogz-prime-v2, ogz-supervisor, ogz-websocket and ogz-stripe under the canonical PM2 log directory. Trade/fee/fill records, application JSONL, decisions, learning banks, state, journals, review evidence and archives are outside this owner. There is no trading-control call in the maintenance service.

## Policy and customer control

`config/settings.json:observability.diagnostics` owns `maxBytes=268435456`, `maxAgeDays=7`, and `fullPolicy=expire_old_diagnostics`. ConfigLoader exposes all three through the existing authenticated configuration panel. The byte and age controls are adjustable; the only supported full-policy choice is explicitly expiring classified console diagnostics without requiring an external archive. The panel needs its selected bot owner connected to save; the bot remains deliberately stopped during this closeout. File edits and maintenance policy take effect on the next check. Developer EVAL-TRACE console detail is separately controlled by `observability.evalTraceEnabled=false`; structured subscribers/customer trace delivery remain independent.

The combined byte value is a **periodic cleanup target, not a hard filesystem quota**. The timer runs ten seconds after its prior service invocation finishes, with one-second scheduling accuracy; first boot scheduling is 30 seconds. Writes between checks, scheduler delays, failures and the final filesystem block retained per file can exceed the target. These are operational storage values, not calibrated trading parameters.

## Removal and custody

The owner keeps the existing inode and uses Linux collapse-range; observable writable descriptors must use O_APPEND. It checks same-user processes, not every privileged writer on the machine. An incompatible observed writer prevents removal. Current PM2 log paths are verified against the eight selected paths. Supported filesystems must provide collapse-range and user extended attributes. Unsupported operations fail visibly without treating deletion as successful.

First adoption records a `user.ogz_diagnostic_retention=v1` inode attribute under the same exclusive file lock used by the manual archive helper. Thereafter automatic retention alone removes prefixes. Manual archive capture still works, but archive release refuses an adopted inode before mutation. This avoids two removal cursors assigning old dates to fresh bytes. Archive releases completed before adoption are safe: retention first observes only the remaining bytes. An observed external shrink is latched for inspection and does not silently resume after file growth. Uncoordinated outside truncation between observations remains outside the append-only contract.

Age is based on when a byte prefix was observed, not an invented file creation time. Minute checkpoints can delay age eligibility; age-only removal rounds down to an eligible whole block. Size pressure is the separate permitted reason to remove newer diagnostic bytes. The per-check intent records both requirements and the selected cause. Daily compact receipts retain logical ranges per inode and policy-specific reason totals. The final partial block stays present and can begin in the middle of a line.

`data/diagnostic-retention/state.json` records observations/cursors, `status.json` records the latest outcome/config identity, and date-named JSON receipts record expiry. These compact custody records are outside the console byte target. `pending.json` is written and synced before collapse. An ambiguous interrupted operation stops further maintenance for inspection; it is not blindly repeated. Incomplete selected-file measurements report null combined totals plus explicit omitted filenames and measured-subset totals.

## Inspection

```sh
python3 scripts/diagnostic-retention.py --status
systemctl status ogz-diagnostic-retention.timer ogz-diagnostic-retention.service
journalctl -u ogz-diagnostic-retention.service --since '1 hour ago' --no-pager
```

The status command is the last recorded outcome with its age, not proof that the scheduler is currently healthy. The systemd unit suppresses successful stdout because the structured status is already persisted; failures go to its journal. This maintenance unit is separate from PM2 and never starts the bot. The output directory and PM2 logs directory must exist before its systemd sandbox starts.

## Behavior evidence

[Final isolated turnover receipt](retention-check-v8.log) exercises actual ext4 collapse with eight open append descriptors, six turnovers, exact surviving byte suffixes, protected-record hash preservation, delayed age expiry, continuous append checkpoints, a non-block-aligned age boundary, size-versus-age receipts, incomplete totals, single-owner refusal, shrink/regrowth and a real archive release interleaved before first ownership acquisition. Peak measured bytes before checks were 2,028,992 against a deliberately small 1,048,576-byte target, demonstrating the periodic limit honestly. Last size check held 1,047,424 bytes; age expiry left 15,232 bytes.

[Configuration receipt](retention-settings.log) uses the actual ConfigLoader owner/save path and Python policy reader with disposable canonical files. It changes the policy to 2 MiB/three days and proves the next read sees it. It does not establish an authenticated browser save while the bot is stopped.

[Independent review history](RETENTION-REVIEW.md) records all findings and their resolution. Live installation and service receipts are recorded separately in the delivery index when completed.

The final independent review of tree `c88fef1c47c9ddb72114fe8fe1df937c0c1fe7a2` is no_break_found. Earlier review findings corrected age-boundary rounding, false deletion reasons, incomplete totals and two-owner prefix/initial-adoption races. The v7 attempt had a fixture-only file-object/descriptor mismatch; v8 corrects the fixture and passes the supported interleaving. No failed attempt is represented as passing.
