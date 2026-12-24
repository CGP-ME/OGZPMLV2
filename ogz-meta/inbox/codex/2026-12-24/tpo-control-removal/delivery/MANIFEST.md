# TPO removal evidence manifest

Source: implementer packet `ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/`; date 2026-12-24T07:57:47.492984+00:00.

Why kept: original frozen before evidence, exact approved five-file removal, actual production-method before/after receipts, real settings-owner Save/reload/rejection proof, all existing-test attempts and inherited-failure baseline comparison. This packet supports coordinator-owned independent review and delivery; it does not establish runtime activation.

Archive: [tpo-control-removal-raw.tar.xz](tpo-control-removal-raw.tar.xz), 527,524 bytes, SHA-256 `f00f27bbd06e1d826b4b01bed3cc2e2217dd9dbc4a5ffed23792834e0d47fff1`.
All 56 archived regular-file members (7,552,336 uncompressed bytes) were decompressed and compared byte for byte with the preserved originals. No original was deleted or rewritten. The original 20-file `SHA256SUMS` still verifies.

Readable delivery artifacts:

- [REPORT.md](REPORT.md): 13,563 bytes; SHA-256 `3b3da49e428582ca56e067dac718d7337d56904b382645112bd50f938953a65c`.
- [comparison.json](comparison.json): 8,541 bytes; SHA-256 `1a3ed6b11f4585eea783a295da49d193af0145fd105726aec6bcc72644d7a152`.
- [existing-tests-comparison.json](existing-tests-comparison.json): 3,400 bytes; SHA-256 `ede36c2296220815ad7afb50271fd3c4965f74babc4593fc3180b9806e0f7156`.
- [proposed-removal.patch](proposed-removal.patch): 13,374 bytes; SHA-256 `e58110061d09a14cd393a8de9f6147386e5043592519f89f16e2a3f02fa50c2a`.
- [source-identity.json](source-identity.json): 3,242 bytes; SHA-256 `c1c84e69d8a439a4e331efed975243e5b05da1a95543e4301e41fbc2b7b9276d`.
- [tpo-control-removal-raw.tar.xz](tpo-control-removal-raw.tar.xz): 527,524 bytes; SHA-256 `f00f27bbd06e1d826b4b01bed3cc2e2217dd9dbc4a5ffed23792834e0d47fff1`.

`REPORT.md` is the current candidate report. Archived `README.md`, `COMMANDS.json`, and `proposal-source-identity.json` are the preserved earlier preparation phase; their statements that the patch was then unapplied are historical. `after/application.json` records the release and application.

The archive uses prefix `tpo-control-removal-raw/`. To inspect a member without extraction, use `tar -xOf <archive> tpo-control-removal-raw/<member>`. To rerun fixtures, restore their packet-relative paths under `ogz-meta/inbox/codex/2026-12-24/tpo-control-removal/` in an authorized checkout and use the mandatory isolation commands in `REPORT.md`. No live state or credentials are present.

| Member after archive prefix / original packet-relative path | Bytes | SHA-256 |
| --- | ---: | --- |
| `BASELINE-SUMMARY.json` | 19642 | `9caa084ace068939ef1312f3e1672b628802d40e791a07ffad426cb006a1d83a` |
| `COMMANDS.json` | 2663 | `83a9e6604b827812966813d8b6d295d315ced17a529bc5494bebf646f52125ff` |
| `README.md` | 11669 | `df1790fc74128cb0e9dda67f3e55a9bb1a2f66f6c32bb322970607a5687623c8` |
| `SHA256SUMS` | 1821 | `2d39c777bd7a5b655ad2065358d89ccdca728d4d42add0d1737ce8c7514acc1c` |
| `after/application.json` | 2559 | `a5af74a4da6caa30f4bb30da43dc3cf05f02bbed556fbe6b4b3f12653ebd2e30` |
| `after/applied.patch` | 15160 | `f2f13c0c590b8a51fe15601165350b841477ac8592bfa3ef1c6b41e058288f07` |
| `after/baseline.command.json` | 614 | `5564e9b51144181b90d17d391f0bf44d5bc348d6931d704db3b7a44e2a4973c6` |
| `after/baseline.json` | 558563 | `d4250db22b8d5a01d8dbd8ed0b76ea0574440b187b8c3d06957c02cab48a7362` |
| `after/baseline.log` | 96444 | `445fc04651940778036bcb65ec44ce14da5cff3b421430ccbd3d5f89e8efd3c3` |
| `after/comparison.json` | 8541 | `1a3ed6b11f4585eea783a295da49d193af0145fd105726aec6bcc72644d7a152` |
| `after/disabled.command.json` | 614 | `d0a2fd1396e6aafe3684118f15091b61d0717fcf75a5394b9005cfcca4046fae` |
| `after/disabled.json` | 643036 | `a6a580ac937233edcbea34dc499142fbf99d326a715dd7d4cb3c2f969b9aa042` |
| `after/disabled.log` | 132725 | `b47ae200f85e1510a503794c3e13f1ea4cf0771037c679c8770c05442c5183f6` |
| `after/existing-focused-tests-before.command.json` | 1478 | `7b1220ae0fb173b256ce2f91802036b93fd4ab70c239ac29c7ba82588e8e7585` |
| `after/existing-focused-tests-before.log` | 14569 | `19964c2466089002f9a1ba0d3f00a02a3400b6b79405d39574d9a10dc590ef94` |
| `after/existing-focused-tests-dotenv.command.json` | 973 | `0224b8427b0a921fff1d2ee33cf3ab6d120c338e26fe144101a34b7c07ea95fe` |
| `after/existing-focused-tests-dotenv.log` | 13395 | `51fb67b5619fe9d45ea331a69b2e2419cba437afed80100397857bfba3f9bab6` |
| `after/existing-focused-tests-synthetic.command.json` | 996 | `79cda860484c07434cb37bc76cde22c6e5138170202699537197022cd197a433` |
| `after/existing-focused-tests-synthetic.log` | 36089 | `cb46b680a7a93c2157b592bbc590a364e6330aba8cd19970be660a223a00b749` |
| `after/existing-focused-tests.command.json` | 476 | `0ac0f67b248a2db619fbf62c7020e330ed6fb7920af16623a15fcb3616f6b976` |
| `after/existing-focused-tests.log` | 36089 | `bc97f8082e1b31bf6a3c373f546a881a5ae6b4eabdf2d7fd85f6e2b2dee3ea91` |
| `after/existing-tests-comparison.json` | 3400 | `ede36c2296220815ad7afb50271fd3c4965f74babc4593fc3180b9806e0f7156` |
| `after/final-source-identity.json` | 3242 | `c1c84e69d8a439a4e331efed975243e5b05da1a95543e4301e41fbc2b7b9276d` |
| `after/full-receipt-differences.json` | 36599 | `d719b7d3ae67d5edc7a6ec6fcbe428edc8e16c7322934e10b8ed7ee13131f49e` |
| `after/mirror.command.json` | 608 | `cf8c3fec078c504241d1ed8d26cfc13e300a60d08c37e203dd007ee462a5180c` |
| `after/mirror.json` | 558405 | `0f5f113df55fd6d993f751f9762eba64f81c7559421e1f1bec768e3272d57673` |
| `after/mirror.log` | 96579 | `a1ae3ab6fb6ff2eb81bb31647c08fa441a252b328441e2de61bc9cd6f6fe7112` |
| `after/settings-contract.command.json` | 598 | `e00d839507224fc4c9e37a9c7cc02548948a4ea2032f9c0b125306c44191ed61` |
| `after/settings-contract.json` | 32927 | `95cc50f34dc0c62e8ad0e5e83f826e21c5d441575735c03ea19250fd47d74537` |
| `after/settings-contract.log` | 25485 | `e6a63b4a9d1e390525f5dfdfc45786f91158d77aea799b98d38f7ce0509a5504` |
| `after/tpo-strength.command.json` | 626 | `5ada84368e32cd28aeef2d63871606a26f057719cbc08c1ff27367e37e4f02f5` |
| `after/tpo-strength.json` | 755021 | `9043ac557993a18c6d03f840a389580a2d30490917edc44f7a851c12161fa4b1` |
| `after/tpo-strength.log` | 154209 | `e9990bee960e1a6deac1311df5b0ae86204151c7869997ce6e9833f4592226ce` |
| `baseline/baseline.json` | 560635 | `7205944f43969bb220e1731431e986ea502174892f93f310fae650fbe42bcf49` |
| `baseline/baseline.log` | 96658 | `9c77eb40e950320ba38e9d97dd39b5c7d8d7fc1003697fdeb0a55848efd2e49e` |
| `baseline/custody-comparison.json` | 872 | `f10a373a7760350bd5c9ed57ac1fe6ac23d757a808f43eb61165b5f1d581523c` |
| `baseline/disabled.json` | 645108 | `e01e42a2cb4c833df948574abf75b432ae8d3213752e49ab81be6beaaac7bb7e` |
| `baseline/disabled.log` | 132931 | `48ee0aeae2308e28649d6f6e3f3afc9647d4e18c35039e9e69106bb97023e798` |
| `baseline/mirror.json` | 560477 | `a0838cf3f787ec3444de44f242be61af33726e01d8ab473945494bd5f0ee3383` |
| `baseline/mirror.log` | 96817 | `88eb61b0711a7d7a50da676a4a4caa953ca8ff47b1a9fa9b11da251a02a05062` |
| `baseline/settings-contract.json` | 43525 | `b9e8326b83209c66ebd73dd4da43a8184efd2459e9954e0020eba792b28c287b` |
| `baseline/settings-contract.log` | 33134 | `a884dd9ff0239b7235c71f0138a5f2f85e9911f9edc2ffa38547bb5f801cdd4d` |
| `baseline/tpo-strength.json` | 757093 | `6c7fc801ed0b52c90de4ff10f63ae8bb41e979fd1e75437761fbd597263062b5` |
| `baseline/tpo-strength.log` | 154423 | `f44e79522a0f8814c4aef8e43d53051e5b4a4cefe1c1364edb4913245d2b404a` |
| `baseline/tpo-unused-controls.json` | 560644 | `d3ff2648471d963dae809c0cb19a6d4db7632b07f74fe53be2cca0850cfbbb02` |
| `baseline/tpo-unused-controls.log` | 96624 | `c772e2cb824d5d6a3d5cc6c9f2b1d94849a73c9f98e6cf9fffc0cc49e6f33102` |
| `compare-after.py` | 9009 | `757ed613ba3f4f3b71a9a3db1d2752104df833a0fa650abaa99337a67929b882` |
| `fixtures/existing-tests-before-sources.json` | 495201 | `4e0dc5d9022cc75aba4e92309bb0fffc173b48c27c800e13dd103fccb2fa1a3a` |
| `fixtures/loop-probe.cjs` | 14540 | `df503dde2091bc7304b0d44ef5e1704e13d375a09b1e3d7ea58aae8de79a6032` |
| `fixtures/run-existing-focused-before.cjs` | 646 | `073857d3eb5b187fbada1cde6dc0334a711e85b95c48f0922593ee35c57ec316` |
| `fixtures/run-existing-focused.cjs` | 935 | `5565623d61fc0df18d593c2dfa4296a7d847d63705de046400e92a285be5f437` |
| `fixtures/settings-contract-after.cjs` | 4786 | `13b831f3fd5434a37fd79e18e1efc5d1bbfd720fbf4731e1e29eabcc3fa0362d` |
| `fixtures/settings-contract.cjs` | 3538 | `7c8393e1761c6ca835377a7bfd96b9557ed44f9770c41d0a3a58d56f94a5fd70` |
| `proposal-source-identity.json` | 2499 | `c3734e4cffa5894e144c3a06ea7401ac5ebd8e88301ec90b51a1232a0b4afc63` |
| `proposed-removal.patch` | 13374 | `e58110061d09a14cd393a8de9f6147386e5043592519f89f16e2a3f02fa50c2a` |
| `run-after.py` | 3052 | `a64129b52228a8ccbea7b20f4f816ce1ceddf6b39dd91039858a3a38f9c42fe0` |
