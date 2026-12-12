# Parent review — information ownership and retention

December 12, 2026. The parent read the complete independent report, ownership
matrix, acceptance menu, references and catalog handoff, then the post-freeze
comparison. All seven original artifacts match the freeze. Of 44 source/context
identities, only the parent-owned wave README changed as other research was
delivered; implementation identities remain unchanged. All nine inherited
technical-file hashes match the wave baseline. Exact checks are retained in
PARENT-VERIFICATION.json.

The parent independently inspected DecisionLedgerLogger's append result and
StateManager callers, TRAIDecisionModule's empty append callback, and Telemetry's
write-error/verbosity condition with canonical configuration. These establish
O1, O2 and O3 as source-level failure-visibility gaps. They do not prove a current
lost record, a stopped bot caused by those paths, or a need to give a logger new
trading authority. O2 corroborates the earlier TRAI investigation; count the
shared cause once. The other writers have separate result contracts and require
separate logical repairs if authorized.

Additional parent reads checked TradeJournal reconstruction, TradeReplayCapture's
post-exit writes and plain-JSON discovery, and Mercury's daily cost JSONL reader.
They support protecting these files during source-copy cleanup. A closed position
does not establish that its replay has finished; an old file is not necessarily
unused. The journal's existing ENTRY/ENTRY_FILL reconstruction must be considered
as a whole, not reduced to a claim that only ENTRY can restore position context.
No actual ledger, bank, replay, installed PM2 log or broker state was read here.

The comparison supports the pending plan rather than replacing it. The first
repair can remain limited to immutable Mercury source backing, the actual readers
of its expansions, durable completion and interrupted-run ownership, and verified
reconstruction. Keep unique prompts, responses, checks, costs and disagreements
under their existing owners. A tree ID alone is insufficient if its objects can
be pruned; the plan already requires retaining exact backing. The parent also
checked official Git garbage-collection and Linux rename documentation: retaining
object reachability and proving writer reopen are meaningful requirements, not
assumptions satisfied by a successful command.

PM2 console retention is a different change from application JSONL retention.
The proposed 256 MiB/seven-day/8 MiB-segment diagnostic policy and 2 GiB engineering
policy remain unapproved and unmeasured. This research neither installs those
values nor establishes their adequate peak headroom. The plan's customer-history
retention remains protected. No financial-history migration, journal rebuild,
general archive service or AI deletion controller is required before a correctly
scoped Mercury source-copy repair.

The A1–A15 acceptance menu is conditional on the boundary being changed. Only
checks for the actual source-copy producer/reader/completion path belong to that
first repair. Financial reconstruction, replay tails, recovery history and learned
banks require their corresponding checks if a later authorized proposal moves
them. Treating every menu item as a prerequisite now would expand the task.

The customer export observation also agrees with the independently inspected
customer source: a journal server path is not a proved browser download. Export
delivery and the three write-error gaps remain separately visible, without
blocking unrelated reproducible-copy retirement or claiming them repaired.

This accepts the research and its design comparison with these limits. There
were no behavioral diagnostics in this lane, no paid review, no production or
configuration edit, no runtime activation, no archive operation and no deletion.
The stopped bot remains outside this delivery. The parent did not repeat every
source read or independently measure the earlier plan's storage inventory.

Primary references independently checked by the parent:
[Git garbage collection](https://git-scm.com/docs/git-gc) and
[Linux rename semantics](https://man7.org/linux/man-pages/man2/rename.2.html).
