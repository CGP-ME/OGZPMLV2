# Independent documentation verification — control register reconciliation

**Outcome: no actionable factual correction found in the final proposed additions.** This is a bounded documentation review, not acceptance of all settings, their consumers, customer browser behavior, inherited production changes or runtime activation. Reviewed against HEAD `1a84246b6330a404a19ef881708d2e0fcff36a96` on `codex/archive-legacy-env`; completed `2026-12-16T13:09:58.860999+00:00`.

Read the refreshed root `AGENTS.md` completely (254 lines / 16,744 bytes) and `ogz-meta/Alignment/README.md` completely (233 lines / 12,335 bytes). The earlier parent-verified alignment remains in force. Reviewed the new register text, complete final generator, fixture, packet README, manifest and summary; parsed the entire CSV and descriptor JSON. For the inherited observability catalog, substantive review was limited to this task's two additions at lines 28–32 and 38–54. The parent's staged catalog diff contains exactly those additions.

## Independent checks

I traversed the committed and working canonical JSON independently of `build-inventory.py`, using JSON-pointer keys and excluding booleans. Every numeric path in either version must have exactly one CSV row; each committed/working value, absent marker, difference flag, owner path and provisional status was checked. Neither canonical file contains duplicate JSON object keys. I did not run the author's generator or import a trading module.

| Check | Observed result |
| --- | --- |
| `config/settings.json` numeric union | 2,089 paths |
| `config/internals.json` numeric union | 1,177 paths |
| CSV rows / distinct file-pointer keys | 3,266 / 3,266; no missing or extra paths |
| Explicitly provisional numeric rows | 96; each belongs to an entry-confirmation policy still labeled provisional |
| Working numeric differences | Six, listed below |
| Descriptor fields | 1,540: 1,261 number, 192 boolean, 66 string, 21 array |
| Numeric-row descriptor mapping | 1,260 direct paths, one unique exact source-owner receipt, 13 numeric-array parents, 1,992 unmatched |
| Descriptor metadata and summary families | Every mapped unit, label, declared effect and editable flag agrees with the receipt; family totals and counts agree |
| Current source identity | Both canonical-file hashes and working ConfigLoader hash agree with the descriptor receipt; committed hashes agree with the pinned HEAD |
| Final CSV identity | `d9cbf96fa965fec144edba86ffb3d1edfde0e5cbd5a7af874a26077013b2c781`, matching the final summary |

The six working differences are `entryLogic.sizing.absoluteCapPercent` (`0.15` → `0.075`), `fees.minOrderFee` (`0.75` → `0`), `fees.perShare` (`0.005` → `0`), `fees.safetyBuffer` (`0.001` → `0`), `fees.totalRoundTrip` (`0.005` → `0`), and `positionSizing.maxTotalExposure` (absent → `0.25`). They are visible as inherited working differences. This documentation census neither approves nor activates those inherited differences and supplies no new runtime proof; this review makes no claim that they were absent from a prior activation.

The additional mapping is supported by the receipt's exact owner string: `launchProfiles.paper.confidence.minTradeConfidence=0.5` maps to descriptor `confidence.minTradeConfidence`, whose source is `config:settings.json:launchProfiles.paper.confidence.minTradeConfidence`. The generator requires one unique matching source receipt; it does not infer ownership from equal numbers. The remaining matches are the specifically labeled path/array matches. None establishes all-profile precedence or a successful Save.

## Documented gaps and evidence boundaries

- The EMA gap is supported by `modules/EMASMACrossoverSignal.js:29–38`, its pair construction at 165–173 and signal receipt at 404–410: the strategy defines periods 9/20 in source. `core/ExitContractManager.js:502–517` consumes the saved definition and calculates the same pair. The observed descriptor set supplies no selector for that pair. These two source files match HEAD. Generic indicator-period controls do not turn this source-owned pair into a customer-controlled definition.
- The five confidence-sizing values match `config/internals.json:4–10` and the working consumer at `core/OrderExecutor.js:3481–3492`. The calculation is conditional on dynamic sizing. No `internals.confidenceSizing` field appears in the observed settings view. This supports the stated customer-control gap; it does not establish how the running bot sized any trade.
- The inherited exposure setting exists only in working settings, with its working consumer at `core/OrderExecutor.js:2794–2802`. Neither the setting nor the `maxTotalExposure` consumer is present in HEAD; no descriptor appears in the observed view. Recording this gap does not accept its exposure calculation or deliver the inherited change.
- `ConfigLoader.getSettingsView()` at 4323–4333 enumerates descriptors and marks them editable according to role/run-descriptor state. That flag is not a Save result. The fixture selects paper/bot mode, uses synthetic credential strings and `loadDotenv:false`, enforces isolation before import, and calls the read method without Save. I checked its source and complete saved JSON/stderr artifacts, but did not repeat its execution. No customer round trip, actual strategy response, profitability or loaded-runtime identity is inferred.

The new guidance consistently distinguishes working configurable plumbing from later profitable calibration. It preserves the existing settings and runtime-authorization boundaries. The catalog additions retain source/isolated/customer/runtime distinctions and do not turn the repair batch's delivery into runtime acceptance. The census explicitly covers the two named canonical files; it does not claim every source literal, every nonnumeric choice, every consumer or all possible editing routes has been audited.

## Preservation and source identity

Compared with committed HEAD, root AGENTS, Alignment README and the values register contain insertions only; their prior bytes remain in order without removal or replacement. The catalog comparison also contains only insertions. Its retained pre-batch inherited baseline remains intact in order. Only this task's two catalog additions were evaluated; unrelated inherited catalog additions were not reviewed or approved.

The source identity below records exactly the final review inputs. The descriptor receipt itself records working ConfigLoader `c8343747b7f253bcc9ec051ed9265b0db850070ecb6372862aaacba104b0c52c`, working settings `ab36130be536543100fd4cdf1fe65ac73d36f543d900c142cd805323046137f5` and internals `07298e42eca88f463ba81459919dfd34135aae67bfd86c4540c7568eed06925c`; all three matched disk during review. Settings differ from committed HEAD, as explicitly disclosed. A hash match identifies evidence and does not establish runtime loading.

| Review input | SHA256 |
| --- | --- |
| `AGENTS.md` | `fc5f5f862dee52507ab103872477f41dc77749fcd41ae43c07337637cab2a556` |
| `ogz-meta/Alignment/README.md` | `3eaa689ea6be885831443902178b5c3f2e09c7c2d81bc5766c2ce5b838c0d537` |
| `ogz-meta/inbox/codex/2026-12-10/provisional-values-register/README.md` | `fa65726240f338eb1c4cbfe118def896f9096078488da85c8b0e1682cc6fbc94` |
| `ogz-meta/inbox/codex/2026-12-10/provisional-values-register/current-numeric-inventory.csv` | `d9cbf96fa965fec144edba86ffb3d1edfde0e5cbd5a7af874a26077013b2c781` |
| `ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/README.md` | `1c7866af392ed7635fd3eb1b848e53b375f312ca7592f0960ade79aab7df98ea` |
| `ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/MANIFEST.md` | `1895509aed54caecc566f47d6e7f2edb35674a72eafcf308740ce5485e432285` |
| `ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/build-inventory.py` | `2fda108dd644688b19da27e2d016a03811c66a3fda207f6c2e9afad2d2ee9988` |
| `ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/inventory-summary.json` | `f8a8bd2b09ad6f5c3e66ecbe6a5c120e94f1f50efbc615b0f2f5319930ec2448` |
| `ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/settings-view.json` | `e0129f3075fcbff5ce570afb98a55b7b09b6893d78d72c2dc5427115d9110def` |
| `ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/settings-view.log` | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |
| `ogz-meta/inbox/codex/2026-12-16/control-register-reconciliation/fixtures/settings-view.cjs` | `fe2be7bbcac73c6d718dd0d9e8c7cff85f471afa0adf4ac956bdd5caa27daaa7` |
| Catalog staged candidate (two additions only) | `fd7bd1cf3d8f70e93a11cc773a5483ccaafd67c796929a662ea81ba070303748` |

Only this independent-review.md was written. No production/configuration edit, setting Save, helper execution, runtime operation, index mutation, commit, push or delegated task occurred. No broader source or customer-path audit was performed.
