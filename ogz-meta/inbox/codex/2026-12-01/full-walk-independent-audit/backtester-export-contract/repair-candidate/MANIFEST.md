Source: committed `7466d8fbc224a494e29d8212f35e8bacc6bc617c`; two-file candidate tree `a7e7591b7a18ca3680b50ace8cdae997f0d903e5`.
Date: 2026-12-01 UTC.
Author: aligned seat `/root/backtester_independent_a`.

Kept to provide an inspectable native CSV producer/importer correction and actual before/after behavior proof. `REPORT.md` gives behavior, evidence, precision limits, separate Phase 10 boundary and independent-review status. `SOURCE.json` pins the source and all restored dependencies; `candidate.patch`, `base/` and `candidate/` preserve the exact two-file change. `fixtures/` and `run-roundtrip.py` provide the bounded isolated reproduction. `runs/native-partial-roundtrip/` contains full outputs and synthetic artifacts. `ALIGNMENT.json`, `PARENT-DRIFT.json` and custody receipts establish source custody. `PROOF-CHECK.json` summarizes actual verification, not a whole-system pass.

All tests/imports ran through the mandatory isolation launcher. The native full-run exporter is executed; the same actual native rows are also re-exported by the exact committed exporter for a controlled before/after comparison. DOM/FileReader/localStorage shims are limited to browser boundaries. Fee and execution methods are not mocked or rewritten. The baseline importer exception is deliberately retained.

No application/index/runtime change, commit or push is authorized to this seat. Parent owns independent review and delivery. Earlier packets remain immutable. `FREEZE.json` seals every artifact except itself; its external hash is sent to the parent.
