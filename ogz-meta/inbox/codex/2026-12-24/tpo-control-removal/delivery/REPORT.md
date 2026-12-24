# OGZTPO unused vote-control removal — candidate evidence

2026-12-24. Trey selected **“Remove unused vote controls and orphan method.”** The coordinator released the exact five-file proposal after activation/source reconciliation through 07:45:46 UTC. The approved patch was applied at 07:49:14 UTC on `codex/archive-legacy-env`, with source base `a70a04a0d64b329194188fa3397fa39e77c4dd8a`. All five resulting files match the previously proposed hashes. This report is the implementer's evidence handoff; independent review, atomic delivery and customer/runtime verification remain with the coordinator.

The complete isolated strategy evaluation arrays match their frozen pre-removal baselines for ordinary long, mirrored short, reduced active confidence multiplier and disabled OGZTPO. The real settings owner removes exactly five descriptors, rejects attempts to save those retired paths without changing its file or revision, and still saves, refreshes and reloads the active confidence multiplier. Existing OGZTPO integration tests pass. Two other pipeline-test assertions fail identically before and after; they were preserved and were not repaired in this lane.

**What changed.** The [approved patch](proposed-removal.patch) removes these settings, their ConfigLoader descriptors, their dedicated integration normalization, and the unused `OgzTpoIntegration.getVotes()` method:

| Retired path under `strategies.OGZTPO` | Previous value |
| --- | ---: |
| `voteWeight` | 0.25 |
| `confluenceBonusStrength` | 0.1 |
| `modes.conservative.voteMultiplier` | 0.8 |
| `modes.standard.voteMultiplier` | 1 |
| `modes.aggressive.voteMultiplier` | 1.2 |

The patch also removes the unused vote-weight startup/summary exposure and adjusts existing tests that called the orphan method to assert the existing signal-expiry method. No Jest test case or suite was added. The change is five files, 15 insertions and 75 deletions; `git diff --check` completed without errors.

The active integration update, filters, freshness, dynamic levels and state methods remain. Current owner points are `core/OgzTpoIntegration.js:100`, `:127`, `:225`, `:409`, `:421`, `:434` and `:512`; editable descriptors and Save ownership are `foundation/ConfigLoader.js:3735`, `:4467` and `:4488`. The registered strategy still calls integration `update()` and scores signal strength through `strengthConfidenceMultiplier` in `core/StrategyOrchestrator.js:1817–1877`. Neither that file nor either oscillator implementation changed. The baseline tracked-caller check found no production caller of the removed `getVotes()`; the affected current callers were in the existing integration tests.

Parsed `config/settings.json` is exactly the pre-removal document with those five leaves deleted. Every other setting and the revision remain equal. This preserves the active confidence multiplier 10; mode strengths 0.03/0.02/0.01 and zone requirements true/false/false; dynamic-level multipliers 2/1.5/1; oscillator lengths 20/25/20, lag 4, history 200 and TTL 0; confluence/entry-confirmation, pipeline and exit settings. Existing MTF score multipliers 1.12 and 1.08 are unchanged. This is mechanism verification, not parameter calibration.

**Actual-method results.** [comparison.json](comparison.json) records the full comparisons. Archive members `baseline/*.json` and `after/*.json` retain complete decoded receipts, source manifests, state/journal/transport evidence and logs. `compare-after.py` compares full receipts and rejects any difference outside explicitly named removed fields, source hashes, configuration/policy provenance or nondeterministic identifiers.

| Input / control | Bars / evaluations | Result before and after |
| --- | --- | --- |
| Synthetic TPO wave, active multiplier 10 | 60 / 46 | One long entry; confidence 79.65032625246103%; 15 shares at 111.66354499254577; size 1674.9531748881866 USD |
| Mirrored wave, active multiplier 10 | 60 / 46 | One short entry; confidence 79.650326252459%; 13 shares at 128.32806274857623; size 1668.264815731491 USD |
| Same wave, active multiplier 1 | 240 / 226 | No entry or saved position; final HOLD |
| Same wave, OGZTPO pipeline disabled | 240 / 226 | No entry or saved position; final HOLD |

All four process exits were 0 and all four decoded error fields were null. Every evaluation and every bar/position/pending sequence is exactly equal to its corresponding baseline. The two entry cases preserve entry instructions, confidence/scoring attribution, indicators, quantities/units, dynamic exit-contract content, risk gates, saved custody and reload. Saved long initial/current stop remains 110.23505772435144; saved short initial/current stop remains 129.75512224338905. These are saved position stops; they should not be confused with raw signal-price dynamic levels.

The full saved policy is not byte-identical: removing settings changes `configuration.fingerprint`, `configuration.settingsHash` and `policyHash`. Those three policy differences are recorded explicitly. Full entry/journal/transport receipt differences also include the generated order, trade and decision identifiers and the corresponding configuration/policy provenance. All actual receipt differences are retained in archive member `after/full-receipt-differences.json`; none was silently discarded. Of the 68 or 69 loaded repo sources per run, only `core/OgzTpoIntegration.js` and `foundation/ConfigLoader.js` changed. Settings were read through the actual owner and have separate identity receipts.

The frozen baseline's additional `tpo-unused-controls` contrast doubled all five retired values and produced exactly the same full evaluations and sequence as its ordinary baseline. It is intentionally a **before-only** contrast. Reintroducing removed settings into the candidate is not the post-removal contract; actual Save rejection and field absence establish that contract.

**Real settings-owner results.** The pre-removal fixture exposed 35 OGZTPO fields and applied ten retired-control change/restore saves plus two active-strength saves. The candidate exposes 30 fields. All 30 retained descriptors, values, source labels and editability flags exactly match the filtered baseline and the fresh reload. The integration has no `getVotes` method or prototype member and no retired normalized fields. Each retired Save returned `success:false`, `saved:false`, `applied:false`, `reason:setting_not_hot_editable`; file SHA and configuration receipt/revision remained unchanged. The active `strengthConfidenceMultiplier` saved 10→1→10, reached the real integration refresh, and survived a fresh ConfigLoader load. These assertions ran through `fixtures/settings-contract-after.cjs` in mandatory isolation.

**Existing-test classification.** [existing-tests-comparison.json](existing-tests-comparison.json) retains the exact failure blocks and command/log references. With a synthetic dotenv file in the disposable sandbox, both original and candidate runs report **19 passed, 2 failed, 21 total**, and `test/ogz-tpo-integration.test.js` passes in both. The two identical failures are:

- `test/strategy-orchestrator-pipeline-toggles.test.js:109`: CandlePattern's missing-toggle assertion expects a throw that does not occur.
- `test/strategy-orchestrator-pipeline-toggles.test.js:170`: a NoWick configuration containment assertion expects fields absent from the module's `cfg` object.

The baseline replay restores only the five pre-removal source/test bytes inside the disposable snapshot, verifies their hashes against `a70a04a0`, and runs the same existing tests. No host file was restored or changed by this comparison. The exact failure blocks are equal. These are inherited test outcomes, not a claim that those unrelated strategies were investigated or repaired. The pipeline suite is not all green.

Two earlier test bootstrap attempts are also preserved. The first lacked synthetic credentials; the second supplied synthetic process-environment strings. Both failed because the existing tests call default ConfigLoader loading, whose credential owner is dotenv rather than process.env (`foundation/ConfigLoader.js:2364`). The successful bootstrap uses a fixture-created synthetic `.env` only inside mandatory isolation. Normal Jest `globalSetup` and `setupFiles` are retained. No real credential or host environment was used.

**Exact candidate identity.** The [source identity receipt](source-identity.json) includes line/byte counts, unchanged active-source hashes, the settings semantic check, baseline custody verification and scoped diff identity.

| File | SHA-256 |
| --- | --- |
| `core/OgzTpoIntegration.js` | `dabb9afcf466916ad88fdcd98de44adc7e41c99174a9387c39ba22635947f93a` |
| `foundation/ConfigLoader.js` | `5cc02f58b4e4d7491302d4083a672efee4c79e208e6e466775fea8edfc8fe054` |
| `config/settings.json` | `c17e76cd9688589df057f7fc9338986254eb1bdfee80bbdd2fd91c006c64dc86` |
| `test/ogz-tpo-integration.test.js` | `34c51410c47da647e60e4798bccfb8bd882c1089a80967ae08b772b682d0d7b2` |
| `test/strategy-orchestrator-pipeline-toggles.test.js` | `1b29c8151ecc41113f9d5b248e129cf8584e8fa4592c96057dbe96884cb22f0e` |

Approved proposal SHA-256: `e58110061d09a14cd393a8de9f6147386e5043592519f89f16e2a3f02fa50c2a`. Applied scoped Git diff SHA-256: `f2f13c0c590b8a51fe15601165350b841477ac8592bfa3ef1c6b41e058288f07`.

**Reproduction and evidence custody.** [MANIFEST.md](MANIFEST.md) identifies every member of [tpo-control-removal-raw.tar.xz](tpo-control-removal-raw.tar.xz), including full report history, commands, fixtures, raw/decoded results, failed attempts and hashes. Archive member bytes were compared directly with their preserved originals. The original 20-file baseline manifest still verifies unchanged. The archived `README.md`, `COMMANDS.json` and proposal manifest describe the earlier, then-unapplied preparation phase; this report and `after/application.json` record the subsequent authorized application.

Run from `/opt/ogzprime/OGZPMLV2` after restoring archived fixtures to their packet-relative locations, with the candidate source hashes above:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs OGZTPO tpo-wave 100000 baseline
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs OGZTPO tpo-wave 100000 mirror
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs OGZTPO tpo-wave 100000 tpo-strength
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/loop-probe.cjs OGZTPO tpo-wave 100000 disabled
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/settings-contract-after.cjs -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/settings-contract-after.cjs
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/run-existing-focused.cjs -- node ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/fixtures/run-existing-focused.cjs
```

The existing-test pre-removal replay command, all original commands, exit codes and fixture hashes are retained under archive `after/*.command.json`. `run-after.py` is host orchestration only: it imports no trading modules, invokes the mandatory isolation launcher and preserves exclusive attempt files. `compare-after.py` imports no production code and checks stored receipts. The fixture's whole-loop receipt captures execution errors independently of process exit, which is why this report checks both.

**What was not done and remaining limits.** No staging, commit, push, shared-doc change, PM2 operation, provider request, production Save endpoint call or actual browser check was performed by this subagent. The approved source/config file edits are applied locally; this does not establish which cached configuration a running process uses. The coordinator owns independent review and actual activation/customer evidence. No working control was added or calibrated, no volume-evidence admission policy changed, and no other oscillator copy or strategy assertion was repaired.

The replay uses synthetic candles, native indicators, empty isolated pattern memory, actual TradingLoop/Orchestrator/OrderExecutor methods, paper simulated execution, and saved/reloaded state/journal receipts. Session-router/queue ingress and real provider fills are not exercised. Transport payloads are captured by a fixture recorder, not a browser. The loop stops after the first position: dynamic exit-contract production and saved custody are verified; a completed exit is not forced and final exit execution is not claimed. Existing behavior preservation outside these inputs is supported by the narrow source diff, not an assertion of exhaustive runtime coverage.

**Assumptions.** The coordinator's relayed removal decision and exact write release are authoritative. The original setting values remain provisional; no profitability or optimality assumption is made. Unrelated tracked coordinator documents and unrecognized untracked files were preserved.
