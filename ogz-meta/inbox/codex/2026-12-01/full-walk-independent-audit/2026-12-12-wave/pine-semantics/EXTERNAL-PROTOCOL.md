# Proposed external comparison protocol

This is an evidence-collection design. It has not been run. This assignment authorizes no TradingView login, account operation, paid service, implementation, production integration or new diagnostic. Future execution requires its own scoped authorization. The present packet can be reviewed without supplying any private account, learned bank or trading journal.

Use an actual TradingView execution as the external observation. Keep a local native strategy, an independent formula, a synthetic local test and TradingView's broker emulator identified as different sources. Even a matching broker-emulator result does not establish actual broker fills.

**Freeze identity before collecting outputs.** For each specimen, retain a small manifest containing:

- Original Pine bytes/hash, instrumented Pine bytes/hash, exact language directive, script kind, compile outcome and collection UTC time. Record the instrumentation diff and the one behavior being observed; do not silently migrate the version.
- Exchange-qualified symbol, chart type, raw dataset interval and loaded first/last bar, chart timeframe string, regular/extended session selection, exchange zone, display zone, mintick, applicable adjustment/currency settings and data vendor identity when exposed. Mark unavailable metadata explicitly.
- Every Inputs and Properties value used, including quantity type/value, capital/currency, pyramiding, commission/slippage, margin, process_orders_on_close, calc_on_every_tick, calc_on_order_fills, limit-fill assumptions and Bar Magnifier. Record which values are inapplicable rather than guessing.
- Hashes of all raw exports and a capture of the relevant settings/compile result. Keep raw exports unchanged. Any normalization produces a separate derived file with a transformation description and hash.
- Local branch/HEAD plus actual source hashes, host-context mapping, input values, initialization/reset policy, evaluated bar order and fields captured. A working-tree hash is necessary when it differs from HEAD.

Start with standard historical candles and one expressly declared language version. A v5/v6 pair is two specimens. Indicator arithmetic and strategy execution are separate runs. Use fixed inputs and a documented first bar; changing the loaded history may change recursive calculations and bar_index. Retain the warm-up prefix, not merely the final compared window.

**Collect three kinds of evidence.**

| Evidence | Collection surface | Essential distinction |
| --- | --- | --- |
| Per-bar inputs and calculations | TradingView chart-data CSV, with deliberately named numeric plots and separate missing-value/boolean-state fields | An exported price series establishes the data fed into the comparison. A displayed rounded number alone does not establish internal numeric equality. |
| Ordered requests/observations | A minimal test program records a monotonically ordered event label for each intended strategy call; preserve accessible Pine log text or another inspectable observation of that order | A request marker says the source call was reached. It does not say the broker emulator accepted or filled the order. Logs are not assumed to have a universal CSV export. |
| Simulated fills/trades/state | Strategy Report List of Trades export plus plotted position size, average price, equity and closed-trade count; retain order properties and applicable intrabar settings | Fill timing and quantity must be matched independently from source calls. Closed trades alone omit pending/open orders and some attempted actions. |

TradingView documents CSV export of loaded chart/indicator data through the chart download menu. Its Strategy Report exports each tab separately; exporting Performance Summary does not capture List of Trades. Those are collection surfaces, not provenance guarantees by themselves. [Chart export instructions](https://www.tradingview.com/support/solutions/43000537255-how-to-export-chart-data/), [strategy export instructions](https://www.tradingview.com/support/solutions/43000613680-how-to-export-strategy-data/).

Use simple constant or bar-derived expressions to isolate language meaning, and use the exported chart OHLCV for data-dependent cases. Do not assume an arbitrary synthetic local dataset can be uploaded as a TradingView chart. When external data cannot be matched, classify that case as unresolved data identity, not interpreter divergence.

**Small specimens, each answering one question.** These are specifications, not compiled fixtures:

| Specimen | Bounded observation | Required output |
| --- | --- | --- |
| E00 Admission/declaration/inputs | Minimal versioned indicator and strategy; accepted/rejected syntax variants tested separately; two input settings | Exact source, compiler warnings/errors, selected values, scanner/constructor outcome separately. No order-performance claim. |
| E01 Scalars/types/scopes | A few bars with local shadowing, explicit types, na versus false, constant division, negative modulo, precision/tie rounding and string-to-number cases; separate variants where compilation would stop | Raw numeric outputs, na flags and boolean tri-state encoding. Compiler refusal is an output, not a skipped case. |
| E02 Persistent and call state | Two written call sites, function-local/global var counters, conditional invocation and a fresh independent instance | Per-call result, previous-call result, call count and chart bar identity. Host instance reuse is a separate local control. |
| E03 Arrays/loops | Omitted versus explicit initialization, one out-of-range access, descending/na-bound loops, one finite loop longer than the local cap | Values/size/iteration count and exact external error. Do not combine an intentional error with later cases that then cannot execute. |
| E04 History/bar states | First three bars plus 502 consecutively loaded bars, enough to cross the local cap | OHLCV and timestamps, close/user-variable offsets, na flags, bar_index, isfirst/islast/isnew/ishistory/isconfirmed/isrealtime/islastconfirmedhistory. |
| E05 TA, one function per specimen | First valid output, length1, an interior missing value, fractional output and conditional calls; extend only recursive cases beyond500 | Source, lengths/arguments, raw inputs, raw outputs and validity flags. Retain the entire initialization prefix and tick size; include explicitly rounded output as a control when studying quantization. |
| E06 Time and scheduling | Historical samples inside/outside an explicit session, known zone/DST transition, minute/day/month chart identity. Realtime behavior is an optional, separately authorized capture | Epoch times with stated units, session-membership na flags, timeframe/symbol metadata and event phase. Historical reload and realtime capture are different observations. |
| E07 Entry contract | Minimal market/stop/limit/stop-limit specimens, explicit/omitted qty, two IDs, reversal, and relevant header variants tested separately | Ordered request records, order type/prices/qty units, fill records, transaction quantity, resulting position and phase/time. |
| E08 Exit and feedback contract | One matching and one nonmatching entry ID, two partial brackets, close/cancel ordering; trailing/relative forms separately | Every request, reserved/intended quantity when observable, every partial/full fill, remaining position, avg price, equity and closed-trade information. |
| E09 Evidence/failure controls | Separately inspect fixture normalization, missing/unavailable/error records, duplicate actions and timestamp differences. A future local carryover diagnostic must be approved and isolated | Provenance and full outcome counts. Deliberately altered derived files are labeled controls and never replace raw evidence. No new test was executed here. |

Keep observations small: E04 needs just enough bars to cross500; other language cases often need only a few bars. Calendar cases need selected boundary bars and their declared context, not an unbounded market-data download. Complex strategy behavior should wait until its primitive contracts are understood. These counts select observations, not profitable trading parameters.

**Normalize without erasing meaning.** A proposed comparison record uses these explicit fields:

`specimenId, sourceHash, version, symbol, timeframe, rawTime, rawTimeUnit, barOpenEpochMs, barCloseEpochMs|null, datasetBarOrdinal, phase, eventSequence, kind, field, value, isNa, isUnavailable, errorCode`

For orders, add `requestId, entryId, fromEntryId, action, direction, orderType, qty, qtyUnit, limit, stop, trailingParameters`; for fills add `fillTime, fillSequence, filledQty, fillPrice, remainingPositionQty, closeClassification`. Preserve absent, null, zero and false separately. An unavailable timestamp remains unavailable; do not replace it with wall time or infer seconds/milliseconds from size alone.

Normalize only documented header/format differences. Keep raw and normalized times together. Require unique expected keys or explicitly ordered duplicates; never silently deduplicate. Do not join by bar index alone unless the exact dataset origin is established. Verify monotonicity and missing bars before comparing calculated values.

Evaluate in this order:

1. **Admission and data identity.** Both sources must use the claimed version/configuration and identical compared OHLCV/time records, with a documented initialization prefix. Source refusal and missing host data remain separate outcomes.
2. **State and values.** Compare all requested bars, including warm-up. Exact-match boolean/na/state flags and integral quantities where applicable. For floating values, declare a field-specific absolute/relative tolerance before seeing differences, plus the export's precision limit. Never accept a tick-sized tolerance for a non-price indicator just to hide quantization.
3. **Action sequence.** Compare count, order, IDs, direction, type, quantity and unit, prices, linking and cancellation/close behavior. Compare no-action bars too. A duplicate action cannot disappear into a set.
4. **Fill/state sequence.** Align request phase versus fill phase; compare simulated fills, partial/full exits, remaining quantity and feedback fields separately. Equal final direction or net position is not equal execution.
5. **Completeness and failure.** Count compile failures, unavailable bars, runtime errors, missing exports and skipped fields. A direction-free result must not silently become a successful “no trade” observation.

Classify every specimen as **matched within the declared fields/tolerances**, **diverged**, **refused by the declared host profile**, or **unresolved because evidence is missing/incompatible**. Preserve the first divergence and sufficient preceding state to explain it; do not trim failures from the receipt. Overall coverage lists unexamined behavior rather than multiplying a few passing cases into a language-wide claim.

The present `PineParityHarness` cannot implement this full certificate: it discards context while normalizing candles, observes only entry directions, uses set equality, and accepts expectation arrays without proving their origin. Its existing export-missing/hash-mismatch checks remain useful narrow checks. No comparator changes were authored. A future local run must use the required isolated launcher with specifically authorized fixtures; successful local execution still does not create TradingView evidence.

