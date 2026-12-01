**Evidence manifest — 2026-12-01**

Source: read-only inspection of committed `b945efe24bd871c379488f3dcc0df92a95c0c8e9`, preserved inherited working identities, and 102 existing historical candle payloads read in place. Author: independent agent A. Purpose: establish which saved native-history candidates can support later configured replay and identify the missing prerequisites. This is preparation, not production or provider acceptance.

`FREEZE.json` is the authoritative delivery allowlist and hash manifest. Deliver only its `deliverableArtifacts` plus `FREEZE.json` itself. Do not recursively stage this directory. The parent owns review and any commit/push; this author performed no git mutation.

| Deliverable | Why kept |
| --- | --- |
| `README.md` | Compact conclusion, evidence qualifications, source requirements and concrete next acceptance plan. |
| `HISTORICAL-INVENTORY.json`, `INVENTORY.csv` | Necessary metadata, source paths and exact SHA-256 identities for the 102 inspected payloads; no raw candles or private HTTP records. |
| `CAUSAL-WINDOWS.json` | Explicit stock and separate conditional crypto history counts and windows. Threshold assumptions and limitations are included. |
| `CONFIG-CONTRACT.json`, `SOURCE-READ-LEDGER.json` | Committed configuration, inherited working differences, source identities and actual read ranges. |
| `ALIGNMENT-CONTINUITY.json`, `FINAL-BOUNDARY.json` | Ten operating-document identities, prior full-read continuity, tracked boundary and final committed/working distinction. |
| `READ-OPERATIONS.json`, `READ-RECOVERY-ADDENDUM.json` | Exact metadata-analysis commands/results, unsuccessful or truncated preliminary displays, and bounded recovery disclosures. |
| `inspect-history.py`, `analyze-windows.py` | Read-only metadata methods, with explicit input selection and arithmetic; no production imports or dataset generation. |
| `inventory-read.stdout.log`, `inventory-read.stderr.log`, `window-read.stdout.log`, `window-read.stderr.log` | Complete outputs of the two metadata analyses. Empty stderr identities are retained. These are not production-test logs. |

The following originals remain **local-only and excluded from publication**. They are preserved unchanged, not deleted. Their identities are recorded so the broad search and preliminary failures remain auditable without publishing a repository filename listing.

| Local-only file | Bytes | SHA-256 | Reason |
| --- | ---: | --- | --- |
| `DISCOVERY-PATHS.json` | 6,472,659 | `6dcd5a83c6cd2125064fbcaa118be199be4b630cd60cc0e1270e3adcbe83b9c5` | Broad filename/stat discovery, including unrelated private and archived paths; unnecessary for the compact delivery. |
| `DISCOVERY-CANDIDATES.json` | 79,055 | `1138633609b3545e1e87a459712652fbc1143c0a1dcb8dffad620f0f8ff9a89b` | Intermediate filename selection containing archived source-copy leads; final inspected paths are already in the inventory. |
| `DISCOVERY-HISTORY-LOCATIONS.json` | 30,129 | `d2e5fd79bd8af3de806715b9467741513d98b259e9c4aae841cba791db0b7635` | Complementary broad history-location search; includes unrelated runtime/private path leads whose contents were not opened. |
| `READ-ATTEMPT-01.json` | 3,883 | `4fe24b492c987e2136faa18f1270c45a509d0a725e36aa24c38b8961dc68cbe9` | Original unsuccessful configuration display receipt; the failure and recovery are disclosed in deliverable read operations. |
| `READ-ATTEMPT-02.json` | 31,136 | `0b8ae3af6f47acc5032b63a7c39be008e64f473f608011c523360a0b6343c70d` | Original oversized/truncated configuration display receipt; bounded recovered values are delivered in CONFIG-CONTRACT.json. |

Private payloads remain at their original paths. Hashing and parsing read their bytes; “metadata-only” describes these outputs, not an absence of input-content reads. No request headers, account data, credentials, raw responses or candle rows were copied into this packet. Prior technical freezes and the previous campaign-projection packet were not modified.
