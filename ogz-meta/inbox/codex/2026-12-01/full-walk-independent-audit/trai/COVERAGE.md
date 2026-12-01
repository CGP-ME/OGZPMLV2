# Source read coverage

Source identities and ranges are independent of caller-search inventories. Complete means every line was retrieved and read after repairing truncated output. Partial means exactly the ranges below, without implying the rest was examined.

| Path | Lines | Read ranges | Unread ranges | Complete | SHA-256 |
| --- | ---: | --- | --- | --- | --- |
| `config/internals.json` | 2939 | 283-795, 1262-1368 | 1-282, 796-1261, 1369-2939 | False | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` |
| `config/settings.json` | 3931 | 117-250, 1563-1615, 3750-3931 | 1-116, 251-1562, 1616-3749 | False | `8b14bc3e976a0881e2f1d092c3f0ea302722bb64ebf8b2260752450ea51a467f` |
| `core/BacktestRecorder.js` | 807 | 320-425 | 1-319, 426-807 | False | `3377ecc4bf9f6c52056a6daed50909c9f860e28c7fb6078ce979bc4aac6c77a6` |
| `core/BacktestRunner.js` | 580 | 500-540 | 1-499, 541-580 | False | `251a095951d2b2fe686df147461d2dcc14d52b1b0b11178e5c71f2b8d2fc9d0e` |
| `core/DecisionLedgerLogger.js` | 134 | 1-134 | none | True | `367aa42bc0d6f2be49129b61190e446fe6b7ef806c8f6175227d36d6d0476fb1` |
| `core/EnhancedPatternRecognition.js` | 785 | 1-53, 141-304, 350-465, 540-720 | 54-140, 305-349, 466-539, 721-785 | False | `750cbb3a7b40056a949d70ead9249af65d5566c1b0751179eeccbd940e2c862e` |
| `core/FeatureExtractor.js` | 319 | 1-319 | none | True | `b5be346ab3c8d62be1c42b2ca81b7161ff1c26f7b9bbd918e1cdab352ae7daf4` |
| `core/FeatureFlagManager.js` | 323 | 1-323 | none | True | `38d64b660fe2a4e93efa6cd2c402c07d3596d641cd08ccf0fb01ed7806569efd` |
| `core/NewsSearchProvider.js` | 579 | 1-579 | none | True | `332d4015b794b16b5b561293b6d793f8fa9d3bb539035f703582e917b413b324` |
| `core/OptimizedIndicators.js` | 592 | 1-95 | 96-592 | False | `4d267fd3fc955b05e42732e02f679bb34cbfe91627b0078dcf784c5058df7c76` |
| `core/OrderExecutor.js` | 5835 | 395-535, 4000-4055, 5140-5235, 5675-5765 | 1-394, 536-3999, 4056-5139, 5236-5674, 5766-5835 | False | `dd2eb22f274825093c8e1dc6a05f2d1ae8aee0447c38ab8602515971ccc21b76` |
| `core/OutputPaths.js` | 95 | 1-95 | none | True | `0b1c1da942182adf81ae7783c630acf9142be9078151c11e2124dc1a147ce237` |
| `core/PatternMemoryBank.js` | 1181 | 170-345 | 1-169, 346-1181 | False | `02a9d1c60dce0b2736d9993d008f05ed8ce85b48d8410a31449c5d9447a27707` |
| `core/PatternScope.js` | 93 | 1-93 | none | True | `872a2a74cb4ad1085a665505f228a2d30b8c4adfeaaa143b92d2b7aa4b41a9ce` |
| `core/PipelineSnapshot.js` | 492 | 350-377 | 1-349, 378-492 | False | `138d289b9b45129b455f81037fe37bdbe89a914532ecfb877032cbc61348db47` |
| `core/SessionRouter.js` | 2032 | 1005-1065 | 1-1004, 1066-2032 | False | `75c6285df4c9db67f41589d3f3e1da6ee7c6a4e73caa19256d029141a6c8f563` |
| `core/StateManager.js` | 5114 | 1-120, 514-570, 1790-1840, 3850-3900, 5070-5114 | 121-513, 571-1789, 1841-3849, 3901-5069 | False | `9eb964c9622d1b4ec899b70fb4c84202e165d2a228dc65e3d047bd2d84ecccaf` |
| `core/TRAIDecisionModule.js` | 1195 | 1-1195 | none | True | `b0f50bb1a43f353ce8608812815a24dc5a35f335bf69a08500b508b32209d701` |
| `core/TRAIPatternIntegration.js` | 243 | 1-243 | none | True | `899dd389c58c6cc5c00f6b074f791588b385d0e34424a383f3a6f332e1dd119e` |
| `core/TRAIWebContext.js` | 303 | 1-303 | none | True | `001d8c6ce77fdd352adebed714f5d8e0f003c8c871de00ea602cc18b532d81d8` |
| `core/TradeIntelligenceEngine.js` | 1378 | 90-205, 750-815, 1070-1180 | 1-89, 206-749, 816-1069, 1181-1378 | False | `29d9e341738cf900ebda0498a639881a865081aef31880181ff5ab87fe2c28d0` |
| `core/TradeNarrator.js` | 958 | 1-130, 680-890 | 131-679, 891-958 | False | `47b14c6a487eb8c78cdf8f1cad0764f7fe46fd248ca916f8c21cd6dae423cae0` |
| `core/TradingLoop.js` | 2312 | 710-760, 1400-1470, 1880-1925, 1960-2095, 2120-2312 | 1-709, 761-1399, 1471-1879, 1926-1959, 2096-2119 | False | `fceab3a78d85ca4f8f4d5deb0681dace5c23d6cbadc7d29813b1194f7982ce5e` |
| `core/UnifiedPatternMemory.js` | 1210 | 1-550, 700-875, 1180-1210 | 551-699, 876-1179 | False | `25129ac09fbf3f1e1c98e6d805cd6d2a8dce6e7165bb4eb0967bb58e9b15d712` |
| `core/WebSocketManager.js` | 527 | 245-380 | 1-244, 381-527 | False | `318df3b733589c19862a36edd4e19189120e780e88ae8b8b8fe1a8777df7e98b` |
| `core/WhaleFilings.js` | 282 | 1-282 | none | True | `0227af520fb17f59091d5a28466316fc0089616c0f81307fd383a35162713272` |
| `core/dto/DecisionLedgerSchema.js` | 254 | 1-140 | 141-254 | False | `c19286872229a31493c0b8b1e5cdf63311ccabfd80dbeed9431c4b26af2c8bf3` |
| `core/dto/IndicatorSnapshotDTO.js` | 85 | 1-85 | none | True | `77e2e0d313aedff1bf606fb39b4e4e802e658d0cedcf022b6994cd9c8f98b00e` |
| `core/indicators/IndicatorEngine.js` | 1680 | 358-422 | 1-357, 423-1680 | False | `1d144ca06465809b222295d2fa7239f85442fbbdced854f9b2e4c57106392bf9` |
| `core/invariants.js` | 33 | 1-33 | none | True | `30b80f035651e754ac1e737cf250ae4292a1c2e305a389999d041672058d89b5` |
| `core/persistent_llm_client.js` | 828 | 1-828 | none | True | `fe775717cd69489036a244d890d5c50ec5daf2d27f75a2b8f228234a9e5b6039` |
| `core/trai_core.js` | 1132 | 1-1132 | none | True | `29d7f4df3e0380fd6875a8e8b26c6f0cce443a62692e62e9c749e768ab92e810` |
| `core/trai_llm_config.js` | 85 | 1-85 | none | True | `f4e38657aa260078b9a5f2c22b7476e1bc8998f3bcf26a16b4f9bea5046a5df2` |
| `core/trai_symbol_extractor.js` | 35 | 1-35 | none | True | `0b3f8dbf1f1f9ef6169348d7f98eaf605457ee396ff353ee5fcbfcf15e530c9b` |
| `deploy/create-package.sh` | 86 | 1-86 | none | True | `b40a8e666f22d08f18a69ef525fbd671bbf90fa6a637999d7ad53188917c69ea` |
| `ecosystem.config.js` | 103 | 1-103 | none | True | `26a2a68118ea16c2e3c06b75b51c3aed1fe89fc56fcb0912e5095fea9716b555` |
| `foundation/ConfigLoader.js` | 4658 | 350-398, 520-575, 950-990, 1100-1140, 1440-1540, 2530-2570, 2585-2625, 2795-2850, 4430-4459 | 1-349, 399-519, 576-949, 991-1099, 1141-1439, 1541-2529, 2571-2584, 2626-2794, 2851-4429, 4460-4658 | False | `254a1b9ec86ece1032282cf27df7ce97bca2a2db000810cd6550f88a9d35fb8b` |
| `ogzprime-ssl-server.js` | 2393 | 1-1345, 1800-2050, 2085-2265, 2350-2393 | 1346-1799, 2051-2084, 2266-2349 | False | `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159` |
| `package.json` | 85 | 1-85 | none | True | `eb9038d2fcbf61fc38af4c46346679ff92e0c05bed58f929c17bcdc8b1e62f3d` |
| `public/js/core.js` | 361 | 1-130, 220-350 | 131-219, 351-361 | False | `0470d22842d84762d4c117d8484f817dbd9819d5a6f4e9bbe515570a66942c90` |
| `public/js/panels/bot-intelligence.js` | 65 | 1-65 | none | True | `3d44341559e046d4479f14831e122b7a8f896a38b435c063647a845459792010` |
| `public/js/panels/chain-of-thought.js` | 732 | 1-200, 340-732 | 201-339 | False | `28dd8a467348f2a4127c5944c10eede369a87980225360d8602361d0b2f1d8a3` |
| `public/js/panels/header-strip.js` | 1096 | 875-915 | 1-874, 916-1096 | False | `5e93ca609b16898f0ca482eb3c543524d5df0f8b15b82dab02e96d46856301bb` |
| `public/js/panels/news-ticker.js` | 783 | 490-690 | 1-489, 691-783 | False | `0a459e09316d8f530ab5bbecacc4295376a2d237b99ad0560702b3b443fd5cd4` |
| `public/js/panels/trai-brain.js` | 1079 | 1-1079 | none | True | `4514158fa830b5b363bb1c8a94e660126ac2688b575babd5e6e4e7f0a411bab8` |
| `public/js/run-frontend-empire-v2.js` | 709 | 1-125 | 126-709 | False | `ea7891f80af511f6affad18a8e76af11493bed8ab94682283ee12aa102700c19` |
| `public/snapshot.html` | 565 | 411-565 | 1-410 | False | `cf2198f626547917aa97bf430b822685bb579ff3eb5edf63fd249e88671242ca` |
| `public/trai-widget.js` | 641 | 1-80, 280-641 | 81-279 | False | `654e172fd5839eeff0807047a24aaffc6b4b4f0e95f4177914a8007ddb735ebc` |
| `run-empire-v2.js` | 4050 | 1065-1115, 1320-1505, 2045-2085, 2615-2665, 3320-3440, 3670-3800, 3910-3990 | 1-1064, 1116-1319, 1506-2044, 2086-2614, 2666-3319, 3441-3669, 3801-3909, 3991-4050 | False | `a196f8a598e98773351922268b3761429117093a1d299a6ede0b4d2ecb7796d8` |
| `scripts/test-isolated.py` | 114 | 1-114 | none | True | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` |
| `start-ogzprime.sh` | 49 | 1-49 | none | True | `d4af8a3e48dbd13a18b79f022ede0f7dbbb237d36339d3259675999d4cbded1c` |
| `test/helpers/require-isolation.cjs` | 17 | 1-17 | none | True | `00d1527890e1658f67d40af562fd7397f7e3dd53fb37d41e08bf7480560672ee` |
| `tools/harvest-pattern-pack.js` | 333 | 1-333 | none | True | `cb355e711452f77d7145c651f35d8a7d031958b31d47e6668f4475c5b4ec77fa` |
| `tools/matrix-sweep.js` | 1199 | 725-770, 960-1005 | 1-724, 771-959, 1006-1199 | False | `461b95e9f4cd4be243edbe4d21a988efab008a6691de8afe2b2add11b034a0c0` |
| `trai_brain/Modelfile.trai` | 8 | 1-8 | none | True | `561c324ba39d72e8008bed466d9d7a1906e82e813c7481e6dcd53ebe76d4754f` |
| `trai_brain/data_ingestion.py` | 867 | 1-867 | none | True | `609a5c33e1c56d0b48493161aee1ca4a868b55432450b51d448795171b251c0d` |
| `trai_brain/inference.py` | 61 | 1-61 | none | True | `a148987be5b7e635b2b037339f1fb04f419e1e39a8f6edd5aae797f6850eb401` |
| `trai_brain/inference_server.py` | 211 | 1-211 | none | True | `623a882151e84ce4a9ccd5b75b0feed907196868f7961f426b75145ec430c1cf` |
| `trai_brain/inference_server_gguf.py` | 134 | 1-134 | none | True | `272d61baa1b58e1ed6144abba6cfa4cc752d989895b52a28dc1a4dcc5e8726d0` |
| `trai_brain/memory_store.js` | 243 | 1-243 | none | True | `6516ce04653475b4b71595c78ee7fbfe0e15e8c7ed77db6a7016edcea3afff96` |
| `trai_brain/mock_inference_server.py` | 43 | 1-43 | none | True | `365ddfa8181a371919dd9996158907f9cf11012a3e7066f8efae2235bcea9d94` |
| `trai_brain/persistent_llm_client.js` | 5 | 1-5 | none | True | `b6237d26ae3f598d0bcbe3b7cf71d67b4e366cae04b2d96d03fa95bd23dbaeae` |
| `trai_brain/prompt_schemas.js` | 52 | 1-52 | none | True | `6c964f6e70e7e7efa47faa5d14ee49e0e9069fae6ad46ca843c96d5bcb3cd619` |
| `trai_brain/read_only_tools.js` | 127 | 1-127 | none | True | `281e849c3d7384de7bda7f804e1b6e5e7df8d82d691f8bfc81d9c9038441d143` |
| `trai_brain/repository-policy.js` | 90 | 1-90 | none | True | `89ae0b79aecfe6e9bd5d23c95bb048a91935f3a668f697d7bd5e3907d6c2abde` |
| `trai_brain/research_mode.js` | 187 | 1-187 | none | True | `76a7d97cce1e866305a507d8c73300462f9796d2225052ea0b190881e10ef61a` |
| `trai_brain/trai_core.js` | 9 | 1-9 | none | True | `e6932156b3cac221eb134df55af716316299b7b319ae5750ed9a93d19d462f55` |
