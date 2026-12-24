# Account P&L header — December 24, 2026

The authorized repair corrects the dashboard header's account-performance period,
baseline and affected display consumers. It does not introduce session accounting,
change execution or risk policy, select trading values, or certify the whole dashboard.
The exact reviewed source is applied and observed on the actual public page.
Delivered as `911ec34aa4b34f19bdc5f99428587bf9678e0b2e`; the local commit and
remote `codex/archive-legacy-env` matched after push. The tracked tree and index
were clean. Unrelated inherited untracked material was not changed.

## What actually failed

The actual public page received StateManager's saved-start `totalPnL` and displayed
it as **session** P&L. The first captured account snapshot had saved start
$10,000, equity $6,315.49 and P&L −$3,684.51. The page displayed
`$-3684.51 (-36.85%) session`. A natural subsequent snapshot retained the incorrect
period label. [Before browser receipt](browser-before.json).

Executing the actual projection and header also reproduced a numerical defect:
the header captured the first account's baseline and reused it for a later account
snapshot. A $2,000 starting balance and $100 gain became **+$1,100 / +110%** after
an earlier $1,000 account. A $100 loss then appeared as **+$900 / +90%**, with a
0% loss meter. A fresh page given the identical frame disagreed. This is isolated
synthetic evidence of reachable display behavior, not a claim that the running
account suffered those losses or that backend accounting produced wrong dollars.

## Authoritative ownership and correction

- `core/StateManager.js:getEquity`, `getClosedTradeStatistics` and
  `broadcastToDashboard` produce saved `initialBalance`, account `equity`,
  `totalPnL`, unrealized P&L and closed-trade statistics. The saved-start period
  survives `resetDaily`; it is not the browser session or a newly invented daily P&L.
- `ogzprime-ssl-server.js` stamps `ownerId` and relays/caches the snapshot.
  `public/js/websocket.js` delivers it to the registered header handler.
- `public/js/panels/header-strip.js` consumes each complete account snapshot and
  displays **since start**. It uses the explicit P&L and baseline rather than
  reconstructing and freezing a browser-local principal. Account changes replace
  the figures together. Missing figures remain unavailable; browser transport
  disconnection clears them until a new snapshot arrives.
- The connected header loss meter uses those same figures. Existing display
  bands remain SAFE below 20%, WARN from 20%, DANGER from 50%, capped at 100%.
  Its tooltip explicitly identifies loss below saved start, not an execution
  permission or session loss limit. No new numeric control or calibration claim.
- Removed orphan header writers for `balance_update` and `risk:update`, the unused
  risk setter, an unemitted recovery-mode percentage override and the separate
  browser trade-outcome tally. Current production searches and independent review
  found no active callers/producers for the removed compatibility writers. Actual
  win/loss counts come from the existing snapshot. The separate RiskGauge panel
  owns different DOM and is unchanged.

## Executed evidence and review

Author [before](results-before.json) and [frozen-candidate](results-candidate-final.json)
receipts retain eight observations: cold start, long-account loss, changed owner
with gain, subsequent loss, unavailable performance, browser disconnect, reconnect
and a fresh page receiving the identical frame. Real StateManager projection and
header code execute through the mandatory isolation launcher; synthetic accounts
and a recording DOM/socket are clearly distinguished from the public browser.

The independent aligned Astra investigation executed real StateManager
open/close/resetDaily/broadcast, the exact relay/cache branch and real browser
Socket/header modules. It created its own cases without reading the author's
fixtures or expected results. [Independent review](../header-pnl-review/README.md).
The first request disclosed the one behavior and source identity, not a diagnosis
or a desired verdict. The review found no material defect within the agreed P&L
owner/period/account-replacement correction; it independently retained the separate
bot-disconnect gap below. The parent read the complete review, checked all seven
archive members and confirmed unchanged production producers/transport. The
[delivered-file execution](results-delivered.json) matches the exact reviewed hash
and completes the same eight author observations. A successful helper exit is not
substituted for the recorded per-case outcomes.

Baseline HEAD: `0b0d94e2748c258161ddee6514b4f0b2bafef70a`.
Baseline header SHA-256:
`eabf75976a36d0f0f1f6871dbec727295562e954065967bd9f0aeec1fc810075`.
Frozen candidate header SHA-256:
`1d2d1af7a3ca32f8e80b6df9f86963e3f61afd7b58aae42fd16bca20a31ba118`.

## Additional reproduced gap — decision pending

The independent review executed the bot-side relay disconnect callback. It clears
the server cache but does not notify dashboards already connected. Separate market
price frames keep the generic Socket data watchdog healthy; the retained page can
continue showing its last account figures while a newly opened page shows WAIT.
The candidate does not create or repair this pre-existing transport gap.

Trey has been asked about extending the header repair to an explicit server-side
disconnect notification and affected-header invalidation. That extension is not
yet authorized, implemented, deferred or waived. It remains named in the existing
[batch disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md).
The original P&L correction continues independently; unconditional account-data
freshness is not claimed. No live outage was induced.

## Delivery, preservation and limits

Only the existing header production module is in the current correction. No PM2
restart, `.env` change, setting Save, trade or state mutation is required to load
its static bytes on a fresh page. [Pre-delivery process/source receipt](processes-before.json)
pins the four running services and authoritative source/configuration hashes.
The [actual public-browser receipt](browser-after.json) records a fresh load,
natural account update and full reload between 05:27:14 and 05:27:37 UTC. All three
observations receive the exact reviewed header hash, without a local override.
P&L dollars/percentage, saved baseline, equity, trade count and loss-display
percentage/band agree with the received StateManager frame. The natural refresh
shows equity **$6,316.12**, P&L **−$3,683.88 / −36.84% since start**, and the
unchanged rounded loss band **37% WARN**. The page returns 200/no-store and has no
page exceptions. Root visually inspected the before/after header screenshots;
the corrected label is visible and fits. Prices can update between a DOM sample
and its screenshot, so the numeric comparison uses the captured DOM/frame pair.

[Preservation](preservation.json) and [after processes](processes-after.json)
confirm the same four process PIDs, uptime and restart counts, unchanged backend
producer/transport and both canonical config hashes, and a separate `.env` hash
comparison without publishing credentials. No restart was used or needed. Browser
reload loaded only this frontend source; this is not a whole-bot activation claim.
Account-replacement and outage fault cases remain isolated evidence; they were not
induced on the running account.

Raw authenticated browser frames and screenshots remain in ignored `private/`;
no token, cookie, private account identifier or full state frame belongs in the
committed evidence. The browser baseline helper checked `.env` preservation only:
its initial guessed configuration filenames were absent. The corrected subsequent
helper checks `config/settings.json`, `config/internals.json` and `.env`; a separate
before-delivery fingerprint also pins those actual files. Do not inflate the first
capture's preservation coverage.

The first isolated author attempt had a helper assertion expecting `-$50` while
the existing renderer formats `$-50`; it is retained as a helper error. Preliminary
candidate evidence is distinguished from the final frozen candidate; failed helper
runs do not count as passing production cases. Independent helper setup failures
are documented in its own packet. No new Jest suite, paid Mercury call, real broker
fill, profitability claim or whole-Stop-3 acceptance is involved.

## Reproduce and inspect

[Source manifest](source-manifest.json) pins the before/after hashes, three helper
sources and all twelve read-back-verified members of the 16,744-byte
[execution archive](execution-evidence.tar.gz). The archive retains raw diagnostics,
the helper mistake, preliminary receipts and exact frozen candidate. Compact
results distinguish baseline, final candidate and actual delivered source.

Run the delivered production projection/header fixture from the repository root:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/header-pnl-truth/fixtures/header-observe.cjs -- node ogz-meta/inbox/codex/2026-12-24/header-pnl-truth/fixtures/header-observe.cjs delivered
```

The independent packet records its own baseline/candidate commands and source
identity. To reproduce its frozen candidate later, extract only the named inert
candidate member from either evidence archive and pass that repo-relative path
with `--fixture`; never replace production files to run a counterfactual. A later
source change requires checking the manifest rather than reusing this acceptance.

The public-browser helper is an authorized observation of the actual operator page.
It uses the existing login, changes no settings, writes raw frames/screenshots only
to ignored `private/`, and publishes only selected financial observations with the
private connection ID removed. Its machine-local Playwright/library paths are
recorded in the helper; it is not a portable offline trading test.
