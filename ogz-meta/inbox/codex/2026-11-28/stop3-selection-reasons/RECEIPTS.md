# Stop 3 selection explanations

Trey authorized beginning this repair after the original-confidence receipt repair. The scope is accurate winner/loser explanations. Changing tie-break policy or activating PM2 is separate.

Base: `46b901eb2bad1a0ac51c58231bfcd18c483396b8` on `codex/archive-legacy-env`.
Final reviewed source candidate: `b2af8cadc45898d902bb75a61ff5a8336e5a6c07`.
The initial candidate `4b201e450381d0e9f8c8f1a35caa068c7419cb0c` is superseded.

## Producer and consumer

The selector sorts candidates by uncapped ranking score and chooses the first qualifying candidate. Before this repair, TradingLoop reconstructed candidate rejection by comparing strategy names and labeled every nonmatching name `Lower confidence than winner`. That was false for exact ties, misleading for capped public scores, and referred to a nonexistent winner when nobody qualified.

The selector now records `rejected` and `rejectReason` on each candidate while it owns the exact candidate identity, qualification result and uncapped scores. It distinguishes threshold exclusion, equal ranking scores resolved by the existing candidate order, and lower ranking scores. The selected candidate has `rejected: false` and a null rejection reason. Both candidate-return paths carry those facts. Earlier gate-filtered candidates keep their existing reasons.

The shared entry/autopsy serializer copies these existing-schema fields. Its unused winner-name argument and both active caller arguments were removed. The autopsy normalization-error path preserves the producer's rejection flag and raw candidate; its outer reason still reports the explicit normalization error. No throw, default, fallback, eligibility rule, module or configuration setting was added.

Pinned final coordinates: `core/StrategyOrchestrator.js:2817–2839` owns the selection annotations; the HOLD return carries them at 2862 and the selected-result return at 3027. `core/TradingLoop.js:333–343` is the shared serializer, called by autopsy at 406 and entry at 1818. Its visible error record is at 407–415. The existing schema accepts the fields at `core/dto/DecisionLedgerSchema.js:51–57`. Journal bridge, journal and replay consumers preserve competing-strategy objects.

The final two-line revision uses membership in the existing qualified list for the threshold explanation, avoiding a second reconstruction of qualification and establishing that the tie/lower-score branches have a winner. All selection calculations remain unchanged.

## Actual isolated behavior

[Machine-readable evidence](behavior-receipt.json) and [source identity](source-identity.json) distinguish the pinned candidate from inherited working-tree changes. The [fixture](fixtures/observe.cjs) uses synthetic strategy callbacks through the actual public registration API, then executes the real `StrategyOrchestrator.evaluate`, both TradingLoop receipt methods, existing schema and autopsy writer. The callback boundary is deliberate: this checks selection and recording, not built-in signal generation.

Eight cases were observed before and after in both the shared-source snapshot and a sandbox overlay of the pinned source:

| Case | Observed result after repair |
| --- | --- |
| Unequal qualifying scores | The loser records its lower ranking score and the winner's score. |
| Equal scores | The loser records an exact tie resolved by existing candidate order. |
| Reversed equal-score input | The existing winner changes with order; the receipt explains that fact. |
| No qualifying candidate | HOLD with no winner; every candidate records threshold exclusion. |
| Below-threshold competitor beside a winner | Threshold exclusion is recorded instead of an invented comparison. |
| Both public confidence values capped at 1 | Actual ranking scores 1.3109999999999997 and 1 are distinguished. |
| Earlier contract-confidence rejection | RSI's original 50%-versus-60% gate reason is preserved. |
| No signals | HOLD and empty candidate arrays remain empty. |

All four final helper commands exited 0. Complete returned decision objects compare identically before/after after removing only the two newly recorded fields on `allResults` candidates. This includes action, direction, winner, confidence, attribution, confluence, sizing, exit contract, fanout and existing reasons. The comparison is performed separately in each source lane; inherited source differences are not represented as this repair's changes.

Entry and autopsy candidate records agree, the schema preserves their outcome fields, and recording does not mutate the selector output. The existing autopsy writer persisted the synthetic observations and an explicit normalization-error record; read-back values match. Full output was inspected, including normal initialization, contract logs and the error assertion. No unexpected runtime exception or warning was hidden by piping output. No Jest was added or run.

The launcher was used for every module execution:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-11-28/stop3-selection-reasons/fixtures/observe.cjs \
  -- node ogz-meta/inbox/codex/2026-11-28/stop3-selection-reasons/fixtures/observe.cjs after
```

Before and pinned-source runs additionally supplied their explicit `--fixture .../fixtures/*-source.json` capsule and passed that path after the phase argument. Each capsule's contents were hash-checked and overlaid only inside the disposable namespace before any production import. They replace the 19 inherited dirty source/config/test paths for pinned runs, or the two owned source files for the captured working-before run. The sandbox used synthetic credentials and a fixed synthetic clock. Operator state, credentials, PM2 sockets and network were excluded.

## Review and delivery boundary

The previously fully aligned independent Astra reviewer refreshed all 76 required guidance-file hashes, including Mercury usage and rules, before task release. Its first source review was independent of the implementation narrative and receipts. It then checked the final two-line revision and reproduced the supplied source identities, outcome matrix and complete decision comparisons. Its final source outcome was no_break_found, with no blocking issue in the scoped behavior evidence. Two factual prose corrections were applied before delivery. This uses Trey's explicit clean-Astra exception while Mercury review remains unreliable; it is neither a Mercury verdict nor a full-panel vote. [Completed review and limits](astra-review.md).

Only the owned producer/consumer change, fixture, curated receipts and detailed CHANGELOG entry are delivery scope. Twenty inherited tracked modifications remain outside this commit. Private source capsules, full synthetic output, raw process/state captures and unrelated work remain local. Final source, fixture and receipt hashes are in `source-identity.json`.

The read-only [activation preflight](preflight.json) at 21:59:41 UTC found all four processes online with matching canonical launch environments, paper mode, no saved open positions, and no unexplained drift across the 58-file activation manifest. Only the two repaired source files differ from the previous activation; canonical configs match. There were 1,229 closed records, no pause, and the router remained crypto/TARGET_ACTIVATED with entries unfrozen. These are observations at that time, not a restart or a complete live-runtime acceptance claim.

The repair is not activated by this delivery. A separately approved restart and fresh natural paper receipts remain required. This fixture does not submit an order, prove a fresh entry journal, establish profitability or complete Stop 3. The desired higher-timeframe-confluence/upside tie-break policy is still a separate trading decision; the receipts now expose the current order-based tie behavior honestly.
