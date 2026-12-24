# Stop 3 — Explain observation-only native candles

Scope: existing original item 7, customer explanation. Preserve configured observation and entry frames, native candle handling, trading/accounting and all configuration values. This corrects the existing Live Report consumer; no new mechanism or trading rule.

## Reproduced on the actual customer surface

At 06:54:26 UTC on December 24, authenticated Chromium at the public unified dashboard received natural BTC-USD 30m and 1d `CANDLE_OBSERVATION_ONLY` events. Both rendered `UNMAPPED_TRACE_EVENT | ... | action required add trace vocabulary`, although the actual reason was `configured_for_observation_not_entry`. See [browser-before.json](browser-before.json). No fabricated frames, local script override, changed setting or forced trade. HTTP 200/no-store; served source hash matched the unchanged panel; no page error.

Authoritative source: `run-empire-v2.js:1024-1041` emits this event after accepting an observation frame when that frame is not configured for evaluation. The actual emitted event/reason, symbol and timeframe are retained privately with published frame hashes. The defect is the missing vocabulary entry in `public/js/panels/live-report.js`, not the candle producer.

## Correction and affected-family checks

Add the event to the existing vocabulary and a plain-language explanation for its exact existing reason: “Candle received for observation; this timeframe does not trigger entries.” Retain the raw event, reason and scope metadata. Other/missing reasons do not acquire that explanation. Unknown event names, missing event schema and explicit operator action remain visible. Only four production lines are added; no values, timers, wrappers, defaults, throws or backend code change.

[Author fixture](fixtures/trace-observe.cjs) runs the actual complete Socket and LiveReport scripts through their registered handler/render path in mandatory isolation. The DOM and transport are synthetic, reused from the prior disconnect fixture. Eight before/after observations cover both actual native frame shapes, an unknown event, missing event, rejected candle, explicit operator action, different reason and absent reason. [Before](isolated-before.json) and [after](isolated-after.json) retain actual outputs and source hashes.

Commands:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/observation-trace-display/fixtures/trace-observe.cjs -- node ogz-meta/inbox/codex/2026-12-24/observation-trace-display/fixtures/trace-observe.cjs --before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/observation-trace-display/fixtures/trace-observe.cjs -- node ogz-meta/inbox/codex/2026-12-24/observation-trace-display/fixtures/trace-observe.cjs
```

The first command reproduces the baseline at `20e5db9ac4c4ba301bf39dd381fb7f3bd74529c1`; after delivery, use that historical source for the baseline. [Initial helper attempt](helper-first-attempt.log) is retained: its assertion incorrectly expected the new operator-action precedence before the event was recognized. The fixture was corrected to assert the actual before/after distinction, then both completed. This was a helper mistake, not an additional production defect.

## Independent review and delivery

Candidate source tree `fbec8e6c6bae279a0b30eab4d801b7698771c412`, base `20e5db9ac4c4ba301bf39dd381fb7f3bd74529c1`. Panel SHA256 `3bdf456a7ed33c8a9dd60feea40f5d9c2e3fe94226e4de43a20af10ca3b08293`. [Independent Astra review](../observation-trace-review/README.md) found no actionable defect in this behavior after executing the actual native callback, TraceSpine, relay, Socket and complete mounted panel in fourteen contrasts. Exact source segments and synthetic seams are recorded there; the author fixture/results were withheld from its initial investigation. Mercury is unpaid and not called under Trey's clean-Astra exception.

At 07:00:36 UTC the actual public Chromium page received fresh natural 30m/1d events and displayed the correct explanation with no remediation warning. [Browser after receipt](browser-after.json) records reviewed-source hash, HTTP 200/no-store, zero page errors, retained connection and unchanged canonical configs/credentials. Scrolling the existing panel made its trace visible; the screenshot was visually inspected and shows the exact explanation. The independent source review is complete; this packet accompanies the single atomic source delivery. Static delivery requires a fresh page load, not a bot restart. The browser observer only reads natural traces; private account-bearing frames/screenshots are excluded from Git. Configuration/credential files are fingerprinted and never published as values.

## Honest limits

This is the observation-only explanation, not whole-dashboard acceptance, full strategy nonfiring coverage, a new trade, real broker fill or profitability verification. Other original item 7 requirements and all eight original Stop 3 items remain in the existing disposition. The first whole-panel screenshot was clipped above the trace. A separate [screenshot attempt](browser-screenshot-race.json) caught a subsequent natural decision while the page continued updating; it is retained as an unsuccessful screenshot assertion, not hidden or counted as visual proof. The final browser receipt and visually inspected trace-only screenshot show the exact explanation with identical text before and after capture. No messages were paused or fabricated. No value was introduced, so the provisional-values register needs no new control entry.

[Independent receipt check](../observation-trace-review/BROWSER-RECEIPT-CHECK.md) confirmed the narrow before/after event-label claim. The reviewer did not independently inspect private pixels or retained configuration fingerprints; root inspected the screenshot, and the helper compares file fingerprints in-process while publishing only its preservation assertion. Identical screenshot text proves the displayed explanation, not a unique raw 30m/1d frame identity. Natural frame identity is recorded separately in the immediate DOM observations.
