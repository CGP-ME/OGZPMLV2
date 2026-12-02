# Independent Astra review — stock fee selection

Reviewer: resumed `/root/backtester_independent_a`, independently inspecting the pinned source under Trey's clean-Astra Mercury exception. Before release the parent checked the recorded complete bootstrap/rules/Doctrine/Rulings/Mercury reads, recovered truncations, exported memory rules and 24 current governing/configuration hashes. Missing historical paths and prior technical exposure were disclosed. No wholly blind review or panel consensus is claimed.

Question: “For stock backtest fee-profile selection through backtest.sh and backtest.ps1, how does this fail or cost me money in production?” Context supplied: the user requirement of zero stock commissions unless a fee option is selected, source identity and the exact three changed files. No author execution results, diagnosis, preferred fix or desired verdict were supplied.

Base commit: `4db2fe6bf0eee3e1ac1d1dd0dbbe74ca2ed0bee5`; base tree: `f5ccf9a7f54478e80e030fdc873e8fb244eedbaf`.
Candidate tree: `7e49d845a8f68674c76eb1f0d9f82ee399ae14c6`.

## Complete technical disposition

**Verdict: no_break_found for the scoped source review.** The reviewer found no reachable defect introduced by this candidate in stock fee-profile selection through the two launchers. Source supports a zero-commission stock default and explicit selection of the existing commission profile.

- Both launcher paths preserve default and explicit selection. Candidate `backtest.sh:15,21,90,108` defaults to zero, parses the option, displays it and forwards it. `backtest.ps1:16,76,94` supplies the equivalent parameter, display and forwarding. All declared presets use the same TSLA stock file. The base selected `ttp_real` without an explicit option.
- `tools/single-backtest.js:46,105,130` parses, requires and forwards the profile. `tools/backtest-worker-env.js:106–129` resolves the name, verifies stock/crypto applicability and records it in the descriptor. The child's environment allowlist carries operating-system necessities and descriptor location, not ambient fee settings.
- `foundation/ConfigLoader.js:994–1008` applies tuning first and the fee profile afterward. Single-runner later overrides contain strategy/direction selection only; descriptor application finishes construction at line 1302. No later launcher override reinstates nonzero commissions.
- Candidate `config/settings.json:1544` makes `zero` a percent model with commission leaves explicitly zero. `core/FeeModel.js:49,119–123` reads the resolved values and preserves a zero rate. `core/StateManager.js:1280` uses the model for entry fees; `core/OrderExecutor.js:2259` uses it for simulated exit fees and forwards amounts to fill accounting and recording. `core/BacktestRecorder.js:203` consumes execution-owned fees and allocates the original entry fee across closed quantity rather than selecting another profile.
- The unchanged `ttp_real` definition is $0.005/share with a $0.75 order minimum, enforced by `core/FeeModel.js:126`. These are configured assumptions, not fresh provider-rate verification. Unknown profiles are rejected by `foundation/ConfigLoader.js:4573`; empty choices fail the runner requirement; crypto-only profiles fail the stock applicability check before child launch.
- Both stock profiles retain slippage of 0.0005, applied separately to simulated prices by `core/OrderExecutor.js:3769`. Zero commission does not mean every execution cost is removed.

All references describe the pinned candidate, not unrelated working-tree changes. Traced descriptor, configuration, fee model, execution, state and recorder consumers are byte-identical between base and candidate.

| File | Candidate blob | SHA-256 |
| --- | --- | --- |
| backtest.sh | cef8308c1ac5a3cce8a0cc6960b41fe96e66289c | 3b4861783aaecef5fcf3245eb403112d1b8108c867d71cbb810359664f1da369 |
| backtest.ps1 | 9f17a7d608e87a38409bcc700c0b92191551e269 | 1066587f90ea5720c9858a9f2ed3929c389a4bbfefb0f9274e45d58d9dc8c6bf |
| config/settings.json | c759b242942a5bd83beea8ad17268102e421a476 | da485db8199bc9124ab702bb14fc12dd78a2b0a8ca4a70581265099e5388592b |

## Limits

The reviewer ran neither launcher, PowerShell binding, child startup nor native trade lifecycles. Source review does not establish actual fee totals, report/state reconciliation, available input data or runtime success. The parent's separate isolated receipts supply the bounded behavior evidence. Alternative entrypoints and unrelated inherited fixes were outside this candidate review.

The reviewer disclosed previous fee-allocation, terminal/interval admission, Matrix, CSV, saved-result and native replay work, and historical bootstrap exposure including a stock-fee example. It read no author outcomes or other reviewers' findings for this candidate. There were no reviewer edits, Git/index mutations, probes, provider calls, runtime operations or delegation. The parent read the complete verdict before delivery. No Mercury run or fresh RAG context is claimed.
