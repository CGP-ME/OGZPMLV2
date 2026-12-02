# Browser persistence author proof plan

Candidate page SHA-256 `e0e6b8b20071730c77a041409d354d5f178c81375779f5e07d9cbb839a39f64e` is frozen. Baseline SHA-256 `59f558de51f91c7b8e7e831bb248809f0a71da9f03b5ccc2224076fc77081e24` is committed at `ec5b2b4a9669cc9cf790874dfca4e9c822632824`; parent documentation base `b77314d3ec0580a7da39f93feb90e893385a90f1` has identical page bytes. Parent owns staged tree `e984c1c57e63c1d997231b4f6952782f78df02f6`. No helper execution has occurred.

One run will execute both complete inline page scripts through `scripts/test-isolated.py`. The already-owned synthetic browser harness will gain only storage-operation fault injection, full operation logging and capture of initialization exceptions. The actual page file/drop, Back, list-row and explicit delete callbacks remain unchanged. The fixture observes baseline unhandled promise rejections rather than changing page promises. No real browser/storage, network, providers or trading modules are used.

Use one genuine Matrix CSV, SHA-256 `9133721b673a4a5f542d20ad84eae32aaa64a51029d8582597647fe409326c37`, and two exact saved records/list entries from this author's prior `after/genuine` and `after/mixed-headers` synthetic browser observations. Their raw bytes/keys/import dates are carried unchanged in an allowed JSON fixture and pinned to that receipt. These are reused browser fixtures around prior trade output, not a new financial verification. Candidate normal output, metrics and stored result JSON must equal the baseline sample. No other financial-format matrix is repeated.

The bounded cases follow the actual storage boundaries:

| Case | Observable proof |
| --- | --- |
| Empty catalog success | Actual import creates the existing key/list shapes, publishes body before list, and same-page Back/list click reopens it. |
| Seeded success | Actual import appears on the same-page list; Back/reopen succeeds. Explicit deletion removes only the selected new result while both prior records survive unchanged. |
| Catalog read failure | Inject one startup read failure, then one import catalog-read failure. Handlers remain installed, result remains viewable, existing storage is not replaced, original error is visible. |
| Invalid catalog JSON / non-array catalog | Startup reports the stored-input problem and still binds import. A subsequent import remains viewable but does not overwrite the bad catalog or existing bodies. |
| Result-body write failure | Candidate performs no list publication; baseline list-first write supplies an actual dangling-entry state for the later missing-record case. |
| Catalog publication failure | The body exists, the original list remains, and the candidate reports partial save without removing the new body. |
| Save refresh read failure | Both writes complete; the later list read fails. The status distinguishes completed save from unavailable list refresh. |
| Selected-record read failure / missing body / invalid JSON | Select the failing target from the landing list, verify no data replacement or storage mutation, then open another valid record. Candidate reports the precise read/missing/parse outcome. The missing body comes from the baseline failed-write case. |
| Delete catalog-read / removal / publication failure | Observe actual selected delete. Read failure stops mutation; removal failure stops list publication; publication failure retains the removed-body/stale-list partial fact and reports it. Unselected stored records remain unchanged. |
| Delete refresh read failure | Removal and list publication complete, then refresh fails; status reports completed deletion separately from refresh failure. |

These are 15 boundary cases before/after, not combinations or a new campaign. Only traced browser `getItem`, `setItem`, `removeItem` calls can be faulted. Input JSON corruption represents the external stored-input boundaries already traced; no page function or processing result is substituted. A missing callback after baseline startup failure is recorded as unavailable, never simulated as executed.

Every step records actual storage contents, operation order/outcomes, handler availability, status text/display, current data and list HTML. Repeated identical storage/data snapshots are referenced by SHA to keep output compact; their complete bytes remain in the same output payload. Source verifies the new status element is outside both view containers; synthetic visibility state is observed in each view, without claiming actual browser layout. One wrapper preserves exact launcher argv, all fixture/source hashes, full stdout/stderr and actual child/launcher exits, with no timeout. Failed attempts must be retained and diagnosed before any rerun. Stop for parent inspection of the complete fixture/capture before executing.
