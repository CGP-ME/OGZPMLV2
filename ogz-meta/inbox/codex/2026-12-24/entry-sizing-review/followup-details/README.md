**Disposition: clean within the bounded isolated details/owner/trade interaction review. No blocking candidate finding.**

The delivered panel loses a customer-opened calculation section on the next state update. Independent execution reproduced that behavior: `openBefore=true`, `openAfter=false`, and the row node was replaced. The supplied candidate still rebuilds the DOM but restores expansion only for matching trade IDs under the same bot owner; the same executed contrast yields `openAfter=true`.

Source identity:

| Source | SHA-256 |
| --- | --- |
| Delivered panel, parent-reported commit `28ecdd4b` | `17f5fab7b1053b0eca68d7dcc658abde0789f90aaef56a9950a68018f2ac3701` |
| Candidate panel | `c334b3657a4c0b3000839e3074a64726264a98d75ff88107454d64c30c8373e9` |
| Unchanged complete Socket module | `349c9be860e77dd503cf29dd1f88a393428dc52d43b8e1aa06cd25584bcdf532` |

The candidate is the parent-supplied `stop3-customer-browser/fixtures/size-preview.refresh-candidate.js`; no author browser-refresh outputs or new result receipts were read. Source pins and the small immutable frontend bundle are in `fixtures/`. The saved two-position/legacy frames are copied from the previous independent successful native-executor receipt, with its source hash recorded. The expensive Bot pair was not rerun.

Both commands completed with exit 0 and no renderer errors. The base run contains **27 checks**, including its expected collapse reproduction. The candidate contains **29 checks**; each records **22 display states**. Actual complete Socket dispatch/disconnect logic and complete panel modules execute unchanged in mandatory isolation.

- Open details survive the next fresh snapshot and four further recurring snapshots. A customer-closed sibling stays closed; opening the other sibling is preserved.
- Reordering positions follows trade identity rather than row index. Both saved entry amounts remain in the correct rows, and fresh supplied receipt text/timestamp is rendered.
- Removing an expanded trade removes its row. Reintroducing that ID starts closed; expansion is not retained for absent positions.
- Switching bot owner with the same trade IDs clears expansions and old-owner text; the candidate sets the new owner's panel scrollTop to zero.
- Empty/unavailable position snapshots, missing owner and unavailable receipt clear prior details. Recovery does not resurrect stale expansion. A legacy receipt remains explicitly unavailable.
- Actual Socket disconnect clears rows; reconnect alone supplies none. The next snapshot and a fresh page start closed.
- The candidate reassigns the saved panel scrollTop after a same-owner populated render. This is a property-level execution check, not browser scroll-position proof.

Reproduction from the repository root:

```text
python3 ogz-meta/inbox/codex/2026-12-24/entry-sizing-review/followup-details/run.py base
python3 ogz-meta/inbox/codex/2026-12-24/entry-sizing-review/followup-details/run.py candidate
```

The wrappers invoke `python3 scripts/test-isolated.py` with explicit fixtures. Exact underlying arguments, source/fixture hashes, timestamps and exit codes are in `base.command.json` and `candidate.command.json`. The mandatory launcher internally enumerates sources with read-only `git ls-files`; no direct Git command or Git mutation was run. No paid call, network operation, production edit, runtime operation or Jest execution was performed.

**Limits:** the minimal DOM models nodes, details.open, DOMStringMap, query selectors and assigned scrollTop. It does not model layout, scroll anchoring, focus or native clicks. Therefore this clean result establishes expansion/receipt/owner state handling; parent still owns the real-browser recurring-update visibility and scroll check. Direct missing-data/same-ID owner inputs are boundary contrasts. The earlier native sizing/state review remains the saved-data evidence; this follow-up does not repeat or broaden it.

Alignment refresh: parent accepted the prior full alignment and December 24 refresh. Thirty-five retained governing/context/architecture/Mercury/session source hashes remained identical. New December 24 worklog/catalog/register sections were read; no rule change was found. No current Git identity was independently read under the follow-up prohibition; actual relevant source bytes were checked. The original frozen packet's retained artifacts and artifact manifest are unchanged, verified in `preservation.json`.

The outcome was recorded before reading any new author browser-refresh result. No further cases were run after the clean bounded pair. Original logs/results are preserved locally and byte-verified inside the compact `raw-renderer-evidence.tar.gz` archive.
