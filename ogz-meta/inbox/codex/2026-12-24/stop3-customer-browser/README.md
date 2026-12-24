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

## Entry sizing — authoritative receipt projection and display

The same real browser observation found Size Preview computing $360.84 and a
50%-of-equity cap from an independent formula while the latest decision was HOLD.
The actual saved paper entry was $181.86306752718627. The executor already
preserves actual entry-sizing evidence in both its position and journal.

The correction adds `decisionLedger.positionSizing` to the existing scoped
StateManager position projection and formats that saved evidence in the existing
panel mount. The display is now explicitly Entry sizing receipts. It shows entry
identity, executed amount, equity/allocation at entry, the recorded multipliers,
formula, requested/limited/rounded amounts and actual entry-time limits. It does
not independently choose a size or use current ticks to recalculate history.
Missing receipts/values and disconnected/flat states are named. Owner replacement
replaces the whole displayed snapshot rather than retaining another owner's data.

[Author before/after evidence](sizing-source-identity.json) identifies both source
versions, actual Executor/StateManager/TradeJournalBridge execution and renderer
contrasts. The isolated $1,000 account's long entry is $20.40; the short entry is
$20.399792023988006 after the account's existing mark changes. Both projections,
journals and saved receipts agree. The fixture also checks reload, missing receipt,
missing amount, owner replacement, flat/closed snapshots, unrelated updates and
disconnect/reconnect. These are disposable inputs, not changes to operator settings.

[Independent Astra review](../entry-sizing-review/README.md) executes the actual
producer/consumer path, partial/full exits, cold reload and Socket/panel/relay-cache
behavior independently. Its proof limits remain distinct from the public browser.
No paid Mercury call was made under Trey's existing clean-Astra exception.

Reviewed candidate hashes: StateManager
`40a2f7b7464b3793fb368353ba3aeb69820abf6a33f0cca3302b866f7812db23`;
size-preview
`17f5fab7b1053b0eca68d7dcc658abde0789f90aaef56a9950a68018f2ac3701`.
The source delivery was activated and checked in the actual public browser as
recorded below. No entry/exit/sizing policy or calibration value changes as part
of this display repair.

The author probe can execute the delivered working code with:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/entry-sizing.cjs -- node ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/entry-sizing.cjs
```

The retained `before` and `candidate` variant receipts were run at the named base;
applying the inert candidate again to already corrected source is not a valid rerun.

## Activated paper owner and actual customer view

Sizing source `28ecdd4b012e209e07c67dfba110c2509864acba` and timing source
`9a08431b5f9f3b917585ff0166c6172cbc36780d` are pushed. The authorized canonical
command restarted **only** `ogz-prime-v2` with `--update-env` at 02:00 UTC.
The bot PID changed from 1434842 to 1675281, restart count 7 -> 8, and stayed
stable through observation. Supervisor, WebSocket and Stripe PIDs stayed unchanged.
All four actual process environments match their canonical launch configuration;
679 source files, both configuration files and the credential file match the
captured activation identity. No canonical setting was altered.

[Live joins](runtime-browser-verification.json) connect the saved BTC-USD long,
its scoped journal ENTRY receipt, three fresh running-owner snapshots and the
actual Chromium-rendered row. Its strategy is EMASMACrossover, entry frame 1h.
The row displays **$181.86**, equity at entry **$6,314.69**, allocation **2.88%**,
confidence factor **1.9200x**, combined factor **1.5000x** and configured base
**1.00%**. The requested/limited/rounded amounts and all four saved limits also
match: ordinary maximum $315.73, absolute cap $473.60, remaining book allowance
$1,578.67 and available capital $6,314.69. These are historical entry amounts,
not a current proposed order or a statement that price has not moved.

The saved 0.0038700128474382905 BTC quantity, sixteen checked ownership/entry
fields, exit instructions and entry-sizing receipt are unchanged. All 2,309 prior
completed-position records retain their individual hashes. SessionRouter reports
crypto TARGET_ACTIVATED with entries unfrozen; three existing stock-feed halts
are retained. No natural new entry or real broker fill is claimed in this window.

The public control page and dashboard respond HTTP 200 with no-store. All twenty
selected controls remain available, editable and unchanged; all 71 served JS/CSS
responses match local bytes. There were no browser page exceptions. The initial
unauthenticated supervisor/session-ticket 401s preceded the deliberate sign-in.
The separately retained real unchanged-value Save and reload completed; changed
policy application is proved only in the independent isolated Save execution.

[Bounded activation logs](log-window.json) contain continuous bot stdout with no
uncaught exception, unhandled rejection, FATAL or ConfigLoader error marker. The
75-byte bot stderr addition occurred during restart and states that the dashboard
WebSocket closed; the post-restart stderr offset then stayed fixed, and the new
stdout confirms connection. WebSocket-service stdout shrank during observation,
so its apparent offset range is explicitly excluded; no all-log zero-error claim
is made. No helper truncated, rotated or cleared any process log.

The initial visual capture showed the existing 140px scrollable sidebar panel.
A targeted actual-browser refresh then reproduced an interaction defect: its
opened calculation details closed on the next natural snapshot, while $181.86
remained correct. The correction preserves open trade IDs and scroll position
only for the same bot owner while rendering the fresh receipt. It does not keep
old-owner details, a removed position or a disconnected snapshot alive.

[Independent interaction review](../entry-sizing-review/followup-details/README.md)
executes the actual Socket/panel with the retained native frame inputs. Its 27
base and 29 candidate checks cover recurring updates, opened/closed siblings,
reorder, removal, missing receipt/position array, owner replacement and actual
Socket disconnect/reconnect. It does not claim browser geometry.

[The final served-browser refresh](browser-sizing-refresh-after.json) has no local
source override: exact panel hash `c334b3657a4c0b3000839e3074a64726264a98d75ff88107454d64c30c8373e9`
keeps the customer's details open through the next natural 02:09 UTC snapshot,
with $181.86 unchanged and no page exceptions. [Actual scrolling observations](browser-sizing-visibility.json)
show the full entry amount, confidence factor and available-capital cells through
the existing 140px scrollable panel; their screenshots were visually inspected.
No layout override or screenshot editing was used. The original before capture,
separate browser-local candidate trial and two original helper attempts remain
explicitly identified. This frontend correction is active on a fresh page load;
the running backend remains the verified `28ecdd4b` code and was not restarted again.

These two display defects and the refresh follow-through are closed within the
executed scope. No new trading setting, sizing policy or profitability value was
introduced. The initial `sizing-after.png` is a clipped view during scrolling;
the later `sizing-visible-*.png` captures and geometry receipt establish the actual
visible cells. Raw frames/account information/screenshots remain private.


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

The focused real-browser refresh reproduction and final verification commands are:

```sh
env LD_LIBRARY_PATH=/home/linuxuser/.cache/ogz-browser-libs/extracted/usr/lib/x86_64-linux-gnu node ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/browser-sizing-refresh.cjs --expect-preserved
env LD_LIBRARY_PATH=/home/linuxuser/.cache/ogz-browser-libs/extracted/usr/lib/x86_64-linux-gnu node ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures/browser-sizing-visibility.cjs
```

The pre-repair refresh run omitted `--expect-preserved` and retained the observed
closed detail. `--candidate` installs only a browser-local response override and
must not be described as public delivery. The final receipt explicitly says
`localPanelOverride: false` and pins the served source hash.
