# 04E parent continuation — configuration ownership and discarded limit intent

Static source only, current HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5 plus dirty working source. No runtime configuration, .env, private state or app execution. Parent new reads: foundation/ConfigLoader1–225,433–508,1040–1104,2205–2336,2476–2565,4190–4394; core/AtomicWrite1–57; StrategyOrchestrator818–927,1960–2010,2990–3165; OrderExecutor668–701,3580–3659. Search only elsewhere unless previously covered.

## Confirmed configuration ownership (qualifies worker gaps)

ConfigLoader reads canonical settings and internals with schema/revision validation. PROFILE bootstrap selects configured launch profile; absent selects configured default. Launch modes here permit paper/backtest, not direct launch-live. Broker mode derived from launch context; separate later live activation ownership still needs SessionRouter/frontend tracing. These are source rules, not evidence of current chosen profile/mode.

buildSnapshot reads canonical files, separately obtains role-scoped credentials, applies descriptor/profile source identity, builds and validates, fingerprints, recursively freezes config and source receipt. We read only implementation, never the credential files. get traverses _cached.config; normal load returns existing cache with role consistency. Successful forced reload replaces snapshot; selected invalid confidence replacements return applied:false and restore canonical-file pointers. buildConfig middle and all validators not fully audited, so no universal claim about every override precedence. Profile overrides for pipeline/risk/session/EMA behavior personally sampled.

saveSettings4200–4379 validates owner (bot, no descriptor), request shape, editable allowlist/types, disk hash versus loaded owner and expected revision/hash, then clones BOTH disk settings and runtime config. It applies fields at global or active-profile canonical path, runs cross-field/sizing checks, writes canonical file atomically, then publishes a newly frozen _cached snapshot. Therefore object-identity-triggered strategy configure DOES refresh through this inspected supported save path: nested objects are new; don't elevate workers' hypothetical in-place mutation concern into a proven hot-edit defect. Strategies use providers reading ConfigLoader.get (ORB/EMA/MA/Sweep/BreakRetest/NoWick/TPO/SMS/Donchian sampled818–878), although some orchestrator constructor thresholds are captured once (888–899). Actual endpoints/caller handling and field ownership remain frontend work.

AtomicWrite25–32 writes fixed sibling .tmp then rename; saveSettings passes exclusive wx for temp creation. No fsync/directory sync or cleanup of failed temp path in that helper. Read/write failure returns saved:false/applied:false in caller. A stranded temp may block subsequent wx saves; no such incident observed. Atomic rename is not crash-durable disk flush. Record worker can reuse helper semantics without assuming state-specific callers pass same options.

## ORB LIMIT hint is not an executable order in inspected main path

Producer/wrapper carries orderTypeHint and limitPrice (StrategyOrchestrator2112–2113). Full final output object3093–3140 contains neither, and fanout3043–3069 contains neither. Its candidate detail can survive under allResults/signalData for observation, but this is not order scheduling. Targeted exact search shows no orderTypeHint or limitPrice in TradingLoop/OrderExecutor. OrderExecutor3613–3625 explicitly calls router type:'market'; webhook signal683–695 is also market, no limit price. Thus inspected normal entry path does not place the ORB-recommended limit order; it builds exits from proposed entry geometry then submits market. This is a concrete producer-to-execution mismatch, not an invented hypothetical global claim about every broker API.

## Strategy coverage interpretation

Original and merged16-name matrices independently compared exact order+uniqueness.12 primary producer full-range claims reconciled against current lengths; BreakRetest full04A, RSI helpers complete, MarketRegime direct producer complete. CandlePattern upstream remains learning scope. Re-read MarketRegime1962–2009 confirms early directional name check happens BEFORE optional trend multiplier, so missing secondary trend-producer review does not weaken direct trending_up/down naming mismatch. Runtime enabled state still unverified; source profiles disable this builtin per04A.

## Named remaining boundaries

Full settings editable allowlist and caller authorization/application; selected actual nonsecret strategy values if a parameter-specific finding requires them; mode activation; all source snapshot validators; custom registrations beyond core; constructor-captured config refresh; source frame/SMA provenance; reset callers; learning upstream producers; clock flag wiring and async broker reconciliation. None authorizes code changes.
