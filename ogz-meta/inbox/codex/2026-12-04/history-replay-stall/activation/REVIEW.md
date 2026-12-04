# Independent paper activation review

The retained evidence supports loading the reviewed history-insertion repair, delivering the requested native history, and using 250 candles in natural paper decision inputs. It does **not** support clean dashboard/runtime acceptance: the first window contains two skipped dashboard trace sends, and the contiguous follow-up contains a heartbeat timeout and forced reconnect. Saved trading state is accounted for through the final boundary, but five existing journal JSON files changed after the earlier preservation checks.

This review independently read the fixed records for commit `c186dc2b1e653e16fd2c593ded04fdd5bb6d0ee7`, including the later follow-up and final boundary. It made no runtime request, test, replay, provider call, source/index/config/state change or restart. Only this review file was written. The earlier source review was not treated as runtime proof.

**Loaded source and configuration.** The command receipt records a bot-only restart through `ecosystem.config.js --update-env` at 07:01:23–24 UTC. Its retained output hash matches, and the captured bot PID/restart count changes once while the other three services remain unchanged. The startup mode proof at original bot-stdout line 2342 identifies paper execution, with live trading and backtest disabled. All four captured source manifests contain the same 854 path/hash rows. The captured IndicatorEngine SHA-256 `8bb8bd856fb96ea87bf3f0b350d2803c4d9db815d13870c1823b9c47418ed340` matches both the delivered commit and reviewed candidate; the runner and CandleProcessor hashes also match. This identifies the loaded working-source boundary, which includes separately recorded inherited changes; it is not a claim that the whole checkout equals the commit.

The settings/internals file hashes remain unchanged across the boundaries. Independently recomputed canonical JSON hashes match the runtime proof, relay configuration and saved decision records: settings `9326c48ce3fcf543e0e3e1fc4c4b8fbc2c7e11e072b1081f44fb01ffbc79a56e`, internals `2a1a419123167a38acc27d884af29da46ce7b74db112985e2bf42e40abe706d5`. Process-environment and dotenv preservation are recorded collector observations; this review did not query a running process or read credentials.

**History reaching natural inputs.** After the new startup marker at original bot-stdout line 2192, the retained raw log has 1,750 hydration-candle events: 250 each for BTC-USD 1m, 5m, 15m, 30m, 1h, 4h and 1d. Each frame's emitted end times are distinct, ascending and spaced by its native interval, with indices 1–250. The completion event reports the requested 250 bars for every frame, `historyComplete=true`, and no unavailable or pending frames. The first-to-last hydration-publication trace span is 6,207 ms; this is a publication span, not total startup time.

Two natural 1m analyses in the original window have `priceHistory=250`, matching symbol/timeframe across analysis, strategy decision and persisted autopsy. Their exact trace lines are 12082/12098/12103 and 16928/16935/16940. The retained autopsy rows match the receipt's line hashes `b360e8a1b52c82f965f4301cab74457752c51b91437e0039ecf770ac993cf9bd` and `f48d7d2988d8f82efc0115e99b5c975b4b41367cfd7c632b3d63995f54575018`. The seven retained autopsy rows and file hash also reconcile. The follow-up log adds two 1m analyses and one 5m analysis at depth 250 (lines 5935, 11001 and 11019); these are additional log observations, not additional retained autopsy-row custody claims.

This supports the observed history-delivery behavior. It does not retain every complete in-memory history or prove every strategy's readiness, numerical parity in live operation, higher-frame entry evaluation, fill correctness or profitability. The natural trace does not expose SMA200. Numeric equivalence remains the separate finite source/fixture result.

**Reached runtime failure.** Original bot stderr lines 2–3 report dashboard trace sends skipped at buffered amounts of 1,345,647 and then **392,419,085 bytes**, against a 1,048,576-byte limit. The follow-up bot stdout at line 4169 reports `TIMEOUT - no pong in 38s - forcing reconnect`; line 4170 reports the dashboard socket closing and reconnecting. Follow-up stderr also reports state-update broadcasts stopping when that socket closes. These observations establish dropped trace delivery and a dashboard connection interruption, which can leave operator visibility incomplete. They do not establish that the engine calculation caused the transport failure or that a trade lost money.

All eight follow-up stream ranges start exactly at the first window's ending offsets, retain the same inodes, and match their custody hashes. No Kraken data-watchdog reconnect appears in either retained window. The original runtime receipt's zero heartbeat-timeout count is correct only through its 07:03:11 capture; the follow-up through 07:05:11 contains the timeout. `extended-observation.json` correctly blocks clean dashboard/runtime acceptance. The separate ntfy 429 records remain outside this assignment and were not investigated.

**Saved-state boundary.** The raw before/after/observed snapshots preserve the existing paper position's identity, entry terms, remaining quantity and frozen exit policy; its trailing/market-progress fields change. The final snapshot at 07:08:21 contains all **1,497 prior closed records exactly equal as parsed values**, plus one new closed record for that original position. That record matches its identity, symbol, short direction, entry price and paper mode, and records a completed simulated close. The follow-up logs contain the matching close and a later new short; final state holds that different paper position. The original position was accounted for, not left open indefinitely or silently removed. Halts remain unchanged and the retained session state remains active with new entries unfrozen.

The initial journal manifest contains 2,419 unique paths totaling 167,330,941 bytes. The after/observed collectors recorded all 2,419 original prefixes unchanged. The final collector instead records **2,414 unchanged, five changed existing JSON files, and none missing**. The supplied prefix manifest and collector results do not retain every before/after journal byte, so this review cannot independently reconstruct those five content changes or call them corruption. Complete journal byte preservation through the final boundary is explicitly not established. The complete prior closed-record preservation above is independently supported by the retained state snapshots.

**Custody hashes checked.** Both window manifests bind the exact private log files; all their recorded file lengths and SHA-256 values match. Representative source/state records and the reviewed receipts are pinned below. Raw logs, account data and state copies remain private.

| Artifact | SHA-256 |
| --- | --- |
| `delivery.json` | `a5202cc06f8b80fd959e727301af030d5e363e9a4cb252d7f0995529e9245035` |
| `activation-command.json` | `1105501bc994e29ae1c466a63694d41a1a6e1ff8a2cf270d8d1d4bcdba3e8480` |
| `before-boundary.json` | `5b70e7dccca8942c4a58c3047ad11953924c6459f909190d5ba17aaa83e93007` |
| `after-boundary.json` | `68a30ca994c5bf77341b51e3a2a4cec93215c2af6e6bb7468df7ea9bab0c9305` |
| `observed-boundary.json` | `90680cc0bed609712c052ff379bf2a98c43545c5cc1de16f834227c4111eb0f4` |
| `final-boundary.json` | `36e2f47ba381740fb773ca9e0059d17fe7940cae99c673963952748613797237` |
| `log-windows.json` | `5b85f1a1c0fc42e8554a7f560a2c9385361b67e4dea516bb56436fc6fce06b0c` |
| `followup-log-windows.json` | `f03f63fbf05a371bc8553d33b693f3e3661fc21ac5d4527c9b9513e070cd9a4b` |
| `runtime-verification.json` | `ff57df8e6d7d97574af73ec515dcdcb2bac05bd78cdffb7e6411c652fac6c7c2` |
| `preservation-verification.json` | `453348bee6e495f4e698aec294bb0dfb2093001cb6ad6f84862c3cfbc59d762a` |
| `extended-observation.json` | `ac588396e5a4348812420c3953bd65a0cc29279e86a16842d4b23301e645c2f4` |
| Private source manifests, all four | `61faa792d4c6e834ad0411f47719c2a3fe30fe7ad693e146fb02607beba90c7f` |
| `private/before-state.json` | `2800c565de359cc5eb4da78ede9dae15ef64077604873b013f2737fe1ecba955` |
| Private after/observed state snapshots | `14e27d638c485b2b6e4ed819c7b61d7e9b44113dd994b34fb359dbac09749af7` |
| `private/final-state.json` | `4c98cfc05943bec223f3131c07ec36fcf9ec227e1e8a89c03c2fec815f9ae5d1` |
| `private/before-journal.json` | `184511c742f11f7905d014160bd5bd069316bdc8e934ae5665a5dc396d279ae6` |
| `private/matched-autopsy-rows.jsonl` | `ccf22c86765f5844a3d5f0692324fd79920a927b877817b86d1a7a92c3ddcab8` |
| `fixtures/capture-boundary.py` | `c1570d46615777369236e32dbbbc4ff24bd844388d4987c86cdb904f9926421b` |
| `fixtures/capture-log-windows.py` | `a2b9979c0a9f4145ac67632604b5f8f288ced59bd0f363f9f6782a2e8434eda9` |
| `fixtures/verify-activation.py` | `8a0d32f564d22f70cec2152181e316883f7f89741bb8ffa6706f06213d9ff8c9` |

The collector/verification scripts were read to qualify what the retained receipts establish; this reviewer did not execute them. The only publication file produced by this review is `activation/REVIEW.md`.
