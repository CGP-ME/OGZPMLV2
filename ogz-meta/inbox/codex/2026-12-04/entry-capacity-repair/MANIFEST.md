# Entry capacity evidence manifest

Source: branch `codex/archive-legacy-env`; base `c2c687267ce8420988417770ffe4be310da1e4af`; candidate tree `891e0d462b63129d2511d2915f7868763f8d00c8`. Date: 2026-12-04. Kept to reproduce and repair ownership of the configured entry-capacity limit, using disposable isolation and explicit synthetic broker transport. This is verification evidence, not a new canonical trading specification.

| File | SHA-256 |
| --- | --- |
| `REPORT.md` | `d4af74174198741b69d6435eae2c7fab9048c9fdd83f59a753f910d090ce22fa` |
| `RESULTS.json` | `3b56f1de1613824f45d4a7790b5335ad5fbee4e6bfa88ef93339305cf40c3c17` |
| `fixtures/verify.cjs` | `3ed328899e6c977640fdbda905e82f0d435408c436810c32cdac74f8a87a47d9` |
| `fixtures/sources.json` | `d3d11553677fe8c7bf648b13ab8bd9efc29175d430aad3147a925540288fecec` |
| `REVIEW.md` | `f3d09fb283b8a4fa3cda42bbeedcbd767c85a6d12ab8400a71725a3883fadbd7` |

Production source identities:

- `core/OrderExecutor.js`: `0e53077a404db6d0d28675b526ce0c9a362678463e87e731a7f8e8e28bce32dd`.
- `core/TradingLoop.js`: `889793f7c446e201ba0fab66ae879d28871f71b047ce56905573d03466852105`.
- `foundation/ConfigLoader.js`: `455e9b32e0e7d9f047887e3da23c7fa5602c330505a6d66fee52f24ccf481a8f`.

Private pre-edit hashes, inherited patch, candidate construction files and complete logs are retained locally and excluded from delivery. Source payloads contain tracked JavaScript/JSON only; they are used solely inside isolation.
