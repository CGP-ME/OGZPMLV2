# Stop 3 item 6: measured volume from broker intake to strategy evidence

Trey's December 29 continuation authorizes the previously proposed existing affected-symbol quarantine, flatten and reconciliation response when broker volume is unavailable or invalid. Measured zero remains valid; healthy symbols continue. This is the existing volume requirement in item 6, with no added configuration or profitability calibration.

Baseline: `011e544042d7d5538ab36351da41be6e0b6c23f5`, branch `codex/archive-legacy-env`. [SOURCE.json](SOURCE.json) identifies the eight production files and revised review tree `88295bd5bb43d03de50576c99db420b71c643390`. The December 26 profile-only candidate, rejected review, correction and accepted bounded review remain frozen in their original packets.

Delivered status: the complete eight-file correction passed the [independent follow-up](../volume-intake-review/follow-up/REPORT.md), was committed and pushed as `96dd90012d85e8cf98b0fa7afda23fb69e9c26b1`, and was loaded by the authorized paper-bot restart on December 29 at 23:12 UTC. [Actual runtime/customer receipts](runtime/README.md) preserve saved custody, source/configuration identity and natural candle-to-chart joins. Exact invalid/zero/profile-boost consequences remain isolated evidence; no natural boost occurred in the browser window. Startup separately exposed a TRAI provider HTTP 401, recorded without changing credentials or expanding this repair. No unchanged requirement is waived by this packet.

## What changed at the owners

The existing OHLC normalizer now preserves finite nonnegative measured volume, including numeric strings and zero. Missing, null, blank, boolean, malformed, negative and nonfinite values remain unavailable. CandleHelper, runner hydration, the active Alpaca/Kraken REST producers and existing Kraken event conversion use that same rule. Canonical arrays are copied rather than modified in place.

The native handler excludes an invalid-volume candle and invokes the existing symbol recovery owner, including its session fence. Startup hydration already owns the corresponding REST response. Ranged REST adapters and CandleProcessor now carry a specific unavailable-volume reason; the gap owner invokes the same affected-symbol recovery before its existing fixed-range retry. Healthy symbols, valid zeros, retry range/ownership and other failure policies are preserved.

VolumeProfile no longer invents one unit for empty measurements or publishes stale current levels after an unavailable rebuild. Its reason distinguishes unavailable volume, genuine all-zero volume, unavailable price/range, insufficient history and zero price range. Prior levels remain explicitly historical. Valid input restores the current profile. The highest window price belongs to the final histogram bin and its actual allocation divisor. The configured close/open weighting and rebuild cadence remain; `totalVolume` still means weighted histogram volume, not the raw broker sum.

## Actual execution and independent challenge

| Case | Observed result | Receipt |
| --- | --- | --- |
| Native object/array invalid volume, seven values per shape | Before: all admitted to candle analysis. After: fourteen affected long/short paper positions flatten and their symbol halts; a healthy second symbol still enters. Valid native/history evidence and broker-flat reconciliation clear the data halt. | [Before](native-before-02/receipt.json), [final candidate](native-final-01/receipt.json) |
| Native measured zero, positive and numeric strings | Six ordinary contrasts stay admitted with their measured volume and no data halt. | Same final native receipt |
| Actual Alpaca/Kraken REST owners, hydration parser, helper and gap intake | Twenty cases preserve zero/positive/string measurements and reject fourteen unavailable/invalid cases without substituting zero. | [Final REST receipt](rest-final-01/receipt.json) |
| Independent gap challenge | First complete candidate rejected bad REST volume but only retried: affected and healthy positions both remained, gap persisted. Parent reproduced this before editing. | [Frozen independent report](../volume-intake-review/REPORT.md), [parent reproduction](gap-before-01/receipt.json) |
| Same gap after correction | Affected SPY paper position closes through the existing owner, SPY receives its existing REST data halt, QQQ stays open; original gap remains scheduled for retry. Positive/zero responses restore 92 to 96 candles without a halt or pending retry. | [Missing](gap-after-missing-01/receipt.json), [positive](gap-after-positive-01/receipt.json), [zero](gap-after-zero-01/receipt.json) |
| Profile and actual consumer | Ordinary EMA score remains 96; zero-volume input stays 80 without fabricated profile evidence. Invalid current input removes stale levels and valid input restores them. Upper/lower/interior bin cases exercise the actual allocation owner. | [Profile/consumer](profile-complete-01/receipt.json), [December 26 before/after](../../2026-12-26/volume-measurement-repair/README.md) |
| Existing price-time response | Its established fixture still passes through the affected native recovery branch. | [Receipt](price-time-regression-01/receipt.json) |

[Source verification](source-verification.json) compares every loaded source in the final native (47), REST (41) and three gap executions (156 each) against the exact working candidate. Earlier source pins remain separately retained. Independent review uses its own fixtures and preserves its original rejected verdict; author output is not supplied as the requested conclusion.

## Evidence limits and custody

All trading-module probes run through `scripts/test-isolated.py`. Synthetic candles, broker replies, timestamps, temporary state and explicitly declared constructor/capture boundaries are retained. Native author tests execute real StateManager, SessionRouter, TradingLoop queue and paper OrderExecutor. The gap reviewer fixture executes actual candle/profile/strategy and SessionRouter owners but closes through an explicit StateManager execution seam; it does not claim actual OrderExecutor fills. A pre-response strategy decision is not an admitted trade after a data halt. None of these cases inject a fault into the real bot or claim observed real-market prevalence.

The first native fixture attempt lacked an exported `submit` support method; its failed setup and exact bytes remain in `native-before/`, followed by the completed baseline `native-before-02/`. No production defect was inferred from that fixture error. Existing archive/report hashes are preserved. Raw private runtime snapshots and credentials are excluded from delivery.

The existing [eight-item disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md) remains authoritative for what is completed, undecided or still lacks natural/customer observation. Closing this volume repair does not close Stop 3 or authorize the branch change.

## Completed independent source acceptance

The follow-up executes the actual TradingLoop admission gate: a pre-response BUY handoff becomes HOLD with the specific unavailable-volume reason after the invalid response settles, while the healthy symbol still reaches its entry handoff. Transition retirement prevents stale-owner work; recovery waits for flat broker reconciliation and clears only its own cause. Parent read the complete verdict, checked all nine source/output receipts and reopened all 39 archived members against their original bytes. [Verification](review-verification.json) retains these comparisons.

The reviewer uses capture/StateManager seams explicitly, so these are not real broker fills. Current-history reconciliation does not claim completion of the original fixed-range retry; ordinary and zero-volume fixed-range completion are separately exercised. Mercury was not called; the independent Astra review uses Trey's existing exception. Raw outputs/fixtures are compacted once in [isolated-evidence.tar.gz](isolated-evidence.tar.gz), with [member hashes](member-manifest.json) and [custody](MANIFEST.md); direct receipt JSON files retain commands. Extract the archive under this packet to inspect full local output links.
