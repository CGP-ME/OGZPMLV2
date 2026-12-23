# Evidence manifest

Source: pinned Git source trees and isolated executions of actual ConfigLoader, OrderExecutor, StateManager and TradeJournalBridge. Date: 2026-12-23 UTC. Why kept: demonstrate the single canonical customer owner, unchanged existing defaults, actual save/descriptor-to-entry effects, invalid-input handling, persistence and named activation/calibration limits.

- `source-pin.json`, `candidate.patch`, `source-hashes.json.gz`: exact source identity and four-file scope; unrelated inherited edits excluded.
- `comparison.json`: ordinary before/after economics, actual changed-leaf fills, matching position/journal and descriptor effects.
- `fixtures/`: actual-module probes and mandatory-isolation source reconstruction.
- Final and preliminary logs: successful behavior distinguished from fixture setup failures. No copied live state, credentials, banks or broker responses.
- Independent review: retained separately; no author outcomes supplied to the reviewer.

Large redundant source payloads remain private/reconstructible from Git and are not delivery artifacts. Runtime evidence is a separate future receipt.
