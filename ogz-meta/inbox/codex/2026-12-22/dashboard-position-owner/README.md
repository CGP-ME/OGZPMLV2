# Active-position strategy ownership

Started December 22; continued December 23, 2026 UTC. The actual paper dashboard message exposed `strategy: null` for an active BTC position. The saved position identifies its owner as `entryStrategy: RSI`; the projection consulted only legacy `strategy`/`source`. Subsequent read-only preflight found the position naturally closed, with its RSI ownership preserved in the completed record.

## One owner correction

Pinned base `e11ab451516ca3540d46b6ca9acd23d74b7fc59f`; candidate `881174048caa0600e24bfcf5820d550a7c305e78`. Only `StateManager._buildScopedDashboardPositions` changes: consult the actual entry owner's `entryStrategy` first, then retain existing legacy representations. Missing ownership stays null. No strategy decision, setting, size, price, exit or execution behavior is changed; no new wrapper or synthetic owner is added.

OrderExecutor writes `entryStrategy` when the position is created. TradeJournalBridge and the close receipt already read it. StateManager persists it unchanged; the dashboard position projection was the dropping consumer. The WebSocket relay spreads the position and adds connection ownership, preserving its strategy. OpenPositions.normalizeBackendPosition then reads the repaired field.

## Executed behavior

The same isolated fixture restores and checks 856 source files on each pinned version before importing modules. A real paper OrderExecutor entry creates long and short positions, uses the real entry journal, saves/reloads StateManager, emits its real WebSocket state message, and sends that message through the unmodified frontend OpenPositions registration/state_update handler.

| Case | Base payload/panel state | Candidate payload/panel state |
| --- | --- | --- |
| Canonical long owner BreakRetest | null | BreakRetest |
| Canonical short owner BreakRetest | null | BreakRetest |
| Canonical owner with conflicting legacy aliases | LegacyOther | BreakRetest |
| Legacy strategy only | LegacyStrategy | Unchanged |
| Legacy source only | LegacySource | Unchanged |
| No known owner | null | null |

Stored and journal ownership are BreakRetest before and after. Both top-level and nested position arrays match. Save/reload preserves the serialized position. The first fixture attempt incorrectly compared in-memory undefined/Infinity values directly with their JSON representation; that fixture assertion was corrected to compare the serialized representation and the original attempt is retained. No production serialization behavior was changed.

The panel fixture uses a minimal DOM/socket boundary to execute actual consumer code. The current row template does **not** render a strategy label. This repair proves delivery into the dashboard's position data and panel state, not a new visible label or browser rendering. Independent review and natural post-activation transport are separately recorded; the pre-repair natural packet and saved-state joins remain private, with sanitized summaries only.

## Reproduce

```sh
python3 ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner/fixtures/prepare-source.py
python3 ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner/fixtures/run-check.py base
python3 ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner/fixtures/run-check.py candidate
```

On a fresh clone, pass the delivered owner commit to prepare-source.py if the temporary candidate tree is unavailable. Full commands and output, including failed fixture setup, are in execution-evidence.zip; extract inside this packet to inspect linked raw results. Source overlays are regenerated from Git and omitted from delivery. Qualified working execution is recorded separately because it retains inherited working changes.

## Review and runtime

Independent Astra review is CLEAN for candidate 881174048caa0600e24bfcf5820d550a7c305e78. The reviewer independently executed 16 base/candidate snapshots through real open/broadcast/save/load/partial/full fill and actual browser handlers/template, verifying 787 source files and retaining legacy/unknown ownership behavior. The review separately confirms the missing visible row label; see ../dashboard-position-owner-review/README.md. Source delivery was followed by the authorized December 23 paper activation. Seven actual dashboard position messages now match the preserved EMASMACrossover owner. The preflight was flat, but a new position opened naturally before restart and was preserved. See RUNTIME.md for exact custody, account, source and process receipts. Stop 3 remains open. No paid Mercury, real broker order or forced paper trade is used for verification.
