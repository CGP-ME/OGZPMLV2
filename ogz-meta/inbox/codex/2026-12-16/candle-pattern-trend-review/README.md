# Independent candle-pattern trend review

Date: 2026-12-16. Reviewer: `strategy_chronology_repair`, independently assigned by the parent after completing a separate BreakAndRetest author task. No detector-author reports, fixtures or logs were used to reach this review result. The human-authorized independent Astra exception applies while Mercury is unpaid; no provider was dispatched.

Question: **How can the trend-dependent candle-pattern confidence used by TradingLoop fail or cost money in production in this source version?**

Base: `b059a78d04b8181803bc3eae70321157ba934d4b`. Candidate tree: `a0a37a3564477d888171b3258613034eba22541a`. Only `core/CandlePatternDetector.js` differs: five insertions and five deletions, including its input comment. Candidate detector SHA256: `583bb1f46049967b475d211ee873b7395091b89e7b2e894aa7eb3f798c8d9114`. [Source identities](source-identity.json) record the candidate, base and working files separately.

## Candidate outcome

**No defect found in the four-label correction.** The change correctly connects the detector's trend bonus to its actual production producer. This is a bounded source-review outcome, not approval of all indicator calculations, strategy profitability, the whole bot or runtime activation. A separate inherited producer defect is confirmed below.

The evidence path was read from the pinned tree with `git show` and `git grep`:

- `core/CandleProcessor.js:479-483,589-602,670-673` feeds each symbol/frame's engine with its actual OHLCV candles. `core/SymbolTradingContext.js:71-83` gives each symbol its own engine.
- `core/indicators/IndicatorEngine.js:869-906` produces only `up` or `down` after its warmup checks; its blank state at line 165 is unavailable. `getSnapshot` exports `superTrendDirection` at line 457. The DTO permits a nullable/optional string at `core/dto/IndicatorSnapshotDTO.js:47-49`.
- `core/TradingLoop.js:1030-1057` captures the selected frame's history and indicator snapshot before queued analysis. Lines 1340-1377 apply the configured warmup and gather that captured input. Lines 1994-2020 assign `indicators.trend = indicators.superTrendDirection ?? null` and pass that exact value to `detect`.
- `core/CandlePatternDetector.js:148,170,209,230` now gives the existing bonus to hammer/bullish-engulfing on `down` and shooting-star/bearish-engulfing on `up`. Unavailable or other strings do not receive that bonus. The four comparisons do not alter candle geometry, entry direction, RSI handling, configured bonus values or caps. The full detector, lines 1-599, was read; the production caller search found the TradingLoop call. The detector's stored last-detection metadata does not feed the confidence calculations.
- `config/internals.json:2766,2778` supplies a 0.15 bonus. Single-candle and engulfing caps remain 0.95 and 0.92 at lines 2772 and 2782. This review verifies the mechanism, not calibration of those values.
- `core/TradingLoop.js:2021-2029` filters detections at the configured floor, which is 0.70 in candidate `config/settings.json:14`. `core/StrategyOrchestrator.js:1705-1725` selects the highest-confidence actionable candle pattern. Lines 2222-2264 produce its strategy candidate; lines 2675-2678 rank qualified candidates and select the winner. Other risk, direction, confirmation and execution gates remain downstream, so pattern admission is not proof of an order.

Both old labels in each changed comparison were unreachable through this canonical producer/caller path. The candidate repairs that wiring. No new fallback, throw, persistence, source normalization or configuration change was introduced by the candidate.

## Separate inherited producer finding

**P2 — SuperTrend retains crossing bands and can alternate its direction on steady valid bars.**

This is in `core/indicators/IndicatorEngine.js:889-890`, unchanged between the review base and candidate. The upper band can only decrease and the lower band can only increase. An ordinary advance can therefore leave the historical upper below the retained lower. When later closes lie between them, lines 896-897 switch an `up` state to `down` on one bar and switch that `down` state back to `up` on the next even though the closes have not changed. Lines 899-906 then publish those alternating values as the current trend. The defect was not introduced by the detector's comparison changes.

The independent [fixture](fixtures/producer.cjs) constructs the real IndicatorEngine with the current unchanged indicator values, feeds all candles through `updateCandle`, reads its validated snapshot, and sends the same history plus the produced trend into the real detector's `detect`. It replaces no engine/detector method and injects no accumulator state. The synthetic 15-minute candles have finite positive prices, valid OHLC geometry and strictly increasing distinct timestamps. The sequence is 30 steady bars at 100, 30 increments of 0.2 to 106, 30 steady bars at 106, then a retracement and steady bars at 103. This is above the configured 15-candle analysis warmup.

Observed results in [producer-summary.json](producer-summary.json), backed by the complete [producer.log](producer.log):

- On each of the final eight steady bars, upper was `100.59999999999997`, lower was `105.34207713540478`, and close was 103. The published directions were `down, up, down, up, down, up, down, up`.
- With no extra steady bar before a final bearish-engulfing pair, the final producer trend was `up` and the detector returned confidence `0.8000000000000143`.
- With one extra otherwise identical steady bar before the same final pair, the final producer trend was `down` and confidence became `0.6500000000000142`.
- The final two pattern candles have the same OHLC in both cases. The 0.15 difference is the configured trend bonus. The first confidence passes TradingLoop's 0.70 pattern floor; the second does not.
- All eight diagnostic checks passed. Here that means **the inherited defect was reproduced**, not that the producer is correct.

The reachable consequence is inconsistent pattern admission and strategy competition driven by the parity of steady bars after the bands cross. If downstream entry gates permit a trade, this can select a trade or miss one for reasons unrelated to a new market reversal. The fixture proves the incorrect trend and the changed admission input; it does not demonstrate a broker order, realized loss, historical incident frequency or profitability impact. Correcting the producer's band state requires a separate bounded change and review; no producer source was changed in this review.

## Execution identity and limitations

The helper used the mandatory isolation launcher and a parent-granted serial slot:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/candle-pattern-trend-review/fixtures/producer.cjs -- node ogz-meta/inbox/codex/2026-12-16/candle-pattern-trend-review/fixtures/producer.cjs
```

The first attempt ended at `2026-12-16T09:43:27.949342Z`, exit 1, before engine execution because the synthetic dotenv fixture omitted the required dashboard token. That complete attempt is preserved in [producer-bootstrap-failure.log](producer-bootstrap-failure.log) and [its receipt](producer-bootstrap-failure-run.json). The fixture was corrected by adding a synthetic token only inside its disposable sandbox dotenv file. No real token was read or copied.

The parent-authorized rerun ended at `2026-12-16T09:44:01.376008Z`, exit 0. [producer-run.json](producer-run.json) records the exact command, timestamps, return code and complete output hash. No timeout or output cutoff was used. The 72,020-byte successful log SHA256 is `b04d2b530d55fc9178f589ce6c3cf4b21441237e6ae10e2d9989b46359275069`. Executed fixture SHA256 is `95ac7617a2c8848f40e87874e3927bd3d08102cf335658bc3ffbcf08ab2dd876`.

Before imports, the fixture verifies exact candidate hashes for IndicatorEngine, CandlePatternDetector, IndicatorSnapshotDTO, CandleHelper, the TPO dependency and internals. Engine SHA256 is `6888556b86b41ccc08ce4cbdf5d8aa38ec455b34d4450925438a787d756532a9`; it is identical at base, candidate and helper load. The successful output lists all loaded local modules and hashes.

The mandatory launcher snapshots the working files, so the execution's ConfigLoader and full settings file include inherited unrelated dirty changes. This is explicitly **not** a full candidate-tree integration run. The candidate's `indicators` and `confidence` sections equal the working sections; the fixture additionally checks the relevant resolved engine settings, ATR period 14, SuperTrend period 10, multiplier 3, pattern floor 0.70 and bonus 0.15. Loaded ConfigLoader SHA256 is `c8343747b7f253bcc9ec051ed9265b0db850070ecb6372862aaacba104b0c52c`; full settings SHA256 is `ab36130be536543100fd4cdf1fe65ac73d36f543d900c142cd805323046137f5`. Their base/candidate identities remain separate in the manifest. No unrelated working lane was used as candidate source evidence.

No TradingLoop/orchestrator integration, broker, provider, PM2 process or real account/state was executed. No production code, settings, shared documentation, staging or commit was changed by this review. Both attempts' runtime environments and launcher snapshots were disposable; no source snapshot was retained. The review does not authorize activation or establish that an existing process loaded these source bytes. Calibration and natural-runtime frequency remain unverified.
