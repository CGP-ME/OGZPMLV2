# Independent observation-only Live Report review — December 24, 2026

**Verdict: no actionable defect found in the pinned candidate.** The actual producer-created observation frame reproduces the baseline's misleading unmapped/action-required display. The candidate recognizes the event and explains its configured meaning. Fourteen independent isolated cases pass. This concludes the source/executable review; actual public-browser acceptance remains separate.

**Question:** How can Live Report's treatment of a configured observation-only candle mislead the customer in production?

**Source:** Base `20e5db9ac4c4ba301bf39dd381fb7f3bd74529c1`; candidate tree `fbec8e6c6bae279a0b30eab4d801b7698771c412`. The sole source delta adds four lines to `public/js/panels/live-report.js`, SHA256 `3bdf456a7ed33c8a9dd60feea40f5d9c2e3fe94226e4de43a20af10ca3b08293`. [Source identity](source-identity.json) records all nine production/helper hashes, line counts and candidate-tree matches. The final isolated result records those same hashes.

The parent accepted the [alignment refresh](alignment-refresh.json) against the earlier full [inventory](../header-disconnect-review/alignment-inventory.json). Required prior documents had exposed the unmapped label; perfect blinding is not claimed. The author observation-repair fixture, results and repair writeup were not read before this verdict. No provider was called under Trey's independent-Astra exception.

The runner separately reads observation and entry timeframe settings (`run-empire-v2.js:680–681`), checks their membership (`:926–928`), processes observation input (`:988–1023`) and emits this event/reason only for a non-entry timeframe (`:1034–1041`). Entry-eligible completed/forming bars take separate paths (`:1024–1033,1050–1057`). The sentence concerns entry triggering for the event's timeframe; it does not say that observation data is ignored, cannot inform other decisions, or suspends all trading.

Actual TraceSpine serializes and publishes the frame (`core/TraceSpine.js:222–244,332–392`), the relay preserves it (`ogzprime-ssl-server.js:2186–2220`), and Socket parses/dispatches it (`public/js/websocket.js:402–445`). The candidate binds/rendered trace path is `public/js/panels/live-report.js:1212,1030–1047,791–800`. Its new sentence requires the exact current reason (`:1081–1084`); existing trace metadata retains symbol, timeframe, broker, account, mode and trace ID (`:1134–1140`).

The same producer-created frame renders as follows:

- **Baseline:** `UNMAPPED_TRACE_EVENT | event CANDLE_OBSERVATION_ONLY | action required add trace vocabulary | reason configured_for_observation_not_entry`.
- **Candidate:** `CANDLE_OBSERVATION_ONLY | Candle received for observation; this timeframe does not trigger entries | reason configured_for_observation_not_entry`.

[Complete final results](results-run2.json) retain all fourteen cases and their actual frames, sink calls and rendered text. The causal contrasts establish:

- Ordinary `1h` observation processing emits the event and calls neither entry sink. Configured completed `15m` entry and forming entry inputs use their proper sinks without that event. Adding the same `1h` timeframe to the entry set changes branch selection; its meaning is not hardcoded to `1h`.
- Baseline and candidate consume the same frame through the exact relay branch, complete Socket and mounted Live Report. Event metadata stays `1h` with a `15m` chart selection; a separate AAPL daily frame retains AAPL/`1d`/Alpaca.
- Unconfigured, missing-timeframe and future-price-time inputs do not acquire the explanation. Unconfigured input retains its existing unmapped alarm; invalid price time reaches the quarantine sink. This does not establish the sink's real financial effects.
- Observation does not overwrite prior bot reasoning or invent account/trade evidence. Missing/different reasons gain no invented explanation. Unknown/missing event names retain vocabulary/schema alarms, and explicit failed persistence/reconciliation flags remain visible.
- An old event arriving now retains stale trace age separately from live transport freshness. A subsequent supported trace replaces the observation: this is a latest-event display, not retained history.

The [fixture](fixtures/review-observation.cjs) extracts exact source segments with Acorn and records their ranges/hashes. It executes the complete native OHLC callback, normalization helpers, real scope method, OHLC and closed-boundary modules, TraceSpine, exact relay fanout branch, and complete Socket/Live Report scripts. It observes production rendering, not a reimplementation of the new sentence.

**Declared seams:** Synthetic account/configuration and broker context; context maps; mark/history/capture/journal, native-entry/trading-cycle/quarantine sinks; synchronous operation tracking; a preauthenticated relay client; in-memory WebSocket transport; minimal DOM, local storage and timers. Full runner construction, broker adapters and relay authentication/lifecycle are not executed. The mark sink returns true even in the invalid-time contrast, so that case establishes routing only. No private state, credentials, learned banks, journals or host services enter the fixture.

The initial [fixture](fixtures/review-observation-run1.cjs)/[result](results-run1.json) also passed all fourteen cases. Its synthetic bar intervals were then aligned to each named timeframe instead of sharing a one-hour interval, source/helper hash capture was completed, and one case label clarified. The same fourteen cases passed again; no production source or case scope changed. Final result SHA256: `71f5cf38daee7b2d8737db024cdf863ee21231fe70e2605d8fa3a5505590236a`; final fixture SHA256: `3188452c2738f1965ed023e66f6456b06ddbb7440983c4292638148def942be1`. Both stderr files contain only the isolation banner.

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/observation-trace-review/fixtures/review-observation.cjs --fixture ogz-meta/inbox/codex/2026-12-24/observation-trace-review/fixtures/baseline-live-report.js -- node ogz-meta/inbox/codex/2026-12-24/observation-trace-review/fixtures/review-observation.cjs
```

**Limits:** Actual public delivery, browser layout/readability, natural ordering/dwell time, network loss/backpressure, reconnection and running-process identity are not established here. The parent owns actual-browser proof. A received trace does not prove strategy evaluation, an order fill, valid complete history, or every no-signal reason. Later traces replace this one; absent/different reasons do not gain a new schema alarm. Other event vocabulary and panels are not certified.

**Disposition:** Baseline defect reproduced; candidate contract verified; no source revision requested. PASS means the bounded case expectation was met. I wrote only this review packet and made no production/config/runtime/provider/Git mutation or delegation. The parent retains atomic delivery, customer proof and custody of the original eight requirements; Stop 3 is not declared complete.
