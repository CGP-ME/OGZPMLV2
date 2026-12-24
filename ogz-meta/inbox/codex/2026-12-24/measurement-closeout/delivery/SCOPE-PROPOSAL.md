# Item 6 volume evidence: production edit held at the admission boundary

Documentation-only delivery copy. No volume production candidate was authored or approved. The byte-identical original proposal and recovery artifacts are preserved in the [raw evidence archive](measurement-closeout-raw.tar.xz); the [manifest](MANIFEST.md) gives their exact member paths and verification receipt. Only delivery links and this packaging note differ from the archived original.

Date: 2026-12-24. Author: independent Astra measurement lane. Root accepted the preceding frozen [diagnostic report](REPORT.md). This packet adds one bounded executable recovery contrast and a scope recommendation. No production candidate has been authored.

**Conclusion:** fixing missing-volume information at the shared normalizer changes existing recovery admission. A VolumeProfile-only change can remove invented histogram weight and stale current levels, but cannot recover the missing-versus-zero information already erased upstream. It would leave the original normalized-intake contract incomplete.

## Executed current production behavior

Command, exit **0**:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/measurement-closeout/volume-repair/fixtures/recovery-volume-admission.cjs -- node ogz-meta/inbox/codex/2026-12-24/measurement-closeout/volume-repair/fixtures/recovery-volume-admission.cjs
```

The fixture creates a real `CandleProcessor` and calls its unchanged `attemptBackfill`. Only the broker boundary is synthetic: `getCandles` supplies four local bars and an exact complete-range receipt. All cases use the same OHLC, timestamps, symbol, timeframe, owner and range. The two interior bars are eligible for recovery.

| Input | Real normalizer volume | Recovery result | Recovered interior bars |
| --- | ---: | --- | ---: |
| Object, measured positive volume | 100 | complete | 2, volume 100 each |
| Object, measured zero volume | 0 | complete | 2, volume 0 each |
| Object, absent volume | 0 | complete | 2, fabricated volume 0 each |
| Canonical array, explicit unavailable volume | null | incomplete: `provider_candle_invalid` | 0 |

The canonical-null case is an actual boundary input to current production code. It is **not** a claim that a repaired normalizer was executed. The conclusion about changing the object normalizer follows from the unchanged finite-volume check, plus this directly executed contrast.

Receipts are in the [raw archive](measurement-closeout-raw.tar.xz): `measurement-closeout/volume-repair/recovery-volume-admission.json` (JSON), `measurement-closeout/volume-repair/recovery-volume-admission.log` (complete command output), `measurement-closeout/volume-repair/fixtures/recovery-volume-admission.cjs` (fixture). The JSON records the source SHA-256 manifest from inside the disposable snapshot. No broker/provider, PM2, runtime activation or customer browser was exercised. Module initialization saved disposable StateManager state inside isolation; no operator state was mounted. Retry scheduling, replay and flatten/halt were not executed.

## Exact producer and consumer consequences

- `foundation/ohlc-normalize.js:95` replaces absent/null/unparseable object volume with zero. Canonical arrays pass through at line 80. Thus the same unavailable measurement has different admission results by input shape.
- `core/CandleProcessor.js:858-863` normalizes recovered bars and requires their volume to be finite. Preserving null at line 95 necessarily makes affected object bars return `provider_candle_invalid` unless this admission condition is changed too. `_runBackfill` at lines 929-939 currently emits the unavailable/retry trace and schedules another request; this code does not itself flatten or halt the symbol.
- Live candle construction at `core/CandleProcessor.js:1126` uses `parseFloat(volume)`. A null-preserving normalizer alone would produce NaN there. The current IndicatorEngine snapshot passes the measured value into its DTO at lines 452 and 465; `core/dto/IndicatorSnapshotDTO.js:43,59` rejects NaN. The intake mapping would therefore need a coherent producer change, not a downstream catch/default. This consequence is source-established, not separately executed in this packet.
- `core/CandleHelper.js:57,76,85` also manufactures zero for missing volume, including `normalize`. Changing that shared accessor is wider than editing VolumeProfile: `ContractValidator.validateCandle` currently requires a numeric volume (`core/ContractValidator.js:220,229,296-303`), while CandleStore uses the monitor and ignores the returned validation boolean (`core/CandleStore.js:41-44`). This packet does not claim all accessor consumers have been verified.
- Existing REST hydration requires finite nonnegative volume (`run-empire-v2.js:1625-1647`); failed normalization enters its existing quarantine owner at lines 1859-1865. Completed-native cache eligibility also requires finite nonnegative volume (`core/CandleStore.js:299-311`). These are existing contracts, not proposed new admission rules. No hydration/quarantine/cache change or execution was made here.

## Proposed bounded repair, pending root scope release

1. **Profile owner:** remove the unit-volume invention at `core/VolumeProfile.js:240`. Measured zero contributes zero; ordinary finite positive-volume weighting and configured cadence remain unchanged. An incomplete volume measurement must not be silently treated as zero or used to publish a complete volume distribution. Proposed contract: a window with unavailable volume has unavailable current profile authority; a fully measured zero-volume window has no volume-derived levels, with a distinct reason from unavailable measurement. No new calibration/control is needed.
2. **Profile refresh owner:** a rebuild that cannot produce current levels must clear current profile authority. The early return at line 223 currently retains an old profile while `update` advances `lastProfileBar` at line 80. Apply the same honest lifecycle to insufficient current input, zero total measured volume and unavailable volume; input invalidation must not wait for the next positive-profile calculation cadence. Keep any historical previous profile explicitly historical; do not let current consumers use stale levels. Verify ordinary positive history, mixed measured-positive/zero, mixed positive/unavailable, and an actual positive-to-unavailable/zero refresh through the real rank consumer. The earlier report already proves the consumer consequences and controls; no larger combination matrix is needed.
3. **Required upstream scope decision:** preserve missing-volume evidence at its source instead of reconstructing it inside the profile. This necessarily includes the object normalizer and its CandleProcessor mapping, and requires resolving the shared CandleHelper contract. Root must explicitly accept the existing recovery-admission consequence or authorize a coherent different missing-volume policy before these edits. Do not silently relax the finite-volume recovery gate, retain a fabricated numeric zero, or introduce a compatibility wrapper/default to conceal the scope issue.

Recommendation: keep the full volume repair together as the original producer-to-profile contract, after root resolves that admission consequence with Trey. Do not mark item 6 volume complete on a VolumeProfile-only patch. The ATR repair is a separate logical change owned by root. The existing unavailable/retry behavior above is documented as current behavior; this report neither approves it as a new policy nor adds a flatten/halt implementation.

## Scope and evidence limits

Production files, shared docs, configuration, branches, staging, commits, pushes and processes were untouched by this lane. Parent-owned StrategyOrchestrator changes and the other lane's UnifiedPatternMemory changes were preserved. No consumer census continued after the recovery consequence was established.

Focused source reads for this conclusion: complete `foundation/ohlc-normalize.js` (112 lines), complete `core/CandleHelper.js` (104), previously complete `core/VolumeProfile.js` (428); current `CandleProcessor.js:306-320,435-479,551-710,789-884,887-947,1115-1248,1280-1355`; `run-empire-v2.js:592-605,875-937,953-1065,1625-1647,1845-1887`; `CandleStore.js:41-44,299-311`; `ContractValidator.js:205-250,296-364`; `IndicatorEngine.js:446-478,1655-1680`; complete `IndicatorSnapshotDTO.js` (85). Earlier bounded consumer reads of `MultiTimeframeAdapter.js:211-260,266-303` and `DashboardBroadcaster.js:174-192` established the shared accessor's wider use only; they are not a completed audit of those consumers. File identities are in the executable receipt. No historical archive or new whole-repo audit was added.

Frozen after the executable contrast and this proposal. Await the coordinator's exact scope release before any volume production edit.
