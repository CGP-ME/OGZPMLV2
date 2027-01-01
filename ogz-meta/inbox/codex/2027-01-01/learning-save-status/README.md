# Learning save-status truth — existing Stop 3 L-03

Trey authorized carrying this bounded repair through on January 1 after the L-08 reporting delivery. The contract is accurate status for accepted in-memory information and completed local snapshot writes. It does not change persistence scheduling, learning eligibility, trading decisions, settings, halt authority or crash durability. The [original eight-item disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md) remains the requirements owner.

## Reproduction and correction

On baseline `7158f165`, actual UnifiedPatternMemory and EnhancedPatternRecognition execute against a disposable synthetic bank through the mandatory isolation launcher. A directory at the temporary snapshot pathname causes the real filesystem to return EISDIR. Explicit, scheduled and shutdown saves fail while the populated owner's health remains true. The previously saved bank remains readable; successful explicit saving and reloading also execute. [Corrected-scope baseline command](before-corrected-scope-command.json), [baseline result](before-corrected-scope-result.json).

The snapshot writer now records the attempt and completed write at the existing authoritative boundary. Its public statistics distinguish disabled, not-attempted, successful and failed writes, preserve the previous successful snapshot's counts after a failure, and publish no filesystem paths. These receipts describe the active bank during this process. Cold loading a bank is not relabeled a new successful write. Session-bank switching resets the receipt for the new bank and preserves the original bank's receipt on rollback.

Health retains its existing population checks and also exposes a failed write. OrderExecutor's existing diagnostic prints the reported issue without falsely declaring that accepted outcomes failed to record. It gains no trading or halt authority. The existing EPR/runner statistics pass-through supplies the customer card; the card separately labels current in-memory counts and last-written snapshot counts. Only the active v2 page's script cache reference changes.

The filesystem catch records the original error code and propagates the same exception to the existing save/session handling. No new internal-invariant exception, fallback, alternate writer or persistence mechanism is introduced. The primary snapshot write still uses the existing temporary file and rename. Its success is not an fsync, power-loss or backup-durability guarantee.

## Affected family and evidence

- Existing producers/callers: periodic `refreshPersistenceSchedule` -> `pruneAndSave`; explicit `save`/`saveOrThrow`; `cleanup`; session-bank save/load/rollback; backup-to-primary restoration through the same snapshot writer.
- Existing consumers: UPM health -> OrderExecutor diagnostic; UPM statistics -> EPR -> runner `pattern_analysis` -> PatternCard. PipelineSnapshot and BacktestRunner retain their ordinary statistics pass-through.
- [Author comparison](author-verification.json) compares eight states before/after and preserves every existing population field. [After command](after-command.json), [after result](after-result.json). The three failed-write cases now report failed health; the following successful writes clear the error and retain the original outcome.
- Timer execution uses the actual captured scheduled callback in isolation, with its configured interval unchanged. The initial author fixture used a synthetic crypto scope inside the canonical stock boot bank. That scope mismatch was corrected; the retained comparable baseline and after cases use the configured owner scope. The first receipt remains preserved.
- [Independent review](independent/REVIEW.md) executes 54 final comparisons (including its 28 backend checks), plus ten base-owner contrasts. The coordinator read the entire report and rechecked all 159 executed-source hashes and two configuration pins against current bytes, as well as the 25-artifact review index. No in-scope blocker was reproduced. [Consumer evidence](consumer/README.md) separately retains ten author states and eight controls. The separately completed [actual paper/browser/disk observation](runtime/README.md) now establishes the natural save and fresh-page result; it does not extend isolated fault coverage into a live fault claim.

## Remaining boundaries

No live filesystem failure, forced trade, changed customer setting, copied real bank or new durability promise is authorized by this repair. The bank may accept observations between scheduled saves. Status is delivered on the existing pattern-report cadence, not by a newly introduced persistence event stream. L-01 matching, L-06 recipe identity, L-07 restored-input validation, other L-03 custody/durability limits and the remaining original decisions retain their existing dispositions. Stop 3 is not closed by this chunk.

## Compact evidence custody

Raw isolated stdout/stderr, exact baseline source copies and the retained consumer diff are stored losslessly in [isolated-raw-evidence.tar.gz](isolated-raw-evidence.tar.gz). [ARCHIVE-MANIFEST.json](ARCHIVE-MANIFEST.json) records each original path, size and SHA256; all members were re-read and verified before removing only these task-created unpacked copies. The independent report and artifact index remain byte-for-byte unchanged. References to those raw paths mean archive members. To reproduce baseline execution, restore the indicated baseline-source fixture from this archive into the indicated fixture path before running the recorded isolated command. No private runtime state, credential or real learned bank is included.

Independent reviewer limits: its first assignment had already disclosed the observed filesystem failure context; it received a neutral behavior question and source pins, not the author's diagnosis, fixtures, result or desired verdict. Final fixtures and conclusions were independently chosen. Backup restoration is source-traced, not an added successful final execution claim.

## Delivered and observed checkpoint

Source `d32de431bf6b2f89e6d346a7cd931c4034853747` is committed and confirmed remote. It loaded in the paper bot alone at 18:21 UTC. The normal 18:26:40.452 local write and eight natural customer reports reconcile with the actual snapshot metadata; the fresh page retains the correct saved counts separately from newer accepted memory. [Runtime proof](runtime/README.md), [original eight-item reconciliation](runtime/STOP3-HANDOFF.md). The authorized save-status chunk is complete within those explicit bounds. The rest of Stop 3 and the original policy/custody/observation decisions remain open; no branch change.
