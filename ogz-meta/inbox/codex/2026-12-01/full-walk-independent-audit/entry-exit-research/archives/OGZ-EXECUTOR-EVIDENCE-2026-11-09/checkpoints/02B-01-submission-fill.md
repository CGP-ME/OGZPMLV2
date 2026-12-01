# 02B-01 — entry submission / acceptance boundary (early checkpoint)

## Scope
Read-only working-source review at parent-reported /opt/ogzprime/OGZPMLV2, host ogzprime-prod-001, HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5, dirty. Identity inherited from saved parent verification, not independently checked. Read worker rules, 02A-02 sizing and parent verification prerequisites, doctrine and rulings. No application execution, broker/private-state access or repository changes. This is source behavior, NOT evidence of live orders/fills. Prior admission/sizing accepted as bounded prerequisites, not repeated. Doctrine/rulings policy conflict remains unresolved.

First source group: core/OrderExecutor.js3370–4029 plus targeted helper-location search; router filename discovered. Router/adapters and actual accounting remain next reads.

## Submission does not uniformly mean fill
Route precedence is webhook -> paper/backtest -> live broker (3376,3561,3593). Thus webhook route selection takes precedence even over simulation booleans; upstream route eligibility was prior worker scope.

Webhook calls _emitWebhookOrderWithResult and derives order ID/fill proof. sent !== true becomes unsuccessful webhook_<reason>. For ENTRY, sent=true proceeds to success even without order ID or fill proof: missing ID gets local correlation ID and webhookAcceptedWithoutOrderId=true (3518–3559). The explicit pending-confirmation early return is EXIT-only (3461). Entry quantity uses fillProof quantity if available, otherwise planned quantity; price stays caller price; amount starts planned dollars. Fill-proof helper still needs inspection. These are local success semantics, not proof of broker filling.

Paper/backtest builds SIM identifier and success=true without broker call. Configured nonnegative finite slippage raises BUY price and lowers SELL_SHORT price; quantity remains plan quantity, entry amount becomes quantity*fillPrice; outer price is replaced with fillPrice (3561–3592). Trade clock is replay timestamp in backtest, otherwise Date.now (3752).

Live sends market order with amount=planned quantity, options quantityUnit and sizeUsd, correlation IDs (3613–3625). Known success=false without unknownBrokerReceipt is rejected. Otherwise executor requires orderId/id, sets liveBrokerOrderAccepted=true, resolves accepted quantity/dollars, but does not inspect a filled status here (3628–3681). tradeResult.price receives orderResult.price ?? caller price, yet the BUY openPosition call uses outer price (3894); actual executed-plan helper must be traced before concluding amount semantics.

## Failure routing and success claims
Unknown receipt / attempted request exceptions route to _haltBrokerOrderReconciliationRequired, returning blocked broker_order_reconciliation_required with manual/operator reconciliation and symbolHaltSucceeded flags (3683–3730). Other exceptions become unsuccessful tradeResult. Successful tradeResult enters state-booking branch; CP4.5 wording 'Trade SUCCESS confirmed' is not independent fill evidence (3751+).

BUY openPosition receives executed dollars, OUTER price, long direction, quantity metadata, IDs and frozen entry contract. If it returns failure after live acceptance, executor requests reconciliation halt and returns blocked with orderAccepted=true, stateMutationSucceeded=false (3950–3989). Non-live failure removes active trade then returns state_open_failed (3991–4009), including webhook even when externally sent. No compensation/cancel observed in this read. State manager internals, short branch, persistence return and final flags remain pending.

## Exact continuation
OrderExecutor helper bodies at137,619,642,761,2672; _resolveExecutedEntryPlan location; short branch4165+ and final return/catch. core/OrderRouter.js sendOrder and actual adapter targets. core/StateManager.js equity/available capital664+ and openPosition1134+ (revalidate positions). Save integrated continuation in 02B-02-state-accounting.md.
