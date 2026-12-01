# Caller trace delta — source conclusion before new receipts

Reviewed tree: `1d831238d1f76e596f49881bdce71bff5c6d3e82`.
Comparison tree: `3b596c637957196a11ab14e5a88aadbe64875fa0`.
Only `core/TradingLoop.js` differs between these pins. Its prior bytes match the TradingLoop source used in the original review of `8947b1cf1c716a6304471b78ea53f339d6e58023`. OrderExecutor, TraceSpine and Live Report remain byte-identical to that original reviewed tree.

Source conclusion: the delta closes the demonstrated normal-execution caller attribution gap A2. I found no new reachable misattribution of a money-changing action introduced by this delta in the examined producer/consumer paths. This is a source conclusion; attempt-07 and any new caller behavior receipts have not been read at this freeze.

For an entry, `EXECUTE_HANDOFF` now carries the analysis scope (`core/TradingLoop.js:1881–1882`). That producer obtains the runner envelope using the explicit analysis timeframe (`724–727,759–786`), and its timeframe is the same one passed to execution (`1921`). The source interval from analysis-scope capture through handoff contains no `await`; I did not establish an asynchronous scope change within that interval.

For a selected exit, `_getTradeExitContext` now copies symbol/timeframe/broker/account/asset/mode directly from the owning active trade (`1105–1108`). The selected exit context is captured for both consistency exits (`1508–1529`) and ordinary contract exits (`1556–1584`); handoff uses that captured scope instead of the new candle's analysis scope (`1882`). The change adds metadata and does not alter exit selection, price, frame or quantities.

After execution, `EXECUTE_RETURN` now copies the returned timeframe/broker/account/asset/mode (`1939–1948`). The existing explicit symbol remains the call's symbol. Normal OrderExecutor result producers already return the immutable operation scope (`core/OrderExecutor.js:3092–3110,3898–3915`, unchanged source). TraceSpine preserves those non-empty explicit values (`core/TraceSpine.js:187–206`) and Live Report displays them (`public/js/panels/live-report.js:1050–1056,1094–1100`), so the native non-primary-frame case identified in A2 no longer depends on the configured-frame fallback.

The scope of this conclusion is deliberate. An early refusal with absent result fields can still receive current-runner fallback; the delta does not claim to redesign every early-refusal or broker recovery event. I did not establish a new native money-changing action on such a missing-result path. It also does not fix A1's broker reconciliation event or the separately named helper events, since their producers are unchanged. Those remain open follow-up work and must not be represented as fixed.

The complete pinned delta and the direct scope/exit-selection/return producer ranges were read. `CALLER-SOURCE-READS.json` lists ranges; `CALLER-SOURCE-DIFF.patch` preserves the comparison. The original `SOURCE-CONCLUSION.md` and `SOURCE-FREEZE.json` remain untouched. This review uses pinned source, not inherited working changes, and did not run production code, tests, probes, providers, state inspection or git mutations.
