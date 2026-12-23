**Independent verdict: CLEAN within the pinned active-position ownership delivery scope.** The candidate corrects an independently reproduced producer mismatch. There is a separate existing presentation limit: the current open-position row does not render a strategy label, although the browser panel retains the delivered strategy in its position data.

Review completed 2026-12-23 UTC in the parent-assigned evidence directory dated 2026-12-22. Reviewer: `/root/astra_stop3_source_repair`. Question: How can active-position strategy ownership delivered to the dashboard fail or mislead the operator in production? Candidate tree: `881174048caa0600e24bfcf5820d550a7c305e78`. Base commit: `e11ab451516ca3540d46b6ca9acd23d74b7fc59f`. The only candidate change is `core/StateManager.js:5067`, prioritizing `trade.entryStrategy` before the existing `strategy` and `source` aliases. [Exact diff](candidate.patch).

Only the author's source-pin metadata was read. The reviewer did not read author fixtures, results or conclusions. Governing alignment remained accepted. No production edits, settings changes, runtime operations, broker requests, paid calls, git mutations or subagents were used.

**Source and execution identity.** The isolated launcher copies current working files, which include unrelated inherited changes. [prepare-source-pin.py](prepare-source-pin.py) independently reads the candidate/base Git objects and generates small line edits against those working files. [fixtures/source-pin.json](fixtures/source-pin.json) is private and regenerable; it contains SHA-256 identities for 787 eligible non-Markdown source files, minimal changed-line payloads, and the one-line base contrast. It does not duplicate complete production sources. Markdown is excluded from the executable-source pin because it is not imported by these consumers; this also avoids copying concurrent CHANGELOG work. Before any business-module import, the fixture applies the edits only inside the disposable snapshot and verifies every pinned file. Loaded CommonJS modules and the separately executed browser module are identified in the result files. [Start identity](review-start-identity.json).

All probes ran through `python3 scripts/test-isolated.py`. The fixture used synthetic positions and synthetic prior-version saved records. StateManager.save and a new StateManager's load ran against the disposable filesystem, with the ordinary paper configuration and no behavioral settings overrides. Nonfunctional credential strings satisfied configuration validation; no adapter or network client was constructed. The WebSocket send endpoint and DOM are test doubles. StateManager, its serialization/broadcast code, the OpenPositions module, its registered handlers, its normalization/storage code and its row template are actual pinned production methods.

**Causal path inspected.** Line references here describe the pinned candidate.

- `OrderExecutor._buildEntryPlan` obtains `entryStrategy` from `orchResult.winnerStrategy` (`core/OrderExecutor.js:2782-2802`). Its long and short entry paths pass that field to StateManager.openPosition (`core/OrderExecutor.js:4374-4388,4651-4665`). Those OrderExecutor entry paths were inspected, not executed in this review.
- StateManager.openPosition requires entryStrategy (`core/StateManager.js:1335-1357`) and retains entry context on the trade (`core/StateManager.js:1408-1435`). The fixture executed openPosition for a long canonical-only owner and a short canonical owner with conflicting legacy aliases.
- `_buildScopedDashboardPositions` produces each position's strategy (`core/StateManager.js:4997-5074`). `broadcastToDashboard` places the same rows at both `positions` and `state.positions` (`core/StateManager.js:5117-5120,5170-5200`). The fixture executed setDashboardWs, automatic state notifications and explicit broadcasts, and checked both packet locations.
- The server relay spreads these position objects while adding its connection ownerId (`ogzprime-ssl-server.js:2182-2205`). This is connection routing identity, separate from strategy ownership. The relay was inspected but not started or executed.
- The shipped dashboard HTML references `/js/panels/open-positions.js` (`public/unified-dashboard-v2.html:1141`). Its state_update handler prefers `state.positions`, normalizes each row and stores `raw.strategy` (`public/js/panels/open-positions.js:762-805,923-939`). The fixture executed the full browser module in a VM and delivered the actual StateManager JSON to its real registered handler. `getPositions()` retained the producer's strategy.
- The panel's current row template displays symbol, broker, side, prices, stop editing, PnL and holding time, but no strategy (`public/js/panels/open-positions.js:604-646`). The executed template likewise produced rows without the owner names. This verifies a template/data distinction, not a rendered customer browser session.

**Execution result.** Both candidate and base runs completed without setup failures. Eight snapshots on each source version were compared, with additional retention assertions. [Candidate result](candidate-result.json), [base result](base-result.json), [machine comparison](comparison.json).

| Contrast | Base packet and panel data | Candidate packet and panel data |
| --- | --- | --- |
| New long: entryStrategy=EMASMACrossover, no aliases | null strategy | EMASMACrossover |
| New short: entryStrategy=OpeningRangeBreakout, strategy=older-alias | older-alias | OpeningRangeBreakout |
| Missing market marks, then valid marks | Ownership mismatch remains | Canonical owner remains available in both conditions |
| Save/load plus a new dashboard with no pending-entry cache | Original null/alias mismatch persists | Canonical owner retained |
| Four-unit partial fill of ten-unit position | Original mismatch persists | Owner retained with remaining six-unit position |
| Final fill | Closed row removed; other position retained | Same presence behavior, correct remaining owner |
| Both positions closed | Empty position list | Empty position list |
| Prior-version records with only strategy, only source, empty canonical owner or no owner | Existing alias/null behavior | Identical alias/null behavior |
| Restored record with canonical owner and conflicting alias | Alias wins | Canonical owner wins |

Additional assertions checked that price and entry trade events retain the authoritative owner, projections do not mutate the underlying trade records, closed-position accounting still records the canonical entry owner, and the supported Map/array-pair/object/array-value projection shapes agree. The five synthetic legacy positions had distinct opening times and survived object-form persistence restoration. The two normally opened positions used different symbols and opposite directions.

Compared position identity, symbol, side, notional, scope, mark and unrealized PnL were equal between base and candidate; only the intended strategy values differed. Both top-level and nested packet positions matched, and the real panel's stored ownership matched its received packet at all eight stages on each source version. The primary probe made four real opens and six applied exit fills across the two versions, plus restoration of ten synthetic legacy records. A successful base command means the assertions reproduced the old mismatch, not that the old behavior was correct.

**Operator consequence and limits.** Before the change, a normal position carrying only entryStrategy loses that owner in the dashboard packet; a position retaining an older strategy/source alias can instead be attributed to that alias. A reconnect cannot recover the missing owner from the authoritative packet. The candidate corrects these cases at the packet producer and preserves its established legacy fallbacks. Unknown prior-version ownership remains null rather than receiving an invented owner.

Do not claim that this change adds a visible strategy label to the dashboard row: no such field is rendered by the current template. The verified inspection surfaces are the outgoing positions JSON and OpenPositions.getPositions() data. A visible label would be separate UI work, not part of this candidate review. No new inline defect was found in the one-line candidate.

This review did not execute strategy selection or OrderExecutor's complete entry flow, the live relay/auth/cache fanout, heartbeat timing, a real browser, PM2 activation, broker behavior or public HTTP delivery. It did not establish every possible multi-account/same-timestamp collision or damaged-state scenario. Those are named coverage limits, not evidence of a defect introduced by this change. No source beyond the authorized behavior was repaired.

Exact command, executed once with `candidate` and once with `base`:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner-review/fixtures/source-pin.json \
  --fixture ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner-review/fixtures/owner-flow.cjs \
  -- node ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner-review/fixtures/owner-flow.cjs candidate
```

The matching `candidate-attempt01.command.json` and `base-attempt01.command.json` contain exact argv, exit codes, fixture/pin hashes and elapsed time. Their logs preserve complete output. The pin can be regenerated against a current checkout with:

```sh
python3 ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner-review/prepare-source-pin.py
```

That command reads immutable Git objects and writes only this private review packet. Regeneration may produce different minimal edits if unrelated working files have changed; its target candidate identity remains fixed.

The reviewer wrote only this assigned inbox. [preservation.json](preservation.json) records start/end dirty-file hashes, branch/HEAD and the index-entry hash. The parent owns integration, shared documentation, commit/push and runtime authorization. See [MANIFEST.md](MANIFEST.md) for receipt provenance and artifact hashes.

Delivery: extract execution-evidence.zip for full command/log/result files. The generator accepts the delivered owner commit as an optional argument if the temporary review tree is no longer retained. Original review artifact hashes remain in artifact-manifest.json; delivery packaging hashes are separate.
