# Stop 3 customer settings and sizing display

Bounded assignment: finish customer-visible verification against the actual owner,
repair demonstrated faults in this path, review, deliver and observe the result.
Source baseline: `e2a0f090a62105f58d12985b1680b22f51936038`, branch
`codex/archive-legacy-env`. No new trading parameter or calibration was authorized.

## Timing display — corrected and observed

The original panel collapsed mixed effects into “New trades only.” Actual owner
descriptors include both next-observation and new-trade effects. Independent
execution changed EMA period 9 to 10 and the existing EMA detector adopted 10 on
its next observation, without an entry. The original field badge and filter were
therefore misleading. The same classification fault affected the opposite-order
descriptor `new_trade_exit_policy_and_next_entry_consistency_budget`.

`public/js/panels/configuration-settings.js` now retains both classifications in
field badges, change-review badges, filter membership and navigation counts.
Ordinary single-scope controls retain their own classification. Save transport,
validation, settings ownership and actual application timing are unchanged.

- [Independent initial Save investigation](../control-panel-save-review/README.md):
  28 assertions across seven cases; actual relay, owner, ConfigLoader, AtomicWrite
  and EMA consumers. The timing defect prevented an initial clean disposition.
- [Independent candidate execution](../control-panel-save-review/revision-2/README.md):
  both real mixed descriptors and ordinary next/new/lifecycle contrasts; actual
  Save 9 to 10 and next EMA observation. Clean scoped Astra review under Trey's
  Mercury exception. No paid model call or fresh RAG claim.
- [Real Chromium baseline](browser-baseline.json): twenty controls match owner
  responses and canonical values; eleven learned-sizing labels remain provisional.
  Every captured served JS/CSS hash matches the checkout. Initial unauthenticated
  HTTP 401 responses are retained separately from zero JavaScript page exceptions.
- [Corrected public-browser receipt](timing-browser-after.json): both timing
  filters expose the EMA fast-period field with the combined badge. Review,
  invalid-input refusal, one unchanged-value Save and reload were exercised.
  Numeric value 9, configuration identity and both canonical file hashes remain
  unchanged. This is a real no-op Save, not a live changed-policy application.

The deployed panel SHA-256 is
`11ac23938315a81693ab16b7eb2723f73d153c266a46d170d98d9b6d656983d6`,
equal to the reviewed isolated candidate and the browser-delivered file. The
public static file takes effect on a fresh page load; no service restart is needed
for this panel. The retained screenshot was visually inspected. The first browser
assertion incorrectly expected mixed-case innerText despite uppercase CSS; that
failed helper receipt is preserved, followed by the corrected successful capture.

## Separate sizing repair in progress

The same real browser observation found Size Preview computing $360.84 and a
50%-of-equity cap from an independent formula while the latest decision was HOLD.
The executor already preserves actual entry-sizing evidence. Projection and
display repair are being independently reviewed; they are not yet delivered or
activated by the timing correction. Their final receipts will be added here.

## Explicit boundaries and follow-ups

Two other observations remain separate: the header calls lifetime totalPnL
“session,” and Live Report labels CANDLE_OBSERVATION_ONLY as an unmapped trace.
This packet does not repair them or claim universal customer-page correctness.
It does not close Stop 3, calibrate values, alter learning enablement or change
branch. Private browser frames, account details and screenshots stay in ignored
`private/`; public receipts contain selected facts and hashes, not credentials.

Browser command (existing cached Chromium/Playwright; no package installation):

```sh
env LD_LIBRARY_PATH=/home/linuxuser/.cache/ogz-browser-libs/extracted/usr/lib/x86_64-linux-gnu node ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/browser-observe.cjs --verify-save --after
```

The browser helper imports no trading module. Independent trading-method probes
use mandatory `scripts/test-isolated.py`; commands and exact source manifests are
in the linked review. Neither snapshots nor synthetic fills claim real broker fills.
