# Evidence manifest

Source: root-authored, actual isolated before/after executions on December 1, 2026. Kept to reproduce the difference between parsed data and a later path read, identify the exact one-file correction and preserve review limits.

`BASELINE.json` and `SOURCE-PIN.json` identify committed dependencies and the staged source tree. `fixtures/source-snapshot.json` contains only committed source/configuration from the baseline; it restores those copies inside the mandatory disposable isolation environment. It does not contain .env, credentials, runtime state, journal history or inherited working edits. `fixtures/observe-parity.cjs` creates all data and the one journal fill synthetically. Both run folders preserve complete commands, stdout, stderr and exit receipts. The snapshot includes the old parity source for a faithful baseline; candidate execution keeps the matching staged correction.

No timeout, Jest suite, provider call, worker/strategy execution or bot activation was performed. Exact raw source/input/output evidence takes precedence over narrative. The independent reviewer first freezes the source assessment before author evidence is released.
