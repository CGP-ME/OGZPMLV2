# Parent-authorized refinement

2026-12-01. The parent reviewed the original proposal and authorized Matrix-only authoring plus isolated natural replay and bounded precedence/failure verification. Preserve `PROPOSED-CORRECTION.md` as proposed; this addendum supersedes its signed public scalar choice.

The public `stopLossPercent` retains its existing magnitude convention: `Math.abs` of the finite numeric value actually resolved by ConfigLoader. For the observed case it must display `10`, while `workerEnv.stopInput.resolvedPercent` retains the exact signed `-10`. The public scalar/CSV meaning is `strategy_configuration_magnitude_before_trade_contract`. The receipt's signed field describes the underlying configured input before per-trade contract construction. Null denotes unavailable resolution, never a substituted baseline or default.

Preserve generated name/config/overrides and canonical baseline separately, with the proposed explicit meaning labels. No helper, policy, strategy or live edit is authorized. Current source evidence shows consumers copy/display the scalar and does not contradict retaining magnitude semantics. Parent owns separate review and delivery; no git or runtime action is authorized for this agent.
