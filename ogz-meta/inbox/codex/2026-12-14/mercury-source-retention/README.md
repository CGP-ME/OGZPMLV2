# Mercury source-copy lifecycle — verified delivery

December 14, 2026. The existing capture, read, peer-dispatch and completion owners now manage expanded review copies. This work changes four Mercury harness files; it performs no paid review, historical directory sweep, RAG rebuild or bot operation. Independent aligned Astra review is used under Trey's express unpaid-Mercury exception.

## Ownership

Capture retains the exact candidate and baseline Git trees under local `refs/mercury/review-trees/<tree-id>` refs before expansion. The admitted-file manifest records Git blob identity, length and SHA-256. Sidecar lifecycle records, reader leases and a kernel lock live outside the removable expansion. Reader identity includes PID, process start, boot and namespace identity; each returned token has one owner. There is no TTL or PID-only deletion guess.

The ask operation owns both candidate and baseline through preparation and the complete panel. Tool reads acquire/release their own leases. Peer dispatch receives explicit source roots and holds them through the awaited client and result write. The evidence index `source-evidence.json` is an index, not a source manifest. Success and failure paths release exact ownership. Capture failures carry an already-owned lease back to the caller; invalid metadata prevents deletion but does not prevent releasing a correctly matched reader.

Final retirement requires zero readers, valid candidate/baseline Git objects, an unchanged admitted inventory and matching retained bytes. It removes only the expanded source directory. Unique/modified/missing bytes, unknown/interrupted readers and unavailable objects block retirement with a recorded reason. Manifests, supplied artifacts and provider evidence remain. Later readers reconstruct exact admitted blobs into a separate directory, verify them and publish the result; current worktree files are never substituted. Existing historical expansions are preserved unless explicitly finalized; this delivery does not migrate them.

## Verification and independent review

[Final isolated result](review-corrections-v5.stdout) passed 17 behavior groups with zero paid calls. It uses real disposable Git repositories, staged/uncommitted trees, reflog expiry/GC, actual file/search/reference/AST/Git tools, two independent reader processes and real ask/peer orchestration with provider doubles. It verifies source/base survival, exact reconstruction, concurrent-reader lifetime, unique/interrupted evidence preservation, actual evidence-index dispatch, success/error finalization, and capture/acquisition failures during lifecycle write, reader write/fsync/close and reader-update rename. [Stderr](review-corrections-v5.stderr) records isolation.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-14/mercury-source-retention/fixtures/source-lifecycle.js -- node ogz-meta/inbox/codex/2026-12-14/mercury-source-retention/fixtures/source-lifecycle.js
```

The fixture supplies the exact ignored canonical mercury.ignore bytes and asserts their hash; no real state, credentials, PM2 sockets or provider calls enter isolation. The four delivered files match [source-identity.json](source-identity.json); inherited react-loop edits are recorded separately and excluded. This is not an assertion that the whole dirty harness or paid model output was reviewed.

[Complete independent review history](../logging-delivery/MERCURY-LIFECYCLE-REVIEW.md) records failures found before delivery: evidence-index misclassification, receipt-before-lease ordering, early capture ownership and unsuccessful reader publication. Producers were corrected. Failed exclusive reader or temporary-file writes now unwind only their own unpublished artifacts; colliding existing files are not deleted. The final source-only review of tree `62667f6d167e874bc0708add5ef5da1299359a1f` is clean. Its only change from the behavior-verified tree is removal of two unused imports, separately compared by the independent reviewer. Earlier failing attempt outputs are retained beside the final receipt; no review verdict substitutes for the behavior checks.

## Limits

- Local Git object refs are not backed up by an ordinary branch push/clone. Disaster recovery still requires their object store and permanent evidence to be archived.
- Killed processes, failed cleanup unlink and interrupted/unknown ownership remain conservative preservation states. This is not a promise of automatic reclamation after every possible I/O failure or power loss; directory-level crash durability is not established.
- Linux /proc, inherited file descriptors and flock provide locking/ownership here. Long verification can hold the source lock. No host historical source copies were removed by these new paths during verification.
- The previous 305-copy, 70.31-GiB reclamation is separate historical work. The mechanism here prevents ordinary completed expansions accumulating; it does not delete unique review history or all engineering inboxes.
- Bot remains stopped. Future Mercury invocations load the delivered CLI source; no fresh paid end-to-end run or index rebuild is claimed.
