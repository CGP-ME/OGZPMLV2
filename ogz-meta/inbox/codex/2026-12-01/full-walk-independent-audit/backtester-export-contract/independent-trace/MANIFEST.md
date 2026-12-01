Source: committed Git object `7466d8fbc224a494e29d8212f35e8bacc6bc617c` in `/opt/ogzprime/OGZPMLV2`.
Date: 2026-12-01 UTC.
Author: aligned seat `/root/backtester_independent_a`, independent bounded CSV contract trace.

Kept because the actual native exporter and two retained consumers produced reproducible contract failures. `REVIEW.md` gives the disposition, reachable source evidence, contrary evidence, repair boundary and unexecuted limits. `SOURCE-MANIFEST.json` pins all 38 source restorations; `ALIGNMENT.json` and both custody files preserve governance and inherited-source receipts. `PROOF-CHECK.json` records 22 observed assertions about this case, not a broad test-suite pass. `FAILED-READ.txt` preserves the unsuccessful state-artifact read.

`fixtures/native-roundtrip.py` is adapted from this seat's already frozen terminal fixture, with dependencies repinned to the current commit. `fixtures/consumer-roundtrip.cjs` runs the actual unchanged browser inline program with browser-boundary shims. `run-roundtrip.py` invokes only the mandatory `scripts/test-isolated.py` launcher. `runs/native-partial-roundtrip/` retains full launcher, native worker and consumer outputs, the isolated artifact archive, synthetic inputs/settings and actual report/CSV. The timestamp-converted input control is explicitly counterfactual. Phase 10's failure and the browser exception are findings, not discarded attempts.

This is a local evidence packet under the parent's explicit no-commit/no-push assignment. No application patch is authored here. Existing packets remain frozen. Parent owns any repair, review and delivery. `FREEZE.json` seals every packet file except itself; its external SHA-256 is reported to the parent.
