> **Superseded first candidate:** Independent execution blocked the one-line candidate described below because its write acknowledgment could refer to a record already pruned. The [complete producer repair and actual-caller execution](acknowledgment-followup/README.md) and [independent revised review](../../learning-prune-review/delivery/REVISED-VERDICT.md) supersede that candidate. Root read both complete reports before atomic delivery. Current UPM hash is `6e67b3971fe8e7ca68a5bbf265ed62b9be389aa13c357bed2a6ae606bfe420ac`. Original evidence below remains historical; activation and natural observations are still separate.

# L-02 candidate: preserve promoted rank during capacity pruning

2026-12-24. Authorized file-specific repair after the parent inspected the
original requirement and executed reproduction. Baseline HEAD:
`8efaffb1b1c72ee1d9488009ef463824c46e5ecb`, branch `codex/archive-legacy-env`.

**The one-line candidate is frozen for independent review.** Before correction,
the dedicated fixture completed with 10 failed checks out of 19. The same fixture
passes all 19 checks after correction. A follow-up that fingerprints source files
inside the sandbox also passes all 19. These are synthetic behavior assertions,
not trade counts, profitability measurements or runtime acceptance.

## Exact production change

Only `core/UnifiedPatternMemory.js:633` is changed by this repair:

```diff
-        const statusDiff = (statusOrder[a[1].status] || 2) - (statusOrder[b[1].status] || 2);
+        const statusDiff = (statusOrder[a[1].status] ?? 2) - (statusOrder[b[1].status] ?? 2);
```

The existing declared ranks are promoted 0, neutral 1, learning 2 and quarantined
3. The old expression replaced the legitimate promoted rank zero with 2. Nullish
lookup preserves zero. Status order, recency, age rules, caps, callers, schema and
persistence are otherwise unchanged. No control, threshold, throw, wrapper or
new fallback is added. [Complete scoped diff](candidate.diff).

**The pre-existing unknown-status handling remains.** A synthetic ordinary
unrecognized status still receives rank two, with the same recency tie-break.
The existing snapshot reader accepts that synthetic row before and after this
change. This is a deliberately retained behavior and a separate persisted-record
validation/migration boundary, not a repaired or newly validated legacy schema.

## Actual execution

The fixture runs current real UPM methods, FeatureExtractor, IndicatorEngine,
the registered EMA strategy, RegimeDetector and StrategyOrchestrator. It changes
settings only within the mandatory disposable sandbox, supplies synthetic
credentials and uses small constructed outcomes. No real bank is mounted or
copied. Original host settings retain `learningSizing.enabled=false`, cap 10,000
and save interval 300,000 ms.

| Executed behavior | Before | After |
|---|---|---|
| Four produced statuses, cap 1 | Keeps neutral | Keeps promoted |
| Four produced statuses, cap 2 | Keeps neutral, learning | Keeps promoted, neutral |
| Four produced statuses, cap 3 | Orders neutral, learning, promoted | Orders promoted, neutral, learning |
| Cap 4, equal-rank recency | Pass | Pass |
| Sparse age boundary, dense recently seen record, unseen-age boundary | Pass | Pass |
| New observation/new outcome/prune-and-save at cap 1 | Keep neutral | Keep promoted |
| Persistence-disabled return receipt | Pass | Pass |
| Existing unknown-status rank/recency | Pass | Pass; same behavior |
| Actual indicator-derived EMA sizing after cap-1 prune | Loses exact promoted evidence; 1x | Retains exact promoted evidence; 2x |
| Strategy, direction and ranking; disabled sizing | Unchanged; 1x disabled | Unchanged; 1x disabled |
| Actual timer callback, persisted snapshot, restored ordering | Wrong rank order at cap 3 | Promoted, neutral, learning |
| Restored promoted outcomes | Ten outcomes available at cap 3 | Same ten outcomes available |

The age diagnostic exercises strictly-greater boundaries with a controlled clock:
an old sparse record is removed, a sparse record exactly at max age remains, a
dense old record observed recently remains, a dense unseen record beyond twice
max age is removed, and a dense record exactly at that unseen boundary remains.
Unknown status is tested through the existing reader using a snapshot derived
only from synthetic public-method output. Timer saving uses a sandbox interval
of 20 ms; no production interval changes.

The consumer case obtains all feature values from actual IndicatorEngine output
over synthetic OHLCV history. It uses ten synthetic complete positive outcomes
and a contrasting neutral record. With the existing control enabled only in
isolation, the candidate retains the requested 2x learned multiplier after
pruning. The same actual selected EMA remains buy with public confidence
75.88114754098362. Disabling the control gives 1x. No OrderExecutor call or final
order/budget/journal effect is claimed.

Exact command lines, exit statuses and artifact hashes are in
[execution-receipt.json](execution-receipt.json). The underlying paired command
is identical apart from its output destination:

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/learning-boundary-closeout/pruning-repair/fixtures/pruning.cjs -- node ogz-meta/inbox/codex/2026-12-24/learning-boundary-closeout/pruning-repair/fixtures/pruning.cjs
```

| Run | Exit | Results | Log |
|---|---:|---|---|
| Before the source edit | 1 | [19 checks; 10 failures — member before.json](original-evidence.tar.gz) | [Complete before output — member before.log](original-evidence.tar.gz) |
| After the source edit | 0 | [19 checks; 0 failures — member after.json](original-evidence.tar.gz) | [Complete after output — member after.log](original-evidence.tar.gz) |
| Source-qualified follow-up | 0 | [19 checks; 0 failures and executed hashes — member qualified-after.json](original-evidence.tar.gz) | [Complete qualified output — member qualified-after.log](original-evidence.tar.gz) |

All three executions are retained. The 211-line [pruning fixture](fixtures/pruning.cjs)
was unchanged across them. The third run uses an additional 11-line
[source identity entry point](fixtures/source-qualified.cjs) that hashes the
sandbox's actual source files before loading the same fixture. `git diff --check`
also passed for the candidate worktree.

## Source identity and concurrent work

UPM before SHA-256:
`9c8578cbea0f0951b00cfbf045e75b486703e484620f8f88d4ecf8b79c3b990d`.

Frozen candidate SHA-256:
`0b79d0eb46d330ab43029b0538315ac53a78f10ac9ebeb97c17d2a616e696097`.

The [before manifest](source-before.json) records a clean tracked baseline. The
[post-run manifest](source-after.json) detects the parent's separate concurrent
`StrategyOrchestrator.js` ATR edit, which is not part of L-02. The first paired
fixture did not emit its sandbox consumer-file hashes, so its after-run consumer
snapshot is not claimed to have identical bytes to the before manifest. The
source-qualified follow-up removes that ambiguity for the current candidate
execution: it records UPM's frozen hash above and Orchestrator hash
`3fa33987d5017879b1a5dc73e2e4d47be6345769ded528b0a5a809060a45caf7`.
The parent will stage and review only L-02's authorized change against its pinned
tree; the unrelated ATR source is not credited to this repair.

Host settings SHA-256 remained
`755739207ae7ab2da0f99ffb9790ded88f2d4dc34abb83e70f3d376649cb53ff`.
The candidate production line has not been edited again after freezing.

## Review, delivery and remaining requirements

This is author verification, not independent review. The parent owns independent
review, staged source identity, CHANGELOG/catalog custody, atomic delivery and
any separately authorized runtime activation. This agent did not stage, commit,
push, use PM2, enable learned sizing on the bot or alter shared documentation.

L-01 feature-label matching remains open and unchanged. Crash-window durable
learning acknowledgment, measurement/label-policy provenance, old-bank
migration and restored-record compatibility remain separate original custody
requirements. This timer/save/restore check is not crash/fault recovery proof.
No live bank cap occupancy, historic production eviction, profitable retention,
natural learned boost or customer-visible acceptance is established.
