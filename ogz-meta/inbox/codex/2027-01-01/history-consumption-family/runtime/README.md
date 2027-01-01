# Native-history consumption: delivered and observed

**January 1, 2027: all eight source repairs are pushed and loaded in the paper bot. The actual public dashboard observes TPO ready to evaluate 45.018 seconds after startup, with its unchanged 30-bar requirement.** It reports `No valid TPO crossover on this candle`, replacing the prior `1/30` false warmup. Forty-five seconds cannot supply thirty new one-minute candles; the available history is being consumed.

This completes the authorized history-consumption repair chunk. It does not close all of Stop 3 or claim that each strategy naturally traded during the observation. The [original eight-item handoff](STOP3-HANDOFF.md) retains the existing requirements, delivered credit and limits.

## Source and independent review

| Existing owner | Separate pushed source commit |
| --- | --- |
| OGZTPO | `6d18300475676e24437895f27a91eb1d916ea5b4` |
| LiquiditySweep | `07d81643365b0c8f5455ea78dd129228e504eea1` |
| OpeningRangeBreakout | `cb2ecffe1091479c5150a609bec41c9939731785` |
| NoWickImbalance | `4fa0aa0505b14c8f0599e63cdcdca9cef581c9d4` |
| SmartMoneySweep | `367d73f98cafaf6123247d0dd8923de34d7bdcb8` |
| BreakRetest | `39057a7edba42268e2805df5bba646cf5b9be4ab` |
| MADynamicSR | `711485c0d02f3c543c90c9e2bbb6e3f17b83f454` |
| EMASMACrossover | `90daf69df6ae4c11d653bb771ebbba7820df34fb` |

Each owner has an independent executable Astra review under Trey's Mercury exception. Several initial candidates failed those reviews; the original failures and corrected reruns remain in the [family packet](../README.md). No paid Mercury run or fresh RAG context is claimed. [Combined final-source evidence](../integrated/SUMMARY.json) checks current outputs against chronological observation with the delivered files together; its precise limits remain in the [independent evidence review](../integrated/REVIEW.md).

The activation source is `8a043e72d8e089e8d5be70b8e0d6288d33c0ddae`, which adds the combined evidence and reviewed observation helpers to the eight delivered changes. [Changed-source manifest](../SOURCE.json) and [679-file runtime manifest](source-manifest.json) agree. No production source changed during activation or browser verification.

## Actual running result

- Only `ogz-prime-v2` restarted, once, through the canonical ecosystem with `--update-env`. PID `3794034` became `3864365`; restart count 14 became 15. The websocket, supervisor and stripe process identities remained unchanged. [Activation](activation.json), [before](runtime-before.json), [after](runtime-after.json), [observed](runtime-observed.json).
- `config/settings.json`, `config/internals.json` and the credential file remained byte-identical. Actual process environments matched the configured launch keys and contained none of the named alternate override keys. This is not a census of every possible environment variable.
- The saved BTC-USD paper long retained sixteen entry/owner/instruction/exit fields, its sizing record and quantity `0.002259052519986047`. All 2,492 prior completed records retained their hashes. No position was flattened or fabricated by verification. The bot had no pause reason or symbol halt and the crypto session stayed `TARGET_ACTIVATED` with entries unfrozen.
- Startup observed seven native REST hydration results: 721 1m, 721 5m, 576 15m, 288 30m and 250 each of 1h/4h/1d. [Exact bounded startup observations](startup-observation.json). Those counts describe supplied history, including any forming native bar; current admission and strategy consumption are separate checks.
- The actual authenticated `https://ogzprime.com/unified-dashboard-v2.html` returned HTTP 200 with `no-store`, served the expected heatbar source hash and produced no page errors. No settings Save, local source override or synthetic WebSocket frame was used.
- At `14:09:01.042 UTC`, the received BTC-USD/1m paper decision supplied TPO's post-calculation reason, **45.018 seconds after the new process started**. The paired canonical/masked payloads contain 26 no-candidate rows; all 26 agree with the rendered DOM tooltips and none lack reasons. These are two presentations of the observed decision, not 26 independent strategies or trades. [Browser receipt](browser-after.json), [computed reconciliation](runtime-verification.json), [screenshot](heatbar.png).
- Existing read-only settings replies and fresh state messages identify one observed paper owner. Its configuration and broker/account/asset/mode match the saved runtime scope. The captured OS PID/start identities and unique reverse bot/relay TCP tuple bracket the browser window. Decision frames carry no PID or relay owner ID; this is explicit correlation across those surfaces, not per-frame PID proof. The natural 1m decision and router's 15m base scope legitimately differ in timeframe.

## Retained limits and separate problem

The [14:13 UTC continuity capture](final-continuity.json) still shows the same four process identities, source/configuration hashes, paper position quantity and completed-record count.

The actual browser observation proves the named TPO condition after restart, not literally the first decision or a natural fill by every repaired owner. Cold/restored history, current/repeated/revised bars, consumed setups, expiry and rearm for the other owners are covered by their retained isolated production-owner comparisons. No live data fault was injected. Missing broker history remains unavailable; nothing is aggregated or invented to fill it. All strategy controls and calibration values are unchanged.

TRAI/Inception still reports HTTP 401 `invalid_api_key` at initialization and relay source refresh. This pre-existing authentication problem remains open and outside this repair. The captured window contains no uncaught-exception, unhandled-rejection or fatal markers; that is not a claim that the whole bot has no errors. The StateManager websocket-close line is consistent with the authorized restart, but the untimestamped log cannot directly attribute that line to the old PID. The replacement owner supplies fresh state and decisions. The earlier [December 29 receipt](../../../2026-12-29/volume-intake-repair/runtime/README.md) already records the TRAI authentication failure; the current window proves it persists. [Bounded log metadata](log-window.json).

The initial browser launch needed the existing extracted Chromium library path; [setup failure and correction](browser-setup-attempts.json) are retained. The coordinator viewed the actual screenshot and checked the DOM/title joins. [Exact commands](COMMANDS.md), [helper review](../HELPERS-REVIEW.md) and [independent captured-receipt check](INDEPENDENT-CHECK.md) preserve what was and was not executed.
