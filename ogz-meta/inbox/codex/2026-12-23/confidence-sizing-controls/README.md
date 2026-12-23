# Customer-owned confidence sizing curve

2026-12-23. The existing confidence-to-size curve had no customer settings descriptors and lived under internals. Its five save requests returned `setting_not_hot_editable`. The existing executor now reads those same values from `config/settings.json:positionSizing.confidenceSizing` on each new entry. The obsolete internals owner is removed; no fallback alias or second curve exists.

| Control | Preserved value | Meaning |
| --- | ---: | --- |
| minMultiplier | 0.5 | Lower bound on the confidence size multiplier |
| maxMultiplier | 2.5 | Upper bound on that multiplier |
| baseMultiplier | 0.5 | Multiplier at the configured pivot |
| confidencePivot | 0.5 | Confidence fraction at the pivot |
| multiplierSlope | 4 | Change in multiplier per unit of confidence fraction |

The unchanged formula clamps `baseMultiplier + (confidence - confidencePivot) * multiplierSlope` between the configured minimum and maximum. This is a sizing rule, not a claim that a strategy's score is a calibrated win probability. Existing base allocation, strategy/confluence contributions, equity basis, rounding and position/book limits remain separate and visible. Existing values are preserved and uncalibrated.

ConfigLoader exposes each numeric leaf through the existing settings view/writer and validates it before it becomes active. Minimum, maximum and base are finite nonnegative values; pivot is 0..1; slope may be any finite number. Minimum cannot exceed maximum. Invalid customer saves leave the file/revision unchanged. Existing boot validation reports malformed external configuration; no new throw or execution-path guard was added. A zero curve is an explicit customer choice and the existing planner refuses nonpositive quantity. No invented profitability threshold or arbitrary new ceiling is imposed.

The five same canonical leaves are allowed in typed backtest descriptor overrides and retain descriptor provenance. The entry executor consumes that effective configuration. The writer still does not mutate a descriptor-owned run. This patch adds no new arbitrary-parameter CLI flag or Matrix sweep axis.

## Actual behavior evidence

`source-pin.json` identifies the base/candidate trees; `candidate.patch` is the exact four-file change. The base includes the separately reviewed equity and aggregate repairs and excludes unrelated inherited changes. `source-hashes.json.gz` covers all 856 eligible source files. Each exact-source isolated execution verifies those hashes before imports.

- Seven real entries each on base and candidate: ordinary long/short economics are unchanged; all five customer saves were refused before and accepted after. At 80% confidence, changing each leaf produces actual multipliers 2, 1, 2.2, 1.3 and 1.1 and respective fills $195.0975, $95.0475, $215.1075, $125.0625 and $105.0525. These are synthetic $10,000-account/$5-stock demonstrations, not recommended sizes.
- Every candidate entry traverses OrderExecutor, active StateManager, ENTRY journal and state save/reload. The journal's sizing object equals the position ledger and final executed notional.
- Seven malformed-boot contrasts and nine writer attempts distinguish invalid values from permitted negative slope/zero curves. Reload preserves saved controls and the obsolete internals path is absent.
- Five descriptor-driven real entries produce exactly the same sizing objects and fills as the corresponding paper-owner saves. Before the allowlist correction, the descriptor rejected the leaf as unsupported.

The final successful logs are `exact-base.log`, `exact-candidate-final.log`, `domain-final.log` and `descriptor-after-3.log`; `comparison.json` records the direct comparisons. Earlier fixture-only errors are preserved: JSON omission of undefined values, reset synthetic credentials, a backtest freshStart reload assumption and a missing supplied replay clock. They are not candidate defects and are not counted as successful runs. Tests use the mandatory namespace launcher; no Jest test was added.

Independent review and delivery state are recorded below when completed. No production activation, natural-entry observation, browser Save/render or profitability calibration is established by these isolated checks. Configuration revisions advance settings 26→27 and internals 16→17; both actual configuration hashes must be reconciled during authorized activation. Unrelated dirty source remains preserved.

## Independent review and reproduction

[Independent Astra review](../confidence-controls-review/README.md) found no blocker on revised candidate b2404b3 within 19 scenarios per final variant, 52 actual entry attempts, 51 captured plans and 56 settings saves. It independently proves force/fresh-process reload, invalid saves/boot, cap/flat/zero behavior and descriptor provenance. Its pre-order boundary deliberately refuses fills; the separate author executions above establish actual simulated entry/state/journal economics. The parent's descriptor-gap notification is disclosed as a limit to blindness for that subcase. Review uses Trey's Mercury exception without a paid call.

`synthetic-evidence.zip` retains repo-relative source/commands/results/fixtures and both review histories, excluding redundant source payloads and private indexes. Extract it at the repo root to reproduce. Run `python3 ogz-meta/inbox/codex/2026-12-23/confidence-sizing-controls/fixtures/prepare-source.py` to reconstruct exact review trees from published anchor 050334ac plus the separately delivered equity/aggregate patches, using only a private index. Then `fixtures/run-check.py base` or `fixtures/run-check.py candidate` invokes the mandatory launcher. The independent review's `fixtures/build-source.py` reconstructs its three hash-checked variants; its README supplies execution commands. These recipes do not modify shared working source/index or runtime.
