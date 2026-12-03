# Per-evaluation decision trace timeframe

The post-restart COIN trace `candle_1796311980869_4hduso` analyzed and handed off a 1m BUY, but its `STRATEGY_DECISION` and `DECISION_AUTOPSY` trace notifications said 15m. Both callers omitted their event timeframe, so the unchanged `TraceSpine` filled it from the shared boot context. The separately named `LAST_PRICE_INFLUENCE.sourceTimeframe` and `activeTimeframe` fields have different meanings; these two decision notifications use the same canonical `timeframe` field as execution.

Before editing, a read-only exact-trace lookup found one saved autopsy at `logs/decisions/autopsy_2026-12-03.jsonl:4801`: COIN, 1m, paper, BUY, execute, EMASMACrossover. Its raw line SHA256 is `becf8a24d37662f1761d2f3a0e813cfc91b80066c6c30661f32fcea5adb31945`. [persisted-autopsy.redacted.json](persisted-autopsy.redacted.json) retains the identifying scope fields without copying the account identifier or raw journal. This agrees with the retained 1m execution receipts for `SIM_1796311981183_0exzs3`.

The production change adds exactly two properties in `core/TradingLoop.js`:

```diff
 emitTrace(this.ctx, 'DECISION_AUTOPSY', {
+  timeframe: record.timeframe,
 emitTrace(this.ctx, 'STRATEGY_DECISION', {
+  timeframe: analysisTimeframe,
```

The complete parent-staged diff is [candidate.patch](candidate.patch). No shared trace fallback, trading policy, decision, execution sizing, persistence rule, default or throw changed. Applying precisely these two additions to the preserved working source reconstructs the current working bytes exactly; inherited edits remain intact.

[fixtures/emitters.cjs](fixtures/emitters.cjs) calls actual `TradingLoop._analyze`, `_writeDecisionAutopsy`, the real `TraceSpine` subscriber path, and the real autopsy file writer inside `scripts/test-isolated.py`. Market data, strategy results and runner scope are synthetic inputs. The execution boundary records the BUY request and explicitly returns unsuccessful; it creates no orders or fills. The fixture asserts both the trace envelope and nested fields, the saved autopsy, orchestrator input, decision ledger and execution handoff timeframe.

| Evaluation/caller timeframe | Shared boot timeframe | Before trace notifications | After trace notifications | Saved autopsy before/after |
|---|---|---|---|---|
| 1m BUY evaluation | 15m | Both 15m | Both 1m | 1m |
| 5m BUY evaluation | 15m | Both 15m | Both 5m | 5m |
| 15m BUY evaluation | 15m | Both 15m | Both 15m | 15m |
| 30m exit-only autopsy caller | 15m | Autopsy 15m | Autopsy 30m | 30m |

The [before receipt](before.json) and [after receipt](after.json) both exited 0 with the identical fixture and eight unchanged support-source identities. The before run expressly asserts reproduction of the defect. After normalizing fixture trace IDs, a receipt comparison permits only the two corrected trace timeframe fields to differ. Analysis, saved record, action, decision ledger, handoff and captured return scope stay unchanged.

The parent pinned production candidate tree `d60aa838c0cae75219b9877bfad94e6b2145b700` against base `f2d36865f055ecde9949e1cf7b749f4c027fa173`. A third isolated invocation supplied that exact TradingLoop payload through [fixtures/candidate.cjs](fixtures/candidate.cjs); the wrapper replaces only the disposable sandbox copy before production imports. [candidate.json](candidate.json) passed the same cases with identical outcomes. All other named dependencies retained their explicit working-source hashes, so this is a candidate-TradingLoop check with working dependencies, not a whole-tree replay or claim of full candidate-tree equivalence.

Working TradingLoop SHA256 is `65fe4c168fcf383bcd3778169278f9c8d534a30fcce3a232cda5bd1c8cf9e2aa`; parent-staged TradingLoop SHA256 is `5d0ea471490a4b49b0fcb6ff51e16d6044f5685f785768c7168df76479245a7f`. Their difference includes preserved inherited edits and existing property order. [source-manifest.json](source-manifest.json) identifies both sources, the Git blob, fixture, receipts and private logs. Exact invocation arguments are recorded in each receipt. To recreate the private candidate payload, extract the manifest's candidate Git blob into `private/fixtures/TradingLoop.candidate.js`; that source is deliberately excluded from publication.

Small publication set: this README, the redacted saved-autopsy receipt, `before.json`, `after.json`, `candidate.json`, `source-manifest.json`, `candidate.patch` and the two small fixture entrypoints. Full stdout/stderr, inherited source preservation and copied candidate source remain under `private/`. This verification does not certify the strategy detector, actual fills, every trace producer or new runtime activation. The author performed no staging, commit, push, restart or provider call; the parent owns independent review and delivery.

[Independent Astra review](REVIEW.md) found no blocking regression in the pinned two-field candidate. It separately names the unchanged failure-event labels, evaluation-versus-position scope, and the need for fresh natural runtime proof. The review preceded delivery and used current producer/consumer source evidence without the author's conclusion.
