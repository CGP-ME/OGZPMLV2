# Next existing confidence controls

Read-only map, 2026-09-29. Observed committed HEAD9f70cf8c; live tree includes root's ongoing serial migrations and inherited edits. Source identities are in source-manifest.json. No implementation or tuning was performed.

## Recommended order

### 1. RSI2MeanReversion: three confidence leaves

Existing settings: strategies.RSI2MeanReversion.confidenceBase, confidenceDepthMultiplier, maxConfidence at config/settings.json:2359-2361. None is currently listed in editable schema.

Exact existing domain: Number(value) must be finite, each normalized value is0..1 inclusive, and maxConfidence>=confidenceBase. Evidence: modules/RSI2MeanReversion.js:6-26,55-62,78-80. Zero is valid for all three. Numeric strings are accepted by the existing constructor; null and booleans are also Number-coercible under this existing implementation. Do not silently tighten initial/replacement compatibility while adding typed numeric UI saves.

Consumer formula: modules/RSI2MeanReversion.js:127-130 clamps depth to0..1, multiplies by confidenceDepthMultiplier, adds base and caps at max. Both buy and sell paths call it at :116,121. This is independent of RSI threshold, exit and sizing configuration.

Retained lifecycle already wired: constructor/configure/evaluate at :86-99. A different config object causes configure before evaluating. Current orchestrator base constructor :2178-2179; symbol factory :2184-2188; every evaluation explicitly passes latest loader config at :2190. No runner or SymbolTradingContext constructors exist for this strategy. The same dynamic caller is COMMITTED at HEAD core/StrategyOrchestrator.js:2175-2187; configure-on-identity is committed at modules/RSI2MeanReversion.js:86-97.

Minimum atomic production file: foundation/ConfigLoader.js only. Add these three numeric schema leaves, reject saved max<base before persistence, and extend the authorized forced-replacement boundary narrowly for these three normalized values/relation. Existing retained consumers need no edits. Effect: next evaluate call with the new snapshot.

### 2. EMATrendRetest: five confidence leaves

Existing settings: strategies.EMATrendRetest.confidenceBase, confidenceSlopeBonus, confidenceRetestBonus, confidenceConfirmationBonus, maxConfidence at config/settings.json:2327-2331. None is currently editable.

Exact domain: Number-coercible finite0..1 inclusive for every leaf; maxConfidence>=confidenceBase. Evidence: modules/EMATrendRetest.js:6-24 (required numeric keys), :95-102 (bounds/relation), :116-120 (normalization). No sum-to-one constraint exists. Preserve zero, existing Number compatibility, and independently tunable additive terms without selecting new values.

Consumer: :280-285 uses base+slopeScore*slopeBonus+retest.quality*retestBonus+confirmationBonus, capped at max. Candidate ranking also uses resulting confidence at :198; effects must be proved with a real accepted signal/candidate.

Retained lifecycle: :161-178 configures on config identity; minimum history depends on unchanged EMA/ATR/lookback inputs. Orchestrator base construction :2161-2162, symbol factory :2167-2171 and latest-config evaluation :2173. These are already committed at HEAD core/StrategyOrchestrator.js:2158-2170; configure-on-identity is committed at modules/EMATrendRetest.js:161-176. No runner/SymbolTradingContext instance exists.

Minimum atomic production file: foundation/ConfigLoader.js only. Five schema leaves plus saved relation check and narrow forced-replacement validation. No strategy periods, slope threshold, retest geometry, stop/exit contract or enablement changes. Effect: next evaluate call.

### 3. PropSafeEMAPullback: six confidence leaves

Existing settings: strategies.PropSafeEMAPullback.confidenceBase, confidenceTrendBonus, confidencePullbackBonus, confidenceConfirmationBonus, confidenceFreshCrossBonus, maxConfidence at config/settings.json:2302-2307. None is currently editable.

Exact domain: Number-coercible finite0..1 inclusive; maxConfidence>=confidenceBase. Evidence: modules/PropSafeEMAPullback.js:6-25,83-90,109-114. Zero is valid; there is no sum-to-one constraint.

Consumer: :300-310 scales fresh-cross bonus by cross age, adds the four fixed confidence contributions and caps at max. Preserve crossLookbackBars and every other detection/exit setting; a confidence-only change must not alter entry eligibility/direction before confidence selection.

Retained lifecycle: :150-166 configures on changed config identity. Orchestrator base construction :2144-2145, symbol factory :2150-2154, latest-config evaluation :2156. Already committed at HEAD core/StrategyOrchestrator.js:2141-2153 and modules/PropSafeEMAPullback.js:150-164. No runner/SymbolTradingContext instance exists.

Minimum atomic production file: foundation/ConfigLoader.js only. Six schema leaves, saved max/base check and narrow force-replacement check. Effect: next evaluate call. Keep this separate from the prior two lanes.

## Producer boundaries and proof required for each lane

Schema feeds getSettingsView and saveSettings; actual canonical write/publication already exists. Root should add only this lane's leaves and producer validation to the current landed loader, then prove real save->disk->same retained base/scoped evaluate instances->changed confidence on recorded candles. Existing fixtures for these modules can supply accepted signal contexts, but merely mutating cfg or constructing fresh modules does not prove the live connection.

Use the existing explicit forced-replacement rejection/rollback path and role-owner rejection. Preserve Number normalization and max/base relation before publication; do not allow the existing configure readConfig throws to discover malformed external replacement on the next trading evaluation. Initial-load behavior is outside this confidence migration. These recommendations need no new tuning decision.

Proof should include zero and boundary1, max below base rejection, valid strings on the compatibility path, malformed/coercion-failing replacement, unchanged initial behavior, unchanged explicit one-argument injection, same retained instance identities, unchanged detection/exit inputs, and recorded confidence effects for every additive/depth/freshness branch. Include old-owner/disk/receipt/global preservation and same-role continuation for rejected reloads.

## Important inherited-work distinction

All three module files have current dirty additions exposing static validateConfig and moving configurationInput assignment. Those edits are NOT in HEAD. Committed dynamic configuration already works without them. Do not assume those unlanded static validation helpers are prerequisites or bundle them into a loader-only confidence lane. Current ConfigLoader also has an inherited strategyConfigurationProblem helper that calls validateConfig; this helper is not a safe committed dependency until explicitly qualified/landed.

Committed/current comparison confirms only module validation-export/assignment-order dirty differences in these three modules; the dynamic evaluate(ctx,config) lifecycle itself is committed. Orchestrator is dirty for sibling migrations, but these three strategy caller routes are already committed. No broad dirty-work recovery is recommended.

## Doctrine and unresolved decisions

Astra STOP1-AUDIT-6ca25ae8.md:19,48,50,178 requires one configuration authority, consumer lifecycle evidence and preserving each consumer's actual valid values. The actual Astra CSV has3 RSI2,5 EMA-retest and6 PropSafe confidence rows, all owner/runtime/unit unresolved; selected rows are retained in astra-reference-rows.json as historical leads. The live and committed evidence above resolves the implementation/lifecycle questions without treating the old manifest as authority.

No unresolved trading-value or feature-policy ruling is required for these bounded leaves: domains, formulae, and consumers are already explicit. The only scope hazard is whether a future reviewer asks for full-strategy reload validation; that would include non-confidence settings and unlanded helper dependencies. Flag that expansion rather than silently taking it. Do not introduce startup refusal, a new runtime throw, numeric tuning, sum normalization or arbitrary caps. Use one atomic commit per strategy lane after root's review.
