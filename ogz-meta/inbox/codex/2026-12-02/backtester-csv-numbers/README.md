# Preserve numeric truth in backtest CSV results

The actual page admitted malformed native/Matrix money as zero, replaced a legitimate zero native P&L with an alias value, and replaced a legitimate zero ending balance with an inferred balance. This repair changes the existing result-reader boundary in `public/command-center.html`. It does not calculate new trade outcomes, alter execution or replace the delivered quoted-cell parser.

## Change and review

Required numeric result fields must be supplied and finite before metrics, rendering or persistence. The error identifies the data row and column, preserving the previous displayed and saved run. Optional missing values remain unavailable and display `N/A`; present malformed optional values are rejected. Native zero values remain zero. Matrix fee totals use imported fee values, remaining unknown if any component is unavailable. Unavailable native confidence has its own analysis bucket.

The Python `tools/backtest-matrix.py` worker-summary schema is now recognized and explicitly rejected, with a pointer to its companion `matrix.json`/worker receipts. Previously its failed or incomplete run rows could pass through the generic trade reader and become fabricated $0 trades. This is a truthful admission boundary, not new support for that summary format. JavaScript `tools/matrix-sweep.js` leaderboards remain supported, including legitimate zero-trade results with blank fees/drawdown.

[Independent Astra review](REVIEW.md), under Trey's standing Mercury exception, returned `no_break_found` for candidate `d01147aa0dae9f20dce22cb4624fdf79c4cd28e2`, base `29bbcf5eb89c43b3d5f2e9eee0d35dbe06ab1f5a`. Its only production file has SHA-256 `78edce9b936ea23d4170acb0625b81e2ab719f155b5e7663f1987252a705fc40`. Before delivery, evidence-only commit `70fc3f6f` advanced HEAD; it changed no production dependency or candidate bytes. The review is source evidence, separate from the following executed checks.

The review caught an initial regression: treating Matrix fees/drawdown as required rejected legitimate completed zero-trade reports. Those fields now remain optional/unavailable. It subsequently identified the Python Matrix routing and null-confidence bucket gaps; both were corrected and re-reviewed before delivery. Arbitrary altered schemas, generic/TradingView interpretation and old saved-result migration are outside this repaired contract.

## Actual verification

Every page execution ran through `python3 scripts/test-isolated.py`, with explicitly supplied fixtures under `fixtures/`. No Jest suite was added. [Numeric observations](receipts/numbers.json) exercise the actual page functions and synthetic DOM/storage: real zero P&L with a conflicting alias, malformed net, infinite fees, missing required fees, zero ending balance, malformed Matrix money, valid zero-trade Matrix results, unavailable confidence and the Python worker-summary rejection. Original generated native/Matrix CSVs also import, save and reopen with matching results. Before-repair observations are retained in `receipts/before.json`.

[Real-browser results](receipts/browser.json) use Chrome 158.0.8127.107 inside the same mandatory isolation, the actual page and assets, actual `File`, `FileReader`, DOM and localStorage. Three original generated files were imported, saved, reloaded and reopened by clicking the rendered run catalog. No JavaScript runtime exceptions were reported:

- All-strategy native sample: 38 positions / 38 rows, +$39.12416000000109 net, $0 commissions. [Visible result](receipts/native.png).
- Explicit-commission native sample: 71 positions / 71 rows, −$105.0711399999985 net, $106.50 commissions. [Visible result](receipts/commissions.png).
- JavaScript Matrix comparison: one configuration, 71 reported trades, −$105.07 rounded net and $106.50 fees. [Visible result](receipts/matrix.png).

An invalid native money cell produced the expected row/column message without replacing the accepted result or changing browser storage. The screenshots were also visually inspected. These samples contain no partial exits; they do not establish correctness of exit-row versus position counting.

The diagnostic browser was extracted, not installed, from Google's Chrome package (SHA-256 `fad824640cf22c30d0107952e4fa725da307e249e3401ffce67106e9229d6c78`). Its temporary `/usr/local/share/ogz-backtester-browser-20261202` tree also contains extracted shared libraries; no package installation scripts or bot dependencies were changed. A child-only library path lets the existing isolation launcher mount it read-only under `/usr`. The browser itself uses a disposable profile and cannot access the operator environment or network. Initial verification attempts failed from missing browser libraries and a fixture HTTP server serving HTML for JavaScript assets; the fixture was corrected, and the complete failed outputs remain locally. One earlier VM comparison assertion also needed normalization of cross-context objects; it did not require a production change. These failures are not represented as successful checks.

## Delivery boundary

Only the page's numeric admission/display behavior and its supporting receipts are delivered. The original result files and financial reconciliation are in the [Matrix comparison](../backtester-matrix-fee-comparison/README.md) and [native replay](../backtester-working-lifecycle/README.md). No new fees, strategy policy, trading defaults, PM2 activation, broker calls, operator state, journals or learned-bank writes were introduced. Nineteen unrelated inherited source edits and the inherited changelog tail remain preserved. The existing source-based static page is updated on disk; this packet proves isolated browser behavior, not the public hostname or a live bot restart.

Whole-backtester acceptance remains open for partial-exit report populations and the disposition of the inherited working-source build. Old saved results are not silently rewritten. Missing financial inputs are not made plausible to produce a green result.
