# Observed save-status delivery — Stop 3 L-03 subcase

The bounded repair is delivered and observed. Source **`d32de431bf6b2f89e6d346a7cd931c4034853747`** was confirmed on the remote before activation. Only `ogz-prime-v2` restarted through the canonical ecosystem with `--update-env`, at **18:21:36–18:21:38 UTC, January 1**, under Trey's standing approval. This closes accurate local-write status and customer reporting; it does not close all L-03 persistence policy or all Stop 3.

## What the running customer surface showed

The unchanged 300000ms schedule completed its local write at **18:26:40.452 UTC**. An actual authenticated browser saw five `not_attempted` reports followed by `saved`, then reloaded the page and received two fresh saved-status reports through a new connection. There was no forced save, fault, trade, source override, injected frame or settings update.

| Natural report | In-memory accepted observations | Last completed snapshot observations |
| --- | ---: | ---: |
| First saved report, 18:27 UTC | 97,496 | 97,494 |
| Fresh page, 18:28 UTC | 97,498 | 97,494 |
| Fresh page, 18:29 UTC | 97,499 | 97,494 |

The snapshot held **10,000 patterns and 772 recorded outcomes**. All eight natural report/display joins agree: 24 current population values, eight status/attempt/time comparisons each, and nine numeric saved-snapshot values. The dashboard says newer changes wait for the scheduled save. These are cumulative accepted-call counts across the active bank, not unique trades or a computed pending-record count. The coordinator inspected both actual screenshots; their private-local paths and hashes are in [screenshots.json](screenshots.json).

A separate read of the actual active paper crypto bank retains only envelope metadata. Its snapshot build time was 18:26:40.142 UTC, before the recorded attempt and completion; counts match the completed write shown in the browser. The file SHA256 was `fea78187c7c599aa9c8fa1e8c8367b426c8bb72401529e5ac102f761588c7f03`. No learned records were copied into the evidence packet. [Disk metadata](bank-metadata.json), [coordinator's executable reconciliation](observed-save-verification.json), [actual browser receipt](../consumer/browser-after.json).

## Custody and attribution

- All four processes are online. Only the paper bot changed PID/restart count, once (16→17); supervisor, relay and stripe identities remain unchanged. Runtime source comparison retains 679 files; all four reviewed hashes and both canonical configuration hashes match. Actual named launch-environment keys match, with no named alternate overrides. Credential-file hash is unchanged; credentials are not published.
- The earlier preflight paper short closed naturally at take profit before the immediate-before capture and before restart. Its completed-record identity was already present before activation. The immediate pre-restart state was flat, and remains flat at 18:29:31. All **2,495** prior completed-record hashes survive. No nonflat restart custody claim is made for this run. [Preflight closure](preflight-position-close.json), [runtime custody](runtime-custody.json).
- Public v2 HTML is no-store and matches delivered bytes. Five served frontend scripts match. Ordinary BTC selection agrees with BTC-USD in the card, chart and Empire. Read-only settings replies and state scope agree with runtime broker/account/asset/mode. Actual reverse bot/relay TCP tuples and stable process/source snapshots support process attribution; frames do not carry a PID.
- Both pages completed without page errors. A new actual connection and fresh saved-status reports are observed; old-socket closure and forced network-failure recovery are not claimed.

## Review, errors and limits

The source has [independent aligned Astra executable review](../independent/REVIEW.md) under Trey's Mercury exception. The [retained-runtime reconciliation](INDEPENDENT-RECONCILIATION.md) is a separate independent check of these captured receipts, not another live run. No manual Mercury/API review was called. The natural bot startup still encounters the pre-existing TRAI/Inception HTTP 401 `invalid_api_key`; relay refresh logs contain the same authentication failure. That remains separately open.

[Bounded log review](log-review.json) preserves another observation limit: bot and relay stdout shrank between sampled offsets, so this interval cannot be called continuously captured or globally error-free. Their new stderr bytes were read. No PM2 log was changed or truncated by this work. Private logs, state, account identifiers, credentials and learned-bank records are excluded from delivery.

Failure/recovery, disabled/unknown state, handoff/rollback and disconnect clearing have isolated actual-production-method evidence. No live disk failure or bot disconnect was injected. Successful local write/rename is not an fsync, backup-success or power-loss guarantee, and newer memory may precede the next save. Attribution to the scheduled writer uses unchanged source/cadence and no manual save; the public receipt itself has no caller label.

The [original eight-item reconciliation](STOP3-HANDOFF.md) carries all requirements and named limits forward. Other L-03 custody/durability boundaries, L-01/L-06/L-07, optional consumer contracts and original policy decisions retain their existing status. No calibration value, save schedule, learning eligibility, trading behavior, global halt or branch changed. Stop 3 remains open on `codex/archive-legacy-env`.
