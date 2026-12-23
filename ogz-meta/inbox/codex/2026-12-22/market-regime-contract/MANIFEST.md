# Evidence manifest

Source: current VPS checkout `/opt/ogzprime/OGZPMLV2`, branch `codex/archive-legacy-env`, HEAD `c652b6e95458336dffddf9153fc762eeb2b70efa` plus the bounded MarketRegime candidate. Date: 2026-12-22. Author: aligned Astra source-repair subagent, under parent-authorized file boundaries.

Kept to make the independently reproduced detector-to-strategy contract, the exact candidate and the limits of isolated verification reviewable. This inbox evidence is not canonical RAG admission or runtime activation proof.

- `README.md`: source chain, before/after behavior, exact commands, disposition and limits.
- `fixtures/market-regime-contract.cjs`: synthetic inputs and actual production-method assertions; allowed only through `scripts/test-isolated.py`.
- `before.log`, `after.log`: complete run output including per-case and source-hash receipts.
- `before-command.json`, `after-command.json`: exact command arguments and inner exit codes.
- `setup-failure-01-*`, `setup-failure-02-*`: complete failed fixture-setup output and commands, preserved rather than omitted from the record.
- `comparison.json`: extracted paired results and actual confirmation receipts.
- `candidate.patch`: exact production diff supplied for review; no staging or commit was performed by this agent.
- `source-manifest.json`: baseline/candidate source hashes, fixture/output hashes, checkout identity and preservation checks for all eleven inherited tracked dirty paths.

No real market feed, operator state, learned bank, journal or credential was copied into the fixture. The historical `before` receipt predates the candidate edit and is labelled as defect reproduction; its zero exit code is not a correctness verdict.

Delivered packaging hashes:
- `README.md`: `25a5692ad3865735b42f32fa46f4557849b23fbced2c80dc83a226ce25865524`.
