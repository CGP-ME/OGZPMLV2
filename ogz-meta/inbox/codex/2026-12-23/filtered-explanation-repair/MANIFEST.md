# Evidence manifest

Source: current production files in `/opt/ogzprime/OGZPMLV2`, the three pinned baseline blobs from `1b1424400f52c8b7eeef1b9dad0cee8bb1903073` (verified identical at review base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`), and isolated executions of those source bytes. Date: 2026-12-23. Owner: `/root/astra_stop3_source_repair`.

Kept to establish the causal reproduction, exact three-file candidate, unchanged selection/execution semantics, real customer-consumer behavior, and explicit evidence limits for the authorized filtered-candidate explanation repair. This is author evidence awaiting independent review; it is not a production activation receipt.

| Artifact | Why retained |
| --- | --- |
| `README.md` | Concise author disposition, scope, commands, contrasts, separate inherited regression and limits. |
| `candidate.patch`, `source-identity.json`, `source-freshness.json` | Exact source-only change, before/after identities, review-base equivalence and final freshness comparison. |
| `start-identity.json`, `preservation.json` | Shared workspace provenance and preservation limits, including concurrent parent work. |
| `family-before.json`, `family-after.json`, `comparison.json` | Actual producer-through-consumer receipts and all 17 semantic comparisons. |
| `family-before-attempt08.*`, `family-after-attempt02.*` | Final successful commands and complete stdout/stderr. |
| `fixtures/family.cjs`, `fixtures/frontend.cjs`, `run-probe.py` | Reproducible scenarios and real frontend consumers, always launched through required isolation. |
| `fixtures/source-before.json`, `prepare-source.py` | Minimal hash-checked reverse edits to reconstruct the baseline inside isolation; no copied checkout. |
| `inherited-regression.json`, `live-report-regression*`, `fixtures/regression-before.cjs` | Identical pre-existing 28-pass/1-fail LiveReport classification gap on baseline and candidate. |
| `reproduction-before.json`, `fixtures/reproduce.cjs`, `reproduce-before-*` | Initial independent reproduction and setup history. |
| Other `family-*-attempt*` logs and commands | Transparent fixture-development history; superseded by the explicitly named final runs. |
| `artifact-manifest.json` | SHA-256 and byte size for every retained packet file except the manifest itself. |

No secrets, live state, journals, learned banks or broker responses were copied into fixtures. Synthetic histories/configuration contrasts were confined to disposable isolation. Existing packet history is preserved. No evidence promotion or publication has been performed by this author.
