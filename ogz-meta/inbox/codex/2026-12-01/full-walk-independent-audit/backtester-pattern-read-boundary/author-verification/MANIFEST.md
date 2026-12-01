# Supporting evidence manifest

Source: author-side verification by `/root/backtester_independent_b`, 2026-12-01 UTC. Proposed/final tree `acd7c6d4d613df363d278938636bb1f8574348cc` against base `d1e246eee66aac7653cdf5c54dbfb493445f6f10`. Retained to support separate independent review of the backtest learned-bank consumption boundary while preserving current-instance harvesting. It is not an independent verdict or canonical specification.

| Paths | Reason retained |
| --- | --- |
| `REPORT.md`, `BEHAVIOR-RECEIPT.json` | Concrete producer/consumer evidence, actual method/native results, 80 reconciliation checks, failures and material limits. |
| `final.patch`, `FINAL-SOURCE.json`, `source/final/` | Reviewable final five-file production diff and exact bytes; unchanged from the proposal after verification. |
| `candidate-proposed.diff`, `source/base/`, `source/proposed/` | Exact source used for the comparison and restored dependencies. |
| `SOURCE-BEFORE.json`, `RESTORATION.json`, `SOURCE-DRIFT.json`, `READER-SEARCH.json` | Governing/source identities, exact source restoration, caller search, inherited-work custody and prior-freeze checks. |
| `fixtures/`, `methods-template.py`, `native-template.py`, `build_fixtures.py`, `execute_probe.py` | Reproducible isolated synthetic methods/native probes, including every failed fixture version. |
| `methods-v1/`, `methods-v2/`, `methods-v3/` | Complete commands/transports/artifacts for two fixture failures and the final successful four-case matrix. |
| `native-v1/` | Two real 360-candle native replays, synthetic banks, reports, logs and observer results with harvesting off/on. |
| `reconcile.py` | Read-only analysis of retained synthetic outputs, separate from runtime imports. |
| `FREEZE.json` | SHA-256 and byte-length inventory of every other packet file. |

Inputs, banks and credential strings are synthetic. Configuration variations exist only in the disposable test snapshots and are retained as per-case deltas. Raw native evidence stays private in this inbox. No host bank, state or credential was copied. Parent controls any delivery and independent review exchange.
