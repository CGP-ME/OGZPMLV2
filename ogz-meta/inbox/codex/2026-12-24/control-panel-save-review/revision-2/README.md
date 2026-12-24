# Independent timing-display correction review

**Clean scoped candidate disposition.** The candidate resolves CP-SAVE-1 in the executed field badges, change-review badges and timing filters. The original failing review remains frozen in the parent directory. This is isolated candidate evidence; it does not establish delivery or corrected public-browser rendering.

Question: do visible timing badges and filters agree with the owner's effect descriptor for saved settings?

The source-only candidate is the parent's `stop3-customer-browser/fixtures/apply-timing-candidate.cjs`, SHA-256 **`90da05d1a154418f87050e295e3fc7e8fba6f4c4e39d5fc5951e1adcff80102f`**. I read that script completely, without author outcomes. It requires mandatory isolation and demands exactly one match per replacement. It changes only the panel's classification/rendering/filter expressions. The generated candidate `public/js/panels/configuration-settings.js` hash is **`11ac23938315a81693ab16b7eb2723f73d153c266a46d170d98d9b6d656983d6`**, against base **`cc187751605195eae2a9afbd69e56c90061bf59259a50413f15a300ca0ea6c43`** at `e2a0f090a62105f58d12985b1680b22f51936038`. Save transport, revision/hash checks, drafts, validation and confirmation code are unchanged.

Independent base and candidate executions both exited 0. The evidence classifier distinguishes expected base defects from command completion: base has two mixed-scope mismatches; candidate has none. Each executes five real descriptor cases plus four source/application assertions. All values and descriptors come from the current production ConfigLoader view, not invented replacement effect rules.

| Actual owner descriptor / example | Base | Candidate |
|---|---|---|
| `next_EMASMACrossover_observation_and_new_trade_reversal_policy`; EMA fast period | “New trades only”; New trades filter only | “Next evaluation / New trades” in field and review; both filters |
| `new_trade_exit_policy_and_next_entry_consistency_budget`; EMA tier-1 profit tier | Same misleading exclusive label/filter | Both scopes in field, review and filters |
| `next_entry_decision`; minimum confidence | Next evaluation only | Next evaluation only |
| `new_trades_only`; EMA maximum hold | New trades only | New trades; still only that filter |
| `next_pattern_memory_operation`; save interval | Lifecycle / scheduled only | Lifecycle / scheduled only |

The first mixed case also executes a real changed Save through the panel and ConfigLoader: period **9 → 10**, owner/revision/hash preserved, writer returns saved/applied/changed, displayed value and full identity equal the reply. An already-created production EMA consumer reads **10 on its next observation**, with no entry. The post-Save candidate badge is “Next evaluation / New trades.” No new timing delay or trading policy is added.

This follow-up uses the independent review's small DOM harness and a synthetic transport adapter directly joining the panel to the actual ConfigLoader. It does not repeat the relay/authentication suite: those production paths are unchanged and were exercised in the initial review. Field visibility is tested by dispatching the real search/filter handlers and inspecting the resulting input nodes; change-review labels come from the real review renderer. A current restart-effect descriptor is absent; no fictional production restart control is added. CSS layout, browser accessibility behavior, and a post-delivery public browser receipt remain outside this isolated result. The earlier live browser Save was explicitly a no-op, and that limit remains.

Reproduction from the pinned base bytes, once for each `base` and `candidate` argument:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/fixtures/source-pin.json --fixture ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/revision-2/fixtures/review.cjs --fixture ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/apply-timing-candidate.cjs -- node ogz-meta/inbox/codex/2026-12-24/control-panel-save-review/revision-2/fixtures/review.cjs candidate
```

Exact output is in `base.log` / `candidate.log`, parsed results and loaded-source hashes in `base-result.json` / `candidate-result.json`. The fixture validates base inputs and the candidate script hash before applying it solely inside the disposable workspace. No production, Git, runtime, shared-document or real policy writes occurred.

Harness attempts are retained separately. The first stopped on a review-toggle DOM lookup after a previous case left that view open. A subsequent label comparison was too strict about the harmless ordinary “New trades only” versus “New trades” wording; the final check accepts either for the actual single-scope descriptor and flags only the two real mixed-scope omissions. Neither harness correction changes the candidate's clean disposition or the initial CP-SAVE-1 finding.
