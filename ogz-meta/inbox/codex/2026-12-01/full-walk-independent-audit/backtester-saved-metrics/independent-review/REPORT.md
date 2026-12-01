# Independent review: saved Command Center profit factor

**Disposition: no introduced blocker found for this candidate's profit-factor save/list/reload/display path.** The base has a reachable false-zero display after saving a no-loss run, and also converts an unavailable matrix profit factor to zero at import. The candidate preserves the distinction between a finite value, an explicitly unbounded value and an unavailable value through both JSON stores and the displayed result. This conclusion is limited to that behavior and the evidence below.

Reviewed candidate tree: `8dfb5ff70104949c5a997aea1e8483d17d1b286b`.
Reviewed base commit: `f505b4e1449d814639dd5ee04f4c91f5950db11a`.
Only `public/command-center.html` differs. Its candidate SHA-256 is `8456ad85e095e3166079615b7858ef60492617f70fe6d42153695afb3817a2a5`; base SHA-256 is `92673dbbb35f835a92f19482ecbec9c1924aa7da17eb53140ec595178fc72884`. The private alternate Git object directory was used only for named pinned-source access. The author's narratives, fixtures, results and conclusions were not opened.

## Actual route and reachable base failures

For native trade CSVs, `core/OrderExecutor.js:461-464` calls the recorder; `core/BacktestRunner.js:691-698` exports its CSV. `core/BacktestRecorder.js:159-217` computes the closed record's net P&L after fees, and `:424-560` exports that P&L as `net_pnl_dollars`, alongside prices, time and trade identity. These owners are identical in base and candidate. Their presence establishes the native file route; the probe invokes the actual Recorder methods with synthetic closed-trade inputs rather than executing an OrderExecutor or full trading run.

The page detects that native CSV by `trade_number` and `entry_price`, parses rows, and sends them through `processOGZPrime` to `buildMetrics` (candidate `public/command-center.html:187-218,287-344,407-458`). **The page computes this profit factor from imported CSV net P&L; it does not load the runner's summary profit factor.** This distinction matters: the pinned Recorder's own `getSummary()` emits `'N/A'` when there are no losing records (`core/BacktestRecorder.js:571-583,657-659`), while the old page independently computes numeric `Infinity` for positive gross wins and zero gross losses (base page `:382-386,422`). The candidate keeps the page's existing unbounded interpretation but represents it as a JSON-safe string.

The base failure needs only a valid imported CSV with gains and no losses, followed by reopening the saved run:

- On first import, base `buildMetrics` produces numeric `Infinity` (`public/command-center.html:422`), and the metric card displays `∞` (`:451`).
- `handleFile` calls `saveRun` automatically (`:708-715`). `saveRun` places the same value in the run-list entry and full data object, then calls `JSON.stringify` for each (`:676-681`). In the executed observation, both stored values become JSON `null`.
- The saved-list renderer coerces `null` through `Number(...).toFixed(2)` (`:699`). Clicking the entry parses the saved data and renders it without reconstructing the missing metric (`:730-734`); `fmt` also coerces through `Number` (`:153`). The result is a red `0.00` on both the saved list and reopened metric card.

The executed trigger used two actual Recorder records with net profits $10 and $20. The page initially showed `∞` and then showed red `0.00` after reopening, alongside unchanged +$30 P&L and 100% win rate. This is a misleading research receipt: an operator can reject or miscompare a run because reopening it changes the reported profit factor. The page change does not alter trades, balance or order execution, and no dollar amount of downstream loss is established.

There is also a reachable matrix import path for unavailable profit factor. The pinned Recorder can supply `'N/A'`; `BacktestRunner.js:590-611` includes the Recorder summary in JSON, the matrix reader converts `'N/A'` to `null` (`tools/matrix-sweep.js:780-781`), and its CSV writer emits a blank field (`:953-965`). The old page's `Number(r.profitFactor) || 0` converts that blank to zero (base page `:215`), includes the invented zero in the arithmetic average (`:227`), and persists it as a number. The probe uses synthetic rows matching this exact CSV contract, not a newly executed matrix worker. A three-row blank/2/0 input displayed top-config PF `0.00` and average PF `0.67` on the base. Neither number truthfully represents the missing metric's availability.

## Candidate behavior and contrary evidence

Candidate `profitFactorValue`, `formatProfitFactor` and `profitFactorColor` (`public/command-center.html:157-176`) preserve finite nonnegative numbers, normalize the supported infinity representations to `'unbounded'`, and display unavailable input as `N/A`. Native CSV metric production emits a finite ratio when it exists, `'unbounded'` for positive gross wins with no gross losses, or `null` for an unavailable ratio (`:407-415,451`). A real zero ratio from losses with no gains remains numeric zero.

Matrix import now retains unavailable values (`:225-252`); it does not silently average only the known rows. Its average stays unavailable if any input is unavailable, and an all-known set containing an explicitly unbounded value stays unbounded. The card, table, overview and saved-list renderers use the shared representation (`:462-480,489-510,562-568,718-733`). Existing rank selection remains by net P&L (`:242`); this repair does not introduce a ranking or trading rule.

`saveRun` still serializes the actual produced value in both the list and the run data (`:704-711`), and reload still parses that data through the registered saved-list click handler (`:759-764`). The producer correction makes these unchanged JSON calls preserve the intended type. A legacy saved `null` renders unavailable; the candidate does not guess that an old null originally meant infinity.

The isolated observations were:

| Case | Base saved/reloaded result | Candidate saved/reloaded result |
| --- | --- | --- |
| Actual Recorder CSV: +$10, +$20; no losses | Initial `∞`; JSON/list PF `null`; list and reopened PF red `0.00` | JSON/list PF `'unbounded'`; initial/list/reopened PF `∞` |
| Actual Recorder CSV: +$10, -$5 | Numeric 2; `2.00` throughout | Numeric 2; `2.00` throughout |
| Actual Recorder CSV: -$10, -$5 | Numeric 0; `0.00` throughout | Numeric 0; `0.00` throughout |
| Actual Recorder CSV: two flat records after fees | Numeric 0; `0.00` throughout | `null`; neutral `N/A` throughout |
| Matrix contract rows: blank, 2, 0 | Config PFs `[0,2,0]`; top PF `0.00`, average `0.67` | Config PFs `[null,2,0]`; top and average PF `N/A`; known table values retained |
| Matrix explicit `Infinity` import spelling | Initial `Infinity`; JSON loses it to null; reopened `0.00` | `'unbounded'` survives; card, average, table and saved display use `∞` |
| Legacy saved null shape | List and reopened PF `0.00` | List and reopened PF `N/A` |

The explicit matrix `Infinity` spelling is an import compatibility case, not a claim that the pinned native matrix producer emits it. Full before/after HTML, list JSON, run JSON, CSV input, normalized records and typed PF observations are retained in the run receipts. The matrix table and overview were actually rendered and retained; no screenshot or browser layout claim is made.

## Verification and limits

Two isolated executions completed, each with seven bounded cases; both exited 0 and every fixture assertion passed. There were no failed probe attempts or discarded fixture versions. Commands, fixture hashes, full stdout/stderr and exit status are in `runs/01-base/` and `runs/01-candidate/`. Observation SHA-256s:

- Base: `3a52690e95f58d07dc20dcc7ae68f8365e7d1bd822b31a4d3cde08e125938887`.
- Candidate: `828faf51f98fe170e1e4884c96d61aa4bca568f23393a485ef1e251e121cf548`.

Both commands used `python3 scripts/test-isolated.py` with explicit fixture paths. The namespace wrapper restored exact pinned page and dependency bytes before Node execution. The import guard checked every loaded application module against that source bundle. Actual Recorder constructor, `recordTrade`, `exportCSV`, `getSummary`, the complete inline page script and its registered drop/init/reload/config-tab handlers executed. No application method or metric calculation was replaced.

Browser boundaries were explicitly adapted: an in-memory DOM retained assigned HTML and listener callbacks; a string-valued Map implemented localStorage; FileReader supplied exact CSV text synchronously. Native JavaScript JSON serialization/parsing was used. No real browser, real storage profile, quota/origin/error behavior, browser rendering engine, analytics or font request was exercised. This verifies the application data/HTML path, not pixel layout or durable browser storage under failure. Matrix CSV rows were synthetic contract inputs; matrix workers and their report financial correctness were not rerun.

Preexisting lost information remains a limit. The base may already have stored a coerced numeric zero for an unavailable matrix value. The candidate cannot distinguish that old zero from a genuine zero, and correctly retains numeric zero; this review does not certify old saved histories. Reimporting the original CSV through the corrected producer can rebuild a new receipt when that original remains available. Existing storage-error catches, CSV validation/general parsing, raw trade-count semantics, and other metrics are not certified by this PF-only repair. No speculation about improved profitability, strategy promotion or live policy is warranted.

The smallest coherent correction boundary is the page's PF producer/normalization contract and every saved/reloaded display of that value. This candidate occupies that boundary without changing the trading engine or historical saved data. No further source repair is requested by this review.

## Independence, coverage and workspace

All 11 accepted governing identities, including the full Mercury guide/rules, matched prior full-read receipts before source work (`START.json`). The candidate page was read completely, with the aggregate-tool truncation recovered explicitly; Recorder was read completely, with targeted reads of the caller/report/matrix owners. `SOURCE-MANIFEST.json` records ranges, source identities and execution dependencies without treating identity checks as full semantic reads.

I previously authored separate JavaScript backtest result-reader changes and received parent notices of the CSV delivery. This review used the assigned older base, not those later reader changes. No author's saved-metrics narrative, fixture, result or conclusion was read. A narrow memory-registry lookup returned only standing scope/correctness instructions, not technical findings. One accidental broad tracked Git grep was executed before the pinned/scoped caller query; its captured output was overwritten without being printed or inspected, so no result from it informed this review. This method error is disclosed rather than claiming every search was scoped. Historical alignment exposure remains as previously disclosed; no historical finding was used as evidence or a lead here.

At start, host HEAD was `71d71da31666cbb706a11bd65a3cce7791a5976a`, branch `codex/archive-legacy-env`, and staged paths were empty. At the end it was `8719961e8308f51b6199d3104890349800edc2a4` (`docs(walk): record settled replay order and current deliveries`), with staged paths still empty. The host page continued to match pinned base bytes; every starting dirty-file hash except the parent-owned changelog remained unchanged, and all 11 governing identities still matched. Inherited production/config edits were excluded by exact restoration inside isolation. `END.json` retains the state comparison. I wrote only this independent-review packet; no host source/config/index/runtime edits, broker/provider/PM2 operation, Jest suite, commit, push or broad trading run occurred.
