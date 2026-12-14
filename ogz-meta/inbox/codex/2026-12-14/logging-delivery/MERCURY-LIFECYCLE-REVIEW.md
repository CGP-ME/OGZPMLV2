# Independent review history

---

**VERDICT: found_break. ADVERSARIAL_REVIEW_BLOCKING: yes.** I found two new defects in the pinned candidate: the normal Astra/Fable dispatch is rejected by source inventory, and an acquisition I/O failure can leave a permanent reader lease that prevents storage reclamation.

Reviewed tree: `5c4191f6ea8f37e168ce2b69e61a4b4b9d6aa384`
Base commit: `7fc9d72ebd57ec3c577d481059fc69af80ca42d7`
Base tree: `7ef0e38993d067c5f44a6c53e4690d566c826f50`

All cited lines refer to this pinned tree.

::code-comment{title="[P1] Distinguish the peer evidence index from source manifests" body="Every normal ask.js dispatch selecting Astra or Fable creates peer-evidence/source-evidence.json at ask.js:1292 and 1310-1318. That filename matches this expression, so the inventory passes its extensionless path to acquireReviewSource. The file is an evidence index containing source/artifacts/unresolved, not a capture manifest containing tree/baseTree/files; readReviewSource therefore returns source_identity_invalid at evidence-ingestion.js:496-500. runPeerSourceReview returns ok:false before executeSourceReviewStage, making all normal Astra/Fable seats unavailable even when the actual captured source is intact. Inventory the actual capture roots separately from this index while continuing to reject invalid genuine source manifests." file="/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/adversarial-review.js" start=1041 end=1043 priority=1}

::code-comment{title="[P2] Preserve ownership when the lifecycle receipt write fails" body="If createSourceReader successfully writes the reader file but writeReviewLifecycle then fails, such as ENOSPC or an I/O error during its temporary-file write or rename, withReviewSourceLock converts the exception into a blocked result without returning the lease. tool-adapter.js:203 returns before its release finally, and the peer caller likewise records only the failure. The reader file remains, and reviewSourceReaders deliberately retains even dead owners as interrupted; retireReviewSource then returns deferred_readers indefinitely. A transient metadata-write failure therefore strands the entire expansion after readers finish and even after storage recovers. Unwind the newly created reader under the lock or return its ownership to a caller that will release it on the failure path." file="/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js" start=695 end=698 priority=2}

For the first finding, the complete reachable sequence is:

1. [ask.js:1289](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/ask.js:1289) prepares the peer evidence directory whenever Astra or Fable is selected.
2. It writes `source-evidence.json` with the index schema and passes that directory through `runPeerSourceReview` at lines 1398–1402.
3. [adversarial-review.js:1043](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/adversarial-review.js:1043) treats the index as a capture manifest.
4. [evidence-ingestion.js:496](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:496) rejects its missing identity fields.
5. The peer returns `review_source_unavailable` at adversarial-review.js lines 1053–1057. The caller converts it to `reviewer_request_incomplete` at ask.js lines 1403–1407.

This affects pinned and unpinned normal peer dispatches. It does **not** require corrupted files, a failed provider or a particular reviewer answer. It stops the peer before client initialization; I am not claiming that this failure itself incurs a paid provider request. Existing panel handling marks the seat failed and nonqualifying rather than silently counting it as a successful review. Evidence: [reviewer-panel.js:309](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/reviewer-panel.js:309).

For the second finding, the reader token is persisted at [evidence-ingestion.js:573](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:573), before the acquisition receipt is written. The error conversion at lines 539–546 loses that newly created ownership. Preservation of interrupted readers at lines 564–568 is sensible for genuinely interrupted processes, but here the acquisition never delivered the token to its caller. Consequently, every later retirement encounters the abandoned reader at lines 640–641. The failure loses cleanup ownership, **not the source bytes**; its production consequence is an expansion that remains allocated and requires manual reconciliation.

There is a related early-capture edge: the initial reader and capture-state write at lines 747–750 occur before the `try` beginning at line 751. If that state write fails, `sourceViewLease` is never attached to the error, so ask.js cannot recover ownership through its catch at line 1578. This is the same ownership-transfer problem, although it happens before source files are expanded.

The other examined lifecycle protections are substantive:

- Capture retains both source and baseline trees using dedicated Git refs before expanding files: evidence-ingestion.js lines 465–470 and 741–743.
- The normal dispatch owns its capture leases across evidence preparation and reviewer execution. Tool reads acquire additional leases; peer reviews acquire their own leases; all normal completion paths release them.
- Retirement refuses to remove an expansion while any reader remains. Before deletion it verifies tree/object identity, source and baseline object availability, expanded-file inventory, file hashes and retained blob bytes. The deletion at line 654 follows those checks.
- Reconstruction verifies retained objects, writes into a separate temporary directory, checks each blob and publishes the expansion by rename. Manifest files remain outside the removed expansion.
- Missing or changed metadata, policy exclusions, unexpected files, modified source bytes and uncertain/interrupted ownership cause preservation or rejection. I found no supported claim that these branches silently delete unique evidence.
- I investigated the existing execution-artifact writer as a possible source of extra files inside the expansion. Its `run_check` function is absent from the current tool registry and returned adapter API, so I did **not** promote that dead-code path into a finding.

The four changed source identities are:

| File | Pinned Git blob |
|---|---|
| `trai_brain/mercury-bridge/evidence-ingestion.js` | `a8e0ba84b507018feca0f43c5ba2bcab6633371c` |
| `trai_brain/mercury-bridge/adversarial-review.js` | `538e9449848734417b30ac8c0d90c33ccfe2f79e` |
| `trai_brain/mercury-bridge/ask.js` | `e3b525682fea9f140652c7cb61f5363d2cb86b8c` |
| `trai_brain/mercury-bridge/tool-adapter.js` | `bf269d47cd592497a6eb883f2b93f8f3eea995a7` |

I read the complete added lifecycle implementation and capture changes, the changed dispatch/adapter sections, and the relevant normal and error callers. Supporting reads covered the review stage, panel failure handling, tool execution, direct-question adapter construction, ledger handling and Codex child invocation. The blob/SHA-256 manifest is tool output `00c6b7` in [the review transcript](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T21-00-27-01a2765b-5674-7832-9a70-a021edb5f827.jsonl). Relevant truncated output was recovered.

This conclusion is source-based. I did not run Mercury, invoke providers, execute fixtures or tests, change Git refs, exercise cleanup, or touch runtime state. Kernel-lock behavior, concurrent processes, crash/power-loss durability, actual filesystem failures and reconstruction performance were not demonstrated at runtime. No parent handoff, fixtures, results or expected conclusions were read.

---

**Assessment: `found_break` — one residual P2 ownership-publication defect.** The earlier peer-dispatch failure and lifecycle-write ordering failure are corrected in this tree. The remaining defect can strand an expanded source copy after a failed reader-record write.

Reviewed tree: `5fbe3ed5c95f0bf6ce6f97f39a184dad4e72fa16`
Base commit: `aefa1bb46b22484e93dcc13af4845a0456e55278`
Resolved base tree: `dec82108e8971ef03638c4876747b9493e36151c`

**Failed reader publication can leave artifacts that permanently count as readers.**

There are two reachable forms of the same failure:

- [evidence-ingestion.js:578](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:578) writes directly to the final reader filename with `flag: "wx"`. If file creation succeeds but writing or closing fails—for example, because storage fills—an empty or partial reader file can remain while `createSourceReader()` throws before returning the lease. During acquisition, [withReviewSourceLock:539](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:539) converts this exception into a blocked result without the lease. The tool adapter then returns before its release `finally`, and peer dispatch never adds that lease to its release list. Capture also calls this helper at line 752 before entering its own `try`.
- Capture subsequently updates the reader’s manifest hash using `writeSourceState()` at [evidence-ingestion.js:791](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:791). That helper creates a temporary file beside the reader at lines 438–441 and leaves it behind if writing or renaming fails. Capture’s catch now correctly returns the legitimate lease, and release can remove its final token file, but the abandoned temporary file remains inside the readers directory.

The consumer consequence is explicit: [reviewSourceReaders:559](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:559) counts malformed JSON and unexpected filenames as unknown readers. [retireReviewSource:640](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:640) defers retirement whenever that list is nonempty. No successful reader owns either abandoned artifact, so ordinary release cannot clear it. On an acquisition failure against an already expanded source, the whole source copy remains indefinitely after all actual readers finish.

This preserves evidence conservatively; it does not cause premature deletion or a false successful peer request. The defect is failed ownership transfer leaving permanent storage retention, especially during the disk-pressure failure that triggered it. The publishing producer needs to unwind its unpublished artifacts or transfer explicit recoverable ownership of them.

::code-comment{title="[P2] Unwind unsuccessful reader-record publication" body="This writes directly to the final reader filename. If creation succeeds but writing/closing fails, createSourceReader throws without returning the lease and leaves an empty or partial file. Acquisition returns blocked without ownership to release; reviewSourceReaders retains the file as unknown and retireReviewSource defers forever after actual readers finish. The capture hash update at line 791 has the same problem with abandoned writeSourceState temporary files inside the readers directory. Ensure unsuccessful publication cannot leave an unowned artifact that counts as a reader." file="/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js" start=577 end=579 priority=2}

The earlier findings are resolved at source level:

- **Peer source roots are explicit.** [ask.js:1306](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/ask.js:1306) captures the baseline, retains its outer lease, and adds only its actual source root to `peerSourceRoots`. Dispatch passes that list at line 1402. [adversarial-review.js:1040](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/adversarial-review.js:1040) acquires the supplied roots without scanning evidence-index filenames. `source-evidence.json` no longer enters the source-manifest acquisition path.
- **The fallible lifecycle receipt precedes acquisition’s reader creation.** [evidence-ingestion.js:697](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:697) writes the lifecycle state before creating the new reader, under the same source lock. Failure at that receipt write therefore does not strand a newly published reader.
- **Capture-state failure now transfers existing ownership.** The initial state write is inside capture’s `try`; its catch attaches `sourceViewLease`. [ask.js:1580](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/ask.js:1580) collects and releases it. Release removes the matching token/owner even if capture metadata validation failed, while refusing to authorize source deletion from invalid metadata.

I also traced the complete consumer and retirement sequence:

- The outer capture leases span source preflight, source/reference collection, the independent panel and any evidence-vote round. Each tool operation acquires and releases its own lease through [tool-adapter.js:197](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/tool-adapter.js:197).
- Peer leases remain held through client initialization, the awaited provider/CLI operation and raw-result persistence. The peer `finally` releases them on normal return and thrown stage failure. The panel marks an unavailable peer failed and nonqualifying.
- The Astra and Fable paths await their CLI completion callbacks before returning to the peer release path. I verified the source wiring; I did not execute either client.
- Final retirement requires no remaining readers, valid source/baseline Git object closures, an unchanged expansion, and matching retained blob bytes. Only the expanded source directory is removed. The manifest, lifecycle record and separately supplied evidence remain outside that directory.
- Later acquisition reconstructs from retained Git objects into a temporary directory, verifies bytes, and publishes the reconstructed root before handing it to a reader. Changed, extra or missing expanded bytes block the operation.

**Residual verification limits:** this was source review, not fault-injection or runtime proof. I did not verify actual filesystem error behavior, lock contention, interrupted CLI descendants, reconstruction performance or power-loss durability. The metadata writer uses write-and-rename without explicit file/directory `fsync`, so this review does not establish crash durability. Unknown or interrupted readers intentionally prevent automatic retirement; no age-based reclamation is present. Those conservative preservation states must remain distinct from successful cleanup.

All 16 refreshed governing-document hashes match the completed alignment and the pinned tree, including both AGENTS files, the Alignment entry/master/digest/doctrine/rulings, Mercury README/config/ignore and four current Mercury rules. No governing reread was required by a changed hash.

The changed source identities are:

| Source | Git blob | Examined coverage |
|---|---|---|
| `evidence-ingestion.js` | `e1deedb52ed36c708b49a40aae5e604f2e09bdb5` | Every changed hunk; full lifecycle/capture implementation, lines 429–800 |
| `adversarial-review.js` | `e8d5567e492d1e2cafb23204d3ad686d1f15eb33` | Every changed hunk; complete stage execution and peer ownership paths |
| `ask.js` | `5ba52de364cd9da5ed38faccf91adf35e502cb90` | Every changed hunk; capture, preflight, dispatch, panel and close/error paths |
| `tool-adapter.js` | `bf269d47cd592497a6eb883f2b93f8f3eea995a7` | Every changed hunk; acquisition wrapper and actual consumer entry points |

The nine-file source blob/SHA-256 manifest is in tool output `f1c705`; the governing hash refresh is in `9a41f0`, both in the [review transcript](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T21-00-27-01a2765b-5674-7832-9a70-a021edb5f827.jsonl). No parent fixtures, results or preferred conclusions were read. No paid calls, tests, source edits, runtime actions or nested agents were used.

---

**Assessment: `clean` for this focused source review — no actionable defect established in the corrected ownership-publication, consumer, release or reconstruction paths.** The previously reported partial-reader and abandoned-temporary-file failures are addressed by their producers. This is a source-review conclusion, not runtime or fault-injection verification.

Reviewed tree: `1735ab12cf81778e805ee53cfd3ea34684cc5e0f`
Base commit: `f7d29264d562e147e9feae5a4158c507611b392d`
Resolved base tree: `87d3059d2edbaee76813ebc4fda15a2830586b2d`

The corrected publication paths now have a consistent ownership boundary:

| Failure point | Current source behavior | Consequence |
|---|---|---|
| Exclusive creation of a reader or temporary file fails | `openSync(..., "wx")` fails before entering the cleanup block | An existing colliding filename is not deleted |
| Reader write, `fsync` or close fails after exclusive creation | The producer closes its descriptor where possible, unlinks its reader filename, and rethrows | A failed publication does not ordinarily leave the partial reader from the prior finding |
| Metadata/reader-update write, `fsync`, close or rename fails | The producer removes its exclusively created temporary file and rethrows | The prior reader record remains available for its legitimate owner to release |
| Capture fails after obtaining its reader lease | Capture attaches that lease to the error; `ask.js` collects and releases it | Ownership remains recoverable through the existing catch path |
| Acquisition’s lifecycle receipt fails | The receipt is written before reader creation, under the source lock | No new reader has yet been published |

The producer evidence is [writeSourceState at line 438](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:438) and [createSourceReader at line 589](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:589). These cleanup paths target the exact filenames that the attempt exclusively created. I found no introduced path that uses those catches to remove a source expansion, manifest, supplied evidence or another reader’s record.

Capture’s reader-hash update remains covered by its catch at [evidence-ingestion.js:824](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:824). If that update fails, the existing token/owner record survives, and release compares the token and owner before removing it. Invalid or incomplete source metadata still prevents source deletion; see [releaseReviewSource at line 747](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:747).

The connected lifecycle remains consistent:

- **Capture and acquisition:** capture retains the source and baseline Git trees before expansion. Acquisition writes its lifecycle receipt and creates the reader while holding the source lock, then returns ownership. The ordering is visible at [evidence-ingestion.js:692](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:692).
- **Actual consumers:** `ask.js` retains outer leases for the current source and baseline across the panel. The tool adapter obtains its own lease around the awaited handler and releases it in `finally`. Peer dispatch acquires the explicit source roots, awaits initialization, review execution and raw-result persistence, then releases its leases. See [tool-adapter.js:197](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/tool-adapter.js:197), [adversarial-review.js:1037](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/adversarial-review.js:1037) and [ask.js:1306](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/ask.js:1306). The evidence index is no longer mistaken for a source manifest.
- **Failure handoff:** unavailable source acquisition prevents the peer request. A thrown stage failure still executes peer release. Capture exceptions carrying ownership reach [ask.js:1580](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/ask.js:1580); normal completion closes the outer leases at line 1549.
- **Final retirement:** [retireReviewSource at line 672](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/evidence-ingestion.js:672) requires zero remaining readers, valid source/baseline objects, an unchanged expansion and retained blob bytes matching the manifest. Its recursive removal targets only the expanded source directory. The manifest and supplied evidence remain outside that directory.
- **Reconstruction:** a missing expansion is rebuilt into a separate temporary directory from retained objects, with byte/hash checks before publication and reader handoff. Changed, missing or extra bytes block the relevant validation path rather than being silently accepted.

Practical limits remain:

- If cleanup’s `unlink` also fails, or the process is killed before its catch executes, artifacts can remain and prevent retirement. The implementation preserves unknown/interrupted ownership; it does not promise automatic reclamation after every filesystem or process failure.
- The new helpers explicitly `fsync` file contents, but I did not establish full power-loss durability. Directory renames/unlinks and the separate manifest write are not covered by a complete file-and-directory durability protocol.
- I did not execute real CLI clients, concurrent readers, reconstruction, injected I/O failures or process interruption. Installed `flock` behavior, filesystem behavior and descendant-process shutdown remain runtime verification limits.
- No historical-directory scavenging or age-based removal of unknown readers was introduced.

The pinned governing documents are unchanged from the preceding verified hash refresh. The three other changed modules and the five inspected consumer modules are byte-identical to the immediately preceding review; I rechecked the connected ownership entry and exit paths on this pin.

| Changed source | Exact Git blob | Examined coverage |
|---|---|---|
| `evidence-ingestion.js` | `a3081dea5ff1c77e1362259f2ee90a2f5d66e4c5` | Complete lifecycle/capture implementation, lines 429–833; corrected helpers and candidate hunks |
| `adversarial-review.js` | `e8d5567e492d1e2cafb23204d3ad686d1f15eb33` | Peer acquisition, stage execution and release |
| `ask.js` | `5ba52de364cd9da5ed38faccf91adf35e502cb90` | Capture/baseline ownership, dispatch and normal/error finalization |
| `tool-adapter.js` | `bf269d47cd592497a6eb883f2b93f8f3eea995a7` | Acquisition wrapper, handler execution and release |

`evidence-ingestion.js` SHA-256 is `584f7513d541d5a173e13246c360db41af2a35fec4e5f36c5abdf9ebfcbbc460`. The complete nine-file blob/SHA-256 manifest is tool output `f4548d` in the [review transcript](/home/linuxuser/.codex/sessions/2026/12/14/rollout-2026-12-14T21-00-27-01a2765b-5674-7832-9a70-a021edb5f827.jsonl).

No parent fixtures or results were used as conclusions. No paid calls, tests, runtime operations or edits were performed.

---

**Confirmed: the prior `clean` source-review verdict still applies to tree `62667f6d167e874bc0708add5ef5da1299359a1f`, with the same verification limits.**

The complete tree comparison against the reviewed tree `1735ab12cf81778e805ee53cfd3ea34684cc5e0f` shows **one file changed, exactly two lines deleted** from [adversarial-review.js](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/adversarial-review.js:1):

```js
const fs = require('fs');
const path = require('path');
```

I verified that the resulting file bytes equal the prior file with exactly those two lines removed. There are no remaining references to an `fs` binding. Every remaining `path` occurrence is an object property, property access or prose; none requires the removed module binding.

All other source files are unchanged. I also explicitly compared the eight previously examined lifecycle and consumer modules by Git blob identity; each matches the clean review.

| Final source identity | Value |
|---|---|
| Tree | `62667f6d167e874bc0708add5ef5da1299359a1f` |
| `adversarial-review.js` blob | `15bfae4c0c82695798f4c156520ddcd6c1423971` |
| File SHA-256 | `9d70f1fe5197f871b3512e3ce7fa50a66ae62f717d47107ed8eb7aebcc08d252` |
| File length | 1,132 lines |

No actionable inline comments. This was the requested hygiene check only; no tests, mutations, runtime actions or paid calls were performed.
