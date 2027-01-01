# Paper activation and actual customer explanations — January 1, 2027

Source `37d56d41ed04f75071d525a95ef8e418fab68143` was committed, pushed and matched by `git ls-remote` before activation. The existing user authorization covered the one paper-bot restart and actual browser verification. The independent source review is [retained here](../review/REVIEW.md); the pre-commit production tree and exact source hashes are in [SOURCE.json](../SOURCE.json).

## Observed result

At 11:09:37–11:09:39 UTC, only `ogz-prime-v2` restarted through `ecosystem.config.js --update-env`. Its PID changed from 3201819 to 3794034 and restart count from 13 to 14. The other three processes retained their PIDs/restart counts. All four were online at the 11:10:17 capture. Configured launch keys in actual process environments matched their canonical owners; the specified alternate override keys were absent. Both canonical config files, the credential file and all 679 inventoried source files retained their hashes across activation. This is the checked environment scope, not a claim about every inherited environment variable or every possible source file.

The actual authenticated public dashboard, with its ordinary WebSocket connection and served heatbar, received two fresh post-activation decision frames. All 26 no-candidate rows supplied reasons and matched the rendered heatbar title/status. These are paired masked/canonical rows, not 26 distinct owners. Ten previously missing owners match the before capture by symbol, timeframe, broker, hashed account, asset class and paper execution mode. Both frame timestamps and browser observation times follow activation. No settings Save, source override, fabricated frame, forced strategy or live fault injection occurred. HTTP was 200 with no-store; the served heatbar hash matched the source inventory; no page errors occurred. The screenshot was inspected, but the exact explanation proof is the received-field-to-rendered-title join rather than visible tooltip text in that screenshot.

Examples from the actual BTC-USD/1m window:

- RSI: `RSI(5) 54.25 is not below the configured buy threshold 35`.
- BreakRetest: `No qualifying break of a key level`.
- OGZTPO: `TPO warming up (1/30 candles)`.
- LiquiditySweep: `Waiting for configured session open 14:30 UTC`.

The session/threshold values are existing customer settings. Showing them does not select new values, certify their profitability or resolve the previously recorded clock-policy question. The other matched owners are EMA retest, NoWick, ORB, PropSafe, RSI2 and SmartMoneySweep. All exact projections are in [CUSTOMER-RUNTIME.json](CUSTOMER-RUNTIME.json).

## State and startup limits

The saved BTC short remains paper. Sixteen compared entry/owner/exit-contract fields, entry sizing and remaining quantity are unchanged. All 2,491 previous completed records retain their identities and hashes; the completed count remains 2,491. There is no global pause, no symbol halt and no new-entry freeze in the captured observations. This is selected-field custody, not a claim that all mutable trailing/exit state, pending orders, halt identities or SessionRouter transition bytes are equal.

The bounded log read never truncates, rotates or mutates PM2 logs. Startup again reports the known TRAI/Inception `HTTP 401 invalid_api_key`, and the relay reports the same source-refresh failure. Credentials were unchanged; TRAI is not claimed recovered. A StateManager dashboard-WebSocket-close notice is retained; subsequent natural decision reception does not prove recovery of that separate connection. The relay output log shrank on the same inode during the observation, so its continuous new-byte window is explicitly excluded rather than attributed to this restart. Bot output/error and relay error windows retain their continuous offsets and hashes. No uncaught-exception, unhandled-rejection or FATAL marker appeared in those captured windows; this is not an error-free-startup claim.

## Receipt custody and independent check

The helpers were reviewed before dispatch, including recording an attempt before PM2, unique/fresh process identity, and the exact same-owner/scope/post-activation browser join. The completed [independent runtime check](INDEPENDENT-CHECK.md) recomputes the ten same-owner/scope repairs, all 26 display joins, exact reviewed source/inventory, process identities and selected position/completed-record custody. Its [machine receipt](independent-check.json) pins every input. It reads retained underlying captures; it is not a second live browser run.

[The evidence index](EVIDENCE-INDEX.json) names and hashes the local captures. Raw accounts, state, private logs, decision frames and screenshots remain local and excluded from Git. Public projections, the source inventory, bounded log marker summaries and exact helper source are retained. The first browser-library setup failure and both before windows are preserved. The four activation/browser/custody helpers are also in the prior source commit's `author-execution-evidence.tar.gz`; the bounded log helper accompanies this runtime record. It was reused from the December 29 receipt with only its packet destination changed.

This closes the missing-producer-explanation portion of original Stop 3 item 7, with the stated isolated and actual customer evidence. The [same original eight-item disposition](../../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md) retains every other requirement and named limit. Stop 3 remains open, and the branch remains `codex/archive-legacy-env`.
