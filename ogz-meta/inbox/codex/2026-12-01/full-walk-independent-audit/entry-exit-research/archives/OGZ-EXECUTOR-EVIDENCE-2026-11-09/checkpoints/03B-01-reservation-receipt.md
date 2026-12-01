# 03B-01 — reservation and receipt (early checkpoint)

Scope: source-only working tree, inherited parent identity fcb1667b04dc148e31ebf53c0d2cea214988cfb5 dirty on ogzprime-prod-001. No runtime/private state/API/tests/imports/repository edits. Read worker rules, recovered findings, 03A-02 and 02B-02, doctrine/rulings. Documentary coexistence conflict remains unresolved. First source bodies read: core/OrderExecutor.js3190–3819; this is an early checkpoint, not completed accounting proof.

## Confirmed boundary
- Exit plan must exist before dispatch (3236–3247). reserveExitSlot is awaited before route submission; receives tradeId, intentId, submittedAtMs, decisionId, state fraction, expected post-exit remaining units, stateKey/tierIndex and target units (3287–3354). Pending reservation attempts reconciliation and retries only when released. Failure blocks order. Actual reservation helper still unread.
- Webhook sends then extracts order ID and fill proof. `sent !== true` fails. A no-ID broker-flat response calls reconcileBrokerFlat, returns success:false with stateMutationSucceeded:true on successful reconciliation (3387–3460); actual accounting effects still unread.
- Webhook EXIT without fill proof marks slot accepted if possible and returns success:true/exit_pending_broker_confirmation with stateMutationSucceeded:false and brokerFillConfirmed:false (3461–3517). It returns this even if markExitSlotAccepted failed; reservation outcome is separately traced. Thus webhook acknowledgment alone explicitly does NOT close locally in this branch.
- Webhook proof branches use proof filledQuantity or planned units, outer caller price and planned dollars (3520–3559). Definition of proof and downstream conversion still unread.
- Paper/backtest constructs successful simulated result using planned exit units/dollars and direction-adverse configured slippage; outer price is replaced by fillPrice (3561–3592).
- Direct live broker sends market order by units; known rejection fails, ID-bearing response sets liveBrokerOrderAccepted and uses _acceptedOrderQuantity/_acceptedOrderSizeUsd without checking terminal status here (3613–3681). Parent entry finding therefore extends to shared exit dispatch. Accepted/unknown exceptions halt symbol for manual reconciliation and return without release (3683–3730); no broker rollback here.
- Any successful result invokes _resolveExecutedExitPlan then long/short accounting later (3751–3767). Whether acknowledgment closes state depends on this helper and StateManager bodies, next reads; do not infer fill confirmation from success.

## Next boundaries
OrderExecutor exit-plan builder/resolver, fill proof619–834, stale reservation reconciliation around1113; long/short close around4814/5431; StateManager reservation/quantity/accounting helpers and FeeModel; release5554 and outcome consumers. Fee-true risk-covered-half comparison and remainderTrail downstream use remain unverified.
