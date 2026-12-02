# Independent source conclusion: recognized CSV header binding

The source review found no introduced, reachable header-binding defect in candidate tree `da3c2e007f9aed209c37a0c9f07848b9f15bad94` against base `92582b9784b6e3b0902b780f71cfbeb02eabc04a`. The one-file change makes detection, row construction and the necessary direct consumers use the same header identity. This is a source conclusion only; author behavior evidence has not been opened and no execution or browser acceptance is claimed.

The question was: **How can recognized CSV column binding fail or misstate imported results at this candidate source version?** All line references below identify the pinned candidate, not unrelated working edits. The exact HTML SHA-256 is `815acf62368a00c7008d74d4103afa6b8e1bd56f30c0d112d243c265124cdbcb`.

## Reachable path and contrary evidence

The file-picker and drop handlers reach `handleFile`, which parses the file, processes the result, presents its format/counts, saves the projected metrics and renders them (`public/command-center.html:824–848`). The parser now trims and lowercases headers once, rejects empty or colliding normalized names, and binds each unmodified parsed data cell to its normalized header (`:209–230`). `detectFormat` consumes those same names (`:188–200`, `:272`). Its former local trim/lowercase operation has moved to the owning parser; format-selection precedence is unchanged.

The baseline failure was reachable when detection accepted a case variant but a processor accessed a differently cased property. Missing lookups could become zero, null, an incorrect configuration classification, or no reconstructed signal trades. The candidate closes that mismatch at both ends:

| Producer or accepted input shape | Candidate binding and relevant control |
| --- | --- |
| Native trade CSV | `core/BacktestRunner.js:779–786` calls `BacktestRecorder.exportCSV`; its lower snake-case header/value order is owned at `core/BacktestRecorder.js:425–556`. The page already consumes lower snake-case keys at `public/command-center.html:376–432`. Canonical spelling continues to bind, and ASCII case variants now reach those same keys. |
| JavaScript Matrix CSV | Current `tools/matrix-sweep.js:1064–1078` writes camelCase names including `configurationName`, `lockedStopLoss`, `netPnl` and `profitFactor`. Every corresponding direct input lookup, including the native-parameter property-presence test, now uses lowercase at `public/command-center.html:304–331`. The projected model still uses its original camelCase names. The current producer was reread because its whole-file identity changed after the preparation pin. |
| Legacy Matrix input shape | `stopLoss`/`takeProfit` bind to `stoploss`/`takeprofit` input keys at `:318–319`; output keys and the existing legacy/native presentation branch remain unchanged at `:290–301`. This is compatibility of the page's accepted shape, not proof of an external exporter. |
| TradingView signal shape | The detector's `vah`/`val`/`long` names and the processor's `long`, `short`, `long sl`, `short sl`, `long tp`, `short tp` now agree (`:195`, `:435–475`). Existing lowercase price/time inputs agree too. Cell values such as signal `1`, strategy names and directions are not lowercased by the header correction. |
| Generic/MT4 routing | The unchanged selection expressions search the normalized header array, then index the row with the selected name (`:196`, `:283`, `:478–490`). Header order and first-match behavior are unchanged. This establishes binding consistency; it does not establish financial meaning for generic columns. |

The data-cell parser remains unchanged at `:209–212`, `:237–270`: quoted cell content stays intact, and existing unquoted cleanup stays intact. The change does not lowercase a whole record, add a second alias map, rewrite data values, or add a new throw/default. Detection's recognized-name tests receive the same normalized spellings they received in the base.

## Persistence and display ownership

`parseCSV` returns headers and rows only to the page's processing path (`:272`, `:827–835`). Specialized processors create explicit projected objects (`:304–432`, `:435–475`); the generic processor does likewise (`:478–493`), and `buildMetrics` retains those projected trades (`:531–547`). The import preview displays only format, row count and column count (`:834`). `saveRun` serializes the projected result, not the parser's raw rows or header spellings (`:792–798`).

Reopen parses that stored result directly and renders it (`:850–854`); it does not call the CSV parser. Renderers continue to use the existing output property names, including Matrix configuration names and parameters (`:290–301`, `:578–661`, `:746–789`) and trade fields (`:705–743`). Therefore the producer-level normalization needs no persistence migration or parallel translation layer. Previously saved misprojections are not repaired by reopening; they remain an explicit old-record limitation.

The bounded pinned production caller search found these parser/processor/save functions only in this page. No `parseCSVRecords` caller was found. This does not certify arbitrary browser extensions, dynamically injected callers, or the remotely loaded analytics SDK.

## Deliberate compatibility restriction

Headers that differ only by trimmed letter case, for example `Profit,profit`, now return an explicit import error before constructing rows (`:220–225`). This also applies to unused columns. The base accepted such case-distinct names. The restriction prevents a newly normalized duplicate from overwriting another column; it does not guess which value the operator intended. `processData` propagates the error and `handleFile` returns before state assignment, save or render (`:275–276`, `:830–835`). Existing stored results are neither migrated nor deleted. This is the material admission tradeoff identified by source inspection, not a silent data-loss finding.

## Limits and the next evidence boundary

This review used the full pinned page, its complete diff, the necessary current exporter/caller ranges, and identity-matched prior producer reads. A truncated page read was recovered explicitly before freeze. The previously frozen field-identity preparation and earlier result-import reviews are disclosed prior exposure; author repair narratives, fixtures and outputs have not been read. All ten required operating identities remain unchanged. This is the authorized independent Astra exception, not a Mercury or panel result.

No tests, JavaScript/module imports, diagnostics, browser interactions, real saved-user-data reads, provider calls or runtime operations were performed. Source inspection supports the binding correction; it does not yet establish actual callback/save/reopen behavior. Relevant later evidence should demonstrate canonical and case-varied native/Matrix/signal/generic inputs, intact cell values and output model keys, normalized duplicate refusal without a save, and reopening the saved projected result. Actual producer headers should be represented rather than replacing them with only invented simplified names.

The candidate does not certify arbitrary CSV schemas, all malformed values, timestamp conversion/presentation, generic monetary meaning, existing numeric defaults, historical saved data or every exported metadata field. In particular, the separate Python aggregate CSV has the different headers at `tools/backtest-matrix.py:653–662`; this correction does not establish it as the JavaScript Matrix schema. Prior timestamp/metadata and generic-schema limits remain outside this correction and are not silently resolved by the header verdict. No broader implementation or approval is requested by this source review.
