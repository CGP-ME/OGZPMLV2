# Matrix stop input receipt — proposed correction

Date: 2026-12-01. Status: proposal for parent verification; no source edits or new execution. Scope: `tools/matrix-sweep.js` only. Source identities and reading ranges are in `SOURCE-PINS.json`. The earlier implementation and nonzero acceptance packets remain immutable.

The smallest correction is to report the stop input from the existing worker `runtimeSnapshot.config`, while preserving the generated trial and canonical baseline as separate facts. No worker helper, ConfigLoader, strategy, policy, override, or native report change is needed.

## Producer and consumer evidence

| Evidence | What it establishes |
| --- | --- |
| Current Matrix `398–404`, `557–599` | `lockedSL` is the magnitude of the canonical file stop. A confidence-only trial requests no stop override, but `config.sl` and the generated name use that baseline. The name exists before the dataset's declared settings are merged. |
| Current Matrix `622–658` | Declared settings are merged first and generated overrides replace matching keys. The existing ConfigLoader snapshot uses the exact child environment and normal dotenv behavior. This already supplies the resolved worker config and its fingerprint. |
| Current Matrix `727–748`, `964–1056` | `buildWorkerResult` incorrectly copies `config.sl` into `stopLossPercent`; JSON, CSV and console propagate it. |
| Pinned ConfigLoader `869–873`, `994–1014`, `1121`, `1302–1304`, `2300–2349`, `2384–2403` | ConfigLoader owns configuration resolution, applies typed descriptor overrides after profile overlays, validates, freezes and returns the resolved config. Matrix does not need another resolver. |
| Current Lab `223–253`, `481–498` | Lab copies the stop scalar, original config and worker receipt. Its text displays the name as an identifier; it does not parse the embedded stop token or perform stop arithmetic. |
| Current integrity `511–527`, `576`; bounded tracked search | Integrity uses names for diagnostics, not stop decisions. No stop/name parser was found in the tracked tools/core/scripts search or the relevant harvest consumer. No downstream production edit is established. |
| Pinned ExitContractManager `988–1011`, `1067–1093`; PolicyBuilder `192–205` | Final trade contracts may use signal geometry and volatility adjustments. The generic configured input cannot be advertised as every frozen trade stop. |

The saved actual bundle trial is `RSI_lockedsl0.8_def_c10`. Matrix reports `0.8`, while the effective descriptor requests `exitContracts.RSI.stopLossPercent=-10`; all four actual close rows and frozen contracts carry `-10`. This is a presentation defect, separate from the reconciled quantities, fees, net and flat final positions. See the unchanged `../nonzero-acceptance/UNRESOLVED-PRESENTATION.json` and `EVIDENCE-INDEX.json`.

## Exact proposed behavior

1. Immediately after the existing `runtimeSnapshot` resolves, read the exact selected strategy path `exitContracts.<strategy>.stopLossPercent` from `runtimeSnapshot.config`. Retain its signed value. Add a small non-secret `workerEnv.stopInput` receipt containing `path`, `scope: "strategy_configuration_before_trade_contract"`, `resolvedPercent`, the ConfigLoader source for that path, `canonicalBaselineMagnitudePercent` from the existing `config.lockedSL`, and `generatedOverridePercent` from that exact own property in `config.overrides` (null means no generated request). The surrounding existing runtime fingerprint identifies the snapshot. Do not persist the full config or credentials.
2. Pass that receipt to `buildWorkerResult`; its existing `stopLossPercent` becomes the resolved signed input (in this case `-10`), never the generated `config.sl`. Keep `lockedSL` as the canonical magnitude (`0.8`). Preserve `config.sl`, the exact original name, generated overrides and declared/generated/effective override receipt. A missing selected field or unavailable snapshot produces null/unavailable reporting, with no inferred fallback or new throw. Preserve any already-resolved receipt on child/report failure; descriptor failure before resolution remains explicitly unavailable. Include these facts in failed-result summaries too.
3. Preserve the name `RSI_lockedsl0.8_def_c10` byte for byte. It is a **generated trial identifier**, not an effective exit contract. Add `nameMeaning: "generated_trial_request"` to the generated config and result metadata; Lab already retains that config. The embedded `lockedsl0.8` token describes the generator's canonical baseline when it supplied no stop override. Do not rewrite names after resolution, parse them for values, or regex-replace their tokens.
4. Change Matrix console labels to `GeneratedTrial`, `ConfiguredStopInput` and `CanonicalStopBaselineMagnitude`; explicitly state that the configured input precedes each trade's contract. Replace the heading claiming a fully honored sweep config with a measured-trial heading. Keep existing CSV columns for compatibility, correct `stopLossPercent` to the signed resolved value, and append three meaning columns: `configurationNameMeaning=generated_trial_request`, `lockedStopLossMeaning=canonical_baseline_magnitude`, `stopLossMeaning=strategy_configuration_before_trade_contract`. Null input stays blank/unavailable, not a numeric default. JSON retains the original keys plus the small receipt and name meaning.

The signed-value correction is deliberate: the old scalar was a positive generated magnitude, while ConfigLoader's field is negative. The inspected consumers copy this value without magnitude/sign calculations. Unknown external CSV consumers are not proven; explicit meaning columns document the corrected semantics without removing existing columns.

## Verification after authorization

Use only `scripts/test-isolated.py`, explicit synthetic fixtures and pinned clean dependencies, keeping all attempts/logs/exits. Do not execute this plan during proposal review.

- Reuse the accepted four-stream nonzero fixture and observation preload with the new Matrix source. Verify the unchanged generated name/config/override payload and actual child invocation; require corrected JSON/CSV/console stop input `-10` beside baseline `0.8`. Reconcile actual close quantities, fees, net, balance and final flatness again; do not substitute saved worker results for this run.
- Use short actual Matrix worker controls for an ordinary single-file call with no declared stop override, and an explicit generated stop override competing with a declared one. Require the receipt to match the actual ConfigLoader snapshot and visible override replacement, with no change to the existing precedence. These are receipt controls, not evidence that every strategy's frozen stop equals the generic input.
- Check descriptor-resolution failure reports null/unavailable input; exercise the existing process-error construction under isolation to confirm a resolved receipt is preserved when available. Keep failures as failures. Validate saved actual outputs through the existing Lab/integrity consumers, confirming the scalar and receipt survive and financial/admission verdicts are unchanged.

No new trading policy, stop axis, strategy mapping, default, runtime module, helper change, Jest, provider request, live settings change or git action is proposed. The reading is source evidence plus previously generated synthetic artifacts; no new runtime proof or independent review is claimed. Parent verification precedes authoring.
