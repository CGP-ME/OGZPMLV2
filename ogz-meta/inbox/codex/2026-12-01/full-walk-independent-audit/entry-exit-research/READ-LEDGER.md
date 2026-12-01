# Collection read ledger

This ledger records historical document reading, not production-code coverage. Every preserved document was read completely at the recorded SHA-256. Reads were taken from plain text files or individually named ZIP members; source application code, raw result dumps and state/bank/journal/credential files were not opened for this collection.

The initial filename/aggregate metadata display truncated; bounded metadata recovery and the compact local inventories preserve the discovery limits. The first `entryexit.md` lines 1–80 output truncated around lines 42–44; lines 40–44 were reread fully. Its other ranges completed. No truncated read is used as full selected-document coverage without recovery.

| ID | Source | Total lines | Exact read ranges | SHA-256 |
| --- | --- | ---: | --- | --- |
| D001 | `ogz-meta/cognition-history/strategy-forensics/2026-07-01-entry-exit-tuning-audit.md` | 102 | 1–102 | `35be39ca16f8af745c8f72495b8ecd8ab44f6388cdfba9de3794e01d3d84fbe8` |
| D002 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::00-INDEX.md` | 39 | 1–39 | `158058e47c5f5b9599d1e55c733caa435570e834c9c02a6a80afd096aff3824a` |
| D003 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::04-STRATEGIES-SYNTHESIS.md` | 44 | 1–44 | `5650329259b5e4b688fc6c67468d711f3d7058320d0da56635649a8341474240` |
| D004 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/01B-01-consumers.md` | 16 | 1–16 | `e9e7834df5bd8d2dda25e51020de9b2abaa2ee83a158b093890068cf02d238f2` |
| D005 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/01B-02-queue-clock.md` | 51 | 1–51 | `ea0e31544941b554823ed09545a8ba2598b0db36fb0e08128b5e9bc8ce63e41a` |
| D006 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/02A-01-admission.md` | 18 | 1–18 | `9756032aa1ce0762499b38b4efba948248ebc56aaf9bc3610d04af231809e6d4` |
| D007 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/02A-02-sizing-plan.md` | 41 | 1–41 | `cae5037a3ef66e0258243aa19e91f92afc30651d5ea029c680042783fdc37099` |
| D008 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/02B-01-submission-fill.md` | 23 | 1–23 | `5cc00a945919d08fcacdd41f51564c87b78fc1e65f9b529f6ca223657da4c33e` |
| D009 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/02B-02-state-accounting.md` | 34 | 1–34 | `a91c0e6e691d6dfd364b2024ab4f99c208b4e0b1ad840e450674186b6ceebed1` |
| D010 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/02B-03-fee-durability-adapter-closure.md` | 20 | 1–20 | `76ddff3fbd777abad2be2b9eb4787b67b751aec1132eb8c5f0876adcfac24a12` |
| D011 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/02C-PARENT-transport-observers.md` | 23 | 1–23 | `119faa559badd8a5a032cc9ac1bdcbecc7f9bc004ad9dea710e02bb16549c8ac` |
| D012 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/03A-01-ownership-precedence.md` | 19 | 1–19 | `c0a74774eabe71ae166fe668bd565d55fa9bd974d4860bc43a890878bb604524` |
| D013 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/03A-02-partial-trailing.md` | 63 | 1–63 | `cc2edb8d3e23b2721366ca052badfc5628b08803d714015d6cfe717ddeaf06fd` |
| D014 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/03B-01-reservation-receipt.md` | 15 | 1–15 | `6791c047c90388244035e028b1c298a879ab3d7678273bad4ee1c5f8c696dd12` |
| D015 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/03B-02-accounting-outcomes.md` | 52 | 1–52 | `b45a0a154c50adf392f1a6cb0798ea0e60afc48fedbe2240bae64ca8c35d9791` |
| D016 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04A-01-registry-selection.md` | 24 | 1–24 | `54549f9450a10c47bd2801d5d7dee0c516e27b223a78843eff6905c6e74491a9` |
| D017 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04A-02-strategy-bodies.md` | 20 | 1–20 | `ea99f049b5b2499d962c5cec8f5ba24262be5a05a5df600773e6518ca50d28cc` |
| D018 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04B-01-ma-completion.md` | 23 | 1–23 | `93d122bca8e4425578aded8132f323535b4cbc75dbbcf8774402435e9a7cf1ad` |
| D019 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04B-02-trend-family.md` | 52 | 1–52 | `ad4ccbcc3b7b23dea1c08949cc1051931599dab38a5302e9e1081124aac39a02` |
| D020 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04C-01-structure-family.md` | 21 | 1–21 | `a079f871b7a66ad3c6c6f50b2576ca52239b5350d3c3673c26129927fa651a66` |
| D021 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04C-02-session-tpo-family.md` | 26 | 1–26 | `a95427035a0ba60d61d56fb91929da47ddad897559ca22551004584d7e14d484` |
| D022 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04C-03-structure-continuation.md` | 24 | 1–24 | `39d1a97d27e6007d97c140f59ed0474bde0c6a510602779a9db915810f24405f` |
| D023 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04C-04-delegated-producers.md` | 9 | 1–9 | `309eaf0ca996f2522d99dff2f6558d1885374cc30b518dbdb055de6718399cd8` |
| D024 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04C-05-helper-validation.md` | 13 | 1–13 | `802d6782379096ce5b3d0cf17260716c60d8b977d7e50e9092342dc64cd329ca` |
| D025 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04D-PARENT-inline-regime-risk.md` | 31 | 1–31 | `34875f8c9fa7baa8660b83b41dc53fb86b5fb84d729b74d4e82ac2799232bb13` |
| D026 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::checkpoints/04E-PARENT-config-order-hints.md` | 25 | 1–25 | `e205248bb6173e5aedaf57fad5dbb33b5da0893aa65a6314c0e60ce12a016ec1` |
| D027 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::verification/01B-02A-PARENT-CHECK.md` | 26 | 1–26 | `8208abbdce665cf43070f9bc3d1ffb24e0611a06203580ec2b5d7f72068e12cd` |
| D028 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::verification/02B-03A-PARENT-CHECK.md` | 18 | 1–18 | `7643dcee56f535aa0c3474a88d818eeae428afa988577991cb36dae2dd99bd21` |
| D029 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::verification/03B-04A-PARENT-CHECK.md` | 20 | 1–20 | `7d9be8040a586f0ea06ab1bda7195c77c838a282fd09dcdd0d7dc23b79b22ae9` |
| D030 | `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::verification/04B-04C-PARENT-CHECK.md` | 21 | 1–21 | `0e125c62fc977f2ba6a77f58e19ad41b449eeeb557cff1b4579ed686acdd722f` |
| D031 | `ogz-meta/inbox/codex/2026-09-29/next-confidence-controls/RECOMMENDATIONS.md` | 61 | 1–61 | `0c20edba8cb4d807bf28eee7fa713d4db932f5e6c16335f77a0617a7b8fa6cf6` |
| D032 | `ogz-meta/inbox/codex/2026-09-29/next-tsm-confidence-scope/PROPOSAL.md` | 46 | 1–46 | `db7d7f135cef32d3aba9bcba15ea046c3d92c168c92f39c0b71986ee1f553acf` |
| D033 | `ogz-meta/inbox/codex/2026-10-06/donchian-tsm-exit-ownership-map.md` | 30 | 1–30 | `fdf965cb0301f341c70ff6976ba18fb95083007777c5e568746ef7f941ce921b` |
| D034 | `ogz-meta/inbox/codex/2026-10-12/exit-research/MANIFEST.md` | 3 | 1–3 | `e45dab90f91458d302242f67a313589a8f6b58413fba4c65eb5c69b547db1145` |
| D035 | `ogz-meta/inbox/codex/2026-10-12/exit-research/research.md` | 110 | 1–60, 61–110 | `67211b7e656539a7f6df36268e3b25515b897db451429926a7bb4db49ca45d5a` |
| D036 | `ogz-meta/inbox/codex/2026-10-12/exit-research/review.txt` | 7 | 1–7 | `c752d3cd06e6f32472339dbc47b6edd49fdfd41a3e45d7168a11ce220e500091` |
| D037 | `ogz-meta/inbox/codex/2026-11-30/walk-research/CONFIDENCE.md` | 83 | 1–83 | `bcadb1db0a558e26ac41108b19dd4fb584167a713677fe1e26467e3b5dcc35f1` |
| D038 | `ogz-meta/inbox/codex/2026-11-30/walk-research/ML-TRAI-AND-VALIDATION.md` | 67 | 1–67 | `1dd4f57e269aada949f289e62dfca45650bf631731ecd06eafcf8fabf4a5dcb2` |
| D039 | `ogz-meta/inbox/codex/2026-11-30/walk-research/OUTCOMES.md` | 90 | 1–90 | `790a1366fcf73f7c839ea400e49aaf83e89458ed7beed5dd327a311bceaec74e` |
| D040 | `ogz-meta/inbox/codex/2026-11-30/walk-research/README.md` | 58 | 1–58 | `7b1bfa9c9fa72ae8fb6fb4f0f582e37c7302b6b8f6948c5d68bdba88bb9a4489` |
| D041 | `ogz-meta/inbox/fable/2026-07-16/session-doctrine/FABIO-ENTRIES-SPEC.md` | 51 | 1–51 | `8bace47503aa360d9ff4bc57ad7382d6f3b30e565edbb48c050697ea8cf14956` |
| D042 | `ogz-meta/inbox/fable/2026-07-16/session-doctrine/ORDERFLOW-CONFIRMATION-SPEC.md` | 68 | 1–68 | `61920df39fd9d40606b6970643771306cb454e58d55d8f7d155404eb2d0789bc` |
| D043 | `ogz-meta/inbox/fable/2026-07-16/session-doctrine/TREY-PARTIAL-EXIT-INTENT-SPEC.md` | 69 | 1–69 | `e7c7a3aef6020dc4401030856f83843124ce4820ac59057b6851adfe2b3e4fc0` |
| D044 | `ogz-meta/ledger/entryexit.md` | 339 | 1–80, 40–44, 81–160, 161–240, 241–300, 301–339 | `665c4a6547350048ca5aa853c5b35f8b05a4a378ad6a6b8e3b0db1ed0280a562` |

## Read but excluded

- `ogz-meta/inbox/astra/11-CANDLE-FOLLOWUP-HANDOFF.md` — lines 1–61, SHA-256 `d43298a2f18254b1501bbc27c8ea0ac80ad0ceda9ca59af4b80f70f0baf0f49f`. Read completely; Mercury seat/context delivery follow-up, not entry/exit research.
- `ogz-meta/inbox/astra/OGZ-HANDOFF-2026-09-02-FABLE-WALK.md` — lines 1–85, SHA-256 `2268ae88467b2a3faf8a1e3cc97c5e87b025158f5eb05e2b3c733a840800bcc8`. Read completely; broad historical walk bootstrap rather than the selected research chain.
- `ogz-meta/inbox/astra/OGZ-EXECUTOR-EVIDENCE-2026-11-09.zip::evidence/EXECUTOR-UPDATE-2026-11-09.md` — lines 1–29, SHA-256 `757d4b9097f30c30f1fc055233896ef70f0b9dc064dfd8f3d80d3df77d61fcb1`. Read completely, then excluded: attributed operational summary containing historical paper-activity counts, position symbols and process IDs. No underlying state, journals, credentials or process environment was opened; original remains untouched.

The excluded operational report is the only additional exposure of historical aggregate activity/process metadata in this collection pass. Its underlying private evidence was neither opened nor copied. Research documents themselves can reference past accounting examples, performance claims and old procedures; these remain historical prose, not current verification or instructions.

The alignment refresh was verified separately by the parent. No alignment packet is duplicated here.
