# Independent custody and logging review

Reviewer: existing fully aligned `astra_selector_review`, December 11, 2026.
Base HEAD: `b8925252c6bcbf8b32ead31ecf2cbc17c6a99704`.
This was a read-only review under Trey's independent Astra review authorization;
no paid Mercury calls, uploads, removals or runtime operations occurred.

## Prepared batch

Question: can preparation or transfer falsely claim that the selected original
evidence is preserved at the destination?

The reviewer found no actionable material custody defect for the prepared batch.
It independently read all originals and streamed all archives, checking 5,771
regular files and all 6,226 file/directory entries against the manifests. Contents,
sizes, modes, owner/group IDs and timestamps matched. All decoders returned zero
with empty stderr; catalog hashes and all eight individual receipts reconciled.
All originals remained present. The two implementations read in full were:

- `prepare_batch.py`, SHA-256
  `c3f6aab493419feca9473d496d1899c42c6318704b0c2bfc143dc6a85daafa1d`.
- `COPY-TO-Q.ps1`, SHA-256
  `3947ecde451e42c007cf76368c5a48f786b60317ade9315b1435fb6f8508047d`.

The reviewer accepted committing this preparation receipt with transfer explicitly
pending. Windows script execution, destination access, receipt return and restored
use on Windows/WSL were not verified. This review does not certify the other 305
dated directories, automatic retention or permission to skip source rechecks
before removal.

## PM2 log handoff held

Separate preceding question: can renaming the stdout file to a unique sibling and
calling the installed `reloadLogs` operation lose persisted history or affect the
trading processes?

The same-filesystem rename would retain persisted bytes and the open inode.
However, PM2 7.0.3 `lib/God/ActionMethods.js:613–642` iterates all managed processes
and acknowledges before reopen completion. `lib/God/ForkMode.js:283–294` destroys
the old streams without draining them; `lib/Utility.js:169–192` reopens streams
asynchronously/sequentially. Pending writes can be lost, and stderr can be skipped
before its replacement stream is installed. Successful CLI output would not prove
a lossless handoff. The observed four applications all use fork mode; this path
does not intentionally restart them, but the recording risk is material.

The recommendation was to hold log reopening when preserving in-flight records
is required. It was followed: no log rename, rotation, truncation, `reloadLogs`,
PM2 restart or log-retention change was performed. The existing raw log remains
intact. This is an unresolved operational limit, not a completed rotation repair.
