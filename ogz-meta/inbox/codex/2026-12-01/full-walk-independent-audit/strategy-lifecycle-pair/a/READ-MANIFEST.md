# Actual read and source manifest — investigator A

Snapshot: 2026-12-01T17:27:40.763603+00:00. Branch `codex/archive-legacy-env`, HEAD `dde3efb048bc8dffb4db49d3826f70e38ab618f0`. The index was empty at this check. The tracked dirty inventory remains the 20 inherited paths listed below; no production or configuration file was edited by this investigator.

Technical reading consists of 229 logged read calls covering 64 source/configuration/helper files: 42 full reads and 22 partial reads. The union covers 34779 source lines; repeated ranges count once. These counts describe reading, not test coverage or runtime acceptance. All 64 current source hashes match their recorded read hashes. Required alignment/assignment hashes and counts also match. `SOURCE-MANIFEST.json` contains exact paths, SHA-256, counts, ranges, unread ranges, dates, source drift checks and hash-only identity for all inherited dirty paths.

## Operating and assignment reads

The parent verified the full alignment receipt before technical release. Nine operating documents were read in full, plus only the designated 187 user-authored walk lines. The 43-line pair assignment was read in full. The operating reading and conflicts are preserved in `ALIGNMENT-RECEIPT.md`; these reads are separate from the technical counts above. The memory-registry exposure is partial and is not a technical authority.

| Path | Lines | Actual read ranges | Read SHA-256 |
|---|---:|---|---|
| `AGENTS.md` | 233 | 1-233 | `6d3590a7b52bf1b0ed7437996cfb7a9139510fbd09fccddf1f0ee31910bad88e` |
| `ogz-meta/AGENTS.md` | 529 | 1-529 | `e7dac898f4ec950c871dda9d1912bc9fde51588e909b3f351bf80183da32d6cf` |
| `ogz-meta/Alignment/README.md` | 175 | 1-175 | `191391b82c7c5711cef7a2e443c64fc4e54b13258b4a7c736af2f82126cb7d15` |
| `ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md` | 81 | 1-81 | `8ad701fffe6dfe0efab2d0dddfcb8680290e7531ac67366b63481c8aa27cb209` |
| `ogz-meta/Alignment/TREY-RULINGS.md` | 49 | 1-49 | `f460c5fbb0c8db96c9a76e87fdd78e4db613f05a139ab71a5201124e9773b4f2` |
| `trai_brain/mercury-bridge/README.md` | 287 | 1-287 | `50086d914c99f82f513a8d0fe8fd1cc318604c3c6b401e670caca231d596809a` |
| `mercury.ignore` | 53 | 1-53 | `97eaefcb94ed065dcedfdfbdf4686728cdc42253a0cfe96ca7086e2f8e300840` |
| `ogz-meta/ROUTING.md` | 24 | 1-24 | `dea7ba3fbef1791ed0de21bf7b6b28a1210b4b88f6911b9fa062837e74f08647` |
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/ALIGNMENT-DISPATCH.md` | 57 | 1-57 | `f9e19b4fa2fea84547ae963f8303faa5de7466981557cc1c0f6725a3500a4c02` |
| `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md` | 266 | 1-168; 234-252 | `31b446954c1c80be0ec6d7338b54383aa49625b10e517afc0f45ecec8a1a54bf` |
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/PAIR-PROMPT.md` | 43 | 1-43 | `61e2a9540e5eae5cbc7ee2ba6ba8ea146061161ec988e4015d0d758ac4bc873c` |

## Actual technical reads

Full means every line was displayed and read across the listed ranges. Partial means exactly those ranges; the JSON manifest names every unexamined range. Full-file hashing is not a claim to have read omitted content. Registration/caller searches and file censuses supplemented these reads; their match output is not presented as full reading.

| Path | Total lines | Coverage / unique lines | Actual read ranges | SHA-256 |
|---|---:|---|---|---|
| `config/internals.json` | 2939 | partial / 188 | 1-120; 1214-1263; 2808-2825 | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` |
| `config/settings.json` | 3948 | full / 3948 | 1-3948 | `f70e40496f72489bf17d832123cb193a39dedc2977558cf9b39adb890fd25cae` |
| `core/BotStateFrame.js` | 181 | full / 181 | 1-181 | `873a02e9ee1ed1d0e484b05db41190dfabdaaaa35d614bc940770fd019aefb4e` |
| `core/CandlePatternDetector.js` | 599 | full / 599 | 1-599 | `ccabedf2e3f2f744137a9bc0c2da14b2a3b6fedf10a92cff3a6151326f7914a8` |
| `core/CandleStore.js` | 363 | partial / 85 | 1-85 | `4dfcd6b8af14c02f2f7c95e5967f5d6bd327f751b86a1b1c42923ec65e7cdfe0` |
| `core/DashboardBroadcaster.js` | 197 | full / 197 | 1-197 | `bb3c6543e1de4a156617e65bf86b6dcce8d23b1f3fefe5f2d642592076542b0b` |
| `core/EnhancedPatternRecognition.js` | 786 | full / 786 | 1-786 | `3358f596a02c93fd2f468c5160e44493d2db38013e3f0f1d77c8e4bf5bfb9d39` |
| `core/ExitContractManager.js` | 1111 | full / 1111 | 1-1111 | `57b49b897f638786ef2745c59db642ae4cf2c2622a49eec134da4f4687ce0dcf` |
| `core/FeatureExtractor.js` | 319 | full / 319 | 1-319 | `b5be346ab3c8d62be1c42b2ca81b7161ff1c26f7b9bbd918e1cdab352ae7daf4` |
| `core/FibonacciDetector.js` | 372 | partial / 240 | 1-117; 250-372 | `c8973ba0b14ae27a1e7dca771b6189d72bf01cca5b28d5a1a4d42d98e4330330` |
| `core/ModuleAutoLoader.js` | 452 | full / 452 | 1-452 | `182e0df810fd622767b0aa0ddda326210865b0ea8cc06185b25e08c35c716b78` |
| `core/OgzTpoIntegration.js` | 583 | full / 583 | 1-583 | `3c25f1f3463d0ddac84fa934401bab2b95a69511c01aace2547a6f2160001f35` |
| `core/OrderExecutor.js` | 5839 | partial / 3918 | 1-480; 1769-2200; 2578-2695; 2835-2905; 3023-5839 | `599cc7a3badbff5c700a2be649cd1ae52b28f9119da579582326b70ff38a7e4b` |
| `core/OrderRouter.js` | 663 | partial / 116 | 145-260 | `2413addbfeb41edce08d11096c5a98d1b08d4a389519c7195bd3b2259cb6bf2b` |
| `core/PIDController.js` | 378 | full / 378 | 1-378 | `0547d70f57b72b1a6f44ea5562a4d21036c4b31bdd4bb24711e7959ac93213d4` |
| `core/PatternScope.js` | 93 | full / 93 | 1-93 | `872a2a74cb4ad1085a665505f228a2d30b8c4adfeaaa143b92d2b7aa4b41a9ce` |
| `core/PerformanceAnalyzer.js` | 1175 | partial / 141 | 160-300 | `c7c39eca75304124e1f9f197d0cd885759115dc7b3ade45c1ba0c5a5b8214ab2` |
| `core/PolicyBuilder.js` | 574 | full / 574 | 1-574 | `a60fc316131b44d50b6f665f2bc423cc18eaa1e0b391e4ec96e2248ea8afeaa6` |
| `core/PositionTracker.js` | 566 | partial / 116 | 123-238 | `3ec7bcbee8f23e700a6a84985b6524e8ef708ecd10bf7b2a1160ac76fbf0f4ea` |
| `core/ProfitExitPlanner.js` | 338 | full / 338 | 1-338 | `0d51678b5746e5b15811550560a4d6f06834435a94812b70ad25b04fda5f2ef3` |
| `core/RegimeDetector.js` | 311 | full / 311 | 1-311 | `f719e946821e818fbe40c2f20eaf7dda42e8bc15e6b68c664574d93f78835a48` |
| `core/RiskManager.js` | 145 | full / 145 | 1-145 | `4b7ba8b85de938eb410e2053764eb92f4799ffea8fd08e571afbaf48c19b23f0` |
| `core/SessionRouter.js` | 2032 | partial / 246 | 175-260; 450-553; 1952-2007 | `75c6285df4c9db67f41589d3f3e1da6ee7c6a4e73caa19256d029141a6c8f563` |
| `core/StateManager.js` | 5116 | partial / 1415 | 1219-1545; 3045-3930; 4851-4943; 4960-5068 | `94d1c878d1f1dc1e72f4474b344428faf405ac130aa88bb2022818b485a1fd28` |
| `core/StrategyOrchestrator.js` | 3121 | full / 3121 | 1-3121 | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` |
| `core/SymbolTradingContext.js` | 135 | full / 135 | 1-135 | `b51a97564d335c1d1687f58de52abeadf80603ecc93def6f9d4792c7c73e117f` |
| `core/TRAIDecisionModule.js` | 1195 | partial / 320 | 39-358 | `8fe62ee8f07d9456cfe2bd3b7b0a8008358846f09fb245dc7c5bc05eb28f1a97` |
| `core/TradeJournalBridge.js` | 1767 | partial / 246 | 159-201; 732-789; 1009-1153 | `d0018f5a26d42fc3e8c0b58125e815e3c5d9ac435f513d08e7ed66a74570e4e5` |
| `core/TradingLoop.js` | 2312 | full / 2312 | 1-2312 | `b22380af3e28e1085a9dd490bed9fd6f201b46adb778408e2b312f806e98d200` |
| `core/UnifiedPatternMemory.js` | 1229 | partial / 748 | 151-475; 500-570; 735-890; 921-991; 1047-1171 | `5cb8fd7cf79f3f2b7b47872f21fb733ab5dc769f78dc540518794c26d1017fb5` |
| `core/WebSocketManager.js` | 527 | partial / 63 | 88-150 | `318df3b733589c19862a36edd4e19189120e780e88ae8b8b8fe1a8777df7e98b` |
| `core/dto/ExitContractOwnership.js` | 17 | full / 17 | 1-17 | `5574b18d725b7ce0c544ccc47e39d1bd33d84cd82b6e402808a137b55ba0e3aa` |
| `core/dto/FrozenExitPolicy.js` | 70 | full / 70 | 1-70 | `76300ec0b959d5964fa14a49cefbf9614718a35b723e22e7062bb8fe84f359f4` |
| `core/exit/BreakEvenManager.js` | 90 | full / 90 | 1-90 | `f2dbe9294f5b8d7d0c6d3e6eba35af76f4e825f344fbe5cd8da7dc87ebbb72b7` |
| `core/exit/MaxHoldChecker.js` | 55 | full / 55 | 1-55 | `84aeefd5e9243466168ce63101617a9bb427c05d15fa8ca46d0fce37e337797b` |
| `core/exit/StopLossChecker.js` | 86 | full / 86 | 1-86 | `417f319632b7935a451ba599c0ea770dc2c2530a126abb150136bec0a903249d` |
| `core/exit/TakeProfitChecker.js` | 38 | full / 38 | 1-38 | `cf599d44caf1f985409857a3a2d7671640a1607861e5f3a3cc617777683fbf6b` |
| `core/indicators/IndicatorEngine.js` | 1680 | partial / 403 | 1-185; 194-215; 300-450; 496-540 | `1d144ca06465809b222295d2fa7239f85442fbbdced854f9b2e4c57106392bf9` |
| `foundation/ConfigLoader.js` | 4658 | partial / 622 | 1044-1230; 2235-2355; 2490-2582; 4190-4410 | `254a1b9ec86ece1032282cf27df7ce97bca2a2db000810cd6550f88a9d35fb8b` |
| `modules/BreakAndRetest.js` | 664 | full / 664 | 1-664 | `7fdc3f2144be8ae34de5cad9e640a0222486f52118a613221912eca23fdf7fb0` |
| `modules/DonchianBreakout.js` | 190 | full / 190 | 1-190 | `3f94f405ea7ac48cdf8084a13f5dad4547bd8f2e1f85eaa87c905bf50ceebba2` |
| `modules/EMASMACrossoverSignal.js` | 651 | full / 651 | 1-651 | `1165fea5ed6b505b518c10be20752418d6bf4373eb1fdf39c73e1575ce7fddc0` |
| `modules/EMATrendRetest.js` | 348 | full / 348 | 1-348 | `6fee322d2101ff276da5a93dd93ad277c86424deb84dff0b4dc451aec7debdf3` |
| `modules/FairValueGapDetector.js` | 233 | full / 233 | 1-233 | `c59c640bbedc6fa1d7ea1ac67c01dfa4e31f0edea957221cdca094a2fe8ee6bd` |
| `modules/LiquiditySweepDetector.js` | 553 | full / 553 | 1-553 | `91f353ccd60991a2e943d434f9fdc7ef4cd2070d9f4bad7998b9b32474df5f40` |
| `modules/MADynamicSR.js` | 1171 | full / 1171 | 1-1171 | `3ffcd8c3eb4b06520f2567848b42bdd9d50cc4d8852bcf0230e8519d354cee1a` |
| `modules/MultiTimeframeAdapter.js` | 519 | partial / 388 | 73-291; 351-519 | `18fb966ad5e34782e24e7bc86e9b020f5a7cc647f2937ef57ec6c54a00f36e0a` |
| `modules/NoWickImbalance.js` | 632 | full / 632 | 1-632 | `d838e1f44cae20a3e98a175bc08c5e95f6b2fa1787e01baa5927c2471bcd341e` |
| `modules/OpeningRangeBreakout.js` | 581 | full / 581 | 1-581 | `f2c3c0ada9e4e22c1894d19bf9cc08e566265883d9a9bdce713a33eb7d752042` |
| `modules/PropSafeEMAPullback.js` | 365 | full / 365 | 1-365 | `2c2129affcdaa24fdeb6162fadecbfaaef1140e5362b94ac69117ed2187247c1` |
| `modules/RSI2MeanReversion.js` | 191 | full / 191 | 1-191 | `6e5a1f7dea7514d596df051549b150c86cfd1808db05e4051642e0bfe6ea655f` |
| `modules/SmartMoneySweep.js` | 1052 | full / 1052 | 1-1052 | `777dfbd28beaebd5a88286e0173f227804554bbf232f6d81d35084819f2bca7e` |
| `modules/TimeSeriesMomentum.js` | 178 | full / 178 | 1-178 | `f98be214b42a1bb7359312f3ff6a5db339d85c37e5f13ab1d54793b5b8ad4367` |
| `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/PAIR-PROMPT.md` | 43 | full / 43 | 1-43 | `61e2a9540e5eae5cbc7ee2ba6ba8ea146061161ec988e4015d0d758ac4bc873c` |
| `ogzprime-ssl-server.js` | 2393 | partial / 74 | 2115-2188 | `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159` |
| `pine-transpiler/core/PineRuntime.js` | 2026 | partial / 137 | 204-248; 814-905 | `129939e8794fb661f0a4ec0718259a653f75192ca11649df7e4b1e258d379a52` |
| `pine-transpiler/core/PineStrategyBridge.js` | 174 | full / 174 | 1-174 | `f3cee47a117158d2840b1e7601aff85c0cbb32c59ecdd429bdcc5670d98e33a6` |
| `pine-transpiler/modules/SmartMoneySweep-v4.js` | 730 | full / 730 | 1-730 | `37d840c7f199293d190cde43f10e40462ce34d4cca69e72dd36bd3eead3087dd` |
| `public/js/panels/configuration-settings.js` | 657 | partial / 122 | 433-554 | `cc187751605195eae2a9afbd69e56c90061bf59259a50413f15a300ca0ea6c43` |
| `public/js/panels/open-positions.js` | 1172 | partial / 97 | 770-835; 1025-1055 | `028e61b2d6ef3024705ec84eb4f7e0c91b861305a7c452bbb45851fe6df3b19f` |
| `public/js/panels/strategy-leaderboard.js` | 366 | partial / 177 | 1-70; 260-366 | `444c9d7cc6840c64225c0353621d1f8565a7f240700307fbba1c173f392910c0` |
| `run-empire-v2.js` | 4054 | partial / 754 | 655-750; 960-1105; 1298-1454; 3190-3385; 3872-4030 | `d8b46386f3963305367b032e5eeb24c60e2fb4c3fb8bdc7c04b96e2e3948c437` |
| `scripts/test-isolated.py` | 114 | full / 114 | 1-114 | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` |
| `src/indicators/ogzTwoPoleOscillator.js` | 354 | full / 354 | 1-354 | `a0e62233882e4a24c475e0ac6767871591fd1f18459edd8098b29da410734906` |

## Truncation, recovery and exposure qualifications

- No required operating-document or designated user-span truncation remains unresolved. Technical broad search/census outputs were sometimes truncated; no whole-file or exhaustive-search claim relies on those omitted outputs. The targeted full/ranged reads establish the manifest coverage.
- A broad census filter initially excluded filenames containing `test`, which also omitted BreakAndRetest and EMATrendRetest. The filter was corrected to exclude test directories; both strategy files were recovered and read in full.
- A truncated OrderExecutor range around 4250-4285 was recovered. Orchestrator ranges 2265-2335, 2598-2644, 2804-2895 and 2930-3054 were explicitly reread after an output-boundary concern. The final receipt audit also recovered StateManager 3211-3443, completing the cited reservation/acceptance/release boundary. No unresolved truncation is claimed as read.
- The first final-review print of REPORT.md was truncated at the tool aggregate-output limit; its omitted middle and final ranges were subsequently displayed and read. This involved the investigator's own report, not an additional technical source.
- Incidental caller-search output exposed only question strings at `tools/run-audit.js:46`, `tools/run-audit-revised.js:99,103` and `tools/run-audit-revised-part2.js:85,87`. No answers or prior audit findings were opened. This exposure is disclosed rather than erased.
- Required operating documents and inherited developer context contained historical runner/configuration/Mercury/SessionRouter claims; recent commit subjects mentioned prior backtest repairs. These were not used as the current implementation map. Memory registry lines 55,66,90-91,95,103,213,218,226,238 were returned by a required quick search; no linked historical rollout was opened. See the alignment receipt for its hash.
- One attempted read used a nonexistent Pine bridge path, and a configuration introspection attempt assumed an absent profile shape. The errors led to corrected source discovery; neither is represented as a source read or behavior proof.
- Source comments containing prior architectural claims were treated as leads. Concrete contrary evidence, including actual strategy attribution and normalized ATR units, is recorded in REPORT.md.
- No peer findings, prior technical reports, historical architecture narratives, changelog narratives or archived technical memories were read before freeze. Parent checkpoint messages supplied coordination/source-identity status only.

## Inherited tracked state

```text
 M CHANGELOG.md
 M config/internals.json
 M config/settings.json
 M core/ExitContractManager.js
 M core/OrderExecutor.js
 M core/StateManager.js
 M core/StrategyOrchestrator.js
 M core/TradingLoop.js
 M core/dto/DecisionLedgerSchema.js
 M foundation/ConfigLoader.js
 M modules/DonchianBreakout.js
 M modules/EMATrendRetest.js
 M modules/PropSafeEMAPullback.js
 M modules/RSI2MeanReversion.js
 M modules/TimeSeriesMomentum.js
 M ogzprime-ssl-server.js
 M test/mercury-astra-challenger.test.js
 M test/session-router-fail-safe.test.js
 M test/trade-replay-capture-contract.test.js
 M trai_brain/mercury-bridge/react-loop.js
```

The initial HEAD was `eb4fbb57c5fa172abe3fba7f5f6afbce98f3fceb`. The parent reported later documentation-only commits and remote confirmation; this investigator did not inspect those narratives or independently contact the remote. The current source/read hash comparisons independently establish no drift for inspected source. The manifest hashes all 20 inherited dirty paths at snapshot time; hash-only entries for unread files do not pretend to establish their content or a separately captured initial hash. No untracked inventory was dumped, no `git write-tree` was invoked and no index, commit, push or runtime operation was performed.

## Verification and remaining limits

`DIAGNOSTIC-RECEIPT.json`, `DIAGNOSTICS.md`, `fixtures/lifecycle-boundaries.cjs` and the complete `diagnostic-boundaries-07.log` establish the final isolated invocation, fixture hash, observed output and actual exit 0. Earlier attempt logs are preserved with their limitations, including an unrecovered attempt-04 exit status and unavailable historical fixture hashes. No successful check was rerun merely to increase counts.

All 16 built-ins and the retained generated strategy have both entry and lifecycle matrix rows. Shared boundaries are grouped only where their callers/consumers were traced. The matrix explicitly leaves natural full strategy round trips, provider/broker behavior, real learned-bank quality, running profile/account state, arbitrary extension callers and dormant orphan algorithms unverified. This is a research packet; it does not certify live behavior, profitability, the walk stop, or production readiness.
