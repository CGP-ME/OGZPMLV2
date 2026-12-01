# Preserve Strategy Lab replay identity

Trey renewed the existing repair list after resetting usage. This repair carries the matrix producer's existing trial identity through Strategy Lab's own result projection and saved output. It does not change strategy scoring, trade selection, fees, execution or Lab ranking. Native multi-stream replay remains separate unfinished work.

## Cause and change

`tools/matrix-sweep.js` produces a trial configuration, timeframe, worker configuration receipt and worker-report pointer. Its human-readable names can be identical across timeframes. `tools/strategy-lab.js` previously discarded the timeframe, full configuration and worker receipt when normalizing matrix results. The selected best/median/worst summaries could consequently show the same name without the information needed to distinguish the tested runs.

The normalizer now preserves those original fields and the absolute path of the input matrix. Selected summaries retain them automatically through the existing ranking path. Matrix evidence rows and Markdown show the timeframe and original worker-report pointer; the best-result section also names its input matrix. Relative worker pointers keep their original meaning beside that matrix path. No path is guessed from a trial name. Older reports retain explicit null/unavailable identity rather than receiving an invented timeframe or configuration.

The only production edit is `tools/strategy-lab.js`. The complete diff is [SOURCE.patch](SOURCE.patch). [REVIEW-SOURCE.json](REVIEW-SOURCE.json) pins the staged source tree and working dependency identities. Baseline file hashes and inherited changes are in [BASELINE.json](BASELINE.json).

## Actual behavior evidence

The diagnostic ran through `scripts/test-isolated.py`, with synthetic inputs and no host state, credentials, providers or network. It invoked the actual matrix generator, typed worker-descriptor/configuration summary, and the complete Strategy Lab CLI. Both baseline and candidate imported four matrix files, read linked worker reports, selected summaries, and wrote JSON and Markdown.

| Observation | Baseline | Candidate |
| --- | --- | --- |
| Three equal trial names | `RSI_sl0.5_tight_c40` in every input | Same original names |
| Best/median/worst timeframe | Omitted | `5m`, `15m`, `1h` respectively |
| Full trial configuration and worker receipt | Omitted from selected results | Deep-equal to each original producer result |
| Matrix source and relative worker pointer | Source omitted from selected results | Correct matrix path plus original `worker.json` pointer |
| Saved financial summary | Three synthetic trades, net 60, fees 6 | Identical |
| Sample decision | `INSUFFICIENT_SAMPLE`, 3/100 | Identical |
| Legacy matrix with missing identity | No identity | Explicit null/unavailable |
| Previously saved Lab JSON rendered by updated code | Not applicable | Renders successfully; missing source/timeframe remain unavailable |

All input-file checksums remained unchanged. Both actual CLI children exited zero with empty stderr. The isolation launcher's stderr contains only its isolation notice. No graphical browser or engine replay was involved.

The initial [attempt-01](attempt-01/RESULT.json) passed the first full CLI check. Before review, the parent removed unnecessary path resolution from the Markdown display: resolving a relative worker pointer would fail for an older saved Lab JSON without the newly added matrix source. The corrected source preserves the pointer as supplied. [Attempt-02](attempt-02/RESULT.json) repeats the necessary affected flow and adds that older-saved-report case. Both attempts, their exact fixtures/source identities and complete stdout/stderr are preserved; the earlier successful run is not represented as proof of the final source. The final structured summary is [BEHAVIOR.json](BEHAVIOR.json); complete objects and rendered output remain in the raw stdout, with [SOURCE-MANIFEST.json](SOURCE-MANIFEST.json).

## Evidence limits and custody

Trade outcomes and integrity stamps are explicitly synthetic. They exercise Lab admission and reporting; they do not attest a genuine historical campaign or prove any strategy profitable. The generator and descriptor preparation used current working dependencies, including inherited ConfigLoader/configuration edits, whose hashes are recorded. This is not described as a clean-HEAD-only execution. No new Jest suite, trading policy, default trading value or runtime activation was introduced.

Existing strategy-level sample pooling, other matrix axes, genuine engine integrity attestation, missing historical metadata, native multi-stream execution and visible browser acceptance are not certified by this repair. Old reports cannot recover metadata that was never saved without returning to their original matrix/worker files.

The returning independent Astra reviewer completed a parent-verified alignment refresh, investigated one neutral production-risk question, and froze its source conclusion before reading the author's behavior evidence. Previous exposure to the earlier label repair is disclosed. The [complete review](independent-review/REVIEW.md) found no introduced defect or open material source concern. It independently checked the full CLI evidence and its limits. The parent read the full initial conclusion and final review, checked all eleven frozen review artifacts and all fourteen unchanged source/dependency hashes, and accepted the bounded result. No Mercury call or fresh Mercury/RAG-context claim is made under Trey's clean-Astra exception.

The [delivery manifest](DELIVERY-MANIFEST.json) identifies the reviewed production bytes and included evidence. This change is delivered atomically with its detailed CHANGELOG entry and central index update. Running PM2 state is unchanged; this CLI reporting repair does not require or claim bot activation.
