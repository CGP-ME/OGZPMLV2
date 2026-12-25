This packet retains the December 25, 2026 bounded original Stop 3 item 7 investigation. The current handoff is [REPORT.md](REPORT.md); [RESULTS.json](RESULTS.json) is its compact measured projection, and [SOURCES.json](SOURCES.json) pins the executed source. No policy approval or production edit is implied.

The [raw archive](raw-evidence.tar.xz) contains **25 regular files**, **12,333,367 original bytes**, compressed to **175,424 bytes**. Every member was read back and compared **byte-for-byte** with its preserved original, then independently SHA-256 compared. Member names and count matched exactly; no extraction over production files was performed.

Archive SHA-256: `f9f8b04bb319a997af5f9ef3493538c46468c396335738f0370c4079b4e8ed40`.

Source: actual current production methods executed only through `scripts/test-isolated.py`, synthetic born-frame candles, real disposable ConfigLoader Save/reload. Kept because it establishes control effects and preserves their customer-meaning decision boundary. Source snapshots were matched to the final execution identities before archiving.

The archive includes all three attempts and their corresponding fixture bytes. Attempt 01 failed on a fixture import; attempt 02 ran but retained an early-return measurement limitation; attempt 03 is the passing, complete receipt. `raw-manifest.json` inside the archive lists the other members. Originals remain outside the archive and were not removed.

| Archive member | Bytes | SHA-256 |
| --- | ---: | --- |
| `attempt-01.command.json` | 435 | `8850ddafa23d8ba924f5ccfc9a99c2063cb8c131b17d3a81d6ab719f489583b2` |
| `attempt-01.stderr.log` | 1177 | `1b145c9299c85e795e6247d7ac376fc5ebdc00061fb2b6e3aa52fdda6712ae17` |
| `attempt-01.stdout.log` | 46 | `2484ad85f7da2f608ec65d9014aaeeca1123c751b1d36200ba9356a6f2f6a829` |
| `attempt-02.command.json` | 435 | `fc07869ab6364afdc53a5d04c6a8b8770c8a36fe2ee3e59182b9d70df2e775ff` |
| `attempt-02.result.json` | 2966729 | `597728bf2ca469dd67dc6cfe1b32a01c1dedcaab462e9630effa5485ab6ffd41` |
| `attempt-02.stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |
| `attempt-02.stdout.log` | 1583798 | `023757a510a4c4627dd9b02221820e5e05198a59b0f1089a0f84519b3be125b3` |
| `attempt-03.command.json` | 435 | `1954d9ea9dec4c28b026f8de7ada33e3978390d981d76dc4f1a3d4ead2a162ca` |
| `attempt-03.result.json` | 4531395 | `bfb7c7df336c251031249a62bf5b961758bc9c911d819d51bf9ece5b0d21b2f1` |
| `attempt-03.stderr.log` | 94 | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |
| `attempt-03.stdout.log` | 2403492 | `209d544c26a636c7ef9344fc5f1cdc504da883416e522fe48bc9dbf06d4905fa` |
| `fixtures/attempt-01-control-effects.cjs` | 8439 | `48aa2d742d1be3a7b387c556c76903c22bbc3f61682799609215eeec1641dc82` |
| `fixtures/attempt-02-control-effects.cjs` | 8443 | `2b4a40ef56ecda4dd0c16f340a432fc2706c88326a287882a0101b4c1fbfe8dc` |
| `fixtures/control-effects.cjs` | 13348 | `318fe0cb5bd4b9659eef9598c60bc5f97eb0cf253cd9c0fcbcda4570d3bd9bdf` |
| `raw-manifest.json` | 4227 | `e896fed3cf8a9b42e5b2f82bb68d0621df782e0aecef05398877fc793af22714` |
| `sources/config/internals.json` | 103720 | `df39e216b5d82e96b0cd6911bc41b7ac31bc69998573bb54b83cffb8d4a139de` |
| `sources/config/settings.json` | 144280 | `c17e76cd9688589df057f7fc9338986254eb1bdfee80bbdd2fd91c006c64dc86` |
| `sources/core/CandleHelper.js` | 3845 | `33195306d283e2d0e23868849c87953ee5a6cecbbb74d1cb8c619af16701e5f3` |
| `sources/core/ExitContractManager.js` | 53220 | `4f880c41e4add66d9f2cbe22b9f22f5ec8f20e37bf39e485626b5864e24b53f6` |
| `sources/core/StrategyOrchestrator.js` | 141650 | `b17010defd2684a14780ee0cda4d1ba2fff362338ab05a93e0e8ab7d5ec1bbe4` |
| `sources/core/TimeframeEngine.js` | 13496 | `43ce0bdd3f71d107105436ceee6f42fe61194ff40a237e0cd631f71fb99f52af` |
| `sources/foundation/ConfigLoader.js` | 283024 | `5cc02f58b4e4d7491302d4083a672efee4c79e208e6e466775fea8edfc8fe054` |
| `sources/modules/MADynamicSR.js` | 39770 | `3ffcd8c3eb4b06520f2567848b42bdd9d50cc4d8852bcf0230e8519d354cee1a` |
| `sources/modules/MultiTimeframeAdapter.js` | 21568 | `8682e4724afbacc043c3c3017453857a91cc3cefdd93ea34298b34e6ea5099d4` |
| `sources/scripts/test-isolated.py` | 6207 | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` |

Readable delivery artifacts: `README.md`, `REPORT.md`, `RESULTS.json`, `SOURCES.json`, and this `MANIFEST.md`. Include those plus `raw-evidence.tar.xz` for compact delivery; the uncompressed originals are retained locally. The parent owns review, shared documentation, staging, commit and push.

Reproduction command is in REPORT.md. Inspect/extract the archive under a temporary directory and restore only the fixture into this packet if needed. Archived `sources/` must not overwrite the shared production checkout. Running on different source bytes creates a new result.
