# Independent Astra review

Reviewer: `/root/astra_selector_review`, Astra max. Prior full alignment was verified
against the current governing document hashes; changed guide/catalog/register and
changelog material was reread before assignment. Source question:

> How can a strategy_entries Matrix experiment fail or mislead an operator about the selected strategy-owned entry-confirmation policy from the plan through recorded replay outcomes?

Base: `23ad2778f468d31b64f3e3f670afacb68c5e125f`.
Revised candidate: `c937197f96703f92556658d3770a5eb7d55aa7d2`.
Tool SHA256: `e764f07c8712f94510589ede3811718e1635932e4bc10329afd64ab92ea53b2c`.

## Source conclusion, before author artifacts were read

No actionable defect found in the revised candidate for the assigned behavior.
The reviewer independently found that the earlier candidate omitted confirmation-
rejected proposals from dedicated evidence because it read only `strategySignals`.
At StrategyOrchestrator.js:2316 those proposals go to `filteredResults` and never
enter accepted results. The revised Matrix line 494 includes both collections and
rejection metadata. Later ATR/regime filters remove rejected candidates from accepted
results (StrategyOrchestrator.js:2383,2434,2534), so these paths do not duplicate them.

The reviewer traced plan ownership (Matrix:131), actual ConfigLoader/orchestrator
preflight (:862,929), candidate/fill owner checks (:504), production decision coverage
(:686), and all-variant gauntlet scheduling (:1305,1486). Original source manifest
identified the earlier tool body; the updated tool identity and unchanged consumer
hashes were explicitly qualified instead of pretending the manifest never changed.
The actual CLI manifest is now retained at `fixtures/sources.json`.

Source review limits: eligibility is only confirmation eligibility; later gates/caps
can prevent or alter fills. Policy equality is not independent arithmetic or numerical
calibration proof. No replay economics, all-strategy execution or runtime activation
was established by that source-only review. Author tests/results were unread during
the source conclusion. No reviewer source edits, probes or paid calls occurred.

## Separate retained-artifact review

The reviewer found no actionable discrepancy in the current candidate, actual
receipts, entry-confirmation documentation or examples, without reading or relying
on the author verifier verdict. It independently checked all 15 cell receipts and
aggregates, all 15 exported decision-file hashes, 7,060 decision records, 2,570
proposal receipts and 246 completed trades. Requested/resolved/canonical policies,
owner identities, confirmation inputs/counts/arithmetic and candle-time fences agree.

Single-frame results independently agree at 33/33/0 positions and 80/80/0 eligible
proposals. All 80 failed confirmations retain their missing-input reasons. All 33
quantities change in the size variant while corresponding entry/exit times, prices,
directions, confidence and exit reasons match. Quantity ratios range approximately
1.143 through 1.4 after rounding/caps, consistent with the guide's qualification.

The native gauntlet completes all 12 cases, containing 6,292 entry decisions, 2,330
proposal receipts and 466 confirmation rejections. Current policy closes 105 trades;
the changed policy closes 75. Every changed-policy fill records one/two confirmations,
0.02/0.04 score additions and 1.2/1.3 owner size multipliers. Frozen policies are
preserved across all windows and tickers. Multiple controls change together in that
variant, so economic differences cannot isolate each control's individual effect.

All 246 fills match a unique production decision by symbol/frame/candle-end time
with identical full candidate attribution and frozen owner/configuration. This is a
timestamp-and-scope association; decision records do not provide an execution trade
ID. Fill arithmetic reconciles with reports/accounts. Nine window-end diagnostic
rows are closed trades already included once in report.trades, and every execution
account ends flat.

Raw-log observations independently retained:

| Event | Three single-frame runs | Twelve native runs |
|---|---:|---:|
| EAI_AGAIN string occurrences | 747 | 6,376 |
| Feature-input unavailable lines | 45 | 1,154 |
| Corresponding pattern-feature lines | 45 | 1,154 |
| Low-quality-trade warnings | 66 | 180 |
| Skipped pattern outcomes / health warnings | 2 / 2 | 3 / 3 |

The skipped outcomes report no_entry_features. Empty execution failure arrays do
not establish warning-free replay or complete learning delivery. Actual filled
verification covers CandlePattern, trend_alignment, zero explicit fees and short
windows. It does not establish MACD/RSI-check behavior, all-strategy execution,
calibrated values, full two-year evaluation, profitability or live broker behavior.

Both CLI manifests and the replacement fixtures manifest are byte-identical, SHA256
`bc50591b269f8b5d04cdb0acd7386bfc39402cf1e449417af441470dbf365fc5`, pinning the reviewed
tool. Aggregates' serialized-manifest hashes also verify. The later changelog prose
is separate from executed source identity. Reviewer made no edits, launched no new
probes or runtime operations, and made no paid calls.
