# Evidence manifest — timing correction revision 2

Source: independent Astra review of frozen source pin `2fee6fe965fab925f9cc1aa9e10507e43d118dedd104de59a5e7dec967837529`, two-file patch `035c16951cff04658d6385a8a329193d439fea01295e6ea74282dbe4713e0152`. Date: 2026-12-23. Retained to close reproduced TIMING-1 with exact source, ordinary/failure contrasts and complete command output.

The original review packet is unchanged. Files below are the compact delivery set. `fixtures/source-variants.json` is deliberately omitted: `rebuild-source.py` regenerates its exact SHA-256 `556a5a6dbc83631ac6feb05869a0615d53d5762fd3c4a24a85c9642c732b0d24` from the recorded Git commit and retained patches. The rebuild was executed and verified all 856 source files. Dependencies outside the two-file correction are frozen reconstruction inputs, not an additional reviewed change.

`comparison.json`: 20 isolated executions, 253 satisfied checks, zero failed checks. `rebuild-initial.log` retains the first packaging failure caused by a missing no-final-newline patch marker; `rebuild-verification.log` proves the corrected packaging reproduces the executed source bytes. All production executions used mandated isolation. No real credentials, market journals or learned banks are included.

| Artifact | Bytes | SHA-256 | Why kept |
| --- | ---: | --- | --- |
| `README.md` | 9731 | `aa6059dd15fa9a970a7bfd9595aff7a71dba502474bf40e13361bb4f6443c095` | Reproducible source and behavior evidence |
| `candidate.patch` | 6030 | `035c16951cff04658d6385a8a329193d439fea01295e6ea74282dbe4713e0152` | Reproducible source and behavior evidence |
| `commands.json` | 17911 | `9dc8de11c17181d8cac68e704a4064c72792e4f457c5381aba13b6e9a4efde96` | Reproducible source and behavior evidence |
| `compare.py` | 10051 | `2d07ef91f4d08b6633b78d17486ff8ea4a2d08c755e32b778f869eb7a9f11a8e` | Reproducible source and behavior evidence |
| `comparison.json` | 74942 | `077c999823faedb4097b65c1fa8bded0cf735d0eef32c848f5c899d845e2322d` | Reproducible source and behavior evidence |
| `evidence/base-backtest-replay-gap.log.gz` | 13757 | `ae919238be7e512e42151129b87e33186e8af3f04965d04c2ade839b487e0dcf` | Complete isolated output, losslessly compressed |
| `evidence/base-paper-native-async-cross.log.gz` | 18840 | `3f31381260abc3170ede48a80670dac428d92593ede53d9685f16a882d5c06c9` | Complete isolated output, losslessly compressed |
| `evidence/base-paper-native-delayed.log.gz` | 19079 | `1f66d246566553c008eb64c13008ded0dc765d9a9647c791eea02a1a3abcacef` | Complete isolated output, losslessly compressed |
| `evidence/base-paper-native-long.log.gz` | 18818 | `3f22619276207990c84a6a1e4b9f757671705520e78f849c4807c247aa54282a` | Complete isolated output, losslessly compressed |
| `evidence/candidate-backtest-competing.log.gz` | 17870 | `35215bbb5d205c083973ad94fe609d787ada42c9db3ba0018d4c0509200e77f4` | Complete isolated output, losslessly compressed |
| `evidence/candidate-backtest-eligibility.log.gz` | 12823 | `5ade116251961fa852b327b05d3136a16b892515b9f3bda54e2ed64a811bff9d` | Complete isolated output, losslessly compressed |
| `evidence/candidate-backtest-exit-independent.log.gz` | 19705 | `3254524ea870f9fbbff838d8adce25a282ab60a565b31cfd34436fa4df591951` | Complete isolated output, losslessly compressed |
| `evidence/candidate-backtest-replay-gap.log.gz` | 7091 | `9f09e593745ee7c07ec9325d08c07e69956b2c87e53eae3a2edc9384d5ddf9df` | Complete isolated output, losslessly compressed |
| `evidence/candidate-backtest-replay-long.log.gz` | 13818 | `e298a4f66902a195f67b762021a693ace955dfd6ae061e019e32cc5b2c07a732` | Complete isolated output, losslessly compressed |
| `evidence/candidate-backtest-replay-no-next.log.gz` | 6917 | `e824e0b6aaf43dbddf0c6c25787abd121b6fc4cf78b8c4a19b8f0674035d2b25` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-cold-expired.log.gz` | 19706 | `ceeab3d8c334eac20b14afa49b380bdfb1113b2472cd2fe53189163b7a3fcfe7` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-cold-restore.log.gz` | 21823 | `fde0ce99011e71c8946bce8b73e1273fe8fda8ca524c2ba671642e7b51bef242` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-cold-saved-release-expired.log.gz` | 20037 | `63e56e13ad5394984b88c3de07dd50cf789a77359e97d09fce1ce1d14b997f53` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-expiry-poll.log.gz` | 9674 | `93f9022e2ac3cda393b7f9723818d954bed8556550a3b1d8869fd9fc84eb5694` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-native-async-cross.log.gz` | 15813 | `85cf53600325e22112c7c57765237c7e967e3d5049cb11f937d3f88cae299337` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-native-delayed.log.gz` | 15546 | `c62eccf515989e6d0db4acc4a7e36e63313214fe6dcee4ac12c483549dde0a3a` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-native-end-exclusive.log.gz` | 15551 | `c7bf77666901a3bfb114b9ee349d7c506fd9081926638327111552eb5c558770` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-native-last-millisecond.log.gz` | 18937 | `68ad102a41a4bfef13858b1d48487292f361ce422f507d5c6a4b4761127e875f` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-native-long.log.gz` | 18916 | `9f552f8e59e23dbf62939c968059e17864df4d73a854f6b1856d5e7d7c9c32d6` | Complete isolated output, losslessly compressed |
| `evidence/candidate-paper-native-short.log.gz` | 18970 | `893fd830c1f48a6a287d1f2786047f8f3c422425e9a0764b4f5120310f66d026` | Complete isolated output, losslessly compressed |
| `evidence/receipts.json.gz` | 206509 | `aa04b2792cbe24fcfc5882b11ea5ccd404e6442e1f88b494fede47ca3e9bad5b` | Complete isolated output, losslessly compressed |
| `final-run.log` | 741 | `b85ab9259f78de6d10df26da2c40ce850d499f2f1fad6b4223119dacf6be3608` | Reproducible source and behavior evidence |
| `fixtures/review.cjs` | 22009 | `97068d98ab5ef9ed39b0e44c907a3f5ed9cf541b773f17df00f23e3d3f32fff9` | Reproducible source and behavior evidence |
| `fixtures/source-variant.py` | 1859 | `560d3c77add389bb79ea96c91e0a77ed71e50fbe4f40d3a23f69d5605137fbb6` | Reproducible source and behavior evidence |
| `frozen-dependencies.patch` | 627963 | `56fca668d06a2d77c2baa759141c48f1cb39e84186c3348e737fb8aed2a5f48d` | Reproducible source and behavior evidence |
| `preservation-after.json` | 3009 | `f99702f9d0aa8dbce30209cf2c2e89762138ffb2f8b1f14d925920d026a81711` | Reproducible source and behavior evidence |
| `preservation-before.json` | 2696 | `f79b16dead4a91caae3ad80750945d2c20db3c4c554244f215cda815c840dc51` | Reproducible source and behavior evidence |
| `rebuild-initial.log` | 1969 | `d902a9eb92e2550f99b0c2028f3ac1b105a90ebabe208b4a4c8d63b4b386cbae` | Reproducible source and behavior evidence |
| `rebuild-source.py` | 3308 | `a14352993dd0a0c9992997126a22070794a698a6c3cf50740d4a39f8af8638b6` | Reproducible source and behavior evidence |
| `rebuild-verification.log` | 1473 | `d8efcb657317627f7f725c5b99dfc211d921791fb6dfeae1c907425043e343ed` | Reproducible source and behavior evidence |
| `run-review.py` | 3844 | `668fff681eae99224869183e5e711121e85fa3165c3badd8c8d8c3d35c9a9bd0` | Reproducible source and behavior evidence |
| `source-input.json` | 18172 | `2fee6fe965fab925f9cc1aa9e10507e43d118dedd104de59a5e7dec967837529` | Reproducible source and behavior evidence |
| `source-manifest.json` | 190519 | `dfc20975449fa39998bbeff0e53cac20cd787f29c1c54ebc000c6fe52573755c` | Reproducible source and behavior evidence |
| `timing-1-closure.json` | 14908 | `87e98069e6c57b3c064dad5ed9efccbfd1ba66f166d51a5a2d06ae30f89a5234` | Reproducible source and behavior evidence |
