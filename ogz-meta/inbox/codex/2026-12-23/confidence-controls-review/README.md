# Independent review: customer-owned confidence-sizing curve

**Disposition: no blocker reproduced in revised candidate `b2404b3ffebed5b904c050c4710720062a1546c5` within this bounded save-to-sizing review.** Saving the curve publishes it to the next real `OrderExecutor` plan, survives forced and fresh-process reload, and produces the same result through the revised backtest descriptor path. Defaults remain unchanged. No fills, live activation, profitability, or browser/HTTP behavior are claimed.

Assigned question: **How can saving the confidence-sizing curve fail to control or truthfully describe the next entry size?** The base is `5e6ad43834ab3a1f4122be57d065a7b931c9c593`. That base already contains separate equity-denominator and aggregate-admission changes; those were treated as dependencies, not reviewed as this change. The only candidate differences are `core/OrderExecutor.js`, `foundation/ConfigLoader.js`, `config/settings.json`, and `config/internals.json`. No author result fixture or report was read.

The initial candidate was `7e189a4fc6abe835c68620754b1a6c254fe14633`. During review, the parent explicitly notified the reviewer that the backtest descriptor allowlist still refused the new leaves, then supplied the revised candidate. The descriptor subcase therefore was not blind to that notification. The reviewer independently executed the refusal on the original tree and the real descriptor-to-sizing path on the revised tree. The original candidate is not the clean disposition in this report.

| Reviewed path | Revised candidate SHA-256 |
| --- | --- |
| `core/OrderExecutor.js` | `0bff6aeb75d84967ab2a1d370beafe42167aca7b7054919b5a6af5ab4d8d896b` |
| `foundation/ConfigLoader.js` | `1d6fd38678f95dabd4e745d9c3e086ab11a6d5bbaae5b1a0e66f9974cb8b6e65` |
| `config/settings.json` | `c9df48b945e7e5982f233410fd037543f62ece339dd6a46d564f9a46acc16c07` |
| `config/internals.json` | `ee2cdefd6c89132679ce1d721464300a40bf55914436509552c5b40adb24c7ff` |

[source-manifest.json](source-manifest.json) preserves base, original and revised identity, the 856 base-source hashes, and source payload hashes. [candidate.diff](candidate.diff) is the reviewed four-file change; [original-candidate.diff](original-candidate.diff) preserves the initial version. Each execution restored all 856 eligible source files from the pinned base inside mandatory isolation, applied only the selected candidate replacements, and verified the complete hash set before importing production code.

**Execution results:** [base-final.log.gz](base-final.log.gz), [candidate-final.log.gz](candidate-final.log.gz), and [original-descriptor.log.gz](original-descriptor.log.gz) contain complete source pins and behavior records. The final pair completed **19 classified scenarios each**; the original descriptor contrast adds one. Across the final pair, there were **52 actual entry attempts, 51 completed plans delivered to the pre-order capture consumer, and 56 real settings-save requests**. One candidate attempt deliberately selected zero size and was refused before that consumer. [comparison.json](comparison.json) records **197 successful explicit checks**, not a blanket assumption that every boot or order should succeed.

The fixture executes real `ConfigLoader.getSettingsView`, `saveSettings`, atomic disk publication, `load({force:true})`, a new process reload, descriptor loading and validation, `ExitContractManager.createExitContract`, `StateManager` equity/capital readers, `OrderExecutor.executeTrade`, `_buildEntryPlan`, frozen-policy configuration receipts, and sizing log producers. A real injected pre-order gate captures each completed plan and deliberately refuses it before broker or simulated execution. This establishes the next entry plan, not order acceptance or a fill. Fictional credentials are created only inside the disposable namespace; no operator credentials or environment are imported.

With $10,000 synthetic equity and the existing 1% base size:

| Contrast | Observed candidate result |
| --- | --- |
| Original curve, confidence 50% / 75% / 100% | Multipliers 0.5 / 1.5 / 2.5; budgets $50 / $150 / $250, identical to base |
| Save `{min:0.8, max:3.2, base:1.2, pivot:0.4, slope:2}` | Same executor's next 75% plan changes from $150 to $190; 50% and 100% plans become $140 and $240 |
| Force reload and fresh-process reload after that save | Both retain multiplier 1.9 and $190; configuration receipt matches the saved entry plan |
| Independently change minimum multiplier to 2 at 50% confidence | Multiplier 2, $200 |
| Independently change maximum multiplier to 1 at 100% confidence | Multiplier 1, $100 |
| Independently change pivot multiplier to 1 at 50% confidence | Multiplier 1, $100 |
| Independently change confidence pivot to 0.75 at 75% confidence | Multiplier 0.5, $50 |
| Independently change slope to 2 at 75% confidence | Multiplier 1, $100 |
| Valid decreasing curve, pivot multiplier 2 and slope -2, at 100% confidence | Multiplier 1, $100; accepted on both save and boot |
| Large test multiplier 100 | Existing normal 5% ceiling yields $500; log explicitly shows 100% capped to 5% |
| Zero minimum/maximum/base/slope | Save succeeds; entry is refused as `non_positive_order_quantity`, with quantity and size both zero |
| Dynamic sizing disabled, saved curve requests multiplier 3.5 | Flat multiplier 1 and $100; log explicitly includes `(flat profile)` |
| Same saved curve, stock at $10 with configured simulated slippage | $190 pre-rounding budget becomes 18 shares, planned notional $180.09 |
| Same saved curve, short entry | Multiplier 1.9 and $190 planned notional |

All five leaves appear as editable numeric fields in the paper owner's settings view with `next_entry_size_calculation` and canonical settings provenance. On the base they are absent and saving them returns `setting_not_hot_editable`. The existing numbers moved from the internal owner without a default behavioral change. Each candidate plan's frozen policy carries the actual current configuration receipt.

Invalid negative multiplier, nonfinite maximum/slope, wrong scalar type, out-of-range pivot, and inverted minimum/maximum saves are rejected. Disk bytes and configuration receipts remain unchanged for all six requests; a subsequent real plan still uses the prior curve. The stale-revision request also makes no disk or snapshot change. All five missing-field boot cases are rejected at `ConfigLoader`; inverted bounds, negative base, and out-of-range pivot also stop there. These are classified expected configuration rejections, not execution defects.

The original candidate rejects the descriptor's first curve override as unsupported. Revised candidate accepts each of the five exact scalar leaves independently, publishes `descriptor:override:positionSizing.confidenceSizing.<leaf>` provenance, and produces the same multipliers as the paper save cases. The complete selected curve produces $190 in both paths. Descriptor-owned settings remain read-only to `saveSettings`. An inverted descriptor range reaches the same curve validator and is refused; an unknown leaf remains unsupported.

**Causal and reporting limits.** A successful save would be misleading if the executor continued reading the old internal curve, if reload restored older values, or if descriptor calibration used different values. The actual producer/consumer checks did not reproduce those failures on the revised candidate. The initial descriptor refusal was reproduced and is resolved by the revised allowlist.

- The curve controls the confidence multiplier before other sizing rules. It does not override the dynamic-sizing switch, normal ceiling, aggregate admission, affordability, confluence, or quantity rounding. The dollar log immediately after confidence sizing describes that pre-rounding budget. The stock plan's $180.09 is correctly distinct from its $190 budget; neither is asserted to be an executed fill.
- The numeric contrasts are isolated test inputs, not proposed or calibrated trading values. This review selects no new production numbers and makes no profit or safety guarantee across the whole permitted numeric domain.
- The production save owner and its emitted field descriptors were exercised directly. HTTP authentication, server message transport, browser form rendering, actual broker orders, simulated fills, and runtime activation were not exercised.
- No production/shared-doc changes, Git/index mutation, paid call, PM2 action, live broker, or real account/state access was performed. Separate base sizing/exposure repairs were not folded into this curve disposition.

Source references are to the pinned revised tree: the descriptor allowlist at `foundation/ConfigLoader.js:670`; boot validation at `:1814`; editable fields at `:3399`; domain and range validation at `:4303`; save validation at `:4531`; and live per-entry curve consumption at `core/OrderExecutor.js:3530`. The actual plan retains `confidenceMultiplier`, `baseSizeUsd`, `requestedSizeUsd`, `sizeUsd`, quantity, caps, and configuration at `core/OrderExecutor.js:2856`. The scoped diff and source hashes above identify these bytes even if concurrent workspace lines move.

One preliminary fixture run used the default-contract getter where the real producer requires `createExitContract`; it stopped at the existing missing-timeframe policy validation. That harness error is preserved in `paper-setup.log.gz` and was corrected before the successful paper probe. The first full-suite output was truncated by the fixture's immediate process exit while a large JSON receipt was still buffered. Both incomplete captures are preserved and excluded from the disposition; explicit stream draining was added, both suites were rerun, and every final JSON record was parsed and compared. `paper-run-1.log.gz` is the earlier successful paper-only exploratory run.

Reproduce the revised candidate from the repo root; substitute `base` for its comparison or `original_candidate` plus `descriptor:selected` for the original descriptor refusal:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/confidence-controls-review/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/confidence-controls-review/fixtures/source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-23/confidence-controls-review/fixtures/review.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-23/confidence-controls-review/fixtures/source-variant.py \
  candidate node ogz-meta/inbox/codex/2026-12-23/confidence-controls-review/fixtures/review.cjs
```

Compare preserved receipts without importing production modules:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/confidence-controls-review/fixtures/compare.py
```

The comparison reports `checksPassed:197`, `entryAttempts:52`, `actualEntryPlansAtCaptureConsumer:51`, and `settingsSaveRequests:56`. This bounded review is complete. The source/isolated disposition is separate from delivery and runtime activation.
