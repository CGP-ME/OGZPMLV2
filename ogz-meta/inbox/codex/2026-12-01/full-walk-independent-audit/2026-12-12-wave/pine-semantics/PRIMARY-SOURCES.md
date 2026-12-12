# Primary-source reading notes

Access date: 2026-12-12. Only official TradingView documentation/support supplied external semantic authority. These are the selected sections/passages actually used, not a claim to have read whole manuals. The v5 pages identify themselves as no longer actively maintained; the current unversioned manual is v6. The matrix keeps those identities separate.

| Official page | Read scope / use |
| --- | --- |
| [Script structure, v5](https://www.tradingview.com/pine-script-docs/v5/language/script-structure/) | Search-returned Version and Declaration statement passages. S01. |
| [Execution model, v6](https://www.tradingview.com/pine-script-docs/language/execution-model/) | Introduction and selected rollback/strategy execution passages. S04; general scheduling boundary. |
| [Execution model, v5](https://www.tradingview.com/pine-script-docs/v5/language/execution-model/) | Historical values of functions, examples and exceptions. S13, S18–S22. |
| [Type system, v6](https://www.tradingview.com/pine-script-docs/language/type-system/) | Qualifier hierarchy and na-value sections. S05–S06. |
| [Operators, v5](https://www.tradingview.com/pine-script-docs/v5/language/operators/) | Arithmetic, comparison/logical, ternary, history and reassignment sections. A truncated first retrieval was replaced by a complete relevant excerpt. S07, S12–S14. |
| [Variable declarations, v5](https://www.tradingview.com/pine-script-docs/v5/language/variable-declarations/) | Declaration forms, initialization, var and varip passages. S11. |
| [User-defined functions, v5](https://www.tradingview.com/pine-script-docs/v5/language/user-defined-functions/) | Function characteristics/history, multiline body, scopes, tuples and restrictions. S02, S05, S11. |
| [Migration to v6](https://www.tradingview.com/pine-script-docs/migration-guides/to-pine-version-6/) | Change inventory; explicit bool casting; boolean na; constant division; timeframe multiplier; lazy conditions; duplicate parameters. Inventory also identifies dynamic loop-bound and strategy changes. S06–S10, S15. |
| [Migration to v5](https://www.tradingview.com/pine-script-docs/en/v5/migration_guides/To_Pine_version_5.html/) | Search-returned namespace rename table, including string functions. S31. |
| [Arrays, v5](https://www.tradingview.com/pine-script-docs/v5/language/arrays/) | Declaration/initialization, var/varip, iteration, scope, history example, runtime bounds errors. S09–S10, S32. |
| [Loops, v5](https://www.tradingview.com/pine-script-docs/v5/language/loops/) | For syntax, step and descending-loop example; local counter scope. Two initial text searches had no matches; subsequent targeted retrieval supplied the relevant section. S10. |
| [Inputs, v5](https://www.tradingview.com/pine-script-docs/v5/concepts/inputs/) | Introduction and input-change recalculation. S03. |
| [Bar states, v5](https://www.tradingview.com/pine-script-docs/v5/concepts/bar-states/) | All named state definitions and selected historical/realtime examples. S14. |
| [Timeframes, v5](https://www.tradingview.com/pine-script-docs/v5/concepts/timeframes/) | Introduction and timeframe-string specification. S15. |
| [Sessions, v5](https://www.tradingview.com/pine-script-docs/v5/concepts/sessions/) | Session strings, default days, time signatures, in/out-of-session example and session states. S16. |
| [Time, v5](https://www.tradingview.com/pine-script-docs/v5/concepts/time/) | Introduction, UNIX timestamps and exchange/chart timezone distinctions. S17. |
| [Other timeframes and data, v5](https://www.tradingview.com/pine-script-docs/v5/concepts/other-timeframes-and-data/) | Request signatures and lookahead section, including permitted offset cases and earlier-version warning. S02. |
| [Functions FAQ, v6](https://www.tradingview.com/pine-script-docs/faq/functions/) | Length constraints; barssince context; display/calculation rounding; averages; conditional SMA example; nz discussion. S08, S18–S23. |
| [Release notes, v4](https://www.tradingview.com/pine-script-docs/v4/release-notes/) | Search-returned April2021 rounding passage. This historical wording is a reference lead for the negative-half conflict, not a new external numeric observation. S08. |
| [Strategies, v5](https://www.tradingview.com/pine-script-docs/v5/concepts/strategies/) | Selected order-type, entry/reversal/pyramiding, partial exits, cancellation, sizing, closing, calculation-setting and position/trade-information passages. S24–S30. |
| [Strategies, v6](https://www.tradingview.com/pine-script-docs/concepts/strategies/) | Introduction, order creation/fill timing and process_orders_on_close passages. S25. |
| [Chart-data export](https://www.tradingview.com/support/solutions/43000537255-how-to-export-chart-data/) | Search-returned complete short help text describing the CSV surface and loaded-data boundary. Protocol. |
| [Strategy-data export](https://www.tradingview.com/support/solutions/43000613680-how-to-export-strategy-data/) | Search-returned complete short help text describing separate tab exports. Protocol. |
| [Reference manual, v5](https://www.tradingview.com/pine-script-reference/v5/#fun_ta.ema) | Attempted EMA entry access returned only a16-line navigation/title shell; the function entry was not available to the text reader. No EMA formula/na/seed assertion is attributed to that inaccessible body. |

No browser-rendered TradingView output, export file or account was accessed. Source comments and tests claiming “TV” are local assertions, not primary external observations. The missing dynamic-reference detail is intentionally retained as a limit in TA rows rather than filled from remembered formulas or a secondary implementation.

The proposed observation fields, comparison stages and specimen boundaries in EXTERNAL-PROTOCOL are this researcher's design. They are not represented as a TradingView-provided certification standard. Official documentation supplies language meaning; actual external observations would supply version/configuration/dataset-specific behavior.

