# Research plan for the remaining bot walk

Date: 2026-11-30. Research baseline: `078e83edc38015e0cab58f7945c9324ee17829f2` on `codex/archive-legacy-env`, with 20 inherited tracked modifications. This packet is research and planning requested by Trey. It does not declare another walk stop complete, authorize new trading policy, or activate the pushed execution repair.

## What this work is for

Make the next repairs concrete before changing the bot: identify the actual producer of each wrong fact, the consumer that relies on it, the smallest coherent repair, and the receipt that would prove it. Keep the trade's account, symbol, direction, strategy and exit policy attached from entry through the final net outcome. That gives confidence, learning and dashboard explanations trustworthy inputs.

Two new research agents were explicitly dispatched with `gpt-6-astra` and `max` reasoning. An existing independent reviewer was also resumed; its continuation metadata does not expose an exact applied model/effort, so no fresh model-setting claim is made for that seat. All three first received alignment-only assignments. The parent checked reported coverage and current hashes before task release, resolved superseded historical instructions from current authority, and retained read records in the conversation. One resumed reviewer had selected its three historical sessions by file modification time; the parent subsequently identified the missing August 3 dated session and required a complete read before further research. That correction is recorded rather than claiming the initial check was perfect. All delegated work was read-only. The parent alone writes this documentation.

## Research lanes

| Lane | Deliverable | Why it matters |
| --- | --- | --- |
| Startup and order recovery | [Recovery research](RECOVERY.md) | Recover the original known order without duplicating it, crossing account/mode authority, or letting an unknown position acquire an invented owner. |
| Confidence and selection | [Confidence research](CONFIDENCE.md) | Make producer scores and tie-break evidence explicit; distinguish a setup score from an empirically justified chance of profit. |
| Completed outcomes and learning | [Outcome research](OUTCOMES.md) | Count one whole trade's net result once, preserving strategy and direction before anything learns from it. |
| ML, TRAI and proof design | [ML/TRAI and validation map](ML-TRAI-AND-VALIDATION.md) | Identify actual connections, enforce the intended research boundaries, and make explanations reflect real facts. |

## Proposed implementation order

The following is a dependency plan, not approval to make these changes. It does not add a new controller, journal authority or scoring adapter.

1. **Resolve startup ownership and mode authority.** The already-pushed fill-accounting repair has isolated behavior receipts, but the full runner can stop at SessionRouter's startup hold before it reaches original-order reconciliation. Research also identified a missing mode/authority boundary in that new recovery path: under the report's stated conditions it can reconstruct a saved real trade after a paper boot, after which ordinary exits select simulation. This is source-supported, not a reproduced account incident. Keep that repair unactivated until the boundary is repaired and the agreed startup behavior is proved. A paper boot must not implicitly authorize managing real money.
2. **Produce one truthful completed outcome.** First preserve every confirmed fill and its costs; then emit one complete trade result, with partial exits retained as legs. Consumers must not classify the last leg as the whole trade or learn several wins/losses from one position. This work can be prepared while the startup policy is unresolved, but overlapping execution/state files remain under one writer.
3. **Preserve learning identity.** Carry the actual direction, winning strategy, scope and policy into the outcome and its matching query. Historic records lacking those facts must remain explicitly unqualified; neither a profitable result nor an old confidence value proves long/short direction.
4. **Finish the Stop 3 decision contract.** Fix meanings and evidence at strategy producers and the orchestrator. Highest score, supporting confluence and potential upside need candidate-specific inputs. An uncalibrated score is not a claimed probability. Avoid adding a translator that hides incompatible inputs.
5. **Walk sizing and strategy-owned exits.** Trace the approved normal/boosted/aggregate limits through the effective profile, capital reservation and actual order. Carry the selected strategy's frozen exit policy through partials, break-even, trailing and final close. Do not install a common exit rule merely because it is convenient to test.
6. **Complete bank, backtest, PID and TRAI connections with the same truth contract.** Research is happening now; implementation follows its real dependencies. The no-deferral ruling does not justify pretending missing evidence or missing ownership is already solved.

Where a source-only repair is independently ready, it can be committed and pushed as its own logical change. Activation remains separately authorized, and completion still needs natural paper/runtime or browser receipts appropriate to that change. A review verdict by itself is not proof that the bot works.

**Delivery distinction:** the inherited working-tree edits include paper/backtest-only launch validation and the stronger same-ticker entry/in-flight guard. Those protections are not both present in committed `078e83ed`: its launch-mode validator still accepts `live`, and its older occupancy check addresses opposite-direction hedges. The recovery report documents the exact differences. This research neither discards nor silently commits that inherited work. Any delivery/activation plan must account for it explicitly; checking only the newly pushed files would be insufficient.

## Keep the remaining walk measurable

| Walk area | Acceptance evidence to retain |
| --- | --- |
| Stops 1–2, existing closeouts | Preserve prior receipts and native-frame/config ownership. Reopen a specific behavior only with new verified contradictory evidence; this research is not a fresh runtime recertification. |
| Stop 3, deciding | Actual candidates, original and adjusted scores, supporting/conflicting facts, winner and losing reasons, exact tie-break decision, strategy identity and candidate exit-policy evidence. |
| Stop 4, sizing/order | Effective config and units, available capital plus pending reservations, normal/boosted choice, per-trade and aggregate caps, and the actual submitted quantity. |
| Stop 5, fill/position | Acknowledgement versus fill, cumulative quantity/notional, partial fills, repeated observations, original broker order/account identity, and one position per ticker. |
| Stop 6, management | Each exit decision tied to the opening strategy and frozen policy; long/short symmetry where intended; partials and remaining quantity visible. |
| Stop 7, close/books | All entry/exit legs and costs reconcile to one completed net result; reporting and learning agree with it. |
| Stop 8, reconciliation/switching | Broker truth, cause-specific ownership, known versus unknown exposure, wind-down/flatten results, profile and bank handoff, and explicit recovery/clearance receipts. |
| Stop 9, patterns/ML | Actual producer and consumer calls; scoped banks; no learned-bank reads in backtests; isolated harvesting; measured learning behavior; PID's actual input/output and preserved authority limits. |
| Stop 10, TRAI/trace | Accurate scoped facts and correlation; an explanation grounded in the decision receipt; visible unavailable data; verified provider/retrieval path when that work is authorized. |
| Stop 11, backtesting UI | Browser-visible input, run, errors and results through the production modules; event-time/MTF parity and declared execution/cost assumptions. A route returning HTTP 200 is insufficient. |

The walk numbering comes from Trey's original September 3 document and the later Stop 11 addition in the September 9 copy. The user-authored sections outrank agent interpretations within those files.

## Collaboration and delivery boundaries

Research can remain parallel. Shared money-path files—especially `OrderExecutor`, `StateManager`, `TradingLoop` and `StrategyOrchestrator`—must not receive overlapping writers. Before assigning an implementation slice, identify its producers, consumers and config ownership; preserve inherited edits; then verify the actual behavior, review the exact source candidate, show the scoped diff, commit one logical change, and push it. The standing clean-Astra exception to Mercury is not permission to omit independent review or behavior receipts.

No new Jest suite, production module, fallback, exception handler, controller or override was introduced by this research packet. No model-provider call, Mercury run, index rebuild, broker request or PM2 operation was performed. The previously pushed execution repair remains distinct from this documentation and from runtime activation.

See [source-manifest.json](source-manifest.json) for the source identities used. The reports distinguish inspected code, inherited changes, prior receipts, proposals and unexecuted proof cases.
