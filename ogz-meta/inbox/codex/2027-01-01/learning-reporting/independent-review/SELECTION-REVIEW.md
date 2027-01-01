# Independent selection follow-up — delivery candidate

Ordinary stock/crypto selection is accepted on this source pin within isolated execution. The actual BTC watchlist click resolves to BTC-USD and displays that runner report; explicit null remains null across stock/crypto roundtrips. One consumer-accepted synthetic acknowledgment sequence leaves the card on the wrong symbol after a later actual customer click. No current executable backend producer of that acknowledgment was found. The conditional behavior is reproduced below as an explicit limit, not classified as a reachable current-backend defect, a natural customer incident, or a blocker to ordinary canonical selection acceptance.

This follow-up preserves the frozen original `REVIEW.md`, its 38 reporting checks and 12 whole-method BacktestRunner summary checks. No author fixtures/results or other agent browser conclusions were read. No production, runtime, configuration, bank, Git or provider action was performed. Only the assigned independent-review artifacts were created.

## Source identity

Base: `9c1d08abf9271cea93e1f4c6dd83ef2a85b2cf5a`. The parent supplied `candidate-delivery.json` identifies the seven-file candidate by SHA256; this is a byte pin, not a new immutable Git tree. The five other candidate files are unchanged from the previous review. PatternCard and its v2 cache version are the follow-up change.

| Candidate source | SHA256 |
| --- | --- |
| `core/BacktestRunner.js` | `00db8483ef5e740cefd7cacbb6cec4cd7570308c1bbc840c064d6db65ed52e7b` |
| `public/js/core.js` | `5894d09a5d9d7181639a06b276528f473ace42aa3e35769eecc29505a36ea3c0` |
| `public/js/panels/live-readouts.js` | `b0dea0653c65325c6382f74ee88cceb22295e179dca784520d13cac30c589e5d` |
| `public/js/panels/pattern-card.js` | `e2102238a37ea2fe558211b180a4195dcaec40cb5c348677d0b59962342a07b7` |
| `public/unified-dashboard-v2.html` | `1982df21c7399e4141cc319b9661bb4fee9a856f2d033b11659991000168d912` |
| `public/unified-dashboard.html` | `4f1d05294d6fa6709cd435846939999a55ca777eb07191caced239bde748bfd8` |
| `run-empire-v2.js` | `5754de4dc25ad2944200146fdb0f39db78d6663c9e9d509176e6e35ea4b81fa2` |

Actual loaded sources are recorded in `SELECTION-SOURCE-CHECK.json`: 160 files, 153 matched the pre-execution source manifest; seven additional imports were hashed during execution and all matched the host afterward. All 160 post-run comparisons matched. The exact source pin, command receipts, stdout/stderr and compact byte/hash index are retained separately. HTML was hashed/read as asset provenance; it was not rendered by a real browser in this probe.

The existing selection path executed is:

- Actual WatchlistStrip generated ticker element → actual `onCardClick` and `setSelected`, `public/js/panels/watchlist-strip.js:565` and `:719`.
- Actual ChartPanel generated options and `switchAsset`, `public/js/panels/chart-panel.js:748` and `:1557`. BTC and ETH become the existing selectable BTC-USD/ETH-USD values. Actual chart dropdown listener is at `:1501`.
- Actual Empire explicit selection handlers and canonical option lookup, `public/js/run-frontend-empire-v2.js:267`, `:290`. Its actual scope-change bus then reaches PatternCard `public/js/panels/pattern-card.js:1096`, `:1124`.
- Actual runner `broadcastPatternAnalysis`, `run-empire-v2.js:3448`, generated TSLA/BTC-USD/ETH-USD report frames; actual Socket JSON dispatch and PatternCard `onPatternAnalysis` (`:1063`) consumed them. Synthetic historical scores .81/.87/.72 are supplied score inputs, not claimed freshly calculated historical scores. The score/statistics owner verification remains the prior frozen review.

The fixture executes actual `OGZ.init()` with the real registered modules. The real chart creates the selector options; the real Watchlist creates its cards and shared event bus. Its existing 50ms chart/bus binding timer is advanced once. No selection normalizer, click handler, scope setter, socket dispatcher or card renderer is replaced. Browser DOM/event mechanics, transport and third-party chart drawing are narrow fixture hosts. No browser layout, exchange, relay, authentication or runtime incident is established.

## Executed ordinary and contrary results

`selection-attempt-1.json`: 16/16 assertions, launcher exit 0. Actual stock boot is TSLA; incoming BTC-USD/ETH-USD reports do not steal it. An actual BTC element click selects BTC-USD in chart/Empire/card and renders its .87 historical score. Repeating the BTC click keeps canonical identity. A selected BTC-USD null clears current evidence while retaining labeled detection history. Selecting TSLA renders its .81 report; returning to BTC preserves its explicit null. Actual dropdown selection reaches ETH-USD and its .72 report. A selectable TSLA acknowledgment does not immediately replace the customer's ETH-USD card. A later BTC click restores the expected canonical crypto card; an unselected TSLA null leaves that selection intact. A separate preselected-crypto boot contrast proves card initialization works before Empire initialization. That lifecycle contrast does not assert the active page defaults to crypto.

`selection-attempt-2.json`: the same checks plus the acknowledgment/customer-click interaction below; 16/17 assertions, launcher exit 2. No fixture/Empire execution errors were recorded. The failed assertion is `customer selection of acknowledged symbol reaches the card`.

## Conditional wrong-symbol evidence after an acknowledgment

1. Customer selects ETH-USD through the actual chart dropdown. Selector, Empire and PatternCard are ETH-USD; card confidence is .72.
2. Feed the consumer-accepted synthetic socket frame `{type:'asset_switched', symbol:'TSLA', asset:'TSLA'}`. The actual Empire route recognizes the acknowledgment (`public/js/run-frontend-empire-v2.js:471`) and changes its scope symbol to TSLA (`:246`). The chart selector and card remain ETH-USD. The new PatternCard reason filter correctly ignores this acknowledgment (`public/js/panels/pattern-card.js:1100`).
3. Click the actual TSLA watchlist element. Watchlist and chart selector become TSLA; Empire already holds TSLA. Its `setScopeField` returns without a symbol event for identical values (`public/js/run-frontend-empire-v2.js:231`). The only later scope event is the broker field; PatternCard accepts only symbol events (`public/js/panels/pattern-card.js:1097`).
4. Result: watchlist TSLA, chart TSLA, Empire TSLA, but PatternCard ETH-USD/.72. The expected TSLA current evidence is .81. This misrepresents which selected instrument the current pattern evidence describes until another effective symbol selection occurs.

Exact state snapshots are cases `contrary-ack` and `customer-selects-acknowledged-symbol` in attempt 2; its top-level `scopeEvents` retains the whole event sequence. The case-attached event arrays reference that completed sequence, while each case's UI snapshot is independently copied at the time of the case.

Reachability classification: the consumer accepts this synthetic acknowledgment and executes its normal customer-selection handler afterward. Current source search finds no executable backend `asset_switched` producer; Empire's `SCOPE_ACK_FRAMES` contains only that event. The literal appears in current frontend consumers, retained tests and a historical design bundle. The bounded command was `rg -n --glob '*.js' --glob '!node_modules/**' --glob '!ogz-meta/**' --glob '!backups/**' --glob '!archive/**' "asset_switched|SCOPE_ACK_FRAMES" .`. Therefore this fixture does not establish a current-backend trigger, a naturally reachable production defect, or a customer incident. It remains an explicit conditional consumer limitation; it does not block acceptance of ordinary canonical stock/crypto selection for this repair. No redesign or extra repair is requested by this review.

## Reproduction and custody

The executed command for both attempts is retained in each `selection-attempt-N-command.json`:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/selection-review.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/selection-source-pin.json \
  -- node ogz-meta/inbox/codex/2027-01-01/learning-reporting/independent-review/fixtures/selection-review.cjs
```

Attempt 1 fixture bytes are preserved as `fixtures/selection-review-attempt-1.cjs`; attempt 2 remains `fixtures/selection-review.cjs`. The source pin is `fixtures/selection-source-pin.json`. `SELECTION-ARTIFACT-INDEX.json` records exact receipt/fixture/source-check hashes. No previous frozen fixture or report was overwritten. No further cases or repair design are part of this review.
