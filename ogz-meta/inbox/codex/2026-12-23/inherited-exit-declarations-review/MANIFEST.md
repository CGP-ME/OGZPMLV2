# Inherited invalidation declarations: preservation manifest

Date: 2026-12-23. Source: independent Astra review by astra_stop3_delivery_review.

Why kept: reproduce the exact settings-only change through contract creation, frozen-policy creation, real position open/save/load and exit consumption; preserve the distinction between new candidate contracts and existing position instructions. Full behavior, source citations and limits are in README.md. No author result packets were read.

Base: `ed36aad3632a293932d3e20b154afa51e67c8766`. Candidate settings SHA-256: `f58e12cd26a56b84b3c43fd5cf7e8e9b709831af7efbfab4e118ebbd18290a26`. Final evidence: base-final.log.gz, candidate-final.log.gz, upgrade-final.log.gz and comparison.json. Earlier logs are superseded setup/exploratory receipts, disclosed in README.

The full fixtures/source-variants.json payload may be omitted from the committed archive. Preserve its digest and source-manifest.json; fixtures/rebuild-source.py reconstructs it exactly from the published base plus candidate.patch. That reconstruction was executed successfully. No private index is required.

All logged positions/credentials are synthetic. Compression round-trips were byte-verified. Concurrent parent changes to working source are recorded in preservation.json and excluded from pinned execution. The reviewer wrote only this assigned directory and did not mutate production/shared documents, Git/index, runtime or brokers.

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `README.md` | 12190 | `de63614547eea77f1467de756ac920baf2bce837bd3bdf0ae4a08e372e358ce3` |
| `base-complete.log.gz` | 10486 | `784844634c432fa0db9204578c4ee294b352afb4c1b04f95faf416063f61a7c1` |
| `base-final.log.gz` | 11310 | `d0969560b0d423362a21441147e91c18a929cc0658daa32a94bee6ece13b6695` |
| `candidate-complete.log.gz` | 10132 | `11769952c2b21af0ae1a8eb201633f071e569b409f2c3596c5ddefd9439bc334` |
| `candidate-final.log.gz` | 10858 | `9aac3d061824eac71a91e7ea29f942196e324645868db4641b09965388e52eaf` |
| `candidate.log.gz` | 789 | `13053e2e12c052f6ee97566b27d8ea21e3a60806e7f7362b80506be847c1cd4f` |
| `candidate.patch` | 2381 | `8578f519b86367ae3e8426c9504b4a3bbe695dbb7a345795b81f8a9939e6067f` |
| `comparison.json` | 43298 | `e06f8a19d19581cb5d0a1d34a8820427defeb62793a9357947bb735343c8049c` |
| `fixtures/compare.py` | 5763 | `16e0facff5228f4bd4e4c4c24fe0ea70ce6bef45bc07a3b4ed1ffca48eec9a21` |
| `fixtures/rebuild-source.py` | 2797 | `bcbe2133ff83935ff542aebefe6e573d7065459cc3ee33e55bb1458abf6cab40` |
| `fixtures/review.cjs` | 7902 | `629c0791af9d584b38aa10433ebdff0963f60331dc663007f06ef7a35117bc61` |
| `fixtures/settings-variants.json` | 384280 | `40ed9e6faa66d11a7a4b1d0f0aebda33fe5414eb49a2eb66c59b254b4a05260f` |
| `fixtures/source-variant.py` | 1859 | `560d3c77add389bb79ea96c91e0a77ed71e50fbe4f40d3a23f69d5605137fbb6` |
| `fixtures/source-variants.json` | 8538988 | `13318513eed84881af4cf18eb2c677c2b715cb6c46184ce063a56241e0b322a3` |
| `preservation-before.json` | 705 | `b2cec7a4ed20cbe4223b9d5145e4169e03b6effdb114e01fdc17d90cbfb61587` |
| `preservation.json` | 1704 | `3ea565b9003b22248deedc2337f05e03798c87dfbd808ba42bb7c1ed15d14b73` |
| `source-input.json` | 1909 | `f70e757c79ebb636273b5a7c0d34d52bd1f74ee99f2b49ae2fb0c8d7a0ab2798` |
| `source-manifest.json` | 94409 | `eba8fe7b66f5bdf17d0d45dbe515b6b504300c22b849cf2bbe9f7b5f177184ff` |
| `upgrade-complete.log.gz` | 13526 | `6d1768428fc79d54c870b19e2d61a21f5f9a56de8cf76f21b907c92cecf3f2e1` |
| `upgrade-final.log.gz` | 14387 | `18724c7e4a9d8771f9ed7f256673dbaa95a46f3e46fb8823868630321632b7fe` |
