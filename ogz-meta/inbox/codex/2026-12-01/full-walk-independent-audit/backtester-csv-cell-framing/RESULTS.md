# CSV/TSV cell-framing candidate

The page now preserves double-quoted cell boundaries and reports malformed structure through its existing visible import-error path before calculation or saving. The one isolated before/after execution completed with launcher exit **0**, actual child exit **0**, **37 observations and 37 completed checks**, and no diagnostic failure. This is author verification; independent review and delivery remain with the parent.

Only `public/command-center.html` changed in production. Its original SHA-256 is `f04a5c2a895fc07b4861bc0d179782443c7dfcea477958eecf8d90bc8a8f5021`; the verified candidate is `ebe1634ed6905d02d23a383df017b0bf3cbeb01c4fdcd37e45e281d266a5ef58`. The source remained identical during execution. The actual authoring baseline is HEAD `c62d1cd556c5dec054f458ee6eb7bc3f8ef59fd3`; `BASELINE-CLARIFICATION.md` preserves the earlier proposal's HEAD discrepancy instead of rewriting it.

## Change and ownership

- [parseCSV](/opt/ogzprime/OGZPMLV2/public/command-center.html:203) scans cells, records and double quotes. It chooses comma or tab from the first nonblank header outside quotes; a header containing both separators is visibly refused. A header with neither uses the comma convention. Quoted separators, CR/LF contents, whitespace, apostrophes and escaped double quotes are decoded without the unquoted cleanup. Outside quotes, LF, CRLF and lone CR end records.
- [Header and row assignment](/opt/ogzprime/OGZPMLV2/public/command-center.html:214) retains header trim, refuses empty/duplicate names and mismatched row widths, and builds null-prototype row objects. Supplied `__proto__`, `constructor` and `toString` cells become own data properties.
- [processData](/opt/ogzprime/OGZPMLV2/public/command-center.html:275) returns parser errors unchanged. [The FileReader callback](/opt/ogzprime/OGZPMLV2/public/command-center.html:824) displays them before reading missing format/row fields or reaching `saveRun`. No new throw or recovery catch was added.

The parent explicitly retained unquoted `.trim()` and edge-apostrophe cleanup to avoid changing accepted `'25'` to a nonnumeric value in the unchanged financial consumer. Apostrophes do not frame delimiters. Strict opening/closing double-quote placement is intentional: surrounding unquoted whitespace is not silently repaired. Physical whitespace-only records, including tab-only TSV records, remain skipped; explicitly double-quoted empty cells remain rows. These decisions are additive in `ACCEPTED-ADDENDUM.md` and `BLANK-RECORD-REFINEMENT.md`.

The traced native writer [BacktestRecorder](/opt/ogzprime/OGZPMLV2/core/BacktestRecorder.js:425), [Matrix writer](/opt/ogzprime/OGZPMLV2/tools/matrix-sweep.js:1065), and [Pine plot labels](/opt/ogzprime/OGZPMLV2/pinescript/SmartMoneySweep-v4.pine:631) are unchanged. The native and Matrix writers use comma joins; this task does not claim that every possible unescaped future writer value is valid CSV. A malformed supplied record is now refused rather than guessed. No demonstrated writer amendment was required for the preserved genuine controls. External TradingView/MT4 serialization was not obtained; the named-format cases are synthetic shapes supported by the current page.

## Observed behavior

| Boundary | Actual before/after result |
| --- | --- |
| Ordinary CSV/TSV, empty trailing cells, BOM/CRLF/no final newline | Accepted; normalized data and save/reopen retained. Lone-CR records now produce the two supplied rows instead of zero. |
| TSV with a comma in a data cell | Header remains two TSV columns; `25` reaches the existing profit consumer and the note remains `alpha,beta`. Old global delimiter detection produced one wrong header and zero profit. |
| Quoted comma/tab, CRLF/LF and doubled quotes | Each supplied logical record remains one row with the exact decoded cell. The old parser created two outcomes from the multiline controls. |
| Legacy apostrophes and quoted contents | Unquoted `'25'`, `'25`, and `25'` retain their old numeric result. Double-quoted whitespace and apostrophes remain literal cell content. |
| Whitespace-only TSV records | Generic/native/Matrix controls retain 2/4/1 rows, including blank prefixes and intervening/trailing tab-only rows. Explicit quoted-empty TSV remains one row. |
| Native control | All four close-outcome records and full normalized data are identical before/after and on reopen: two trade IDs, two partial flags, net `3.7121000000005893`, fees `4.5`, final balance `10003.712100000002`. These are viewer results from saved synthetic replay evidence, not a new trading run. |
| Matrix control | One configuration row and normalized Matrix data are identical before/after/reopen; net `3.71`, reported outcome count `4`, configured stop magnitude `10`, canonical baseline `0.8`. |
| 12 malformed inputs | Empty file; unclosed/misplaced quotes; content or space after closing quote; space before opening quote; too many/few cells; empty/duplicate headers; ambiguous comma/tab header; apostrophes around a comma-separated number. Every candidate case returns the recorded visible error, leaves state empty and performs zero save writes. |
| Existing saved result followed by malformed import | The actual Back action returns to import; the malformed callback preserves the previous stored strings and performs no additional write. Header-only input retains the existing no-result/no-save behavior. |

The complete cases, inputs, parsed values, callback state, rendered HTML, exact stored strings, storage operations and fresh-context reopen results are in `runs/before-after-01/OBSERVATIONS.json`. `CASE-SUMMARY.json` is a compact extraction, not a second execution.

## Monetary limits remain explicit

This repairs cell framing, not the pending generic financial contract. Quoted `"1,234.50"` now stays one cell, while the unchanged `Number(value) || 0` consumer produces zero; the old split incorrectly produced one. The explicit `return_pct=2, net_profit_usd=97, fees_usd=3, balance_after=5097` control still produces net 2, fees 0 and synthetic final balance 10002 before and after. No preferred number format or column mapping was selected.

The genuine Matrix parsed row contains `fees=4.50`, and [processMatrixSweep](/opt/ogzprime/OGZPMLV2/public/command-center.html:329) preserves `configs[0].fees=4.5` on import and reopen, both before and after. Its separate `summary.totalFees=0` is an existing unused Matrix summary placeholder: the [Matrix metrics branch](/opt/ogzprime/OGZPMLV2/public/command-center.html:551) and [Matrix rendering route](/opt/ogzprime/OGZPMLV2/public/command-center.html:776) do not display that summary Fees value. The persisted observation therefore does not demonstrate lost Matrix fees or a zero-fee UI. Parent supplied that distinction during final evidence review; source and saved observations were then checked without another execution. Native explicit fees and balances also survive. No event/outcome interpretation, aggregation, ranking, saved-record migration or trading policy changed.

## Execution and limits

Exact argv, fixture/source hashes and timestamps are in `runs/before-after-01/INVOCATION.json`; complete stdout/stderr and actual exits are adjacent. `capture-run.py` invoked `python3 scripts/test-isolated.py` with the six explicit fixtures and the actual complete page scripts. There was no timeout, retry, new Jest test, worker rerun, host source import, provider call, real storage/state read or runtime action. The isolation guard ran before fixture imports. Stderr contains only the launcher's isolation notice.

The harness reuses this agent's previously frozen synthetic DOM/FileReader/localStorage scaffolding, disclosed in `fixtures/identities.json`. Production page functions were not replaced. It observes real script and callback behavior against synthetic browser I/O; it does not establish browser layout, real asynchronous FileReader timing, browser storage quotas or external export compatibility. Equality assertions compare JSON-compatible normalized data; complete observations also retain nonfinite diagnostic markers where applicable.

The initial candidate counted tabs as record content. Parent caught that during source inspection before any execution. Its exact source and patch are retained as candidate-01; it was never run. The corrected candidate had one successful execution and no failed diagnostic attempt. No peer packet was read. Prior source and money-diagnostic freezes remain immutable. No staging, commit, push, Mercury invocation or independent-review verdict is claimed.
