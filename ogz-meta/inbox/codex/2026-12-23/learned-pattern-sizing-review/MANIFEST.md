# Evidence manifest — learned-pattern sizing independent review

Source: six-file candidate pin SHA-256 `2ccc12a07765cb4e364531901335eeea431bdd59eac895fd4b6eb32b4a4a32fb`, candidate patch `533d6e15e76ae2fe9a9ab8057ae5e1ac6cd2902ed8cdee3485ee7d76a6f1997f`. Date: 2026-12-23. Kept for independent source/behavior review of customer-configured learned sizing from retained completed outcomes through actual entry and its saved explanation.

Disposition: CLEAN_SCOPED, 32 distinct isolated cases, 587 satisfied checks, zero failed checks. This is not runtime or calibration proof. The unchanged backtest harvest-only restriction is explicitly retained.

Compact delivery excludes `fixtures/source-variants.json` and `frozen-source/` reading copies. The exact encoded payload SHA-256 is `a0480936e715ae70ac56b741915fede2cfdb3126d55be751a3aa88e83cc4485d`; `rebuild-source.py` reproduces it from the recorded Git commit plus retained patches without Git/index or production mutation. Successful reconstruction and all 181 file hashes are retained.

`exploratory.tar.gz` preserves superseded probe output including the child pipe truncation. `descriptor-before-clock.log.gz` preserves the execution refusal caused by the missing fixture replay clock, and the corrected isolated case is in final receipts. `fixture-before-clock.cjs.gz` and `fixture-identity.json` identify the exact fixture versions used. No operator credentials or real learned banks/journals are included.

| Artifact | Bytes | SHA-256 | Why kept |
| --- | ---: | --- | --- |
| `README.md` | 12535 | `b0bcb196d0f060450852d639c7c5a88401a17de939c99484b6a74e801960b9af` | Source reconstruction, reproduction or review accountability |
| `candidate.patch` | 20814 | `533d6e15e76ae2fe9a9ab8057ae5e1ac6cd2902ed8cdee3485ee7d76a6f1997f` | Source reconstruction, reproduction or review accountability |
| `commands.json` | 29071 | `3717e74978b8f7ac518b6b295f96c1a71d8f12d225b57151875b38c3ef93fafb` | Source reconstruction, reproduction or review accountability |
| `compare.py` | 12771 | `8d288c0107a42a61414d6531af0b535940ca37fa9268e2f5973cde661ee738ca` | Source reconstruction, reproduction or review accountability |
| `comparison.json` | 214640 | `5bfc16ed304d87f0c400ba19e6e180469ea9a2de7d64ab22e1aa91ca2756e621` | Source reconstruction, reproduction or review accountability |
| `descriptor-before-clock.log.gz` | 12052 | `a5dc99000cbbdff33f570bdac137aafa7e154799561fc3bad0b59a0b1554a20f` | Source reconstruction, reproduction or review accountability |
| `evidence/base-baseline.log.gz` | 15501 | `97c203fb5f1104131345f795349767d5802af67385fdce7e316c212dc2e1479c` | Complete independent execution evidence |
| `evidence/base-ranking.log.gz` | 19860 | `baa65f20150e0581924a2d015866be5b799d131a85cc33029c4096e77740aa80` | Complete independent execution evidence |
| `evidence/base-tier2.log.gz` | 15502 | `5b06a28d19e6c0917e8db84a0551f7c0c347ab5791d2272f3ba048b0f305de68` | Complete independent execution evidence |
| `evidence/candidate-aggregate-at-cap.log.gz` | 13674 | `b9eb01430220d7cdf2a587d3aed1f67f25bbc8293bbf91c691cc991b057c916a` | Complete independent execution evidence |
| `evidence/candidate-aggregate-remaining.log.gz` | 20139 | `fcf53062cbf46ac4e3acd7b2850a3cd637773dbe106301808fce75d9a96f9a5f` | Complete independent execution evidence |
| `evidence/candidate-baseline.log.gz` | 19126 | `9dc914dd88d80e44ba596f4a6ec5e7c6d0ae08c2db9cc08761ff7e2ff89d8a75` | Complete independent execution evidence |
| `evidence/candidate-below.log.gz` | 19290 | `2341824be5e055451300b5b753fd2cf50c23d3778c68515033da940d929d0a29` | Complete independent execution evidence |
| `evidence/candidate-boot-capacity.log.gz` | 819 | `76c97d96de4f826a80d56b9754de9c65efe0177e6bd305c24c5fab6cf7dd238f` | Complete independent execution evidence |
| `evidence/candidate-boot-missing.log.gz` | 791 | `5e8aadc5b80f8a434b264614657e8071ce465f2eb2e3db495bfeee39f9f7ad4a` | Complete independent execution evidence |
| `evidence/candidate-boot-tier-order.log.gz` | 810 | `5f5cdbc511e4f6af534b06772c368c002aa02cad18bc2d79340d1dd1014e2b1f` | Complete independent execution evidence |
| `evidence/candidate-breakeven.log.gz` | 19429 | `94c80bae4c5783c824a9e74a625ba1b8774e58a3fc0bb03aad80f8e42883e929` | Complete independent execution evidence |
| `evidence/candidate-descriptor-invalid.log.gz` | 1197 | `c4342b5727f51c385a1656a9c2b239544b65904a9c46280225374d949b654f97` | Complete independent execution evidence |
| `evidence/candidate-descriptor.log.gz` | 17364 | `83ad6038a14be4a375896f00c4db050e79924030066fadb9915443dfb65daa34` | Complete independent execution evidence |
| `evidence/candidate-empty.log.gz` | 17268 | `f3dab3b1e6091c0ace20e811533c9c152eb62314349346285646f058c929825a` | Complete independent execution evidence |
| `evidence/candidate-hot-save.log.gz` | 21483 | `139425926ad2a05b046ca3018cb94765a9f49ee867185036b5f8aa7af70003e7` | Complete independent execution evidence |
| `evidence/candidate-insufficient.log.gz` | 19269 | `5ac9dc2da990bbe60f813a1b0bfc69fe38e8b159a62f17f607ef87fc4f13f510` | Complete independent execution evidence |
| `evidence/candidate-invalid-saves.log.gz` | 8136 | `cf194223f906e85b2c9d7c405856a29baf87e6b1cd632a2b4186e79004f3b7b4` | Complete independent execution evidence |
| `evidence/candidate-large-boost.log.gz` | 19666 | `87af7c8cdd6769e13ff31eb8c06b52b2552a93b2020343c1815bfcfd5fba1ab4` | Complete independent execution evidence |
| `evidence/candidate-legacy.log.gz` | 19263 | `be31b9d2167931e69ce5f11456492ef0677a25d7d7c692042166b69461711382` | Complete independent execution evidence |
| `evidence/candidate-no-features.log.gz` | 9184 | `6ac82a4425791482747dccf7ca972a6c222f99ef321dcd0fca213877ba242347` | Complete independent execution evidence |
| `evidence/candidate-no-memory.log.gz` | 9142 | `74f407e6e842d521533cd8e1a982e28f4a92ad1588d7048d6e15fc22e8c6f424` | Complete independent execution evidence |
| `evidence/candidate-opposite-history.log.gz` | 20101 | `7c1ce0de20f267862a1cde1ba2a4182aef1cbe7381d2186285a1f81081a6d7a1` | Complete independent execution evidence |
| `evidence/candidate-other-schema.log.gz` | 17578 | `4b4bcaf32f61822fb61f2eec24a2456ff80a96d116f4aebc33ec873dbeaaf3f8` | Complete independent execution evidence |
| `evidence/candidate-other-scope.log.gz` | 17606 | `3aa68b40521fc4001da1201459404f699188a7d3f78d02f11ad27e617a8d9b02` | Complete independent execution evidence |
| `evidence/candidate-other-strategy.log.gz` | 20169 | `33af5c0c290f31f4ea832e2615b104ad882303552cdb943d9035c68c2e3812df` | Complete independent execution evidence |
| `evidence/candidate-ranking.log.gz` | 24256 | `39aafad5dfb2f7713bdfbd10c97f1da377aed645d8e00abf072242a20bf7a91a` | Complete independent execution evidence |
| `evidence/candidate-retained-window.log.gz` | 22046 | `73a1f0fe263e50741a17506ca9eeeacfb97f3bf01b885865d0add7d13c60f867` | Complete independent execution evidence |
| `evidence/candidate-short.log.gz` | 20282 | `ec7012efe4847137fac0b364848ed5b802f1a24b7ad06b58c49237e9cf3a3222` | Complete independent execution evidence |
| `evidence/candidate-similarity.log.gz` | 9853 | `06f2324dedb54457665936c2decde583074d5f0803dc631489bd4e751946ba53` | Complete independent execution evidence |
| `evidence/candidate-tier1.log.gz` | 19469 | `50cc1b7f807e736e4844af700b4ae63c141f0460ffc9f9d81d281cd4242e0d55` | Complete independent execution evidence |
| `evidence/candidate-tier2.log.gz` | 19455 | `e0612fef2136fc2b8b050bab9630f74319f3cc40a7b99e9cdfff0a3fc4cdab85` | Complete independent execution evidence |
| `evidence/candidate-tier3.log.gz` | 19456 | `5adb8f094784bd98ef2186be10d9c941a30d258ba30bafe7946afe9062c1a8be` | Complete independent execution evidence |
| `evidence/descriptor-clock-rerun.log.gz` | 17364 | `83ad6038a14be4a375896f00c4db050e79924030066fadb9915443dfb65daa34` | Complete independent execution evidence |
| `evidence/receipts.json.gz` | 383347 | `f04080f7e061f068fd59b5cec6a2c64e4e7d6ed91e9985c89abc36339524d1a3` | Complete independent execution evidence |
| `exploratory-manifest.json` | 3910 | `1152ae59249dca97cb7f31c52223397bbf23be023a2f96a6339d3a55e5d13b90` | Source reconstruction, reproduction or review accountability |
| `exploratory.tar.gz` | 545496 | `52a4174f9d1109222c48d831860da40c59223717cc775e321883e6de598f6f55` | Source reconstruction, reproduction or review accountability |
| `final-run.log` | 981 | `91ce82115aa6bba64cd0ac13d0d3dd234a65bf61b5642d35a46942566c287fe2` | Source reconstruction, reproduction or review accountability |
| `fixture-before-clock.cjs.gz` | 5094 | `55ac93ae2fdac68bb28e31f8033127868c2db468bdc26a7404976c6e962e06a5` | Source reconstruction, reproduction or review accountability |
| `fixture-identity.json` | 553 | `fa9207d48dcff35d8c32c6937a3b1a518fbc01954abee815f9bfcc40112f7b47` | Source reconstruction, reproduction or review accountability |
| `fixtures/review.cjs` | 14555 | `aa4090dfba509dc7b809e1bbeaa8f7306cd440763e04f7ff5c5bd3323a67d168` | Source reconstruction, reproduction or review accountability |
| `fixtures/source-variant.py` | 1859 | `560d3c77add389bb79ea96c91e0a77ed71e50fbe4f40d3a23f69d5605137fbb6` | Source reconstruction, reproduction or review accountability |
| `frozen-dependencies.patch` | 69558 | `8fc75baeb182b09f555e96738d0ebf9be9b01852a35c524a67f973348b299876` | Source reconstruction, reproduction or review accountability |
| `preservation-after.json` | 951 | `77e038f0fd145236b48b3bcb3d23a1f9effe553f0833e86c02bb60d34fc60e5f` | Source reconstruction, reproduction or review accountability |
| `preservation-before.json` | 726 | `76ce1b14d3947dde0ca02ba7cfc4f883c7691ca0face22f4b04921735f0b9e3c` | Source reconstruction, reproduction or review accountability |
| `rebuild-source.py` | 2836 | `615952f2bad9577c798cb9a76408b4a4bfd4013af87a06668dc5b90a36fc666e` | Source reconstruction, reproduction or review accountability |
| `rebuild-verification.log` | 1505 | `676bae0e3319dc59145be2371e3c651ef4682397674d5fa2db6f9d23eb129051` | Source reconstruction, reproduction or review accountability |
| `run-review.py` | 3714 | `a210e2534af698a4b92397c98021fbd09e2fd34f99160dae8656f50285968322` | Source reconstruction, reproduction or review accountability |
| `source-input.json` | 20564 | `2ccc12a07765cb4e364531901335eeea431bdd59eac895fd4b6eb32b4a4a32fb` | Source reconstruction, reproduction or review accountability |
| `source-manifest.json` | 57747 | `f1b534663accce572b5a92aae986a15cc2765d2862053bddb68d19e958588c1d` | Source reconstruction, reproduction or review accountability |
