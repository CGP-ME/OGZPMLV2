# TRAI independent research evidence manifest

Source: current working-tree code in `/opt/ogzprime/OGZPMLV2`, read-only Git metadata, the mandatory operating documents and authorized user-authorship spans identified in ALIGNMENT, and entirely synthetic isolated method checks. Investigator: `/root/walk_trai_source_first`, assigned as an independent Astra Max investigator. Date: 2026-12-01 UTC.

Why kept: this is the independent first pass before peer findings or historical architectural descriptions are compared. It records current behavior, exact source identities, complete isolated execution receipts, exposed limitations, failed fixture attempts, and unresolved policy. It is not a production repair, runtime acceptance, deployment or paid-review receipt.

| Artifact | Purpose |
| --- | --- |
| `REPORT.md` | Complete first-pass lifecycle report with caller/consumer evidence, demonstrated and conditional failures, correct boundaries, alternate paths, policy gaps and verification limits. Frozen by content hash. |
| `ALIGNMENT.md` | Parent-verified complete operating reads, exact ranges/hashes, branch/dirty baseline, current requirement span and incidental exposure disclosure. |
| `SOURCE-MANIFEST.json` / `COVERAGE.md` | Per-source SHA-256, full line count, credited read ranges, explicit unread ranges, truncation repairs and source drift check. Search/hash/import inventories do not count as full reads. |
| `source-reads.jsonl` | Append-only ordered source read-attempt metadata emitted by `read_source.py`. Five initially truncated attempts are disclosed/excluded by the coverage assembler; later reads repair them. |
| `GIT-RECEIPT.json` | Read-only branch/HEAD/tree/index/status evidence. Shared HEAD changed; examined source bytes did not. No independent remote fetch occurred. |
| `discovery-candidates.txt` | Initial filename discovery only. Contains irrelevant/historical candidates that were not read and are not covered by the report. |
| `search-receipts/` | Bounded caller/UI/launch searches with exact argv, timestamp, exit, full stdout/stderr. Negative findings are limited to these roots. Incidental backup signature is disclosed; not evidence. |
| `fixtures/` | Every exact authored fixture version, including failed first versions. All inputs are synthetic. No private data or real credentials are present. |
| `receipts/<run>/` | Immutable copy of executed fixture, invocation JSON, complete stdout and complete stderr. Fixture SHA and output hashes are recorded. |
| `read_source.py` | Read-only source-range reader; writes only the authorized read log. It imports no production module. |
| `run_fixture.py` | Invokes only the required isolation launcher, preserves full outputs/status, and applies no timeout. It never directly imports trading modules on the host. |
| `assemble_receipts.py` | Builds honest coverage and source identities; uses read-only Git commands with optional locking disabled. |
| `ARTIFACT-MANIFEST.json` | SHA-256 and byte count of all pre-freeze artifacts. Self and freeze marker excluded to avoid circular hashes. |
| `FIRST-PASS-FREEZE.json` | Freeze time, report hash, artifact-manifest hash, source-manifest hash and source/verification counts. No peer report had been read before freezing. |

There are six executed runs: `contracts-v1` failed on a fixture HTTP return-type mistake; corrected `contracts-v2` passed. `ui-contracts-v1` passed. `ingestion-v1` failed before import because its fixture used the wrong isolation marker; corrected `ingestion-v2` passed. `prompt-concurrency-v1` passed. Passing means the asserted contract observations reproduced, including observed defects; it does not mean production behavior is approved or correct.

ConfigLoader is a synthetic boundary in JS fixtures; canonical settings/internals are read as source data inside isolation, with synthetic mode/path inputs. Actual provider responses are bounded stubs, actual StateManager is used through its prototype without construction, UI rendering uses a minimal synthetic DOM, and ingestion uses synthetic files in the disposable namespace. Each fixture states its boundaries. The launcher excludes host state, credentials and networking. No providers, brokers, PM2, raw host trading imports, Jest, backtests or installations ran.

The parent owns review, CHANGELOG, staging, atomic commits and push. This manifest does not promote these inbox findings to canonical specifications. The frozen report and receipt contents must remain unchanged; later reconciliation should use a new artifact/version that references this freeze.
