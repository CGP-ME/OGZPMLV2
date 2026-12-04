Native history coverage inventory — 2026-12-04


No complete six-year, seven-native-timeframe ticker bundle was found in the retained dataset owners inspected. There is also no two-year bundle containing all seven native frames. The strongest existing common stock bundle is calendar 2025 for TSLA, NVDA, COIN, MARA and RIOT: 35 streams and 635,348 rows. It supports bounded mechanical verification with declared limits. It does not establish the requested two-year baseline plus two earlier years plus two later years, strategy maturity, or profitability.

Read-only observation: branch `codex/archive-legacy-env`, HEAD `16c0e100178115f0560213b8d7d92da00d76a1ea`, checked at 2026-12-04 08:53 UTC. The 20 inherited tracked changes remain preserved; the parent is separately editing the gauntlet/replay implementation. This inventory does not review that implementation. Only this report was written; no data copies, downloads, API/model calls, tests, trading imports, process actions, staging or commits were performed.

**Inspection boundary and meaning of coverage**

The file census preceded payload parsing. I fully parsed 174 retained payload files, counted rows, computed SHA-256, read every timestamp, checked chronological order and duplicate timestamps, and checked finite OHLCV values and ordinary OHLC bounds. The inspected payloads contain 2,389,075 rows before removing repeated/subset files. Each inspected file has strictly increasing timestamps, no within-file duplicate timestamps, no invalid timestamp, and no malformed OHLCV row under those checks. This is a structural check, not exchange-calendar or missing-trade completeness certification. First/last below are actual bar-start timestamps in UTC; they also equal the minimum/maximum observed timestamp in each file.

| Owner | Payload inventory | Coverage/provenance |
| --- | --- | --- |
| [tuning/](/opt/ogzprime/OGZPMLV2/tuning) | 43 candle payloads; 203,159,407 bytes; 1,733,864 rows | Thirteen carry Alpaca/IEX/raw metadata. Thirty do not declare complete source identity. |
| [data/](/opt/ogzprime/OGZPMLV2/data) | 2 static candle arrays; 1,391 rows | Short February 2026 BTC-labeled samples; source identity absent from rows. |
| [2025 native fixture owner](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history) | 35 files; 103,997,757 bytes; 635,348 rows | Five stocks × 1m, 5m, 15m, 30m, 1h, 4h, 1d; Alpaca/IEX/raw. |
| `/home/linuxuser/.local/share/ogzprime/backtest-acquisitions/configured-2025-20261202T025748Z/` | 35 original candle files, plus receipts and raw-page evidence | All 35 candle hashes equal the native fixture copies. Receipt hashes also match the manifest. |
| [two-session fixture owner](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-02/backtester-working-lifecycle/fixtures/history) | 35 files; 790,520 bytes; 4,831 rows | Exact subsets of the 2025 files, January 2–3, 2025. |
| [November stock REST snapshots](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-23/stop2-configured-stock-history/private) | 35 raw responses; 60 rows each; 2,100 total | Same five stocks/seven frame names; short startup snapshots, not two-year history. |
| [November crypto REST snapshots](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-19/stop2-paper-activation/private) | 7 raw Kraken responses; 426 rows | XXBTZUSD; 60–64 rows per frame. |
| [November crypto cleanup/compare snapshots](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-19/stop2-cleanup-activation/private) | 14 raw Kraken responses; 10,094 rows | Two overlapping seven-frame samples, 721 rows per file. |
| [November backtest REST intake](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-11/backtest-rest-review) | 3 payload files; 1,021 rows including one duplicate copy | BTC/Bitstamp 15m: one day in 2020; TSLA/Alpaca SIP raw 15m: January 2016. |
| [CLI fixture copy](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/fixtures/alpaca-tsla-15m-2y.json); [operator array extraction](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-03/backtester-operator-reference/private/tsla-15m-candles.json) | Repeated TSLA 15m input | CLI file is byte-identical to tuning parent; operator array contains identical candle rows. No new coverage. |

The census also checked root `backtest/`, `backtest-results/`, `backtester/`, named history/intake owners under `ogz-meta/inbox/`, and filename candidates under `ogz-meta/evidence/`, `ledger/`, `manifests/`, `test-fixtures/` and `archive/`. Backtest result JSON, diagnostic/tuning reports, source-checkout copies and deliberately synthetic regression fixtures were not counted as additional acquired history. The older inventory was used only to locate retained raw-history owners; their actual payloads were parsed again. The small `data/candle-history.json` is a saved runtime cache, not a historical input bundle, and was not adopted. This is an inventory of these identified owners, not every anonymous archive or unrelated filesystem/log/state store.

**Native 2025 bundle and bounded verification choice**

Source files are [the retained original fixture directory](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history) with filenames `{SYMBOL}-{FRAME}.json`. The acquisition directory above has equivalent files under `{SYMBOL}-{FRAME}/candles.json`. Every row declares its symbol, timeframe, `source: alpaca`, and `complete: true`. All 35 associated receipts declare `feed: iex`, `adjustment: raw`, `status: success`, `paginationExhausted: true`, `requestedWindowScanned: true`, and `coverageUnknown: true`; stock session/holiday gaps were explicitly not assessed. IEX is the recorded feed, not consolidated SIP. Requested range was `[2025-01-01T00:00:00Z, 2026-01-01T00:00:00Z)`.

Every first start in the next table is on **2025-01-02**. Each ticker cell gives `row count @ first UTC time`; the last-start column is common to all five tickers for that frame.

| Frame | Last start UTC | TSLA | NVDA | COIN | MARA | RIOT |
| --- | --- | --- | --- | --- | --- | --- |
| 1m | 2025-12-31 20:59Z | 96,652 @ 14:03:00 | 101,223 @ 13:31:00 | 72,708 @ 13:31:00 | 98,509 @ 14:30:00 | 93,477 @ 14:23:00 |
| 5m | 2025-12-31 20:55Z | 20,227 @ 14:00:00 | 21,573 @ 13:30:00 | 19,253 @ 13:30:00 | 22,065 @ 14:30:00 | 20,817 @ 14:20:00 |
| 15m | 2025-12-31 20:45Z | 7,046 @ 14:00:00 | 7,703 @ 13:30:00 | 6,658 @ 13:30:00 | 7,593 @ 14:30:00 | 7,142 @ 14:15:00 |
| 30m | 2025-12-31 20:30Z | 3,658 @ 14:00:00 | 4,009 @ 13:30:00 | 3,408 @ 13:30:00 | 3,879 @ 14:30:00 | 3,626 @ 14:00:00 |
| 1h | 2025-12-31 20:00Z | 1,957 @ 14:00:00 | 2,074 @ 13:00:00 | 1,845 @ 13:00:00 | 2,007 @ 14:00:00 | 1,890 @ 14:00:00 |
| 4h | 2025-12-31 20:00Z | 646 @ 12:00:00 | 637 @ 12:00:00 | 605 @ 12:00:00 | 630 @ 12:00:00 | 586 @ 12:00:00 |
| 1d | 2025-12-30 05:00Z | 249 @ 05:00:00 | 249 @ 05:00:00 | 249 @ 05:00:00 | 249 @ 05:00:00 | 249 @ 05:00:00 |

The daily files contain 249 bars and end at the December 30 opening timestamp. A December 31 daily bar would end on January 1 at 05:00 UTC, beyond the declared end fence; each daily receipt records one filtered bar. Row-level completion flags and successful pagination do not certify that every eligible market bar exists.

For the parent's short sequence/arithmetic acceptance, the original MARA and RIOT files contain all seven frames on January 2, 3, 6, 7, 8 and 10, 2025. The table counts rows with start times in `[2025-01-02T00:00:00Z, 2025-01-11T00:00:00Z)`. None of these files contains a January 9 start; this report does not infer the calendar reason. Counts on January 6/7/8 independently confirm those requested sessions are represented.

| Exact file | Rows Jan 2–10 | Jan 6 / 7 / 8 | First start UTC | Last start UTC |
| --- | --- | --- | --- | --- |
| [MARA-1m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/MARA-1m.json) | 2201 | 368 / 348 / 354 | 2025-01-02 14:30Z | 2025-01-10 20:59Z |
| [MARA-5m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/MARA-5m.json) | 472 | 79 / 78 / 78 | 2025-01-02 14:30Z | 2025-01-10 20:55Z |
| [MARA-15m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/MARA-15m.json) | 159 | 27 / 26 / 26 | 2025-01-02 14:30Z | 2025-01-10 20:45Z |
| [MARA-30m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/MARA-30m.json) | 81 | 14 / 13 / 13 | 2025-01-02 14:30Z | 2025-01-10 20:30Z |
| [MARA-1h.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/MARA-1h.json) | 44 | 8 / 7 / 7 | 2025-01-02 14:00Z | 2025-01-10 20:00Z |
| [MARA-4h.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/MARA-4h.json) | 18 | 3 / 3 / 3 | 2025-01-02 12:00Z | 2025-01-10 20:00Z |
| [MARA-1d.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/MARA-1d.json) | 6 | 1 / 1 / 1 | 2025-01-02 05:00Z | 2025-01-10 05:00Z |
| [RIOT-1m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/RIOT-1m.json) | 2255 | 387 / 388 / 357 | 2025-01-02 14:23Z | 2025-01-10 20:59Z |
| [RIOT-5m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/RIOT-5m.json) | 470 | 78 / 78 / 78 | 2025-01-02 14:20Z | 2025-01-10 20:55Z |
| [RIOT-15m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/RIOT-15m.json) | 157 | 26 / 26 / 26 | 2025-01-02 14:15Z | 2025-01-10 20:45Z |
| [RIOT-30m.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/RIOT-30m.json) | 79 | 13 / 13 / 13 | 2025-01-02 14:00Z | 2025-01-10 20:30Z |
| [RIOT-1h.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/RIOT-1h.json) | 42 | 7 / 7 / 7 | 2025-01-02 14:00Z | 2025-01-10 20:00Z |
| [RIOT-4h.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/RIOT-4h.json) | 18 | 3 / 3 / 3 | 2025-01-02 12:00Z | 2025-01-10 20:00Z |
| [RIOT-1d.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/history/RIOT-1d.json) | 6 | 1 / 1 / 1 | 2025-01-02 05:00Z | 2025-01-10 05:00Z |

Availability matters at the end fence: the last January 10 intraday bars through 1h end at 21:00 UTC; the last 4h bar ends January 11 at 00:00 UTC; the January 10 daily bar starts at 05:00 UTC and ends January 11 at 05:00 UTC. A window ending January 11 at 00:00 UTC therefore cannot use that completed daily bar. No data copy or slice was prepared here. These short windows contain only six daily rows and cannot prove maturity of strategies requiring a longer daily history.

The already retained two-session bundle is a smaller option for basic mechanical verification. Its first starts equal the corresponding first starts in the annual table. Last starts are January 3 at 20:59/20:55/20:45/20:30/20:00/20:00 UTC for 1m/5m/15m/30m/1h/4h, and January 3 at 05:00 UTC for 1d. All 35 subset hashes match the delivery manifest, and every row exactly matches its annual parent.

| Frame | TSLA | NVDA | COIN | MARA | RIOT |
| --- | --- | --- | --- | --- | --- |
| 1m | 777 | 785 | 476 | 746 | 740 |
| 5m | 162 | 161 | 151 | 156 | 158 |
| 15m | 55 | 56 | 52 | 52 | 53 |
| 30m | 28 | 29 | 27 | 26 | 27 |
| 1h | 15 | 16 | 15 | 14 | 14 |
| 4h | 6 | 6 | 6 | 6 | 6 |
| 1d | 2 | 2 | 2 | 2 | 2 |

**Tuning files: actual coverage, not filename promises**

All files in this table live in [tuning/](/opt/ogzprime/OGZPMLV2/tuning). `A` means the file metadata declares Alpaca, IEX, raw adjustment, symbol and native frame, with session profile `alpaca_bars_no_session_filter` and producer `scripts/fetch-stock-data.js`. `U` means provider/feed/adjustment/native provenance is absent in the payload; a symbol/frame in its filename is only a lead. `full-45k`, the segment files and `validation-2023` also lack explicit symbol/frame metadata. Those identities must not be inferred from price scale.

| File | Rows | First start UTC | Last start UTC | Identity |
| --- | --- | --- | --- | --- |
| `15m-tsla-1yr-walkback.json` | 16,018 | 2023-03-20 08:00Z | 2024-03-18 23:45Z | U |
| `15m-tsla-1yr-walkforward.json` | 3,264 | 2026-02-04 09:00Z | 2026-04-17 23:45Z | U |
| `aapl-15m-10mo.json` | 4,164 | 2025-06-02 08:00Z | 2025-09-04 16:45Z | U |
| `alpaca-coin-15m-2y.json` | 13,326 | 2024-07-05 12:30Z | 2026-07-02 19:45Z | A |
| `alpaca-mara-15m-2y.json` | 14,820 | 2024-07-05 13:30Z | 2026-07-02 19:45Z | A |
| `alpaca-nvda-15m-2y.json` | 15,009 | 2024-07-05 12:00Z | 2026-07-02 19:45Z | A |
| `alpaca-qqq-15m-2y.json` | 16,030 | 2024-07-05 12:30Z | 2026-07-02 19:45Z | A |
| `alpaca-riot-15m-2y.json` | 13,690 | 2024-07-05 13:30Z | 2026-07-02 19:45Z | A |
| `alpaca-spy-15m-2y.json` | 14,704 | 2024-07-05 13:30Z | 2026-07-02 20:30Z | A |
| `alpaca-tsla-15m-2y.json` | 14,214 | 2024-07-05 12:15Z | 2026-07-02 20:15Z | A |
| `amd-15m-2y.json` | 18,399 | 2024-03-19 08:00Z | 2026-02-04 20:30Z | U |
| `amzn-15m-10mo.json` | 4,340 | 2025-06-02 08:00Z | 2025-09-09 13:45Z | U |
| `coin-15m-2y.json` | 21,711 | 2024-03-19 08:00Z | 2026-02-06 12:30Z | U |
| `full-45k.json` | 45,812 | 2024-01-01 00:00Z | 2025-04-22 16:45Z | U |
| `mara-15m-2y.json` | 18,243 | 2024-03-19 08:00Z | 2026-02-06 10:00Z | U |
| `nflx-15m-10mo.json` | 5,068 | 2025-06-02 08:00Z | 2025-11-06 20:15Z | U |
| `nvda-15m-10mo.json` | 3,357 | 2025-06-02 08:00Z | 2025-08-15 20:45Z | U |
| `nvda-15m-2y.json` | 15,648 | 2024-03-19 08:00Z | 2026-02-03 17:45Z | U |
| `nvda-1m-2y.json` | 200,083 | 2024-07-15 13:30Z | 2026-07-13 19:59Z | A |
| `pltr-15m-2y.json` | 17,175 | 2024-03-19 08:00Z | 2026-02-04 20:45Z | U |
| `qqq-15m-2y.json` | 16,967 | 2024-03-19 08:00Z | 2026-02-03 19:00Z | U |
| `qqq-1h-2y.json` | 3,477 | 2024-03-18 13:30Z | 2026-03-17 15:55:41Z | U |
| `qqq-1m-2y.json` | 191,046 | 2024-07-15 13:30Z | 2026-07-13 20:59Z | A |
| `riot-15m-2y.json` | 21,264 | 2024-03-19 08:00Z | 2026-02-11 16:30Z | U |
| `seg_16_uptrend.json` | 2,000 | 2024-11-08 19:45Z | 2024-11-29 15:30Z | U |
| `seg_1_range.json` | 2,000 | 2024-01-01 00:00Z | 2024-01-21 19:45Z | U |
| `seg_5_range.json` | 2,000 | 2024-03-24 08:15Z | 2024-04-14 04:30Z | U |
| `spy-15m-2y.json` | 17,960 | 2024-03-19 08:00Z | 2026-02-03 21:15Z | U |
| `spy-1h-2y.json` | 3,476 | 2024-03-18 13:30Z | 2026-03-17 15:55:39Z | U |
| `spy-1m-2y.json` | 195,133 | 2024-07-15 13:30Z | 2026-07-13 19:59Z | A |
| `tsla-15m-10mo.json` | 10,240 | 2025-06-02 08:00Z | 2026-02-18 17:45Z | U |
| `tsla-15m-18mo.json` | 25,037 | 2024-09-03 08:00Z | 2026-03-27 23:45Z | U |
| `tsla-15m-2y.json` | 15,889 | 2024-03-19 08:00Z | 2026-02-03 18:00Z | U |
| `tsla-15m-500.json` | 500 | 2024-03-19 08:00Z | 2024-03-28 20:45Z | U |
| `tsla-15m-tiny.json` | 500 | 2024-09-03 08:00Z | 2024-09-12 20:45Z | U |
| `tsla-15m-unseen.json` | 3,584 | 2026-02-04 09:00Z | 2026-04-24 23:45Z | U |
| `tsla-15m-year1.json` | 7,944 | 2024-03-19 08:00Z | 2025-02-24 18:15Z | U |
| `tsla-15m-year2.json` | 7,945 | 2025-02-24 18:30Z | 2026-02-03 18:00Z | U |
| `tsla-1h-2y.json` | 3,477 | 2024-03-18 13:30Z | 2026-03-17 15:55:42Z | U |
| `tsla-1m-2y-months-1-18.json` | 145,207 | 2024-07-15 13:28Z | 2026-01-15 13:23Z | A |
| `tsla-1m-2y.json` | 193,766 | 2024-07-15 13:28Z | 2026-07-13 19:59Z | A |
| `tsla-1m-4y.json` | 385,377 | 2022-07-18 13:01Z | 2026-07-15 19:59Z | A |
| `validation-2023.json` | 4,000 | 2023-01-01 00:00Z | 2023-12-04 11:05Z | U |

The seven `alpaca-*-15m-2y.json` files request July 3, 2024–July 3, 2026 but actual data starts July 5 and ends July 2. The four main 1m two-year files request July 14, 2024–July 14, 2026 and actual rows run July 15–July 13. The TSLA 4y file requests July 16, 2022–July 16, 2026 and actually runs July 18, 2022–July 15, 2026. These dates describe observed spans; they do not prove all sessions were acquired. The filenames `10mo`, `1yr-walkforward` and `2y` must not replace the actual endpoints above.

**Duplicates, partial files and incompatible provenance**

| Files/condition | Verified observation | Consequence |
| --- | --- | --- |
| `tsla-15m-year1.json` + `tsla-15m-year2.json` | Exact concatenation equals `tsla-15m-2y.json` (7,944 + 7,945 = 15,889 rows). | These are row-count halves, not two additional years or exact calendar-year windows. |
| `tsla-15m-500.json`; `tsla-15m-tiny.json` | Exact 500-row prefixes of `tsla-15m-2y.json` and `tsla-15m-18mo.json`, respectively. | No independent extra coverage. |
| `tsla-1m-2y-months-1-18.json` | Exact 145,207-row prefix of the 193,766-row two-year file; actual end January 15, 2026 13:23 UTC. Metadata still says 193,766 rows and July 13, 2026 end. | Parent metadata is stale for this slice; inspect rows when selecting windows. |
| `seg_1_range`, `seg_5_range`, `seg_16_uptrend` | All 2,000 rows in each match `full-45k.json` after field-name normalization. | No independent source or date coverage. |
| Walkforward vs unseen TSLA 15m | 3,264 common timestamps; 3,238 equal OHLCV rows; 26 values differ. | Overlapping alternative exports, not safely interchangeable duplicates. |
| TSLA 1m two-year vs four-year files | All 193,766 two-year timestamps occur in the four-year file; 193,765 OHLCV rows match and one differs. | Most data repeats; merging requires explicit conflict handling. |
| TSLA, SPY and QQQ `1h-2y` | Each ends with one non-minute-aligned row at March 17, 2026 15:55:42/39/41 UTC, with flat OHLC and zero volume; each final step is shorter than one hour. | Completed native-hour identity of that tail is not established. No silent trimming or substitution was performed. |
| Thirty unannotated tuning files | Payloads do not identify provider/feed/adjustment; named TSLA Polygon producers request `adjusted=true`. Annotated Alpaca files explicitly say `raw`. | Do not stitch these into a homogeneous series merely because symbol/frame labels match. |
| All full and bounded 2025 streams | Annual fixture bytes equal acquisition bytes; bounded streams are exact annual subsets. | Copies are one acquisition lineage, not separate independent datasets. |

**Other retained static and intake inputs**

| File | Rows | First start UTC | Last start UTC | Provenance |
| --- | --- | --- | --- | --- |
| [btc-15m-2025.json](/opt/ogzprime/OGZPMLV2/data/btc-15m-2025.json) | 670 | 2026-02-15 08:15Z | 2026-02-22 07:30Z | BTC/15m are filename leads; provider absent |
| [kraken-btc-15m-recent.json](/opt/ogzprime/OGZPMLV2/data/kraken-btc-15m-recent.json) | 721 | 2026-02-14 19:30Z | 2026-02-22 07:30Z | BTC/15m are filename leads; provider absent |
| [candles.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-11/backtest-rest-review/live-bitstamp/candles.json) | 96 | 2020-01-01 00:00Z | 2020-01-01 23:45Z | BTC-USD; 15m; bitstamp |
| [downloaded-btc.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-11/backtest-rest-review/fixtures/downloaded-btc.json) | 96 | 2020-01-01 00:00Z | 2020-01-01 23:45Z | BTC-USD; 15m; bitstamp |
| [downloaded-tsla.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-11/backtest-rest-review/fixtures/downloaded-tsla.json) | 829 | 2016-01-04 09:00Z | 2016-01-29 22:45Z | TSLA, 15m, Alpaca; retained retrieval receipt: SIP/raw |

`downloaded-btc.json` is byte-identical to `live-bitstamp/candles.json`. The TSLA January 2016 intake has 829 rows; its retained retrieval receipt records success, one exhausted page, SIP/raw and `coverageUnknown: true`. It is one isolated month, not continuous 2016–2026 coverage. `data/btc-15m-2025.json` actually contains February 2026 timestamps. None of these small files fills the six-year/seven-frame requirement.

**Raw stock startup histories**

Owner: [November 23 stock-history private payloads](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-23/stop2-configured-stock-history/private). Filenames are `{SYMBOL}-{FRAME}-0.json`. All 35 have 60 bars, explicit symbol and no next-page token. They are Alpaca-shaped REST responses with ISO bar-start timestamps; frame is identified by the retained filename. Feed, adjustment and per-bar completion are not embedded in these payloads. The following cells give actual first → last starts, all in 2026 UTC.

| Frame | TSLA | NVDA | COIN | MARA | RIOT |
| --- | --- | --- | --- | --- | --- |
| 1m | 11-20 20:04 → 11-23 13:45 | 11-20 21:01 → 11-23 13:51 | 11-20 20:02 → 11-23 13:23 | 11-20 19:59 → 11-23 13:20 | 11-20 20:01 → 11-20 21:15 |
| 5m | 11-20 16:20 → 11-23 13:45 | 11-20 17:25 → 11-23 13:50 | 11-20 16:20 → 11-23 13:20 | 11-20 16:05 → 11-23 13:20 | 11-20 16:05 → 11-20 21:15 |
| 15m | 11-19 15:00 → 11-23 13:45 | 11-19 16:45 → 11-23 13:45 | 11-18 20:30 → 11-23 13:15 | 11-18 20:15 → 11-23 13:15 | 11-18 19:30 → 11-20 21:15 |
| 30m | 11-17 18:00 → 11-23 13:30 | 11-17 20:00 → 11-23 13:30 | 11-16 20:30 → 11-23 13:00 | 11-16 19:30 → 11-23 13:00 | 11-16 18:00 → 11-20 21:00 |
| 1h | 11-12 14:00 → 11-23 13:00 | 11-12 17:00 → 11-23 13:00 | 11-11 16:00 → 11-23 13:00 | 11-11 14:00 → 11-23 13:00 | 11-10 19:00 → 11-20 21:00 |
| 4h | 10-23 20:00 → 11-23 12:00 | 10-26 16:00 → 11-23 12:00 | 10-22 16:00 → 11-23 12:00 | 10-22 12:00 → 11-23 12:00 | 10-21 16:00 → 11-20 20:00 |
| 1d | 08-28 04:00 → 11-20 05:00 | 08-28 04:00 → 11-20 05:00 | 08-28 04:00 → 11-20 05:00 | 08-28 04:00 → 11-20 05:00 | 08-28 04:00 → 11-20 05:00 |

**Raw crypto startup histories**

All rows are Kraken `XXBTZUSD` responses, with second-epoch bar starts converted to UTC here. These wrappers are not the normalized replay arrays. A current/incomplete tail is possible; the native fetcher deliberately discards the final raw Kraken bar (`tools/fetch-candles.py:307`). The November 19 cleanup owner contains both `kraken-rest-{FRAME}.json` and `kraken-rest-compare-{FRAME}.json`; they overlap heavily and are not additional years.

[paper owner](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-19/stop2-paper-activation/private).

| File | Rows | First start UTC | Last start UTC |
| --- | --- | --- | --- |
| `kraken-rest-15m.json` | 61 | 2026-11-18 13:45Z | 2026-11-19 04:45Z |
| `kraken-rest-1d.json` | 60 | 2026-09-21 00:00Z | 2026-11-19 00:00Z |
| `kraken-rest-1h.json` | 60 | 2026-11-16 17:00Z | 2026-11-19 04:00Z |
| `kraken-rest-1m.json` | 64 | 2026-11-19 03:45Z | 2026-11-19 04:48Z |
| `kraken-rest-30m.json` | 60 | 2026-11-17 23:00Z | 2026-11-19 04:30Z |
| `kraken-rest-4h.json` | 60 | 2026-11-09 08:00Z | 2026-11-19 04:00Z |
| `kraken-rest-5m.json` | 61 | 2026-11-18 23:45Z | 2026-11-19 04:45Z |

[cleanup owner](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-11-19/stop2-cleanup-activation/private).

| File | Rows | First start UTC | Last start UTC |
| --- | --- | --- | --- |
| `kraken-rest-15m.json` | 721 | 2026-11-12 04:00Z | 2026-11-19 16:00Z |
| `kraken-rest-1d.json` | 721 | 2024-11-29 00:00Z | 2026-11-19 00:00Z |
| `kraken-rest-1h.json` | 721 | 2026-10-20 16:00Z | 2026-11-19 16:00Z |
| `kraken-rest-1m.json` | 721 | 2026-11-19 04:10Z | 2026-11-19 16:10Z |
| `kraken-rest-30m.json` | 721 | 2026-11-04 16:00Z | 2026-11-19 16:00Z |
| `kraken-rest-4h.json` | 721 | 2026-07-22 16:00Z | 2026-11-19 16:00Z |
| `kraken-rest-5m.json` | 721 | 2026-11-17 04:10Z | 2026-11-19 16:10Z |
| `kraken-rest-compare-15m.json` | 721 | 2026-11-12 04:15Z | 2026-11-19 16:15Z |
| `kraken-rest-compare-1d.json` | 721 | 2024-11-29 00:00Z | 2026-11-19 00:00Z |
| `kraken-rest-compare-1h.json` | 721 | 2026-10-20 16:00Z | 2026-11-19 16:00Z |
| `kraken-rest-compare-1m.json` | 721 | 2026-11-19 04:15Z | 2026-11-19 16:15Z |
| `kraken-rest-compare-30m.json` | 721 | 2026-11-04 16:00Z | 2026-11-19 16:00Z |
| `kraken-rest-compare-4h.json` | 721 | 2026-07-22 16:00Z | 2026-11-19 16:00Z |
| `kraken-rest-compare-5m.json` | 721 | 2026-11-17 04:15Z | 2026-11-19 16:15Z |

Even the 721-row daily Kraken sample does not make the corresponding 1m sample two years long: the 1m sample spans only 12 hours. Combining disparate frame spans does not produce a common multi-year bundle.

**Existing missing-data path and unresolved requirements**

The existing acquisition owner is [tools/fetch-candles.py](/opt/ogzprime/OGZPMLV2/tools/fetch-candles.py:68). It accepts explicit asset, symbol, native timeframe, UTC start/end, source list, output directory, feed and adjustment; it normalizes provider bars without local aggregation. It already supports all seven requested frames for Alpaca, Bitstamp, Binance and Kraken; Coinbase's declared native list lacks 30m and 4h (`:21–26`). Stock requests use Alpaca pagination with page-token progress checks (`:336–362`). Successful output consists of `candles.json`, `receipt.json`, per-attempt receipts and admitted raw-page evidence (`:583–629`, `:665–763`). Its stock default is SIP, whereas the retained 2025 bundle is IEX, so any extension must explicitly preserve or deliberately select feed identity. The tool and retained receipt do not prove today's provider entitlement, historical depth or full market coverage.

The same tool recognizes Kraken's recent-720-bar retention boundary (`:299–323`), rejects native-frame absence and boundary shortfall (`:574–576`, `:641–661`), and records `coverageUnknown` even after success (`:673–677`). Provider fallback can change exchange identity; it is not permission to blend venues. For a coherent gauntlet, source/feed/adjustment/session identity and exact calendar windows need to be fixed before acquisition. No fetch command was executed.

Older `scripts/fetch-stock-data.js` produced the annotated tuning exports. Its current per-chunk fetch returns `data.bars` without following a next-page token (`:76–103`) and advances chunks (`:106–145`), so those existing metadata labels alone cannot certify pagination completeness. The older TSLA Polygon scripts are fixed-date downloaders; `scripts/download-tsla-polygon.js:24` requests adjusted data and its chunk loop logs a failure then continues (`:69–92`). They are historical producer leads, not a substitute for the existing receipt-producing native acquisition path. No repair of those scripts is included here.

| Gauntlet requirement | Existing state | Actionable absence |
| --- | --- | --- |
| Two-year baseline + two years before + two years after | No common six-year/seven-frame bundle; no common two-year/seven-frame bundle. | Select the exact historical baseline anchor, then obtain the missing native periods/frames with consistent provenance and enough pre-window history for the chosen strategy. |
| Primary ticker, same frozen strategy across periods | TSLA has a nearly four-year 1m series; five stocks have the 2025 seven-frame bundle. | Other frames/years cannot be manufactured from the 1m file. The January 2016 15m sample does not bridge missing years. |
| Cross-ticker checks | TSLA/NVDA/COIN/MARA/RIOT share 2025; MARA and RIOT have all seven frames on the requested January sessions. | Multi-year cross-ticker coverage must be acquired for the same selected periods; listing dates and provider retention can limit availability and were not queried here. |
| Short sequence/arithmetic verification now | Use original MARA/RIOT seven-frame files for the declared January 2025 windows, or the existing five-ticker two-session subset. | Label acceptance as bounded mechanical verification. It does not satisfy six years, all-strategy readiness, market completeness or profitability. |
| Complete boundary bars and coverage | Original receipts identify native starts and declared windows but keep coverage unknown. | Use bar-end availability at window fences. Account for daily calendar boundaries; independently assess required market/session coverage rather than relying on API exhaustion. |

**Custody and limits**

All 35 annual fixture SHA-256 values and candle counts matched [HISTORY-MANIFEST.json](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-configured-native-run/fixtures/HISTORY-MANIFEST.json) (`9edb78ad11b72cc57b4a5c8496db5611c7b3522d07a27e128765c41e891a7294`). Each original acquisition candle SHA and each receipt SHA matched the same manifest. All bounded stream hashes matched [the closeout history manifest](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-03/backtester-final-closeout/fixtures/history-manifest.json) (`b6a5f0f9a73947a7c3dda2894d28257e3e6e38dd0dea71e0a646a4794cb1125f`) and every bounded row matched its original parent. The read fetcher SHA-256 was `18aa669f7f32f38d0e3ee4d2c530e65c06eba72d5522ad88c8fe4dc455306bba`.

A shape collector first encountered the dictionary form of the saved candle cache and stopped; the corrected collector classified that cache separately and completed the payload inventory. Large filename/manifests displays that truncated were replaced by structured owner summaries and direct payload/hash checks before making coverage claims. No outcome here depends on those truncated displays. No current provider request, exchange calendar validation, replay result, strategy-policy conclusion, profitability measurement, or running-state verification is claimed.
