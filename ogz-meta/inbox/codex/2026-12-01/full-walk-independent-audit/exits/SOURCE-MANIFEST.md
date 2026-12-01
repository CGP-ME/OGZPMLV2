# Stop 6 source identity and read coverage

Generated from SOURCE-BASELINE.json, SOURCE-READS.jsonl and isolated import receipts. Read READ-COVERAGE-NOTES.md before interpreting ranges. Governing-document and archive-member full-read coverage is in ALIGNMENT-RECEIPT.md.

Captured: 2026-12-01T03:16:20.713376+00:00. Branch: `codex/archive-legacy-env`. HEAD: `2dfce5a38777eadc74fc2c3003d5371c9bc9aaa8`. HEAD tree: `4478456b9c1dab3f08ffbb01c4b7b288c0930dc7`. Index empty: `True`.

Baseline source files checked: 657. Source hash changes: 0. Files with recorded ranges: 56. Explicit full reads: 19.

| Source path | Lines | SHA256 | Coverage | Requested ranges (merged) |
|---|---:|---|---|---|
| `brokers/AlpacaAdapter.js` | 1364 | `c42ad3486f914d43c4056461de0659b3d796ba9595aafd10d509c8ede555d78d` | selected line ranges; not full file | 487-682 |
| `brokers/KrakenIBrokerAdapter.js` | 586 | `8f7f045d5d7e6ec24088dc696601c8ee41522839878c3d3e7f6d9166262e6a52` | selected line ranges; not full file | 1-35, 173-220, 274-299 |
| `config/internals.json` | 2939 | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` | JSON field projections / search only; not full file | none |
| `config/settings.json` | 3931 | `8b14bc3e976a0881e2f1d092c3f0ea302722bb64ebf8b2260752450ea51a467f` | JSON field projections / search only; not full file | none |
| `core/BacktestRecorder.js` | 807 | `3377ecc4bf9f6c52056a6daed50909c9f860e28c7fb6078ce979bc4aac6c77a6` | selected line ranges; not full file | 163-232, 285-325 |
| `core/BacktestRunner.js` | 580 | `251a095951d2b2fe686df147461d2dcc14d52b1b0b11178e5c71f2b8d2fc9d0e` | selected line ranges; not full file | 250-350 |
| `core/CandleHelper.js` | 104 | `33195306d283e2d0e23868849c87953ee5a6cecbbb74d1cb8c619af16701e5f3` | loaded in isolated probe; not a human full source read | none |
| `core/CandleProcessor.js` | 1266 | `ee750ecee3ea9bffea57687ba3470a9c9b336b4677c2fc7ffda0cab39f88ddd9` | selected line ranges; not full file | 1147-1174 |
| `core/DecisionLedgerLogger.js` | 134 | `367aa42bc0d6f2be49129b61190e446fe6b7ef806c8f6175227d36d6d0476fb1` | selected line ranges; not full file | 1-73 |
| `core/ExitContractManager.js` | 1111 | `57b49b897f638786ef2745c59db642ae4cf2c2622a49eec134da4f4687ce0dcf` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-1111 |
| `core/FeeModel.js` | 174 | `1cfc40f1d61f553ed48abc66aff05e563d4357a729080dfd7969ff0a1cacd74a` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-174 |
| `core/IndicatorCalculator.js` | 518 | `6f6f7c813740a5f02839584f87bf8dcf0b01fb57e9acee70377fe5a52e0ba155` | loaded in isolated probe; not a human full source read | none |
| `core/KillSwitch.js` | 184 | `92eff1dc3f5b3ddf1441b2f75c965143215be9fefee3d8043920e18e1fa81bd6` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-184 |
| `core/ModuleInitializer.js` | 39 | `bda4267081c6b13cf64ce3d42be79bdb12e6f1161f98a47ac1f50e7b39d45beb` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-39 |
| `core/OrderExecutor.js` | 5835 | `dd2eb22f274825093c8e1dc6a05f2d1ae8aee0447c38ab8602515971ccc21b76` | selected line ranges; not full file | 1-286, 405-450, 620-670, 990-1066, 1129-1178, 1427-1747, 2296-2391, 2578-2867, 3023-4170, 4600-5045, 5080-5835 |
| `core/OrderRouter.js` | 663 | `2413addbfeb41edce08d11096c5a98d1b08d4a389519c7195bd3b2259cb6bf2b` | selected line ranges; not full file | 1-410 |
| `core/PolicyBuilder.js` | 574 | `a60fc316131b44d50b6f665f2bc423cc18eaa1e0b391e4ec96e2248ea8afeaa6` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-574 |
| `core/PositionEffect.js` | 50 | `70a5a4df27ccfd8972ab6bbfa954776abc64839ba1e80e8f061bca704f35e0b0` | loaded in isolated probe; not a human full source read | none |
| `core/PositionTracker.js` | 566 | `3ec7bcbee8f23e700a6a84985b6524e8ef708ecd10bf7b2a1160ac76fbf0f4ea` | selected line ranges; not full file | 385-450 |
| `core/ProfitExitPlanner.js` | 338 | `0d51678b5746e5b15811550560a4d6f06834435a94812b70ad25b04fda5f2ef3` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-338 |
| `core/RiskManager.js` | 145 | `4b7ba8b85de938eb410e2053764eb92f4799ffea8fd08e571afbaf48c19b23f0` | selected line ranges; not full file | 115-142 |
| `core/SessionRouter.js` | 2032 | `75c6285df4c9db67f41589d3f3e1da6ee7c6a4e73caa19256d029141a6c8f563` | selected line ranges; not full file | 140-305, 307-382, 430-557, 1360-1496, 1568-1660, 1707-1788, 1950-1985 |
| `core/StateManager.js` | 5114 | `9eb964c9622d1b4ec899b70fb4c84202e165d2a228dc65e3d047bd2d84ecccaf` | selected line ranges; not full file | 1-225, 250-340, 615-1000, 1043-1135, 1138-1235, 1270-1348, 1648-1720, 1760-1835, 2390-2518, 2520-2545, 3033-3250, 3350-3910, 4035-4065, 4220-4280, 4294-4653, 4765-4800, 4960-5040, 5086-5114 |
| `core/StrategyOrchestrator.js` | 3121 | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` | selected line ranges; not full file | 105-200, 470-552, 696-811, 1540-1915, 1950-2215, 2870-3018 |
| `core/Supervisor.js` | 1066 | `42b3891f7685e496d7899a67ad077c740b0e72babfd93fd5be9370160c88a8ac` | selected line ranges; not full file | 680-736 |
| `core/TradeJournal.js` | 1512 | `b44734bdbc0db3f415c8a6da94b2472e03fa87f413bd3eeacdb21a79e7c51e97` | selected line ranges; not full file | 840-1045, 1220-1298 |
| `core/TradeJournalBridge.js` | 1767 | `d0018f5a26d42fc3e8c0b58125e815e3c5d9ac435f513d08e7ed66a74570e4e5` | selected line ranges; not full file | 230-370, 1000-1148, 1640-1736 |
| `core/TradingLoop.js` | 2312 | `fceab3a78d85ca4f8f4d5deb0681dace5c23d6cbadc7d29813b1194f7982ce5e` | selected line ranges; not full file | 870-1020, 1040-1345, 1460-1605, 1983-2118 |
| `core/TtpCutoffEnforcer.js` | 989 | `8f9fbdc66d6818c50916511c89e8346c14f420f065097f2cd3362cfc13256876` | selected line ranges; not full file | 1-450, 580-865, 900-989 |
| `core/WebSocketManager.js` | 527 | `318df3b733589c19862a36edd4e19189120e780e88ae8b8b8fe1a8777df7e98b` | selected line ranges; not full file | 65-110, 285-400 |
| `core/dto/ExitContractOwnership.js` | 17 | `5574b18d725b7ce0c544ccc47e39d1bd33d84cd82b6e402808a137b55ba0e3aa` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-17 |
| `core/dto/FrozenExitPolicy.js` | 70 | `76300ec0b959d5964fa14a49cefbf9614718a35b723e22e7062bb8fe84f359f4` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-70 |
| `core/dto/IndicatorSnapshotDTO.js` | 85 | `77e2e0d313aedff1bf606fb39b4e4e802e658d0cedcf022b6994cd9c8f98b00e` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-85 |
| `core/exit/BreakEvenManager.js` | 90 | `f2dbe9294f5b8d7d0c6d3e6eba35af76f4e825f344fbe5cd8da7dc87ebbb72b7` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-90 |
| `core/exit/MaxHoldChecker.js` | 55 | `84aeefd5e9243466168ce63101617a9bb427c05d15fa8ca46d0fce37e337797b` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-55 |
| `core/exit/StopLossChecker.js` | 86 | `417f319632b7935a451ba599c0ea770dc2c2530a126abb150136bec0a903249d` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-86 |
| `core/exit/TakeProfitChecker.js` | 38 | `cf599d44caf1f985409857a3a2d7671640a1607861e5f3a3cc617777683fbf6b` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-38 |
| `core/indicators/IndicatorEngine.js` | 1680 | `1d144ca06465809b222295d2fa7239f85442fbbdced854f9b2e4c57106392bf9` | selected line ranges; not full file | 372-420 |
| `ecosystem.config.js` | 103 | `26a2a68118ea16c2e3c06b75b51c3aed1fe89fc56fcb0912e5095fea9716b555` | selected line ranges; not full file | 44-103 |
| `foundation/ConfigLoader.js` | 4658 | `254a1b9ec86ece1032282cf27df7ce97bca2a2db000810cd6550f88a9d35fb8b` | selected line ranges; not full file | 650-732, 975-1015, 1117-1129 |
| `kraken_adapter_simple.js` | 1480 | `4078a049b53a52ec7b235dacf857b47ca92ef5bcff5d3617fb566cd25e7fc5bf` | selected line ranges; not full file | 500-610, 882-950 |
| `modules/BreakAndRetest.js` | 664 | `7fdc3f2144be8ae34de5cad9e640a0222486f52118a613221912eca23fdf7fb0` | selected line ranges; not full file | 1-70, 400-455, 470-516 |
| `modules/DonchianBreakout.js` | 190 | `3f94f405ea7ac48cdf8084a13f5dad4547bd8f2e1f85eaa87c905bf50ceebba2` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-190 |
| `modules/EMATrendRetest.js` | 348 | `6fee322d2101ff276da5a93dd93ad277c86424deb84dff0b4dc451aec7debdf3` | selected line ranges; not full file | 300-348 |
| `modules/LiquiditySweepDetector.js` | 553 | `91f353ccd60991a2e943d434f9fdc7ef4cd2070d9f4bad7998b9b32474df5f40` | selected line ranges; not full file | 438-495 |
| `modules/NoWickImbalance.js` | 632 | `d838e1f44cae20a3e98a175bc08c5e95f6b2fa1787e01baa5927c2471bcd341e` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-632 |
| `modules/OpeningRangeBreakout.js` | 581 | `f2c3c0ada9e4e22c1894d19bf9cc08e566265883d9a9bdce713a33eb7d752042` | selected line ranges; not full file | 451-519 |
| `modules/PropSafeEMAPullback.js` | 365 | `2c2129affcdaa24fdeb6162fadecbfaaef1140e5362b94ac69117ed2187247c1` | selected line ranges; not full file | 315-365 |
| `modules/RSI2MeanReversion.js` | 191 | `6e5a1f7dea7514d596df051549b150c86cfd1808db05e4051642e0bfe6ea655f` | selected line ranges; not full file | 120-191 |
| `modules/SmartMoneySweep.js` | 1052 | `777dfbd28beaebd5a88286e0173f227804554bbf232f6d81d35084819f2bca7e` | selected line ranges; not full file | 864-960 |
| `modules/TimeSeriesMomentum.js` | 178 | `f98be214b42a1bb7359312f3ff6a5db339d85c37e5f13ab1d54793b5b8ad4367` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-178 |
| `ogzprime-ssl-server.js` | 2393 | `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159` | selected line ranges; not full file | 144-212, 1880-2240 |
| `public/js/operator/trade-manager.js` | 167 | `8a0cf7ddd86ecde4ac3f79a962fe312b0e9a0d5a456949f7364614a4d535248f` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-167 |
| `public/js/panels/header-strip.js` | 1096 | `5e93ca609b16898f0ca482eb3c543524d5df0f8b15b82dab02e96d46856301bb` | selected line ranges; not full file | 811-844 |
| `public/js/panels/open-positions.js` | 1172 | `028e61b2d6ef3024705ec84eb4f7e0c91b861305a7c452bbb45851fe6df3b19f` | selected line ranges; not full file | 1070-1135 |
| `public/proof/track-record/app.js` | 554 | `a0cfa41b06e16dc4c46b8a690558933f8487695671091d8b683a12cb1f10833e` | selected line ranges; not full file | 1-85 |
| `public/unified-dashboard.html` | 3467 | `9e81c19183d0d0b01464768f1abb5c78f61ac7945920ed2a1eaacbdcfbc3fcd4` | selected line ranges; not full file | 2898-2920, 3378-3390 |
| `run-empire-v2.js` | 4050 | `a196f8a598e98773351922268b3761429117093a1d299a6ede0b4d2ecb7796d8` | selected line ranges; not full file | 770-865, 1195-1238, 1338-1425, 1678-1772, 1950-2115, 2540-2732, 3380-3430, 3868-4050 |
| `scripts/supervisor-daemon.js` | 575 | `4da0a416174ab0aa9e4ef496215a4980db04cc5c82f91ab2a469e20e4cf4048c` | selected line ranges; not full file | 1-83, 186-269, 375-450, 510-575 |
| `scripts/test-isolated.py` | 114 | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-114 |
| `tools/kill-switch.js` | 77 | `f55850063f7e09e2a7ccadaa8d6922ca4b147c478bd79a41f411f7246fa73ff5` | full read; truncation recovery accounted in READ-COVERAGE-NOTES.md | 1-77 |

Every source file in the original 657-file metadata baseline is rehashed in SOURCE-MANIFEST.json. Dirty tracked-file hashes and actual tracked status are retained there separately. No production file was changed by this agent.

The `devtools/claudito` gitlink is `56522b62f6b0e6a842f3ed2e7e2ace83b11cdf77`; its directory is empty. No submodule checkout or fetch was performed. Public proof publishing implementation was not located in the available source and is an explicit dependency gap, not a correctness claim.
