# Logging closeout after the automatic-restart repair

December 14, 2026. **Original pre-implementation plan, preserved as history.**
Trey subsequently authorized completing this list. The [delivered implementation,
actual maintenance/cleanup receipts and activation limits](../logging-delivery/README.md)
now supersede the proposed-only status below. The bot remains deliberately stopped.
At the time this plan was written, no logging policy or production logger had changed. The restart repairs are installed and pushed through
`8242e2a1a194df0d7c09cb59ba47b0a0112c52a1`. The bot is deliberately stopped,
its two simulated paper positions remain saved, and the other three services
remain online. See the [restart and stop receipts](../pm2-stop-intent/MAINTENANCE.md).

## Fix the actual producer first

A bounded 256-KiB sample at the end of bot stdout contained 642 lines, including
609 EVAL-TRACE lines. This sample is not a whole-file volume attribution. Current
`core/TraceSpine.js:315-325` uses the same enablement branch for console output
and the dashboard event. `config/internals.json:862` enables it. Simply turning
that flag off also removes the dashboard delivery path, so it is not the repair.

First separate optional console detail from the existing structured subscribers
and customer delivery at that producer. Preserve the original facts and failure
status while keeping private error details out of customer frames. An earlier
isolated candidate exists, but its scope does not prove complete historical audit
coverage or production delivery. Recheck it against current source, then verify
actual records and complete displayed sequences before applying it.

## Finish the permanent retention behavior

1. Keep trade, fill, fee, strategy-decision, exit, reconciliation, learning and
   recovery records under their existing authoritative owners. Diagnostic culling
   must never delete them or become authority to halt/restart trading.
2. Give optional developer diagnostics one visible, customer-adjustable budget
   owned by the existing canonical configuration files. Proposed starting policy:
   **256 MiB total across services, at most seven days**, developer detail off for
   customer operation. These are proposed storage controls, not calibrated
   trading values or already installed settings.
3. Make the full-budget behavior explicit. The recommended policy retires only
   classified old diagnostic segments and records what expired, even if Q: is
   offline. The alternative preserves unarchived diagnostics and pauses new
   optional diagnostic writes with a visible status. Customer audit records stay
   protected in either case. Unlimited retention with a finite budget is not an
   available option.
4. Complete Mercury source-view finalization and reconstruction at its existing
   writer/readers. Retain exact reviewed source identity and unique bytes; release
   expanded copies only after consumers finish and reconstruction is verified.
   The previous 305-copy reclamation does not implement that lifecycle.
5. Perform the separately traced historical log cleanup only against fresh source,
   writer and archive-custody evidence. Preserve Stop 1 onward and the original
   offset mapping. The earlier archived copy does not cover new bytes written after
   its capture; no current full-log deletion is authorized by this plan.

## Acceptance and delivery

Exercise the actual production methods in mandatory isolation: diagnostic detail
off/on must preserve structured facts; a completed/partial trade, a rejection and
a failure must retain their real fields and availability status. Exercise the
selected file owner under real turnover, measure peak allocation, and show exactly
what expired or was refused. A rotation target alone is not a proven hard ceiling.

For source views, verify concurrent-reader ownership, exact reconstruction and
safe repeated finalization. Obtain independent focused review, record the complete
results, and commit/push each logical change separately. Customer-visible and
paper-runtime proof remain separate activation steps; the bot stays deliberately
stopped until Trey authorizes starting it. No new logging implementation, wrapper,
trading rule, archive transfer or deletion has been performed by this plan.
