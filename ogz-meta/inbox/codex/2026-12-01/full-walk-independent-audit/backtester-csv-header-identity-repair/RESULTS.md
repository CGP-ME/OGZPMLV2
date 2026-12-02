# CSV header identity author results

The one-page correction makes recognized CSV headers and row readers use the same trimmed, lowercase keys. Case alone no longer causes accepted native/Matrix fields to become zero or disappear, or signal input to produce no saved result. Case/trim collisions now reach the existing visible import error before any row is imported. Source and behavior evidence are frozen for independent review; this receipt is not a review verdict, commit, deployment or runtime claim.

Base: `92582b9784b6e3b0902b780f71cfbeb02eabc04a`, branch `codex/archive-legacy-env`. Page baseline SHA256 `ebe1634ed6905d02d23a383df017b0bf3cbeb01c4fdcd37e45e281d266a5ef58`; candidate `815acf62368a00c7008d74d4103afa6b8e1bd56f30c0d112d243c265124cdbcb` (51,382 bytes, 865 lines). Parent pinned tree `da3c2e007f9aed209c37a0c9f07848b9f15bad94`. `CANDIDATE.patch` and the exact before/current page fixtures preserve the change. This author made no git mutations; the parent staged the page separately.

## Exact source boundary

| Current page location | Change or retained consumer contract |
| --- | --- |
| `public/command-center.html:188–201,220–230` | Parsing canonicalizes header keys once; detection uses those same keys. Duplicate checking rejects names that collide after trim/lowercase. Null-prototype row construction remains intact. |
| `public/command-center.html:304–331` | Matrix input lookups use canonical keys; all projected camel-case properties, numbers, sorting and formulas remain unchanged. |
| `public/command-center.html:435–475` | Signal/SL/TP input lookups use canonical keys; existing signal and outcome behavior remains unchanged. |
| `public/command-center.html:275–283,376–433,478–548` | Routing, native/generic readers and metrics calculations are unchanged. MT4 recognition continues to use the existing generic reader. |
| `public/command-center.html:209–212,237–269` | Framed data-cell handling, quoted value decoding and legacy unquoted cleanup are unchanged. |
| `public/command-center.html:792–798,824–835,850–854` | Existing callback, visible-error return, save schema and direct saved-record reopen remain unchanged. |

All ten operating identities/counts were rechecked unchanged before editing and again at source freeze. Accepted complete/ranged reads were reused, as recorded in `BASELINE-AND-CONTINUITY.json`; no new full-reading claim. Fourth Shape, isolated verification/no Jest, source-first evidence, preserving inherited work and parent-owned delivery remain in force. Mercury was not called; any permitted clean-Astra review is a separate parent-owned result, not implied by this fixture.

## Actual verification

The complete unchanged before/current inline scripts ran inside `scripts/test-isolated.py`, using the previously owned synthetic DOM/FileReader/localStorage scaffold. Imports reached the registered drop handler, actual `handleFile`/FileReader callback, parser, format processor, save and render functions. Each saved result was reopened through the registered saved-run click handler in a fresh context. Rendering was exercised but stored as fingerprints to avoid repeated HTML dumps. No page function or return value was replaced.

| Attempt | Actual result |
| --- | --- |
| `runs/header-01` using `capture-run.py` | Launcher exit **2**, no child execution, stdout empty, stderr 144 bytes. The supplied `.csv` fixture suffix is outside the launcher's source allowlist. Original invocation, files and logs are preserved. |
| `runs/header-02` using `capture-run-02.py` | Launcher **0**, child **0**, failure `null`: **48 observations and 14 completed checks**. Full stdout 383,295 bytes; stderr 94 bytes contains the isolation notice. Source hash unchanged. |

Revision 02 only carries the identical genuine CSV text in allowed `fixtures/csv-inputs.json` and changes the fixture reader/capture filenames. Parent reviewed the full revision and independently checked decoded bytes before release. There was no launcher bypass, production edit, assertion weakening or worker rerun. `FIXTURE-REVISION-02.json` and `.patch` record that packaging correction.

| Supported observation | Before | Candidate |
| --- | --- | --- |
| Genuine native CSV, uppercase/mixed headers | Recognized as native and saved four rows, but net/fees became `0/0`, final balance `10000`. | All four header spellings match the original baseline's entire processed/saved record: net `3.7121000000005893`, fees `4.5`, final balance `10003.712100000002`. |
| Genuine Matrix CSV, uppercase/mixed headers | Recognized as Matrix but configuration identity/stop values disappeared; net/trade counts became zero. Lowercase headers also lost camel-case fields. | All spellings preserve the entire original projection/save, including net `3.71`, four trades, config fees `4.5`, stop magnitude `10`, canonical baseline `0.8`, and original generated name. |
| Synthetic signal rows | Ordinary headers yielded two outcomes/net `10`; uppercase/lowercase/mixed headers produced no saved result. | All spellings equal the ordinary result, including its existing long/short SL/TP outcome fields. |
| Synthetic generic/MT4 | Existing casing behavior already worked. | All spellings preserve original processed values, saved property names and reopen results. |
| `netPnl/NETPNL`, `Long/long`, trim/case and exact duplicate headers | Case collisions were accepted; exact duplicate was already refused. | Each collision shows the actual `importError`, writes nothing and retains the previously loaded/saved record. |
| Quoted cells and null-prototype keys | Prior framing behavior is the baseline. | Comma/tab/newline/doubled quotes, whitespace and mixed-case value content remain exact; `__proto__`, `constructor`, `tostring` are own data keys in null-prototype rows. |
| TSV and saved compatibility | Prior blank-line, apostrophe, quoted-empty-cell and saved-record behavior is the baseline. | BOM/trimmed quoted header and whitespace-only TSV record preserve the same two actual records; unquoted `'25'` still yields cell `25`; explicitly quoted empty cells remain distinct. An old valid processed native save reopens unchanged with no writes/migration. |

The 40 family/version/header references use 38 distinct imports because native original/lower header bytes are identical; those references reuse their actual observation. Eight collision observations and two TSV observations bring the total to 48. The additional cross-version old-save reopen is recorded separately. All callback errors were `null`; every candidate successful family import wrote the existing list and record entries and reopened exactly as saved. Full parsed values, projected data, actual saved JSON, errors, render identities and check names are in `runs/header-02/OBSERVATIONS.json`, byte-matched to the captured stdout payload.

The Matrix `configs[0].fees` remains `4.5`. Its pre-existing `summary.totalFees=0` is an unused Matrix summary placeholder; this task does not claim that the Matrix UI displays zero fees.

## Limits and exposure

This is actual complete-inline-script behavior with synthetic browser I/O, not a real-browser/CSS/external-script or real-storage test. Genuine native/Matrix CSVs came from this author's frozen stop-receipt nonzero run and retain their original hashes; this task did not re-execute trading or prove fees anew. Synthetic signal, generic, MT4 and collision inputs prove only the named viewer boundaries. Header transformations leave all post-header bytes unchanged.

No financial/date/schema/default/storage policy changed. The pending generic money-format decision remains unresolved. Already saved records that were misread by the old parser are not repaired or migrated. No new aliases, format requirements or validation beyond header identity/collision handling were introduced.

Prior exposure includes this author's earlier framing and money-contract work, its owned browser scaffold, and the named genuine CSVs. Current page source governed this correction; no independent reviewer packet was read. A general preference memory lookup was used for scope/correctness rules, not technical claims. Prior frozen packets remain untouched. No provider, real state/credentials/banks, Jest, worker campaign, PM2, shared CHANGELOG/register or git action occurred in this lane. Parent pin/reviewer artifacts are excluded from the explicit author freeze.
