# Independent configured-history data review

**No input contradiction was found in the inspected originals.** All 35 requested Alpaca/IEX/raw symbol/frame identities are present. Independent standard-library data inspection covered **635,348 normalized rows**, **635,353 admitted raw rows**, **299 pages** and the original 140 receipt/attempt/page/normalized files. The acquisition status records exit 0 and retrieval success for each call; receipt, count and request evidence agree. This is data-readiness evidence, not execution of Runner admission or a historical replay.

| Frame | TSLA | NVDA | COIN | MARA | RIOT | Latest 225th bar availability among five symbols |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1m | 96,652 | 101,223 | 72,708 | 98,509 | 93,477 | 2025-01-03 14:33 UTC |
| 5m | 20,227 | 21,573 | 19,253 | 22,065 | 20,817 | 2025-01-06 20:45 UTC |
| 15m | 7,046 | 7,703 | 6,658 | 7,593 | 7,142 | 2025-01-15 18:30 UTC |
| 30m | 3,658 | 4,009 | 3,408 | 3,879 | 3,626 | 2025-01-28 19:00 UTC |
| 1h | 1,957 | 2,074 | 1,845 | 2,007 | 1,890 | 2025-02-18 21:00 UTC |
| 4h | 646 | 637 | 605 | 630 | 586 | 2025-05-15 16:00 UTC |
| 1d | 249 | 249 | 249 | 249 | 249 | 2025-11-25 05:00 UTC |

Every normalized row has its released symbol/frame/source and `complete:true`, valid integer millisecond timestamp, finite positive OHLC with valid geometry, nonnegative volume, and a completion inside the requested 2025-01-01T00:00Z through 2026-01-01T00:00Z interval. Rows are strictly increasing and do not overlap under the runner's fixed frame durations. Every normalized OHLCV/time tuple equals the corresponding admitted raw fields after the five documented filters. There are no duplicate timestamps, raw order decreases, unreported filters or receipt warnings. All 299 page requests carry the expected endpoint, symbol, native timeframe, IEX/raw, ascending order and requested window; recorded token-presence progression ends exhausted. The request/response evidence reports no retries and no source switches.

**The daily timing concern does not manifest in these supplied rows.** All 249 rows per symbol start at New York local midnight. For all **1,245 normalized daily rows**, the next New York calendar midnight is exactly start plus 24 hours; there are zero disagreements with the current Runner duration. Concrete examples are identical across all five symbols:

| Supplied start | Next New York midnight | Runner start + 24h |
| --- | --- | --- |
| 2025-03-07T05:00:00Z | 2025-03-08T05:00:00Z | 2025-03-08T05:00:00Z |
| 2025-03-10T04:00:00Z | 2025-03-11T04:00:00Z | 2025-03-11T04:00:00Z |
| 2025-10-31T04:00:00Z | 2025-11-01T04:00:00Z | 2025-11-01T04:00:00Z |
| 2025-11-03T05:00:00Z | 2025-11-04T05:00:00Z | 2025-11-04T05:00:00Z |

This verifies supplied bar duration, not a universal calendar rule. Interbar weekend/closure gaps are distinct from an individual bar's duration. The actual data do not establish a daily-calendar repair as a prerequisite for this replay.

**The requested end has a visible, explained effect.** Each daily raw page contains 250 bars through `2025-12-31T05:00:00Z`. That last bar completes at `2026-01-01T05:00:00Z`, later than the requested end `2026-01-01T00:00:00Z`; normalization excludes it. Consequently all five daily files contain 249 rows ending at `2025-12-30T05:00:00Z`, available at `2025-12-31T05:00:00Z`. These are precisely the five raw-to-normalized differences. Intraday files retain December 31: the 1m through 1h streams end available at 21:00 UTC, and 4h streams end available at the requested 00:00 UTC boundary. No bars or timestamps were changed to make the frames share an artificial end.

**Maturity remains consumer-specific.** `DATA-OBSERVATIONS.json` records actual count-attainment instants and subsequent-row counts for 15, 22, 30, 50, 55, 200, 202, 207 and 225 bars in each stream. All 35 files exceed 225 rows. The daily MTF slow-SMA count of 50 is available by `2025-03-18T04:00:00Z`; all five entry frames across the five symbols have 225 available bars by `2025-05-15T16:00:00Z`, with later data. A 225-day requirement is not imposed on observation-only daily input; that table column is an additional available count. These are chronological data facts, not evidence that TPO's separate update history, a session-based setup, a break/retest sequence or any strategy actually evaluated or traded. The frozen execution proposal's confirmed SmartMoneySweep limitation remains: the actual strategy history cap is 250, while normally spaced 1m/5m inputs require 1,950/390 retained bars for its configured five-day lookback. Downloaded row counts do not fix that path; its last-gap inference also prevents an unconditional never-signals assertion.

**Coverage stays unknown beyond supplied rows.** Every receipt retains `coverageUnknown:true` and `gapAssessment:not_assessed_stock_sessions_and_holidays`. API exhaustion and requested-window scanning establish the producer's retrieval boundary, not consolidated-market completeness or a classification of every gap as closure, no ticks or outage. No missing bars were manufactured and no calendar was used to fill gaps. The admitted-page files contain only selected candle fields and token-presence booleans; the full HTTP body bytes and token strings are not retained. The response SHA/byte-length receipts can be checked structurally but cannot be recomputed from these extracts. IEX/raw is the requested/evidenced source identity, not a claim of SIP or exchange-wide coverage.

The exact inspection source, complete combined tool output and actual exit 0 are preserved as `INSPECTION-SOURCE.txt`, `INSPECTION-OUTPUT.txt` and `INSPECTION-RECEIPT.json`. `DATA-OBSERVATIONS.json` contains per-stream checks, boundary examples, maturity instants and SHA/size pins for the 140 private originals. No raw OHLCV dataset or credential was copied into this packet. The source rules used were the unchanged downloader normalization/publication paths (`tools/fetch-candles.py:133–188,336–362,574–742`) and Runner timestamp/duration/order admission (`core/BacktestRunner.js:40–57,172–205`). No production source was imported or executed.

The next step remains the parent's pinned, reviewed isolation fixture and one actual native replay. Its actual admission, configuration receipt, stream processing, trades/fees, terminal positions and child exit must still be checked. I did not read the parent's history manifest or validation conclusions before this independent freeze. Ten operating hashes/counts remained unchanged; source/config/Git/runtime and original data were not mutated. Prior frozen packets remain intact.
