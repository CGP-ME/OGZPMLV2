# Next bounded Stop1 lane: TimeSeriesMomentum confidence controls

Read-only recommendation, 2026-09-29. Observed HEAD9f70cf8c4a9795a37d7d764e8a141b3f25e46e17. No production/index edits, provider calls or runtime actions. Parent requested the next independent lane after Liquidity; this does not duplicate RSI/EMA/MA/Liquidity.

Recommend exposing exactly strategies.TimeSeriesMomentum.confidenceBase, confidenceReturnMultiplier and maxConfidence. They already have one canonical owner, an implemented numeric domain and an existing next-evaluation refresh path. No new provider or detector-state migration is needed.

## Authority and historical guidance

Astra STOP1-AUDIT-6ca25ae8.md:17-19 defines the configuration lifecycle, not mere file relocation; :48-49 separates customer controls from implementation constants. The audit's :15 explicitly limits its census and prohibits treating unresolved leaves as completed clearance. Trey verbatim at OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md:52 asks for configurable customer parameters; :74 leaves confidence calibration to the end of the walk.

STOP1-CONFIG-EVIDENCE.csv:1573-1575 lists these three original trading.config leaves and historical S0307/S0308/S0309 MOVE-TO-SETTINGS proposals. All three CSV rows still label ownership/unit/runtime reachability unresolved; they are routing leads, not current proof. ASTRA-ROWS.json preserves the small exact row subset. Live settings and consumers below supersede their stale filenames/lines.

## Current source chain

| Surface | Live evidence | Meaning |
| --- | --- | --- |
| Canonical values | config/settings.json:2389-2391 | Base0.5, return multiplier4, cap0.85 already exist. |
| Loader ownership | foundation/ConfigLoader.js:1227-1229 | Strategies read from canonical settings; these values are not new settings/defaults. |
| Missing controls | foundation/ConfigLoader.js:2706-2734 | Existing TSM editable fields stop at trailAtrMult; none of the three confidence paths occurs in EDITABLE_SETTINGS. |
| Entry construction | core/StrategyOrchestrator.js:2194-2207 | Fallback and per-symbol TSM instances use ConfigLoader; every evaluation passes current ConfigLoader.get('strategies.TimeSeriesMomentum'). |
| Retained refresh | modules/TimeSeriesMomentum.js:99-113 | evaluate compares configuration object identity and reconfigures existing instance. HEAD already has this behavior at :99-111; it is not inherited dirty work. |
| Domain | modules/TimeSeriesMomentum.js:28-30,65-75,92-94 | Number coercion; finite values; base/cap0..1; multiplier strictly positive; cap>=base. |
| Formula | modules/TimeSeriesMomentum.js:142-146 | min(cap, base + abs(return)*multiplier). Return is a fraction: a0.02 return with multiplier4 contributes0.08 confidence. |
| Entry/exit separation | modules/TimeSeriesMomentum.js:149-179 | Confidence is emitted separately; none of these three fields goes into exitContractHint. No open-trade exit rewrite is needed for this lane. |
| Save lifecycle | foundation/ConfigLoader.js:2948,2991-3011,3024-3039 | Schema checks, merged candidate and publication already exist; add TSM cross-field check before write/publication. |
| UI/bot endpoint | foundation/ConfigLoader.js:2935-2945; core/WebSocketManager.js:126-130 | Editable fields are returned generically; save response/updated snapshot is already relayed. Browser rendering is not claimed verified by this read-only mapping. |

Current-source hashes and HEAD equivalents are in SOURCE-IDENTITY.json. Live lines are dated and must be rechecked after intervening landings.

## Proposed atomic implementation

Production scope: foundation/ConfigLoader.js only, plus focused fixtures/accountability packet. Add the three editable definitions; enforce the existing cap>=base relation on the merged save candidate; extend the existing named forced-replacement rejection helper chain for these same three fields. Keep the established cached-role rejection. Use Number coercion for replacement compatibility and reject before publishing; no new runtime throw or detector reconstruction.

Schema domains must match consumers: base/cap inclusive0..1; return multiplier finite and>0 (not capped at1). Zero base and zero cap together are currently valid; zero multiplier is not. Invalid relationships are named nonthrowing save/forced-replacement rejections. Existing configured values are unchanged. A forced replacement must preserve the prior snapshot/canonical references on rejection.

Qualification: actual saveSettings persistence/revision -> actual orchestrator fallback and lazy symbol evaluate -> retained module confidence changes on recorded candles. Prove each field independently changes output, unchanged settings preserve output, explicit supplied config stays pinned when no replacement is passed, exitContractHint is unchanged, and invalid single/batched edits leave disk/receipt unchanged. Exercise zero base/cap together, tiny positive and>1 multiplier, numeric-string startup/force compatibility, invalid cap<base, malformed forced confidence, valid forced replacement and role mismatch. Run against the exact staged tree after dependencies land, then Mercury before atomic commit/push.

## Boundaries and policy choices

This is wiring existing semantics, not confidence calibration. Changing domains, permitting zero multiplier, imposing a new multiplier ceiling, rescaling fractional return to percent, or changing the cap relation would require explicit policy direction; none is proposed.

TSM is stateless beyond cfg/configurationInput/minHistory; confidence-only changes leave period/lookback and signal eligibility formulas unchanged. They can still change downstream ranking/min-confidence acceptance, which is the intended next-entry effect. Do not claim a hot setting affects an already open trade's exit.

The working module has unrelated dirty static validateConfig and exitContractHint.atrPeriod additions (git diff confirms these are not part of HEAD). Neither is necessary for this three-field lane; exclude them. The pre-existing next-evaluation reconfiguration is in HEAD and can be qualified cleanly. Existing constructor/configure throws must not be used as the editable-input validation boundary; fix the loader producer for these fields. This mapping is not an exhaustive audit of other TSM parameters or their prior forced-reload behavior.

No implementation or behavior test was run in this read-only lane. No claim of strategy performance, clean Mercury verdict, deployment or completed Stop1 migration.
