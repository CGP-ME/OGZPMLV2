# Independent retained-runtime reconciliation — L-03 save status

The retained receipts establish the bounded result: the delivered save-status source reported a natural completed local write accurately on the actual customer card. The card visibly distinguished the completed snapshot from newer in-memory observations, including after a page reload. No material contradiction was found in these claims. This does not establish crash durability or close the remaining L-03 persistence-policy questions.

This was a separate read-only reconciliation after the independent source review. I inspected the capture/verification helpers, parsed and compared the retained raw receipts, and viewed both retained screenshots. I did not rerun a browser, capture helper, trading module, bank read, provider call, or PM2 operation. Only this report and `INDEPENDENT-RECONCILIATION-CHECK.json` were written. The supporting receipt contains 39 comparisons with no unresolved failures, exact hashes of 35 input files, per-frame joins, and the calculation correction described below.

Source and activation custody agree on delivered/pushed commit `d32de431bf6b2f89e6d346a7cd931c4034853747` and the same four hashes accepted in `../independent/REVIEW.md`. The 679-file before/after/observed source manifests agree. They contain the three changed JavaScript files; the HTML entrypoint is outside that manifest and is separately joined to its delivered hash by both actual HTTP responses. The HTML was served with `no-store`, and all five captured frontend scripts matched their expected served bytes in both windows.

Activation completed at **18:21:38.362 UTC, January 1**. The bot changed from PID 3898892/restart 16 to PID 3927640/restart 17. The other three process identities remained unchanged; the post-activation bot, reverse bot/relay TCP tuple, and process start identities remained stable through the **18:29:31.290** observed capture. Canonical configuration and credential-file hashes were unchanged. The launch-environment evidence covers the named canonical keys and named alternate-override absence, not every inherited variable.

The immediate-before, after, and observed states were flat, with all **2,495** completed-record hashes unchanged. The earlier preflight had one paper BTC short and 2,494 completed records. Its added close-record hash is present before activation, and its retained close time precedes restart. Thus this run does not claim preservation of an open position across restart. The preflight close's take-profit and entry-price description remains the coordinator's retained reconciliation; I independently checked its hash and chronology, without copying a raw closed-trade record.

The ordinary BTC watchlist click selected BTC-USD consistently in the card, chart, and Empire. Across the original page and refreshed page, the raw receipt contains **eight fresh BTC-USD/15m frames**: five `not_attempted`, then three `saved`. All 24 displayed current counts, eight status/attempt/time comparisons, and nine numeric snapshot-count values match the received frames. Four read-only settings request/reply pairs and complete owner-state replies identify the same observed paper owner, configuration, broker, account hash, and asset class.

| Saved report | Current accepted observations | Last completed snapshot observations |
| --- | ---: | ---: |
| 18:27:01.024 UTC | 97,496 | 97,494 |
| 18:28:01.684 UTC, refreshed page | 97,498 | 97,494 |
| 18:29:00.363 UTC, refreshed page | 97,499 | 97,494 |

The active paper-crypto bank metadata matches the receipt's **10,000 patterns, 97,494 observations, and 772 outcomes**. Snapshot build time is **18:26:40.142**, attempt time **18:26:40.280**, retained file modification time lies between attempt and completion, and completion is **18:26:40.452 UTC**. The captured bank hash is `fea78187c7c599aa9c8fa1e8c8367b426c8bb72401529e5ac102f761588c7f03`. This is an envelope/count/time join; the public frame does not itself carry that file hash.

The write completed 302.137 seconds after the recorded bot start. The first retained saved-status frame followed 20.572 seconds after completion, so this evidence does not imply immediate UI notification. The configured interval remains 300,000 ms. Scheduled-writer attribution is supported by unchanged source/configuration, timing, and the inspected helper's absence of a forced save; the public receipt has no caller label.

Both screenshots visibly show “Last write completed,” the attempt/completion timestamps, snapshot counts, larger current observation counts, and the warning that newer changes wait for the scheduled save. Their hashes match `screenshots.json`. The bottom report timestamp is clipped in these card captures; exact frame/report times are established by the retained JSON joins. The refreshed page created a distinct actual socket and received fresh saved receipts. Old-socket closure and forced network-loss recovery were not observed or inferred.

The process attribution remains a correlation through source, restart, TCP, owner settings, and state receipts: pattern frames contain no PID/owner ID, and one observed owner is not a complete-owner-list guarantee. Bank totals span the active bank's symbols and timeframes; they are not selected-symbol totals or unique-trade counts. The observation differences above are not asserted to be a complete pending-record ledger.

Live write failure/recovery, disabled/unknown status, empty banks, scope rollback, and unexpected disconnect were not exercised in this runtime window; their prior isolated evidence remains separate. There is no fsync, backup-success, power-loss, all-current-records-saved, or whole-learning claim. The bot and relay stdout shrank between sampled offsets, so the retained window cannot establish continuously captured or globally error-free logs. The coordinator's bounded stderr review separately retains TRAI/Inception 401 failures; this reconciliation does not resolve them.

One initial comparison incorrectly assumed all four delivered files were present in the 679-file runtime manifest. The HTML is not in that set. The supporting JSON preserves that failed calculation and its correction to the already-retained delivered/HTTP hash path. No original receipt, source, or runtime action was changed, and no new capture was needed.

The full report was read before freezing. The source review remains separately frozen; this report adds only the retained natural runtime/customer evidence and the limits above.
