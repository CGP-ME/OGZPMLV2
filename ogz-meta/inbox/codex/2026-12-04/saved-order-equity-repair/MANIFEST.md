# Saved-order equity repair evidence manifest

Source: OGZPMLV2 branch `codex/archive-legacy-env`, base `9c607a2e26a1380e62910ed2781959a66f06bd2e`; candidate tree `476ff9734bbfe37f0a11e2a24c068d867c174177`. Date: 2026-12-04. Kept to reproduce the saved-order receipt failure and verify the scoped producer/consumer repair without operator state or credentials. This packet is supporting evidence, not a canonical policy specification.

| File | SHA-256 |
| --- | --- |
| `REPORT.md` | `adf791298d4ac5a4304bd1c9ca9076b6f1435c033d1640e092efdee642496242` |
| `RESULTS.json` | `15ad864716737799cfd35e5c367a93ef151e89c6069497a97c2abe76d07912a1` |
| `fixtures/verify.cjs` | `ebe37e327992f322f0e54ef43915d2d6954ebab76e6ab6ebf6b05738f3b4da19` |
| `fixtures/sources.json` | `1c290116ee797cd423c32c1269378052285620afd8b5d45a29617a248be3b3b3` |

`private/` contains the pre-edit dirty-file identities, preserved inherited patch, full helper logs and candidate construction inputs. It is retained locally and excluded from delivery. Source payloads contain tracked JavaScript/JSON only, for reproducing the exact variants in isolation; they are not runtime configuration files.
