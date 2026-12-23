# Independent account-equity sizing review

Question: How can account-equity percentage sizing use the wrong dollar basis in an entry?

**Result: no candidate-introduced defect reproduced in this bounded review.** The base used available capital for three percentage calculations even though available capital has already subtracted open-position and pending-order reservations. The candidate consistently uses account equity for the configured base percentage, absolute percentage cap and per-position percentage maximum. Actual execution, active state, the persisted journal and a fresh journal reload agreed in the exercised cases.

Source identity is **base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd` plus only `equity-delivery.patch`**. The patch SHA256 is `df4b84fa9b2b6c4325acc0af2ade4537703428b35b3cba4057ab4bc374589c55`. The candidate `core/OrderExecutor.js` SHA256 is `ae354452a5be902bb963c634bb93d098c7cee7cb6d478ed81e4a18bef013465d`; its base SHA256 is `bede11ab91107b918cfea903fb43cf194626c321f054752ed0b376d868c4b02e`.

I independently reconstructed all 856 source files named by the source-only manifest from Git blobs at the literal base, applied the supplied unified equity patch by exact context, and verified every base/candidate hash against that manifest. Each isolated process restored these pinned bytes before any trading-module import and verified the 37 loaded source-module hashes. Working-tree aggregate/confidence-control edits were excluded. The named source-only manifest and build script were the only author evidence read; author reports, results and behavioral fixtures were not read.

The causal path in the pinned source:

- `StateManager.getEquity`, `core/StateManager.js:779–897`, values the account from initial capital, realized P&L and each open position's own observed symbol mark. Missing required marks return `null`.
- `StateManager.getAvailableCapital`, `core/StateManager.js:905–924`, subtracts active entry notional and outstanding broker-order reservations from that equity.
- `OrderExecutor.executeTrade`, `core/OrderExecutor.js:3457–3465`, obtains both values and preserves the unavailable/no-capital refusal. Lines `3515–3558` apply the existing confidence percentage and, in the candidate at line `3547`, multiply the percentage by equity.
- `_buildEntryPlan`, `core/OrderExecutor.js:2782–2907`, applies the selected strategy multiplier; candidate lines `2806–2810` compute both dollar percentage ceilings from equity. Lines `2829–2847` retain simulated slippage, stock-share constraints and quantity rounding.
- The real simulated fill uses the planned quantity at lines `4050–4108`. The actual state writer and receipt calculations at `4333–4492` preserve both available capital and equity in the decision ledger. `TradeJournalBridge.recordEntry`, lines `733–788`, passes the actual position to `TradeJournal.recordEntry`, lines `715–802`; the ledger is appended before the journal's open-trade map accepts the record. Both long and short entries traversed their real paths.

Pinned configuration for these cases: $10,000 initial capital, 1% base percentage, 5% position maximum, 15% absolute cap, dynamic confidence enabled, and the existing confidence parameters `0.5 / 2.5 / 0.5 / 0.5 / 4`. At 75% signal confidence the actual multiplier was 1.5. The typed backtest descriptor selected `ttp_real`: $0.005/share, $0.75 minimum fee and 0.0005 slippage. No configuration values were changed in the source under review. Long fills were $10.005/share and short fills $9.995/share. An existing position was opened through the actual executor before the reserved/marked cases; its own symbol was subsequently marked through `StateManager.updateLastPrice`.

| Actual entry contrast | Equity before entry | Available before entry | Base percentage dollars → executed shares | Candidate percentage dollars → executed shares |
| --- | ---: | ---: | ---: | ---: |
| Flat long | $10,000 | $10,000 | $150 → 14 | $150 → 14 |
| Flat short | $10,000 | $10,000 | $150 → 15 | $150 → 15 |
| Existing position, long | $9,999.25 | $9,509.005 | $142.635075 → 14 | $149.98875 → 14 |
| Existing position, short | $9,999.25 | $9,509.005 | $142.635075 → 14 | $149.98875 → 15 |
| Existing position marked up 20%, long | $10,097.299 | $9,607.054 | $144.10581 → 14 | $151.459485 → 15 |
| Existing position marked down 20%, short | $9,901.201 | $9,410.956 | $141.16434 → 14 | $148.518015 → 14 |
| Isolated paper path, existing position marked up 20%, long | $10,097.299 | $9,607.054 | $144.10581 → 14 | $151.459485 → 15 |

The change reaches real entry quantity when the dollar difference crosses a whole-share boundary. Rounding masks the difference in two of the displayed reserved/marked cases; equal quantities there do not imply an unchanged denominator. The 14→15 short-share contrast changed executed notional from $139.93 to $149.925; the long contrast changed $140.07 to $150.075. The actual journal entry and fresh reload matched the active position's quantity-derived notional, account-equity receipt, available-capital receipt and final percentage in every successful case.

Four additional calls to the actual planner used equity $10,000 versus available capital $8,000 and requested $4,000. A 2% absolute ceiling resolved to $200 in the candidate versus $160 in the base. A 5% position maximum resolved to $500 versus $400. Both long and short plans used these amounts and retained their existing share rounding. A missing-mark contrast removed the existing position's observed price inside the disposable fixture; the next entry returned `equity_unavailable` in both variants, with no order accepted, no new active position and no new journal bundle.

Execution commands and exits are in `command-receipt.json`; the final runs both exited 0. `comparison.json` contains the independently calculated percentage-dollar and whole-share comparisons. `base-results.json` and `equity-results.json` retain actual trace events, active records, saved entries and reloaded entries. `source-receipt.json` records all hashes and the initial workspace census; `workspace-after.json` records the final census. `source-evidence.txt` retains numbered excerpts from the exact pinned source. `fixtures/build-source.py`, `fixtures/source.json` and `fixtures/review.cjs` make the evidence reproducible.

Two preliminary fixture issues are retained transparently: `equity-first.log` rejected an incomplete synthetic decision ledger at the real state writer; `base.log` and `equity.log` then exposed the fixture's comparison of an in-memory `undefined` key with JSON persistence that omits that key. The fixture supplied the real producer-required ledger fields and compared JSON-compatible content. Both `*-v2.log` runs then succeeded. The final runs additionally record loaded source hashes, exercise the paper marked-gain contrast and execute the missing-mark refusal. These preliminary issues were fixture failures, not findings against the candidate.

**Limits:** These are isolated production-component executions with synthetic selected-strategy inputs and synthetic native-shaped history. They are not whole-runner, actual detector, provider-network, broker REST, PM2, browser or customer-visible proof. The `paperTrading` branch ran locally inside mandatory isolation; it is not a paper-runtime activation receipt. No external evaluation-rule gate was configured in the context. The review does not establish aggregate exposure/available-room enforcement, concurrent-entry behavior, pending-order lifecycle behavior, external account reconciliation, profitability or calibration; the separate aggregate patch was not loaded. The review establishes the percentage basis and its exercised entry/state/journal consumers only.

**WHAT I DID:** independently reconstructed the assigned source; executed the actual planner/executor/state/journal; compared base and candidate results; retained source, commands, observations and limits in this assigned inbox.

**WHAT I DID NOT DO:** edit production, configuration, shared documentation, Git/index, runtime, learned banks or real state; call a broker/model service; run Jest; delegate; read author outcomes; release timing authorship. Parent owns integration and any activation.

**WHAT I ASSUMED:** the parent-supplied base and equity patch define this review's candidate; the source manifest defines the eligible isolated source set. Both were independently checked against Git content and exact patch application. The working branch stayed `codex/archive-legacy-env`; working HEAD was `050334acb929b0cccdf2013dc34c1607b81ff59f` during the recorded execution. The index stayed unchanged. Concurrent edits to settings/internals/ConfigLoader/OrderExecutor were observed in the final host census and were never imported into these probes.
