# Matrix harvest admission repair

Source candidate: tree `b9c424a217a8ffc6a77dd31d1503979906f14575`, based on `6d969a192b11816d86e24eb311cf5f0fd7c8afec`, on `codex/archive-legacy-env`. This is the existing backtester repair list, continued under Trey's instruction after the reset. Independent source and behavior-evidence review support the bounded two-file delivery; the parent verified the exact artifact/source identities and observed numbers.

## Problem and source correction

Matrix already excluded failed or incomplete workers from its accepted results. Its optional pattern harvester nevertheless scanned report directories using tags collected from all workers. A failed worker's retained close rows and additional matching report copies could therefore enter the harvested evidence even though they were absent from the accepted results.

The two-file change makes the existing Matrix caller supply its accepted in-memory aggregates directly. The harvester does not perform a second file search or recalculate admission. The necessary producer/consumer changes stay together in one logical change; strategy selection, statistics, thresholds, sample units, live configuration and learned-bank readers do not change. The old manual directory entry remains explicitly labelled `manual_directory_unvetted`.

The companion harvest receipt and Matrix JSON record selected report identities, repeated references, excluded workers and their errors. Repeating one normalized report path contributes once. Different supplied report paths still count as distinct trials even when their outcomes match. Legitimate partial and terminal closes retain the existing close-outcome accounting; this does not invent a unique-entry sample rule.

No eligible reports produces an explicit skip receipt without writing a new pack. An accepted zero-outcome report completes with an empty pack. Requested harvest failures retain their original error in Matrix JSON when that destination remains writable; the CLI exit condition includes failed harvesting as well as failed workers. The helper owns the actual handoff, logging and result persistence and is called by `runMatrix`; it is not an alternate execution engine.

## Actual proof

[The full author result](RESULTS.md), [exact invocation](runs/behavior-01/command.json), [captured execution receipt](runs/behavior-01/receipt.json) and [observations](runs/behavior-01/artifacts/observations.json) preserve one execution through the required isolation launcher. The complete before/current production modules were used; no new trading worker or full Matrix CLI campaign ran.

| Controlled observation | Before | Candidate |
| --- | --- | --- |
| Genuine native report, matching copy and report with synthetic failed metadata | Directory harvest counted 12 close outcomes | Accepted handoff counted four; failed reference and original error persisted |
| Same normalized report reference supplied twice | Baseline selection was file based | Four outcomes, one eligible identity and one duplicate receipt |
| Distinct supplied report identities with equal outcomes | No new statistical policy was established | Eight outcomes retained across two identities |
| No eligible report versus accepted zero outcomes | No equivalent admission distinction in the old directory handoff | Explicit skip/no new pack versus completed empty pack |
| Actual isolated output-directory obstruction | Old Matrix catch was log-only and called harvest failure non-fatal | Original ENOTDIR retained with failed status in the returned and saved Matrix result |
| Existing manual directory control | Existing generated pack | Same pack content apart from generated time, with unvetted evidence basis in its receipt |

The four genuine saved close rows represent two partial and two terminal closes from two positions. Parent independently reconciled count four, wins four, losses zero and net `3.7121000000005893` to the generated dimensions. The original native report's `4.50` fees are historical input provenance, not a new fee execution test. Five case groups and 17 named checks completed; all 29 exported artifacts match the full captured stdout bytes. The source and fixtures stayed unchanged. Fixture failure/zero/identity metadata was deliberately synthetic and is labelled accordingly. The CLI exit condition and disabled-harvest branch are source-verified only.

## Review and remaining limits

The aligned independent Astra reviewer first froze its [baseline source discovery](../backtester-harvest-admission-review/baseline/SOURCE-CONCLUSION.md), then its [candidate source conclusion](../backtester-harvest-admission-review/candidate/SOURCE-CONCLUSION.md), before receiving author execution evidence. Its [final evidence verdict](../backtester-harvest-admission-review/behavior/VERDICT.md) supports delivery with no material blocking contradiction or evidence gap. This follows Trey's clean-Astra exception; no Mercury call, fresh-RAG claim or panel-consensus claim is made.

Pack, companion receipt and Matrix report are separate writes. A later write failure or interruption can leave partial output; file presence alone is not completion. The executed filesystem obstruction failed before pack creation. Failure of the Matrix report destination itself cannot guarantee a persisted failure receipt and reaches the existing fatal CLI handler. Transactional multi-file publication and crash recovery were not added or verified.

The [preparation packet](../backtester-harvest-contract-preparation/REPORT.md) retains separate unresolved feature-schema, entry-known feature, consumer matching and promotion issues. This repair does not establish independent statistical samples, change the six dimensions or weighting, vet arbitrary manual directory inputs, resolve symlink aliases, introduce content-hash deduplication, promote a pack or enable learning. A raw-report byte identity is not supplied by the existing producer; the recorded dataset/configuration/descriptor identities and exact accepted aggregates remain the available evidence.

No live process, provider, state, journal, credential or learned bank was touched. Inherited source changes and the inherited changelog tail remain preserved. These command-line tools load their source on their next invocation; the isolated proof does not establish a running bot change or full configured-history acceptance.

## Evidence custody

The author-only [freeze](AUTHOR-FREEZE.json) covers 52 explicit artifacts and excludes parent/reviewer work. [The allowlist](DELIVERY-ALLOWLIST.json) retains full invocation/output/fixture evidence while keeping two redundant baseline source copies local. The separate preparation allowlist keeps 16 full source copies local, including three explicitly identified inherited dirty sources. No files were deleted. [Parent verification](PARENT-VALIDATION.json) and [delivery manifest](DELIVERY-MANIFEST.json) record exact source and evidence identities, inherited-work preservation, and delivery boundaries. The enclosing Git commit identifies the delivered revision; a committed artifact does not claim its own future push result.
