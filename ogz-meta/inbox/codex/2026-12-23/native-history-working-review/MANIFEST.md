# Native-history independent review preservation manifest

Date: 2026-12-23. Source: independent isolated execution by astra_stop3_delivery_review.

Why kept: reproduce and audit the bounded native-history restoration / next completed-candle input review. The reviewer chose evidence independently and read no author outcomes. The final disposition is no reproduced blocker on the exact runner candidate; see README.md for behavior and limits.

Base commit: `641a8a8673309e8c33222ebb379a81b040abb2e7`. Candidate runner SHA-256: `876ff89af9ab297fa5389fde74ff7275a205ce90ed05416e388cd8e0c08cd6e3`. Final behavior evidence is `base-next-decision.log.gz`, `candidate-next-decision.log.gz`, and `comparison.json` (334 checks, 24 real analyses). Other logs are explicitly superseded setup/exploratory receipts.

The source payload may be omitted from the committed archive for compact delivery. Its digest remains below and in source-manifest.json. `fixtures/rebuild-source.py` reconstructs it exactly from published Git reads plus candidate.diff; this reconstruction was executed and matched the original digest. No private index is necessary.

All logs are synthetic isolated evidence; no operator credentials or runtime banks were copied. All compression round-trips were byte-verified. Only this review directory was written; production/shared documents, Git/index, runtime and external brokers were not modified. Parent delivered an unrelated confidence commit during review; all executed dependencies stayed pinned to the stated base.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `README.md` | 13346 | `2493c8d7927d69a20c7692e131b1ea7f9ee10d1fdbb478ec67419389b1702b30` |
| `base-consumer.log.gz` | 44849 | `353b3f0afd8d9df38ffbd8bde0585d6715c79b243609332c8c1f28d56e68d6ee` |
| `base-final.log.gz` | 36042 | `0a760ee2051f4796ef7fd6151530dfd557efd21f85a13f8c9644ad805ef16c18` |
| `base-next-decision.log.gz` | 45039 | `803db4f9804db286742859120e2412578b82836cc009fd79aaefadb4bd351504` |
| `candidate-consumer.log.gz` | 155465 | `215a1084de9ad90276de8217ad9622fc251f33417789b307ccee4a0901de01db` |
| `candidate-final.log.gz` | 146204 | `f2b2b5be2ea06750d72b0342c1d33c3f85826ddc4d40c6d9ab8d9369534724bd` |
| `candidate-next-decision.log.gz` | 155963 | `2cd64bc952d422bfd806a26438de2d90e19f638259184b020338e147f5737281` |
| `candidate-smoke-2.log.gz` | 5434 | `295791b295d55d2e80924c3d0e5d50b6c04408ee510bb6a0e811e754b6e9b15c` |
| `candidate-smoke.log.gz` | 5225 | `523f2f599cb094e8ec97060193b37cb78abc6184dc33abd0898bd2c89e4de298` |
| `candidate.diff` | 2993 | `58a7e014835a08d8010f2fc3f4957aa55e5f9a03e2a041111332d0094b5a9fcf` |
| `candidate.log.gz` | 5373 | `dc4a43aaa8f4d84a236aca214e0170adc352e604c9b79c22df7150776f01f2ea` |
| `comparison.json` | 24539 | `1289b07bb1bed40cf5e55cec1f95435883b07eaed7e631367cb961e0a0a4f994` |
| `fixtures/compare.py` | 6252 | `39b2068c64d3826f192cd9dbb87ab3e319613e942da3431d0f5af6806291a01e` |
| `fixtures/rebuild-source.py` | 2730 | `d429e8d63c60c536c9612db947f1b1f5a8d3d8a237bb7cd3f292c4190c7fcf09` |
| `fixtures/review.cjs` | 13231 | `6c035b615278e2e2cf0d0b315b283c20a905dc19963cd5c72620ab8d20ca9630` |
| `fixtures/source-variant.py` | 1859 | `560d3c77add389bb79ea96c91e0a77ed71e50fbe4f40d3a23f69d5605137fbb6` |
| `fixtures/source-variants.json` | 8600772 | `8d473e8b9c42218e0026bb59938372281c1809f07a3c03966b64d3df87ff893e` |
| `import.log.gz` | 4613 | `18345ec3efb4994908c7782714f98f4683e1eb96cd174f3d20ebf39a487ac211` |
| `preservation-before.json` | 1264 | `f1da4c01a95cb31a2dfff0a7c3db55c82a34c25befbae11bbfef603ca1831b3e` |
| `preservation.json` | 1167 | `b142185b2922a9082a6a0f11f11c9a5e5ce9ae541cf8ec2deaaa029d348bfe21` |
| `source-manifest.json` | 94405 | `93f100b3251568d2947282d94b9b8d4207d4650f4f84256c46b2449663dd552f` |
