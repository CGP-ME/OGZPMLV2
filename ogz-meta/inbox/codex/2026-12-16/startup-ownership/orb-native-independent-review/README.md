# Independent ORB native opening-window review — completed 2026-12-16

**Conclusion: no new actionable defect established in the scoped ORB opening-window change.** The isolated independent probe completed all 11 cases, exit 0. This is a qualified source/isolated result, not approval of the whole trading path or runtime activation. The pinned ORB-only tree retains a previously existing downstream entry-intent omission, described below; the separate entry repair is excluded from this candidate.

Question: “How can the current ORB opening-window input path fail or cost money in production?” The reviewer inspected the exact candidate, its native producers, captured-input owner, actual callback, module and signal consumer before any author fixtures, results or verdict. No author proof or verdict was used in this investigation. No defect was required by the question.

Source is tree `5de93ff14bd66cbda1e3f7f7dd1e47623d12c685` against base `0ecb0459b3522d1e2a6bc832bc014eb2969047f2`. The source delta is two paths: `core/StrategyOrchestrator.js` (both observe/update calls receive captured native input) and `modules/OpeningRangeBreakout.js` (native interval range production); 72 insertions, 58 deletions. ORB SHA256 is `fbff92c799bd42691b817c0517a7b37c33da02df1797bcfde3cc434caee99e85`. SO SHA256 is `f2665f587ffa61dfdfb1859b6e2d12242e98155aac9540944f77290e10ffab61`. The [source manifest](source-manifest.json) records all 22 pinned paths and fixture/log hashes. The fixture overlays those exact candidate bytes only inside the disposable isolated source snapshot before importing trading code; it does not modify host source.

## Evidence path and alternatives examined

All line references here refer to the pinned tree, not a later shared working file.

- Native timestamp ownership: Alpaca REST `brokers/AlpacaAdapter.js:703–756`, closed minute stream `1232–1259`, and native higher-frame refresh `1286–1313` provide explicit native interval start/end. `core/CandleProcessor.js:1121–1140` stamps normalized values and execution scope, and `540` feeds the orchestrator's native history owner. Kraken prior forming-bar closure is handled at `1149–1154`; runner `977–999` distinguishes that boundary from Alpaca closed-bar arrival. Broker transport was inspected, not contacted by the probe.
- Snapshot ownership: `modules/MultiTimeframeAdapter.js:183–201` retains sorted native bars and replaces matching intervals. `270–289` captures only complete bars at or before the decision cutoff and with the same broker, account, identity source, asset class and execution mode. The adapter is already isolated per symbol by `core/StrategyOrchestrator.js:886–904`. `core/TradingLoop.js:1030–1057` captures entry history and native input together and `1391` supplies it to evaluation. A previously captured snapshot remains detached from later bar insertion.
- Both registered ORB paths receive that snapshot: `core/StrategyOrchestrator.js:1839–1883`, specifically disabled observation at `1859` and enabled update at `1862`. The module stays scoped by symbol and entry timeframe. Signal production remains driven by the entry candle sequence after the native range is available.
- `modules/OpeningRangeBreakout.js:279–347` computes the configured local opening interval, considers each captured native frame independently, rejects incomplete/overlapping/gapped coverage, and derives high/low only from one complete interval. It does not combine mismatched partial frames or use the broader entry candle's extremes. Missing coverage remains explicit through `openingRangeCoverage`; the exact closing candle stays in collection and cannot also trigger a breakout/FVG.
- Existing strategy ownership remains: local session reset `198–202`, live strategy policy `259–271`, breakout directions `402–413`, entry-frame FVG scan `429–462`, and signal/exit geometry `469–520`. The native change does not replace the FVG candle sequence, width policy, risk/reward or session settings.
- Actual signal consumer: ORB callback `1874–1883` carries the LIMIT instruction and range-based signal; selected exit geometry is consumed at `2787–2793` and `2842–2846`. The final decision DTO at `2866–2913` is a separate, inherited boundary described below.

The full ORB module (1–595), complete changed source diff, MTF native storage/capture (72–325), the relevant runner/loop/candle producer/callback consumers, native transport slices, normalizer (1–112), configuration identity and relevant FVG production (1–215) were read. This was a bounded ownership review, not a whole-repository audit.

## Actual isolated verification

[Fixture](fixtures/orb-native-independent.cjs), [complete log](probe.log.gz), and [structured result](result.json.gz). The exact command is in the manifest. Both executions used the mandatory isolation launcher and a parent-granted serial helper slot. All candles, scope identifiers and indicator inputs were synthetic. The actual SO, MTF adapter, ORB callback/module, selector and exit-contract builder ran; provider network and order execution did not.

| Case | Observed result |
| --- | --- |
| 1h entry candle extends beyond opening interval | Extreme entry OHLC 900/10 does not change native opening high/low 105/95. |
| Missing native minute then late delivery | 14/15 minute coverage remains unavailable with the exact gap; adding the real missing fixture row permits collection at the next entry evaluation. The old captured snapshot still has 14 rows. |
| Decision cutoff and exact closing candle | An earlier cutoff captures only 10 native minutes; exact opening-window close has ready coverage but remains `COLLECTING_OR`, with no FVG or pending signal. |
| Complete alternate native frame | Incomplete 1m history plus three complete 5m intervals uses the 5m range, retaining 105/95. |
| Wrong scope and forming data | Wrong-account minute bars and incomplete five-minute bars are excluded; range remains unavailable. |
| Summer DST | 09:30 New York maps to 13:30 UTC and covers exactly the native opening interval. |
| Winter clock | 09:30 New York maps to 14:30 UTC and covers exactly the native opening interval. |
| Configured 20-minute opening window | Exactly 20 native minute intervals form the range. This is fixture-only configuration. |
| Configured 17-minute opening window | Exactly 17 native minute intervals form the range. No hardwired 15-minute override is used. |
| Actual disabled observation callback | Native range is collected without an entry signal. |
| Actual enabled callback and strategy selection | Native range 105/95 leads through bullish breakout and 106–107 FVG to selected ORB BUY at 65%; callback carries LIMIT107 and selected exit contract retains the strategy's stop/target percentages. The final DTO's inherited omitted LIMIT fields are explicitly recorded. |

## First failure and inherited entry boundary

The first run exited 1 after ten completed opening-window cases. The final case reached real SO selection, but the fixture expected `output.orderTypeHint === 'LIMIT'`. In this ORB-only tree that top-level field is absent. Direct inspection confirmed the output object is identical in base and candidate at SO `2866–2913`; callback `1874–1883` retains `orderTypeHint` and `limitPrice`, while the final DTO omits them. Thus a selected callback instruction can be lost downstream in this pinned source. The separate entry-intent repair is intentionally excluded from this review tree; this receipt does not claim it is fixed here or verify its later implementation.

The first [fixture](fixtures/first-probe-fixture.cjs), [log](first-probe.log.gz) and [partial result](first-probe-partial.json.gz) are preserved. Only the review fixture changed: it now asserts the actual callback LIMIT107 and explicitly asserts/records the absent final DTO fields. Production code did not change. The corrected run exited 0 with all 11 cases. The first ten structured receipts are byte-equivalent as parsed JSON across both runs. All runtime log lines and structured outputs were read; initially clipped output was recovered in separate reads.

## Remaining limits

- Complete native coverage is required. A feed gap, startup history missing the opening interval, retention loss, or an observation-frame configuration unable to tile the configured interval prevents an ORB entry. No synthetic range or guessed candle is substituted. This review establishes explicit source state, not that the dashboard exposes every coverage detail.
- Late native data can make a later entry evaluation ready. The probe does not promise retrospective replay of already missed entry/FVG opportunities, nor correction of a range after its existing finalization point.
- The successful signal case uses synthetic RSI/ATR values and the existing configured higher-frame confirmation requirement of zero; it validates the ORB owner chain, not predictive quality or calibration of those values.
- No broker-arrival timing certification, full live event-loop replay, actual order/position lifecycle, paper runtime, dashboard/customer-visible proof, profitability or runtime activation was performed. LIMIT price/lifetime/submission semantics and other strategy exit-input ownership remain separate scopes.
- The exact candidate excludes pending entry/EMA/shared working changes. A clean result for this two-file opening-window delta cannot certify the full current dirty checkout.

No actionable inline comment is emitted against the scoped ORB delta. No production source, operator state, configuration, PM2, shared docs/index, git index, commit, branch or paid reviewer was changed by this review. Parent owns integration and delivery.

## Delivery packaging

Root compressed the complete logs, structured results and source pin without removing the original local files. [compression-manifest.json](compression-manifest.json) records both byte identities and verified decompression. Historical hashes in the reviewer manifest still refer to the original bytes. Before rerunning the recorded command, decompress `fixtures/pinned-source.json.gz` to `fixtures/pinned-source.json` and pass that original JSON filename to the isolation launcher.

The delivered two-file delta is identical to the reviewed delta; it was applied after LIMIT delivery `5e9327ab` so the already delivered selected-result fields remain intact. [Delivery identity](../../orb-native-window/delivery-source-identity.json) records both trees. This is source equivalence, not a combined live-runtime claim.
