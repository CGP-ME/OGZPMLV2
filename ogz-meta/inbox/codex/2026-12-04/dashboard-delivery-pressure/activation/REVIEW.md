# Independent paper activation review

The retained evidence supports loading the reviewed publication repair and a bounded improvement in bot-to-relay delivery through **2026-12-04 07:36:17 UTC**. No introduced runtime failure was established in these windows. This does not establish browser receipt, every-message delivery, measured socket latency or sustained recovery beyond the captures. The saved-state boundary extends separately to **07:36:37 UTC**. An assertion that every journal file stayed unchanged would contradict the recorded six JSON rewrites.

The review independently reconciled the fixed records; it did not adopt the collector's acceptance label. The complete current helpers were read: `fixtures/capture-boundary.py` (131 lines), `capture-log-windows.py` (35 lines) and `verify-activation.py` (127 lines). None was executed by this reviewer. No runtime request, test, replay, trading import, provider call or production/configuration/state/index change was made. Only this report was written. Ntfy was excluded.

The delivery receipt records pushed commit `eb6d44515c782b99e08666e921d12375215c4b8f`. Its CandleProcessor Git blob equals the previously reviewed candidate `4d5b9dbea3b73341e24fb5fc93cc79ed4f6323bc`, SHA-256 `832f8d96c37faf5b39c48c2b86f2a2b0febb1ff564de5a7f2a211c066c8b37ff`. All four retained 854-file source manifests are identical, and that captured CandleProcessor hash matches the delivered blob. The command receipt and its raw output agree on the canonical bot-only restart at 07:28:22–23 with `--update-env`. The bot PID changes from 856370 to 863699 and its restart count from five to six; the other three services retain their PIDs/restart counts through the final boundary. This supports loading the repair from the captured checkout. It does not make the entire running checkout identical to the commit: inherited StateManager, relay and configuration bytes remain separately identified in the manifests.

The retained runtime configuration proof reports the paper launch profile, live trading false and backtest false. The canonical settings/internals hashes independently reconcile to unchanged captured configuration bytes and to the relay/autopsy configuration identities. The process-environment and dotenv-preservation results are observations made by the boundary collector; no new environment or credential read was performed here.

All 16 original/follow-up log streams match their recorded SHA-256, lengths and byte boundaries. The follow-up starts exactly at the original ends with the same inodes and no discarded incomplete bytes. The original window contains pre-restart output: post-startup analysis begins at bot stdout line 976, and new-bot relay attribution begins at relay stdout line 180. The earlier 175 relay price lines are excluded below.

| Retained post-startup evidence | Initial window, ending 07:32:46 | Contiguous follow-up, ending 07:36:17 |
| --- | ---: | ---: |
| Native ingress events | 3,262 | 1,988 |
| Events per configured frame | 466 each | 284 each |
| Relay price log entries after bot identification | 3,262 | 1,988 |
| Complete analysis → strategy → autopsy stdout chains | 6 | 5 |
| Heartbeat timeout, Kraken watchdog or trace-backpressure warning | 0 | 0 |

All seven configured frames appear: 1m, 5m, 15m, 30m, 1h, 4h and 1d. The sole original bot stderr line reports the dashboard socket closing during the restart window; the new process subsequently connects, and there is no later relay disconnect in either retained window. The follow-up bot stderr is empty. The post-startup non-trace logs contain no additional fault indication within this scope.

The positive relay evidence has a specific boundary. Delivered `core/CandleProcessor.js:1181–1218` constructs and sends the price envelope without either overlay field. The captured inherited relay at `ogzprime-ssl-server.js:2186–2219` receives bot messages, attempts authenticated-dashboard fanout and logs each price message. Its log at line 2218 runs regardless of the number of dashboard clients. Therefore the matching **5,250 ingress / 5,250 relay-price counts** establish aggregate progress through the relay handling path, not browser delivery or a one-to-one identity match between individual messages. The live logs do not retain complete wire payloads, actual payload byte sizes or a queue-depth series. The earlier isolated payload comparison remains the byte-reduction evidence; the activation does not independently remeasure that reduction.

The natural startup logs independently reproduce all seven requested 250-bar hydration results, 1,750 hydration events and a 5,724 ms publication span. The six initial analyses use 250 bars across 1m, 5m and 15m and retain symbol/timeframe identity through selection and autopsy. Their exact saved row hashes match the receipt. All 22 retained autopsy rows, including exit-only rows, match their corresponding stdout identity/configuration fields with no duplicate trace IDs. The five follow-up analysis chains are complete in stdout; additional saved ledger rows were not retained for that follow-up, so their persistence was not independently re-established. These observations do not prove unique contiguous historical bars, readiness of every strategy, fills or profitability.

Saved-state preservation is supported within the captured boundaries. The same paper position remains open with unchanged entry identity, quantity, remaining quantity and frozen exit policy. All **1,498 prior closed rows** remain equal as parsed values; balance/count/realized-PnL fields also remain unchanged. The only saved-state changes from before are last prices/times and four excursion/trailing-price fields on the existing position. The after, observed and final saved state copies are identical. No symbol halt or pause appears. The router remains `TARGET_ACTIVATED` with entries unfrozen; its observed/final epoch/event metadata changes, so the complete transition JSON is not byte-identical to before.

Journal preservation is narrower. The collector reports all **2,421** pre-existing prefixes preserved immediately after restart; observed/final captures report **2,415 preserved, six changed JSONs and none missing**. The six retained current replay copies hash-match their custody records and correspond exactly to those six changed paths. They contain updated post-exit candle counts/timestamps. The captured/delivered `core/TradeReplayCapture.js:352–389` provides a reachable writer that appends post-exit candles, updates `savedAt` and rewrites those JSONs. This is consistent with the retained updates. Earlier JSON bodies and a complete copy of all post-state journal bytes were not retained, so neither field-by-field preservation across those rewrites nor an independent rehash of every historical post-state prefix is established. The separate full saved-state comparison does establish preservation of the prior closed-trade rows.

The two windows show that the earlier observed backlog/heartbeat symptoms did not recur during this bounded observation while all configured native frames continued. Absence of warning lines is not a queue maximum or proof of delivery for every trace: `core/TraceSpine.js:315–325` logs locally before socket emission, and its socket/warning behavior at lines 278–309 has separate readiness and backlog conditions. There was no browser observation or acknowledgement capture. These limits prevent treating this activation as universal dashboard correctness or an extended live-trading acceptance.

Reviewed artifact identities (SHA-256; raw records remain private):

| Artifact | SHA-256 |
| --- | --- |
| `delivery.json` | `90c23a8759536369bcd503c4addec22f8bbdcb3e5dbbf24cac9382d8300a0b42` |
| `activation-command.json` | `3c685de6334b940adec4f2d4821b421b50235b4322df3441f3787d9cea2dfefb` |
| `before-boundary.json` | `7bfb70738442bbc1f9a8c139bb95cd2ab4685810b0d5912f995905146a655c71` |
| `after-boundary.json` | `2b7e059d6638cc2df6cbc969b9a671a13f2186beaf2dd8fe222a58948004ad48` |
| `observed-boundary.json` | `463aefb94f767b1d3cb49dfd3b5431d74dec89103ca56d6c66744c803506c15e` |
| `final-boundary.json` | `f4cd2393445b25ee14b6cfaaa49d1fc0731a439e8646ba9c607e2c806b36962c` |
| `log-windows.json` | `640cea2f09609e9ccbc9b509b2be1a9642ed83ab6af9aaea147039af8754f9de` |
| `followup-log-windows.json` | `b6badafdc8dcce97fc888ed533298d77832f58f312f7e4c4d29b9262a3d0a2b4` |
| `runtime-verification.json` | `af207b992a78551d02cecbc2ad50c8df77fb7ed319ac8bf3d4d2b3e3a94f0588` |
| `extended-observation.json` | `a92c77bfeef24d31874b3a6e4cd2b0da88d51e99c60849e9381ddcfe8cf0fdde` |
| `preservation-verification.json` | `cb5e8aa4628ae4ee396183124403993379bbfeda44e6470f626781b0947e8c05` |
| All four private source manifests | `77759e86f0fb79587fb5e062acc49d269eace448a0a4e434b2c854c351dbfe3c` |
| `private/before-state.json` | `4c98cfc05943bec223f3131c07ec36fcf9ec227e1e8a89c03c2fec815f9ae5d1` |
| Private after/observed/final state copies | `06612f8ccccdd842a23518e906b23888ec6d407208bcdbaad38a738642d038ef` |
| `private/before-journal.json` | `06e34c3c79d90f5c18d285753ea9ad3a332ae413d0727a0f4c7a99f2fbe0bd62` |
| `private/replay-update-custody.json` | `2163cb2b91df57355dd84df3adae5abdba52b5523e1ed67c5d58cb96451d5efc` |
| `private/matched-autopsy-rows.jsonl` | `2b57fa5d8bca205781c659e50d51f26935b279e9bba104b7c8401eed6290b900` |
| `fixtures/capture-boundary.py` | `c91ea2d379dea34d21dddac9973ceda22d3e85052aec1e4bc6ae38e4997420c6` |
| `fixtures/capture-log-windows.py` | `a2b9979c0a9f4145ac67632604b5f8f288ced59bd0f363f9f6782a2e8434eda9` |
| `fixtures/verify-activation.py` | `a01d53c22f4ca343f488e6164ac522e730f667e3ce40a7866a7db4060cd5b62a` |

The two window manifests bind the original eight and contiguous eight raw log files whose bytes were independently rehashed. The replay custody manifest binds the six current replay copies whose hashes and recorded post-exit fields were independently checked. The report contains no account identifiers or raw private payloads.
