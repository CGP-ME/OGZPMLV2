# Activation evidence manifest

Source: actual paper processes, authenticated local dashboard and persisted records after delivery of `c898a22d1849e4fda5e735781712e3784868e6f3`. Date: December 9, 2026, fixed capture through 22:56:45 UTC. Kept to distinguish loaded source/configuration and preservation from isolated/replay mechanism proof.

Published files include no raw account identifiers, credentials, state or bank contents. Local-only files are retained for independent inspection; the verifier is a capture-specific checker and requires those private artifacts. It is not a standalone replay or a general all-services configuration validator.

| Publication | File | SHA-256 |
|---|---|---|
| Published | `restart.json` | `302cf8718e09537ba80a35f322fee15d735e7da5cec2083faec6073eb2663872` |
| Published | `log-windows.json` | `fe6248f161cf257dda1ca67b1cc11b2ab72994a9539155100b70264da0bdd74a` |
| Published | `dashboard-observation.json` | `f8425b464856352b8b180d49719490f336155718f264ad46d003aca420616a60` |
| Published | `runtime-verification.json` | `b18fae3fb8dbc2a0d1b406ee03736b790917981765405ff5c2ba2921c432abdc` |
| Published | `fixtures/capture.py` | `a2b648e9e2851d20a4fbc331582332b6a3d74a1f82f2e751ed40b7517757eaf3` |
| Published | `fixtures/capture-log-windows.py` | `db3f44f09f1b34b0a9cf4bf6ab419de965043d105e294b4078d45b1db2b368ff` |
| Published | `fixtures/observe-dashboard.cjs` | `414c32c798da0341deb146fdffcb060a5d35f5d5a611c0ab91abbcdc54267f6f` |
| Published | `fixtures/verify.py` | `8f5c3160868fc1a1835199cadd1aa75ba41e6b5f9398a4bdf97cad1c5ddd52a0` |
| Private/local | `before-boundary.json` | `751a444e5498b05b5e4e2426749e5b9ae9763c440cb83dda882195547803a55a` |
| Private/local | `after-boundary.json` | `daaa1940d9475148e0b12320ed43a59a77e5c6781da59e7571e2a64c34d57d35` |
| Private/local | `final-boundary.json` | `b3505450f1db77b8a78a01087f16fedc8dbf62d3c88604fded113955bc2c6c84` |
| Private/local | `private/before-source.json` | `24b1d34bda3812e4db3b1ee081f5f268c68c3a5ed29ebb19026edc3f1a67ccd5` |
| Private/local | `private/final-source.json` | `24b1d34bda3812e4db3b1ee081f5f268c68c3a5ed29ebb19026edc3f1a67ccd5` |
| Private/local | `private/matched-autopsy.jsonl` | `6ed9bdfb447debabb2dc91ef0cfb2b2a62ca2c201ad70712bb187949679433ed` |
| Private/local | `private/dashboard.json` | `7eaff478a558d35dac2f73f71a0d4b2fdfa2025b274e76dcb79864e30dccb25a` |
| Private/local | `private/before-journal.json` | `9f018e8192ef5825b9c77f2ad60dc8854d81e28e319d9741936cb50af5fae431` |

The log-window manifest pins eight raw service stdout/stderr captures kept under private/. It includes only paths, offsets, sizes and digests, not their contents. Boundary files and source manifests remain local. The restart receipt names the source delta from the earlier activation; it does not bless unrelated inherited modifications.
