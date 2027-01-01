# L-06 — supported indicator change and learned-history provenance

**Result: supported setting application works; no incorrect trade decision was reproduced. The existing per-pattern measurement-origin gap remains open.** This is a bounded verification of an existing Stop 3 item, not a new repair list or authority to change historical matching.

Tested source: `28eeef674b2e6e6c8f18f72102f5355b40179eab`, `codex/archive-legacy-env`. The tracked tree was clean. [Source baseline](source-baseline.json), [source custody trace](SOURCE-TRACE.md), [independent report](independent/REVIEW.md), and [coordinator rerun](coordinator-check.json) retain the evidence and boundaries. Host production source/configuration remained unchanged. The isolated verification read a disposable source/configuration snapshot and changed only its settings copy; it did not access services or real banks.

## Executed result

The independent reviewer executed the current ConfigLoader, IndicatorEngine, FeatureExtractor, pattern memory, TradingLoop gather, fully registered StrategyOrchestrator, runner broadcasting method and existing public card scripts. The coordinator inspected the fixture and outputs and reran the final exact command through the required disposable launcher.

| Ordinary case | Actual result |
| --- | --- |
| Save the existing RSI period, 14 | Save succeeds with `changed=false`; receipt identity and features remain unchanged. |
| Save RSI period 7 through the existing owner | Save succeeds, settings revision 31→32 in isolation; the already-existing engine recomputes retained candles. RSI changes from 65.6914052137991 to 80.04571036350801. Its output equals a fresh period-7 engine on the same 220 candles. |
| Inspect old learned evidence before the new observation is written | The old 12 synthetic completed wins remain eligible for similarity lookup under the existing layout/normalization schema. Similarity is 0.9911393178088217 and the historical score is 0.9955696589044108. That observation establishes cross-setting reuse, not an incorrect prediction, trade or financial loss. |
| Follow the actual gather-before-selection order | Gather creates the new exact feature record with zero completed outcomes. The orchestrator sees `insufficient_data` for that record. Its winner remains EMASMACrossover BUY at 85%, combined multiplier 1.5 and learning multiplier 1 in all three cases. Learned sizing remains disabled by the unchanged customer setting. |
| Consume the runner's actual pattern message in the existing public scripts | The offline card rounds the historical score to 100% and displays “Historical evidence; not a calibrated win probability” and no buy/sell authority. It does not claim the evidence used the current RSI period. This is a DOM/socket host, not an actual-browser observation. |
| Inspect retained origin data | Pattern definitions retain labels and normalization, but not the indicator periods used to produce their measurements. Outcome rows do not add that information. The current card cannot explain the supporting records' original indicator settings. |

The final independent run and coordinator rerun each complete all eight stated comparisons. All **155 loaded repository-file hashes** match the host; all **16 baseline source/configuration hashes** remain unchanged. The full outputs, synthetic inputs and exact commands are retained, not replaced by this summary.

## What this establishes and what it does not

- The unchanged feature schema is not proof that an old indicator accumulator survived Save. Actual execution disproves that specific concern in this case.
- `featureSchema` identifies layout and normalization. It is not currently a full indicator-recipe identity. The global entry/autopsy configuration fingerprint provides some provenance, but does not put the actual measurement recipe in each retained learned record.
- Missing per-record origin information is the remaining L-06 disclosure/custody limitation. The run does not establish contaminated real banks, wrong money decisions, or a requirement to split banks, invalidate old records or restrict matches to identical indicator settings.
- Synthetic completed outcomes were supplied to the real memory API; no actual executor fill/close was performed. The runner broadcast method was invoked on a supplied context, not a complete session ingress/startup. The isolated memory file uses its configured default stock-bank location while query records are explicitly scoped to synthetic paper/kraken/crypto; no real bank/session-routing conclusion is drawn.
- SmartMoneySweep remains explicitly unavailable because this fixture does not supply its separate native-profile history. That is a fixture coverage limit, not a newly reported production defect.
- Earlier attempts are retained: the first had an incorrect expected-revision property and was correctly rejected; the second omitted the candle's canonical timeframe field. Both were corrected in the fixture only. Final evidence is attempt 3 and the coordinator rerun.

## Bounded next action and original-list custody

A recipe-identity change that excludes existing learned history would change trading/learning semantics and requires Trey's decision. It is **not justified as an automatic repair by this result**. Any correction pursued under the existing full-disclosure requirement should first be bounded to capturing the actual indicator settings at measurement time and carrying that evidence to its existing entry/outcome/customer consumers, with unknown old provenance stated honestly. That must not silently change eligibility, thresholds, sizing enablement or stored history.

No production correction, migration, new persistence policy, calibration, activation or whole-stop closure is claimed. This completes the current investigation; it does not waive the L-06 origin-information requirement. Items 1–7 and every other original learning item retain their existing dispositions and evidence limits. The [original eight-item reconciliation](../learning-coordinate-matching/runtime/STOP3-HANDOFF.md) and [existing disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md) remain the authoritative list. Stop 3 remains open, with no added item or branch change.
