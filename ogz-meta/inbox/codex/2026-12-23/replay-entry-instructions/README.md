# Preserve replay entry instructions — December 23, 2026

The actual position and ENTRY journal already preserve requested/resolved order instructions. TradeReplayCapture's entry producer omitted that field, so replay could not answer which order was requested or normalized. The one-line repair stores a detached copy at the replay-entry producer; exit completion already carries that entry forward.

Source: base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`; reviewed candidate tree `bd0e5e8fd097e71c2c088650ad93d37836245578`. Only `core/TradeReplayCapture.js:184` changes. No trading rule, order dispatch, number, setting, exit or historical record is changed.

## Executed before and after

Both exact source variants verify 856 source hashes before business imports. Four actual paper executor entries cover BUY/SELL_SHORT and MARKET/LIMIT. The real StateManager, TradeJournalBridge, journal writer, order normalization, save/reload and replay reader run inside mandatory isolation. Before, the journal and position agree while replay has no instructions. After, replay also agrees. BUY LIMIT 5.012 resolves to 5.01 and SELL_SHORT LIMIT 4.988 resolves to 4.99; both requested/resolved prices and nested venue metadata survive reload and completion. No type hint remains explicitly null while its resolved type is market.

Replay exit finalization uses synthetic exit facts to exercise storage; this does not claim an executed trade close. Earlier two-case/qualified-WORKTREE receipts remain in the archive. A first four-case run stopped at source-hash drift before business imports while other writers were active; refreshed exact-source fixtures resolved it. Final base/candidate commands exit 0.

Reproduction: run `python3 ogz-meta/inbox/codex/2026-12-23/replay-entry-instructions/fixtures/prepare-source.py [delivered-commit]`, then `python3 ogz-meta/inbox/codex/2026-12-23/replay-entry-instructions/fixtures/run-check.py base` and the same command with `candidate`. The driver invokes `python3 scripts/test-isolated.py`; private source payloads are reconstructed from Git and never delivered as copied repositories.

## Independent review and limits

[Independent Astra review](../replay-entry-review/README.md), under Trey's unpaid-Mercury exception, independently exercises real planning/recording/persistence, both LIMIT directions, explicit MARKET, absent hints, completely absent instructions, caller mutation and old saved entries. No candidate-introduced defect reproduced. The reviewer qualifies four inherited producer dependencies; the separate parent execution above pins all 856 files. No paid review or new Jest test.

Existing saved replay entries are not migrated. Recapture of an old entry returns its original unknown instructions; absence must not be interpreted as a requested MARKET order. Isolated mechanics and replay-storage proof are complete. Runtime activation and a naturally captured new entry/replay remain pending; no browser, broker, profitability or whole Stop 3 acceptance is claimed. Raw operator state and credentials are not included.
