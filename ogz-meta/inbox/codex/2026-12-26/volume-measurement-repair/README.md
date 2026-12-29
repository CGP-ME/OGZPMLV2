# Stop 3 item 6 — current volume repair

2026-12-26. Branch `codex/archive-legacy-env`; baseline `011e544042d7d5538ab36351da41be6e0b6c23f5`.

This is the authorized measurement repair inside the [existing eight-item disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md). It does not reopen the completed ATR repair or add a ninth item. CHANGELOG.md remains the primary work record.

**Historical December 26 status: partially implemented, uncommitted and unactivated.** The profile owner is corrected and has passed the [bounded independent review](../volume-profile-review/follow-up/REPORT.md). Trey authorized continuing the recommended existing symbol recovery path on December 29; see the [continuation](../../2026-12-29/volume-intake-repair/README.md). Do not label this complete or treat a profile-only result as the complete producer-to-consumer repair.

## Current executed evidence

| Behavior | Current evidence |
| --- | --- |
| Baseline zero/missing volume becomes fabricated weight and boosts actual EMA confidence 80 to 96; stale profile survives invalid rebuild | [Baseline profile command/output receipt](baseline-profile/receipt.json) |
| Same missing volume is accepted as object zero but rejected as canonical-array null during actual backfill | [Baseline admission command/output receipt](baseline-admission/receipt.json) |
| Corrected zero volume has no current volume levels or boost; positive-volume EMA remains 96; invalidation and restoration occur before normal cadence; healthy cadence remains | [Initial owner/consumer checks](profile-only-01/receipt.json), [current owner/consumer checks](profile-only-02/receipt.json) |
| Independent review found a remaining highest-price bin omission; parent reproduced the same failure and lower/interior contrasts before correcting its bin owner; independent re-execution accepts the corrected owner | [Before](bin-before/receipt.json), [after](bin-after/receipt.json), [original review](../volume-profile-review/REPORT.md), [corrected review](../volume-profile-review/follow-up/REPORT.md) |
| Current shared normalizer/helper erase unavailable volume, and hydration accepts long-name null or blank as zero | [Actual producer-method observations](producer-boundary/observations.json), [command/output receipt](producer-boundary/receipt.json) |

All probes ran through `scripts/test-isolated.py` against production modules with synthetic inputs. Full stdout/stderr are retained beside each receipt. The producer-method probe did not construct/start the runner. No account, broker, PM2, journal, learned bank, public browser or operator credential was used. These are isolated proofs, not observed paper/live incidents.

The histogram retains its existing close/open weighting formula. Its `totalVolume` sums weighted bins; it is not the unadjusted broker-volume sum. Correcting the inclusive highest-price bin and its allocation divisor changes the ordinary fixture's weighted sum from 16669.538011695906 to 16678.69707602339, with the same POC and score. The separate boundary fixture proves the existing 2x flat-candle weight is retained and reaches the correct bin.

## Source and fixture custody

- First staged profile candidate: tree `028ec90e17e1de2423d6466ecca8257b9bf65354`; `core/VolumeProfile.js` SHA-256 `46a6cc56c72e10789035bf1647c29ce6dfb0f527bceedbbee2537e9ad70986b4`.
- Corrected profile candidate: tree `27dde6fcc036ff1edddd6da4055a745e6ea8b97f`; file SHA-256 `b5efc409b670b136e6e5c4ed40240f9aa930e14ac4af4b3f283e0739ba23f12b`.
- Both candidates change only the profile owner. Upstream code and configuration remain at the baseline. These tree IDs identify staged review candidates, not commits or running builds.
- The initial `profile-only-01` command's exact fixture bytes are retained as [profile-before-bin.cjs](fixtures/profile-before-bin.cjs), SHA-256 `2b423402817903f54ce1db8f9234d5568e0b5326c9daef79f76f52aa3cbcaf56`. The later fixture removes the old exact weighted-total assertion because the bin correction changes that total; its actual selection/cadence/invalidation assertions remain. The renamed retained copy is byte-verified, not a claim of another execution.
- The before/after bin probe uses the same fixture bytes, with `--repaired` enabling post-correction expectations. Input cases and full output remain visible. The independent reviewer owns its own frozen report and receipts.
- Independent follow-up report SHA-256: `25fe13f655d61666ca6b83a4bb1ac7d004c572fb4e098c1013904d32e7d2e54f`. Parent read both reports fully and verified the original and corrected stdout/stderr hashes, loaded-source agreement and source-stability records. The corrected actual EMA score changes from a false above-value-area zone to the existing configured at-POC zone; no ranking formula or multiplier is edited. Controlled competing-strategy outcomes are labeled synthetic, not natural trade/loss evidence.

## December 26 boundary and December 29 continuation

The [previously recorded scope proposal](../../2026-12-24/measurement-closeout/delivery/SCOPE-PROPOSAL.md) identified that preserving missing volume changes admission: an absent object value currently becomes valid numeric zero. Trey has been asked whether invalid/unavailable broker volume should enter the existing symbol quarantine/flatten/recovery path, with healthy symbols continuing and genuinely measured zero staying valid. That decision was pending at this packet's December 26 checkpoint. Trey's December 29 continuation supersedes it; the prior receipts remain frozen as before-repair evidence.

The December 29 continuation must finish the shared producer and its affected live/history/recovery consumers as one coherent contract; execute missing versus measured-zero, ordinary valid and recovery/healthy-symbol contrasts; obtain review on the complete candidate; then deliver the logical change and verify the authorized running/customer result. Runtime activation, upstream admission, actual customer observation and the full volume item remain open. No requirement is silently deferred or waived.

December 29 source delivery supersedes that partial status: the complete producer/consumer contract and independent follow-up are in the linked continuation. Original December 26 outputs and review pins remain historical evidence. Expanded output/fixture bytes are preserved in `isolated-evidence.tar.gz`; direct receipts remain alongside this README.
