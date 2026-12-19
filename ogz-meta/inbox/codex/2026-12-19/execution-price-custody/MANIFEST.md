# Evidence manifest

Date: 2026-12-19 UTC. Owner: coordinating Astra.

Purpose: retain the exact authorized execution-price custody change, executable contrasts, source identity and review/activation boundaries. These are diagnostic evidence, not canonical trading specifications or calibrated settings.

Source: base commit `13955b15a9be9d9076da8dd27022abb943083a72`; final reviewed production tree `b5316899c5dfa53be1c0c4d57cac46937037b8db`. `review-source.json` distinguishes that candidate from inherited working source. No private starting-state/source copies or credentials are delivery files.

- `README.md`: cause, scope, commands, limits and separate open work.
- `RESULTS.json` and `replay-comparison.json`: measured behavior and parent/candidate accounting equality.
- `source.patch.gz`, `baseline.json`, `review-source*.json`: bounded delta, preserved inherited identities and review pins.
- `fixtures/`: reproducible isolated probes and read-only runtime receipt collectors. Only the explicitly authorized runtime collectors access host state/transport; trading probes use the mandatory isolation launcher.
- `*.log.gz` and `log-archives.json`: complete synthetic command outputs, including unsuccessful setup attempts, losslessly compressed. Raw and compressed hashes are recorded. Uncompressed local originals remain.
- `preflight-*.json`: dated pre-activation observations, not runtime acceptance.

- `delivery.json`: confirmed source push and preserved inherited working differences.
- `RUNTIME.md`, `RUNTIME-RESULTS.json`, `runtime-*.json`, `activation-command.json`, and `startup-dashboard-observation.json`: authorized paper activation, current-source/state/config comparisons, authenticated transport evidence and explicit remaining natural-fill gap. Private raw observations remain on the VPS.

Retained file inventory (this manifest excludes itself):

| File | Bytes | SHA256 |
| --- | ---: | --- |
| `COMMANDS.md` | 2780 | `a744b0765a5335dc67110eeb0e017572aaa09fed7bfbb7f20b558f826f39c755` |
| `README.md` | 8380 | `8a63ab49b7f053386dfcee013177e9c33a6ae035d7e33bc8fd1c50ee0b5cd2db` |
| `RESULTS.json` | 92995 | `d2a8b389abd39d35e2c1b6885810d99e7af74eea2ae54943cbd9ad5c1ff76c41` |
| `RUNTIME-RESULTS.json` | 12478 | `e3d8b832c60ee45983fc68e03896c9c66d183b2fac83e7bc0e6730950bb9a1e2` |
| `RUNTIME.md` | 4854 | `aab54e4fd38ab5186662dd33a67fdd21a1ab30934c83b26a4779acf7b3898213` |
| `activation-command.json` | 510 | `724897e4b69be9725d09b96f1d084d613136bd4b8864f12a2766ef2c20c2b5d1` |
| `baseline.json` | 1900 | `aba7e6601869fea007074dea1108a4fbf05055013e62bca6cca4e26da566c32a` |
| `before-replay.log.gz` | 28101 | `27dbec5f7df54753a9fbce69da1cc6004d78c944c1e343e0bb8eb1bc357aa117` |
| `candidate-execution-cases.log.gz` | 10090 | `62a74b68a6b3c542c661d01dd49fe5e2d3198515c1dcf7e7264e3f102b8a21e5` |
| `candidate-limit-cases.log.gz` | 3347 | `af634ba6f83f26fdef0e1dc4b3bddd7e5343d674ebc16a2c4976271f2766124e` |
| `candidate-replay.log.gz` | 28115 | `207ab9a7e59a408c2f5fef051dbfe6a467c35c7acf6e3746d3fad6d0c5434e26` |
| `candidate-window-close.log.gz` | 28299 | `1b66843105c6a0dde2c49c52daea4bdfe2b107e1987f3da78f9912c7888114bc` |
| `delivery.json` | 1051 | `8d5086a8dc4678154bbc09a1d90205090d14bdd5ab4107444373fb4487d06266` |
| `execution-cases-v2.log.gz` | 9811 | `86ee6ed91913922f5553e94f16b7e77d031ffb3a8b973d4c802a99ce8de8f7a1` |
| `execution-cases.log.gz` | 3877 | `094c3ac2d6daaa330b70a864b2ee7cdd4205da0b8ff7063a8a2b8f95bb92609d` |
| `exit-repair.log.gz` | 4755 | `b81d5657a3babcbadd470a764e72a26fdb7379e4615b62191702fb8d0e026693` |
| `fixtures/capture-runtime.py` | 5409 | `05b3c058b9002769ca81b6d0b5e0332fd31fae4cccf3a4ea1d711b8b420624cf` |
| `fixtures/execution-cases.cjs` | 12786 | `c929dbe8f3c5408d11cb921fcc66493e2a92c884d8c65cfc1ee40fe67bffaf83` |
| `fixtures/exit-repair.cjs` | 10254 | `c1a159175425851bd6a138e7f7d95a869e335e2d8af9add049895bd592cdee2d` |
| `fixtures/limit-cases.cjs` | 9709 | `d5a1b4ee0ec216ac8c839cf048e0d168d6372d8f7f83f40ee410a1f48e871c89` |
| `fixtures/observe-dashboard.cjs` | 6772 | `99e4179dfaa22a718360dd59333584e1d229e5c5e60bbb90e499f2f6394322a6` |
| `fixtures/replay.py` | 1368 | `812f900a9a6a7c39f7e79278f77cfae18f77d70f42b24cf363d97f9e04cccb0e` |
| `fixtures/source-variant.py` | 1113 | `09d6eec97f5cc693311d85f17468a9e1375fc04bcc2612c4d1eae94602b1f4cf` |
| `fixtures/source-variants.json` | 77756 | `47128b207a0b98fe2383c119cc85aa7db049d85a41afcbcac4af0bff2ffc9b54` |
| `limit-cases-v2.log.gz` | 1864 | `79c0c63db6875a3ef776cb511e5c33daf7e1589f0c6ef5267c8925d41867d518` |
| `limit-cases.log.gz` | 1003 | `60e3ce67f2aa2b1af44d3237ea494923cc8b1c8f18cd6b161cf3f5484722c33f` |
| `log-archives.json` | 4130 | `cd6bc0cb985cc25faaf75a0d5c01666d8a31f0010286970f2e22349254452918` |
| `preflight-processes.json` | 1725 | `75ccbaaca6e7767fc46e791a68f1f7c4b0f397f56baa3f604196ba2d294a442b` |
| `preflight-source-state.json` | 596 | `1dfe7f2864b6c3def5e68145449647d4c79f955e2f741ead01f7e9bf77c39622` |
| `replay-comparison.json` | 739 | `a8cc6ec995bb8357bdd739bcd58915397e16ac34dce58dfed9950920f3ae2af8` |
| `review-source-v1.json` | 1593 | `805b8cb5311e104701a937e68cc4ad523f704c94680853557b6c45889dc97ea3` |
| `review-source.json` | 1593 | `701fe9227b631fe0dbcbfdead5fd824f8e63f5bbdd9def7c7e6909bdbf2f0ca1` |
| `runtime-after.json` | 2031 | `009a4a448ff51db5afb71f9bf36384a7af23ef98443d307b6b568616cf4eed37` |
| `runtime-before.json` | 2032 | `f485450539607daea49c485df7c1d010e04bb18bae8a35620c782953acd49c01` |
| `runtime-observed.json` | 2031 | `b8785b11fe41b550dc1e399736783d0a2dc87357c1612150cbdd99217572425c` |
| `source.patch.gz` | 4760 | `35839b0c6243425bdee67246a55166fb8a2f1e72329e9a417675a18f5d2374c3` |
| `startup-dashboard-observation.json` | 2589 | `0bfeda1a6583bc70e5487fbe3677e10c1b6d9b1fc2f99f9027d80453520b6769` |
| `working-limit-cases.log.gz` | 3319 | `cc87d0097a404c60de9d7e64887e61c29debc2e3c606e7bbd803445e896c4375` |
| `working-replay.log.gz` | 28064 | `0f107cabb954f0bda46975a4864f5a2caa6bd95d3f8f2812c217650348619709` |
