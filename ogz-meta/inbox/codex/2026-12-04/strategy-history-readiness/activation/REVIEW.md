Independent Astra/max runtime review, 2026-12-04. **Native history delivery and saved-state preservation are supported; acceptance of this activation is blocked by observed timeouts.** The repaired request reached the running paper process, but publishing the larger history occupied the bot's synchronous execution path for about 119 seconds. Kraken and dashboard watchdogs then forced reconnects. This supersedes any interpretation of the earlier bounded source review as proof of a clean runtime activation.

The reviewed source repair is commit `a8eae4de2638a53ea82cd74c03fd3ad474ef7bf8`, whose two production blobs exactly match reviewed tree `cb9c984ae5bf32c7c37f4839ed246625ed56eddb`. Local HEAD and its tracking ref match; `delivery.json` separately records the confirmed remote. The runner SHA-256 is `6ecfb5ebee85c44c16e20252c04572ebcc57435a37cb8a93d51e9977a9fbbe8b`. Runtime loaded the shared working checkout: its internals hash is `c2ed827a1b4614d134c55699b2c0ff03298bd65f967823b5c5494f09acdb8bad`, versus committed `f29bf863fb12eb190e8749daa0655ea94a571d3448fa85e1cd59ffbb7ba301be`. Inherited settings, TradingLoop, StrategyOrchestrator and ConfigLoader differences remain qualified. All **854 captured working-source identities are identical before, immediately after, and at the observed boundary**; this was not a pristine-commit runtime.

The fixed command receipt records the authorized four-service restart through `ecosystem.config.js --update-env` at 06:35:56.995–06:35:58.320 UTC. The new PIDs, canonical paths/environment and incremented restart counters are captured for all four services. The bot's runtime configuration proof independently reports paper execution, live trading false and backtest false. The final observed boundary is **06:38:46.866 UTC**; the log window ends at **06:38:51.919 UTC**. No process restarted again between the after and observed boundaries. These process facts alone are not the runtime verdict.

**Reached failure and consequence.** I derived the following times independently from the fixed stdout event trace IDs, whose timestamps come from `Date.now()` in [TraceSpine.js:10](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:10):

| Fixed evidence | UTC time / observation |
| --- | --- |
| Last native ingress before history publication | 06:36:08.829 |
| First hydration candle | 06:36:09.639 |
| Last of 1,750 hydration candles | 06:38:08.239 |
| Hydration completion | 06:38:08.247 |
| First subsequent native ingress | 06:38:15.577 |
| Native callbacks during the 118,600 ms hydration span | 0 |
| Gap between those native ingress observations | 126,748 ms |

All seven REST responses appear before that long publish block. [run-empire-v2.js:1900](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1900) synchronously iterates the seven histories, calls CandleProcessor and emits each trace without an asynchronous yield. The fixed stderr records Kraken's 121-second no-data watchdog, a 120,000 ms one-candle gap and two dashboard trace-buffer skips at 1,347,430 and 12,066,379 buffered bytes against a 1,048,576-byte threshold. Stdout records a dashboard heartbeat timeout after 130 seconds without a pong, Kraken reconnect, and completion of the one-candle backfill. Separate stdout/stderr do not provide a precise combined ordering for every warning.

The unchanged, captured Kraken implementation terminates the socket when its data timer expires ([kraken_adapter_simple.js:1173](/opt/ogzprime/OGZPMLV2/kraken_adapter_simple.js:1173)); its configured data timeout is 60 seconds. The dashboard uses a 30-second pong timeout ([WebSocketManager.js:398](/opt/ogzprime/OGZPMLV2/core/WebSocketManager.js:398)). Both exceedances are consistent with callbacks unable to run during the observed synchronous block. This is direct evidence of a scheduling/liveness problem, not merely a slow broker response: the responses had already arrived. The exact share of CPU time spent in each indicator or trace operation was not profiled, and this window does not quantify the old 60-bar runtime against the new 250-bar runtime. The increase exposes/amplifies the inherited synchronous publication owner.

There was a saved open paper position. Startup creates the interval exit monitor only after hydration ([run-empire-v2.js:2117](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:2117), line 2147; interval creation at line 2586). The fixed stdout starts that 15-second monitor after hydration, at line 7549. Thus this block delays interval exit management as well as native callback processing; in trading, delayed exit evaluation or stale prices can cost money. The fixed evidence does **not** prove that an exit threshold was crossed, that an exit was missed, or that this activation caused a realized loss. Dashboard trace skips are established visibility loss; [TraceSpine.js:297](/opt/ogzprime/OGZPMLV2/core/TraceSpine.js:297) skips that dashboard send while console trace emission remains, so they are not proof of missing saved ledger rows.

**What succeeded.** The raw fixed traces independently match the sanitized receipt: all seven BTC-USD native frames report 250 requested and delivered rows; 1,750 hydration candle events are present; 707 native ingress events in the post-restart window cover seven frames; and one natural BTC-USD 1m analysis captures `priceHistory=250`, proceeds through strategy selection, and persists a HOLD autopsy. The saved raw 1m autopsy row matches its recorded line hash `fe46838747553f080dc6a93f14b4738088efb61239293bd6f99f0aeedff5fff1`, symbol/frame/mode and configuration identity. I also matched the runtime and relay configuration fingerprints and independently reproduced both canonical JSON configuration hashes. This proves observed delivery into a real strategy analysis; it does not prove live SMA200 values, every strategy's readiness, unique contiguous closed history, entry evaluation on every frame, fills or profitability.

**Preservation.** I compared the retained before/after/observed state files directly. The same single BTC-USD paper position remains, including its entry fields, quantity and frozen exit policy. All **1,495 complete prior closed rows** are identical. Accounting, order/quarantine collections, halt state and pause state are unchanged. Only the position's excursion/high-water fields and last-price maps changed. The saved transition retains the same runtime account scope, active crypto session and unblocked target state; restart bookkeeping advances. Raw configuration hashes and dotenv identity remain unchanged across the captured boundaries.

The collector reports all **2,415 pre-existing journal prefixes, totaling 167,053,749 bytes**, preserved with no missing or changed prefixes at both later boundaries. I verified the retained before-prefix manifest's count/size and the collector's comparison implementation. The packet does not retain every post-state journal byte, so this is the collector's recorded comparison, not a second independent rehash of a fixed complete post-journal archive. No current journal walk or new runtime observation was made by this reviewer.

I verified all eight fixed log files against their recorded byte ranges and SHA-256 hashes; every range matched and no incomplete suffix was discarded. The public runtime receipt now preserves the observed faults and excludes raw account identifiers. The evidence examined is identified below; private contents remain private.

| Artifact | SHA-256 |
| --- | --- |
| `activation-command.json` | `0fd76dd555ae4b1f77771f3e83960e910b75d8f81d718d20746275164a18a9c3` |
| `delivery.json` | `db2edcc14c91e6b06c1a4b547fcfd392bb27ad2e57603331f582d7a0560b6bb1` |
| `before-boundary.json` | `258c10a24eafa5738a776b33732d004466d7833fac0d6182926f8d24292175db` |
| `after-boundary.json` | `63add36aa58b453ce56f3a253480bc143ff7fe58c7da8d110b8fe3e9d731d812` |
| `observed-boundary.json` | `3e4b6e855da83e5cafde413f3bb50a14891044c50ba830376f270cf6aebb83ce` |
| `log-windows.json` | `c8535f5aed08cd2e311b4f2b4e4ba354052055ed07b5bf7914b15dffc32cbe7a` |
| Sanitized `runtime-verification.json` | `7c7c5e529c2341d4d2fe5c241c7e3aea212eb2e21c5612bcb4477c60733d1b5d` |
| Three identical private source manifests | `6d729efb1ac4bc13cfe93cfea9a6f9c4d0615f860990ca7e53dc85b914fe085b` |
| `private/before-state.json` | `a469921180abc29497a54684eab0e44a392d2db6206ecb78c9c0ce3ef8fb5cf6` |
| Identical private after/observed state | `33280cdc7b582a3d077a2f47186016199ab17b220f4c88e7643b75494c68b21d` |
| `private/before-transition.json` | `5584ca6934839e692e6c2ba3b87317911f09fc9b3d8c60a960cb3553d4009746` |
| Identical private after/observed transition | `55a3b6f1b6212e77974cd49d778b084a3e490ac26bccef2390cf253fca9b1190` |
| `private/before-journal.json` | `1479df390e7cdbf3cea79c21e17c3cf1c4bbd6ffdf02e42b046bcbb25449aed6` |
| Fixed bot stdout | `039d1de4d34b8c9a0eddbf8d323d75460700868f05ec1bf05324c51fd239526c` |
| Fixed bot stderr | `f87f1af77cd5f324b7c76bfd4bed3adb5b3fac397cba24cbbc965bc3262704a9` |
| Three retained raw autopsy rows | `a099b5aba3025e02977087c6b83380852e4cbccf1b40fbdeb3c0a3d6a61a1d45` |
| Boundary collector | `fb2d10b414fef203fe3ae46618d20c1c4b3f3c0fda93cf03731e2a4cadd40f57` |
| Log-window collector | `a2b9979c0a9f4145ac67632604b5f8f288ced59bd0f363f9f6782a2e8434eda9` |
| Updated verification collector | `8a0d32f564d22f70cec2152181e316883f7f89741bb8ffa6706f06213d9ff8c9` |

Only this review file was written. No trading imports, tests/replays, paid calls, runtime requests, restart, production/config/state/index change or delegation was performed. This finite review ends with the reached blocking runtime finding; it does not extend into ntfy or other strategy policy.
