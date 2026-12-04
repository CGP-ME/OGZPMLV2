# Independent dashboard price publication review

No introduced blocker was established for candidate tree `4d5b9dbea3b73341e24fb5fc93cc79ed4f6323bc` against base `706bbf856a6aae32d86f3900afd513addc32e22f`. The two-line production delta removes only `overlays` and `data.overlays` from CandleProcessor's live `price` envelope. The currently served dashboard consumers inspected do not use either field. This is a source conclusion, frozen before reading the author's measurement results; it is not a claim that the runtime backlog or heartbeat failure has been resolved.

Exact Git source was inspected. The only changed production file is `core/CandleProcessor.js`, with base SHA-256 `a815a3d1c0b5e1b755a138c555bf397ec8838d2c08c9c2ec15aaa8ea169cb7db` and candidate SHA-256 `832f8d96c37faf5b39c48c2b86f2a2b0febb1ff564de5a7f2a211c066c8b37ff`. Relevant unchanged consumers match the inspected base; the runtime's inherited relay and StateManager bytes are separately qualified in `REVIEW-LEADS.md` and its captured source manifest. Changing working files were not substituted for the pinned candidate.

The reachable behavior and consumer reasoning are:

- Every admitted configured native observation frame still passes through the same CandleProcessor history/indicator update path. The candidate changes only the object serialized after those updates (`core/CandleProcessor.js:1086–1135, 1180–1218`). It does not alter native subscriptions, market data, decisions, indicators, orders, trace events or historical replies.
- The existing frame engine still supplies the same render packet and snapshot to `_buildDashboardIndicators` (`177–212, 1142, 1168`). All compact indicator values, candle OHLCV and time identity, symbol/timeframe, equity/statistics and the two 50-candle fields remain. Thus the candidate does not require replacing the indicator producer or changing its values to obtain the wire-size reduction.
- The relay forwards the bot payload rather than reading `overlays` (`ogzprime-ssl-server.js:2186–2219`, inherited runtime version). The served HTML loads the current Core/Chart modules (`public/unified-dashboard-v2.html:1085–1179`). Core reads `d.data || d`, enforces selected-market scope, and sends the current candle to Chart (`public/js/core.js:188–218`). Chart maintains its own bar collection and calculates its own display overlays (`public/js/panels/chart-panel.js:1964–1998`). Its initial/history-change population uses the separate `historical_candles` message (`2108–2161`), which is untouched.
- Other served price handlers consume scalar fields or the current candle, not these overlay arrays. The candidate retains both compact envelope shapes required by top-level consumers such as live-readouts and nested consumers such as size-preview, risk-gauge and candle-countdown. The consumer search and relevant reads are recorded in `REVIEW-LEADS.md`.

The removed arrays were serialized twice per live update and shared the connection with heartbeat pings and trace events. Removing unused wire copies addresses a concrete producer amplification without filtering configured frames or adding a transport wrapper, queue, timeout, guessed value or new knob. That establishes a useful narrow source correction; the actual byte reduction requires measurement.

Remaining limitations are material:

- The candidate still builds the render packet and still duplicates the 50-candle slice. It does not bound every socket writer or the relay's fanout. Neither lower serialization volume nor absence of a consumer regression proves that the retained 392 MB queue and later heartbeat timeout will disappear after activation.
- No browser/runtime execution was performed by this reviewer. The inspected served consumers provide source evidence; an unrecorded external client that depends on the removed fields is not covered.
- The existing live-readouts handler does not filter its incoming indicator readouts by selected symbol/timeframe (`public/js/panels/live-readouts.js:596–627`). This is an inherited ownership limitation, not introduced by the two removed fields, and the candidate does not resolve it. Other frame labels and chart ownership remain unchanged.
- TraceSpine's backlog warnings are once per context, not a complete skipped-event count. Its local trace logging precedes dashboard emission. Source acceptance does not establish successful browser delivery of every trace event.

No production/config/state/index changes, runtime requests, tests, provider calls, staging or restart were performed. Only the two assigned review files were written. Author measurement results had not been read when this source conclusion was recorded.

**Evidence assessment after the source conclusion.** The complete `fixtures/measure-payload.cjs` and final raw outputs were subsequently inspected without executing them. The output's CandleProcessor hashes match the exact base/candidate blobs above; its other four recorded dependency identities are equal between runs and retain the qualified working configuration/StateManager boundary. Each final log has one completion marker at line 439, an isolation marker, and no recorded assertion/error line.

The fixture directly runs the actual CandleProcessor and indicator engine against synthetic 15m histories of 60 and 250 candles, then ten revisions per case. Its recording socket counts the serialized bytes and hashes the entire price envelope after removing only the two intentional overlay fields. All ten remaining-envelope hashes match before/after at each depth:

| Synthetic history depth | Price messages, each side | Base price bytes | Candidate price bytes | Reduction |
| --- | ---: | ---: | ---: | ---: |
| 60 | 10 | 1,638,414 | 340,696 | 79.21% |
| 250 | 10 | 5,985,168 | 341,028 | 94.30% |

At depth 250, the first frame is 598,477 bytes before and 34,075 after. This confirms that the removed wire fields dominate the measured price payload and that the remaining envelope data stays equal for these finite cases. It does not establish browser rendering, seven-frame throughput, queue-drain behavior or heartbeat recovery. The recorder itself parses, clones and reserializes messages inside `send`, so its elapsed time is not a production transport benchmark. Edge analytics is stubbed, the socket always reports zero backlog, and other real shared-socket publishers are not exercised together. Complete source-tree pinning is not claimed by the five recorded file hashes.

| Reviewed evidence | SHA-256 |
| --- | --- |
| `fixtures/measure-payload.cjs` | `fb30c5d33051f493c516efaff07e7420f1499c296bb0c26dfa003351ec58a76c` |
| `private/before-final.log` | `365dd73e58467826ab7c37b881a1c22ec166dc9870a54c4922cec47af6dc86c9` |
| `private/after-final.log` | `f30d35bd312fbd3b80e1bf994213d0be118ad3e5aad4911831e0d59326f77621` |

The finalized `before.json` and `after.json` each match the complete JSON result extracted from their respective final raw log. Both custody records match the raw-log bytes and the current fixture hash. `comparison.json` independently reconciles to those results, including all 20 matching remaining-envelope hashes, message counts and byte reductions. The reviewed compact receipt SHA-256 values are `9a1ee235ad73653b9b1647659270d7968d73ee40e355d29d474c7083d1026997` (`before.json`), `00b6074a9dacf9f6c9d11fc6b1a85e4f2e38bbfa19a13529d8f64f1d54165204` (`after.json`) and `b6d0fa8e9f8fa8973f477f534345395ddfd7b876df2cab92bb762b883a1d983c` (`comparison.json`). No custody discrepancy remains in these finalized measurement receipts. Raw logs remain private.
