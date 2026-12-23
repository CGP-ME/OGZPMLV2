# Independent active-position owner-label review

Question: How can active-position strategy ownership presentation mislead the operator?

**Disposition: no candidate-introduced defect reproduced in this bounded display review.** The candidate displays the supplied strategy owner and explicitly identifies unavailable ownership without guessing a strategy.

Candidate `1add82d999d776ac898532aae9e102eaa56d9fd4` versus base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd` changes only `public/js/panels/open-positions.js`. The full candidate file was read, lines 1–1192, with initially truncated source output recovered. Candidate SHA256: `af94e5f59235302c5433e7b6bb9f63cfc76dd02548ed5dbd9c1708c158bd2ab0`. Both candidate and exact base hashes are asserted by the independent fixture. No author fixtures, results or conclusions were read.

## Executed cases

The actual pinned module ran unchanged inside a Node VM through `python3 scripts/test-isolated.py`. Its actual `init`, registered socket handlers, row template, public API and event-bus callbacks ran against explicit DOM/socket/timer test doubles. No installed DOM or browser package was available; no dependencies were installed.

| Case | Observed result |
|---|---|
| Long TSLA / short AAPL authoritative positions | Correct independent LiquiditySweep / MarketRegime labels |
| Price tick, watchlist selection, time callback | Owner labels retained |
| Refreshed authoritative owner and missing owner | Label changed to RSI; absent owner became Unavailable |
| Absent, empty, whitespace and non-string values | Unavailable; no invented strategy |
| Markup-like strategy name | Literal textContent assignment; no child markup in owner cell |
| Stop-edit request/result rerenders | Owner retained; one expected stop request captured |
| Trade close and empty authoritative snapshot | Owner row removed with position |
| Legacy scalar position after entry trade event | Unavailable because that existing legacy cache does not preserve strategy |
| Exact base module | Position row had no strategy-owner display |

The command exited 0. Injected CSS contained a full-grid-row owner cell, normal whitespace and wrap-anywhere rules. This verifies the actual stylesheet text, not pixel layout. Exact command and raw results are in `review-v1.log`; structured observations are in `results.json`; fixture and source receipts are in `fixtures/review.cjs` and `source-receipt.json`.

## Producer/consumer evidence and limits

The pinned candidate's StateManager projection supplies `strategy: trade.entryStrategy || trade.strategy || trade.source || null` at `core/StateManager.js:5067`. That producer was source inspected, not executed in this UI review. The existing panel normalizer keeps `raw.strategy` at `public/js/panels/open-positions.js:813`; authoritative position snapshots replace rows at 942–950. The added template cell at 633 is empty HTML, and the supplied owner is assigned with `textContent` at 636–638. CSS is at 235–240. Existing legacy entry caching at 878–887 does not store strategy; the new label truthfully reports Unavailable for that path.

The display trusts supplied backend provenance; it does not independently establish that the backend named the correct strategy. No live websocket, StateManager execution, production dashboard, browser parser, CSS layout, accessibility tree, screenshot or runtime activation was tested. The literal-text case demonstrates the actual safe assignment mechanism and empty template cell using a DOM double; it is not a browser security exercise. There is no basis here to claim visible narrow-screen layout or customer-visible activation.

Branch and HEAD remained `codex/archive-legacy-env` / `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`. The index SHA256 remained `aca1073ba54672b2dbc49c1950b8df19e4e279f5ad6e2f89539394272e540563`, with no staged paths. Only this assigned inbox was written; no production, shared documentation, Git/index, runtime or config changes were made.
