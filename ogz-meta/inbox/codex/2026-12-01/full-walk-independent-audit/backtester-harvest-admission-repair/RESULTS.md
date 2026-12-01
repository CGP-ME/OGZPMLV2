# Harvest admission repair — author verification

The two-file candidate uses Matrix's existing accepted results for harvesting, records rejected references, and never rediscovers worker files by directory/tag. The first isolated attempt completed with exit 0. No source revision or rerun followed that attempt. This is author behavior evidence; independent review and delivery remain the parent's responsibility.

| Actual control | Observed result |
| --- | --- |
| Preserved genuine native outcomes | Four close rows, four wins, zero losses, net $3.7121000000005893 reconcile with the harvested three dimension buckets. These are two partial and two terminal closes, not four entries. |
| Baseline scan with genuine file, arbitrary copy and synthetic failed file | Baseline contributed 12 close rows; corrected handoff contributed only the accepted four and persisted the rejected reference/tag/error. Failure metadata was constructed, not a newly executed native failure. |
| Repeated normalized report path | One eligible report, four outcomes; duplicate reference recorded. |
| Distinct supplied identities with identical outcomes | Two eligible reports, eight outcomes. These identity controls were synthetic, not two newly executed workers. |
| No eligible reports | Explicit skipped_no_eligible_reports receipt; no new pack and outputPath null. |
| Accepted zero-outcome contract fixture | Completed with one eligible report, zero outcomes and empty pack arrays. This was labelled synthetic metadata, not an executed zero-trade worker. |
| Genuine outcomes below explicit fixture minimum | Completed with four contributed outcomes and no qualifying patterns. |
| Manual directory compatibility | Before/after packs were deeply equal after removing generated time. Candidate receipt identifies manual_directory_unvetted; the standalone CLI label is source-verified only. |
| Actual filesystem obstruction | ENOTDIR was returned and persisted as failed with its original message. The Matrix results/failed arrays were retained; no completed harvest was reported. |
| Synthetic bank sentinels | Both hashes unchanged. |

The fixture ran actual baseline/current eligibility and raw-report aggregation, the shared harvester builder/writer and the real Matrix handoff/persistence function. The fixture's tryReadReport calls use expected=null to compare aggregation against the already accepted saved result; they do not constitute fresh native dataset/configuration admission. No worker result or trading function was replaced. No new native worker, Runner failure, full Matrix CLI or provider was executed. The CLI's added unsuccessful exit condition and disabled-harvest branch are source-verified only.

The source's runMatrix branch calls harvestMatrixResults on report.results and report.failed. This helper owns the production handoff, logging and JSON persistence. A requested harvest failure sets report.harvest.status to failed; the main CLI condition now preserves worker failure exit and includes that harvest failure. The successful/no-eligible companion evidence is also returned in the Matrix receipt. Failed publication retains its error in Matrix JSON when that existing report destination remains writable. Failure of the Matrix destination itself cannot guarantee a saved failure receipt; its existing top-level CLI error handling remains. Pack and companion writes are sequential, not an atomic multi-file publication: a later write failure can leave a partial filesystem result. The executed obstruction failed before pack creation; later partial-publication failures were not separately executed.

Same-report deduplication uses normalized absolute report paths. It does not resolve symlink aliases or deduplicate by equal data, content hash or P&L. Matrix remains the owner of worker/report acceptance; the new harvester entry consumes its existing in-memory aggregates and identities. Standalone directory mode retains legacy parsing and is explicitly unvetted by Matrix. No sample-unit, grouping, feature schema, threshold default, formula, bank reader or promotion change occurred. The separate entry-known feature/reader mismatch remains unresolved and unenabled.

## Invocation, provenance and limits

`runs/behavior-01/command.json` records the exact invocation through scripts/test-isolated.py. The Node fixture and launcher returned 0, with 5 case groups and 17 named checks plus the saved deep-equality assertions. All 29 exported artifacts match their complete stdout-embedded bytes. stdout is 1,045,757 bytes; stderr is 219 bytes and retains the isolation notice and expected actual ENOTDIR diagnostic. No timeout was set. There were no failed execution attempts.

The fixture restores committed ConfigLoader/settings/internals from base 6d969a192b11816d86e24eb311cf5f0fd7c8afec only inside the disposable snapshot before production imports. Eleven direct dependency/launcher/lockfile pins match that base. The two candidate hashes were unchanged before and after execution. No host configuration, credentials, state, journals or learned bank was read by the helper.

The genuine native and Matrix reports came from this agent's immutable nonzero-acceptance packet; their exact hashes and original paths are in fixtures/inputs.json and the saved observations. Their $4.50 fee total is historical provenance, not a newly executed fee test. Their original source/configuration identities are not refreshed by this aggregation proof. Fixture-only options were minTrades=1, boostThreshold=0.55, penaltyThreshold=0.40; the below-minimum case used minTrades=10. No live/default configuration changed. The genuine input contains only winning close rows; this packet does not claim an additional losing-trade or anti-pattern runtime campaign.

Production changes are confined to tools/matrix-sweep.js and tools/harvest-pattern-pack.js. No new throw or module was introduced; existing option-validation throws were moved into the shared option resolver. Preparation freeze remains immutable. Relevant prior author context and reused capture scaffolding are disclosed in the plan; no independent reviewer packet was opened. No source review verdict, Mercury run, commit, push or runtime activation is claimed by this agent.
