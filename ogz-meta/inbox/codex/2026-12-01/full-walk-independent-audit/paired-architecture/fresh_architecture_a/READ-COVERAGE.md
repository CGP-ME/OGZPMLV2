# Actual source-read coverage

This table summarizes source-manifest.json. Complete operating-document reads are separately preserved in ALIGNMENT.md. Ranges are inclusive; hashes pin examined working bytes.

| Source | Read class | Lines read / file | Actual read spans | SHA-256 |
|---|---|---:|---|---|
| .github/workflows/ci.yml | full | 68/68 | 1–68 | `b3a52f0eddcc8aaff29fb8b6553737fb49944859db2e6f7f53cfc5b9eac518b2` |
| .github/workflows/deploy.yml | full | 50/50 | 1–50 | `3e40ab82322288897d1516996e646b57154f0c9880e57d14e5cc6daf8cb17537` |
| TradingProfileManager.js | full | 23/23 | 1–23 | `5a1299332b02700d9d42f377886acfcbe432d23ff2c83de96e62020e0a20e350` |
| backtest.sh | full | 121/121 | 1–121 | `9ab864e542adec22b82f534faea826a3e58c47a14f3ada942bd1080405ed900b` |
| backtest/backtest-api.js | partial | 399/798 | 1–280, 395–450, 562–605, 780–798 | `42e709f3f9daabdb8bbdbc52bc44f490d7065f64c57879d9c2f8a6548be27b97` |
| brokers/AlpacaAdapter.js | partial | 744/1364 | 36–143, 267–305, 406–778, 806–844, 1180–1364 | `c42ad3486f914d43c4056461de0659b3d796ba9595aafd10d509c8ede555d78d` |
| brokers/BrokerFactory.js | full | 65/65 | 1–65 | `3a5172db5d0b5b6deab3aedc494d6d289038a39b1ef5c6dc44015e582f988e6c` |
| brokers/BrokerRegistry.js | full | 275/275 | 1–275 | `2533590a406e3cc1572e4dc7734e9d1502a5c23bdaa658ad326e1e74ff5d5da2` |
| brokers/KrakenIBrokerAdapter.js | partial | 261/586 | 23–54, 136–218, 274–298, 317–437 | `8f7f045d5d7e6ec24088dc696601c8ee41522839878c3d3e7f6d9166262e6a52` |
| config/internals.json | partial | 197/2939 | 1–14, 976–998, 1405–1419, 1840–1860, 2070–2105, 2678–2765 | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` |
| config/settings.json | partial | 527/3931 | 169–195, 302–452, 1525–1695, 3153–3168, 3634–3662, 3687–3704, 3817–3931 | `8b14bc3e976a0881e2f1d092c3f0ea302722bb64ebf8b2260752450ea51a467f` |
| core/AtomicWrite.js | full | 57/57 | 1–57 | `3d451213bba7b3680b7560e1d8c60e36650a595c7970a116a926f5d96390a924` |
| core/BacktestRecorder.js | full | 807/807 | 1–807 | `3377ecc4bf9f6c52056a6daed50909c9f860e28c7fb6078ce979bc4aac6c77a6` |
| core/BacktestRunner.js | full | 580/580 | 1–580 | `251a095951d2b2fe686df147461d2dcc14d52b1b0b11178e5c71f2b8d2fc9d0e` |
| core/BotStateFrame.js | partial | 91/181 | 85–175 | `873a02e9ee1ed1d0e484b05db41190dfabdaaaa35d614bc940770fd019aefb4e` |
| core/CandleProcessor.js | partial | 393/1266 | 435–625, 929–1130 | `ee750ecee3ea9bffea57687ba3470a9c9b336b4677c2fc7ffda0cab39f88ddd9` |
| core/CandleStore.js | partial | 229/363 | 17–245 | `4dfcd6b8af14c02f2f7c95e5967f5d6bd327f751b86a1b1c42923ec65e7cdfe0` |
| core/CryptoMarketFeed.js | partial | 123/322 | 163–215, 253–322 | `62cf9a4840c9ea8519c752ac09bd6854aba0b4887c5bb336cec50194dd74b489` |
| core/DecisionLedgerLogger.js | full | 134/134 | 1–134 | `367aa42bc0d6f2be49129b61190e446fe6b7ef806c8f6175227d36d6d0476fb1` |
| core/DrawdownTracker.js | full | 63/63 | 1–63 | `3417b5fd6260338bae821bffd4b6728fb67f6815b5cae283289d3e8783ae5f9a` |
| core/EnhancedPatternRecognition.js | partial | 218/785 | 378–475, 594–713 | `750cbb3a7b40056a949d70ead9249af65d5566c1b0751179eeccbd940e2c862e` |
| core/EvalRuleEngine.js | partial | 257/752 | 1–100, 359–515 | `4d6c6418914f9da34212333750e2a3955ccbd836d1c9dadf27b61f7a5b7a0413` |
| core/ExitContractManager.js | partial | 259/1111 | 256–439, 910–984 | `57b49b897f638786ef2745c59db642ae4cf2c2622a49eec134da4f4687ce0dcf` |
| core/FeatureExtractor.js | full | 319/319 | 1–319 | `b5be346ab3c8d62be1c42b2ca81b7161ff1c26f7b9bbd918e1cdab352ae7daf4` |
| core/FeeModel.js | full | 174/174 | 1–174 | `1cfc40f1d61f553ed48abc66aff05e563d4357a729080dfd7969ff0a1cacd74a` |
| core/KillSwitch.js | partial | 69/184 | 56–105, 166–184 | `92eff1dc3f5b3ddf1441b2f75c965143215be9fefee3d8043920e18e1fa81bd6` |
| core/ModuleAutoLoader.js | partial | 202/452 | 30–190, 305–345 | `182e0df810fd622767b0aa0ddda326210865b0ea8cc06185b25e08c35c716b78` |
| core/NewsSearchProvider.js | partial | 126/579 | 69–115, 501–579 | `332d4015b794b16b5b561293b6d793f8fa9d3bb539035f703582e917b413b324` |
| core/NtfyTraceNotifier.js | partial | 145/214 | 1–145 | `5622808576607c3420f0cc8afca2118d5d50fd4d65f9f661e5d5100455d9946b` |
| core/OrderExecutor.js | partial | 1578/5835 | 56–170, 447–478, 1616–1769, 2578–2695, 3023–3765, 3785–3926, 4090–4155, 4705–4741, 4890–4919, 4973–5077, 5325–5360 | `dd2eb22f274825093c8e1dc6a05f2d1ae8aee0447c38ab8602515971ccc21b76` |
| core/OrderRouter.js | full | 663/663 | 1–663 | `2413addbfeb41edce08d11096c5a98d1b08d4a389519c7195bd3b2259cb6bf2b` |
| core/OutputPaths.js | full | 95/95 | 1–95 | `0b1c1da942182adf81ae7783c630acf9142be9078151c11e2124dc1a147ce237` |
| core/PIDController.js | partial | 178/378 | 124–265, 343–378 | `0547d70f57b72b1a6f44ea5562a4d21036c4b31bdd4bb24711e7959ac93213d4` |
| core/PatternScope.js | full | 93/93 | 1–93 | `872a2a74cb4ad1085a665505f228a2d30b8c4adfeaaa143b92d2b7aa4b41a9ce` |
| core/PnLTracker.js | full | 90/90 | 1–90 | `93d1dbd9d98e2f156e7a0dc65bb54d987cd37518c725a5c58b0fb085f04e407c` |
| core/PolicyBuilder.js | partial | 339/574 | 1–185, 421–574 | `a60fc316131b44d50b6f665f2bc423cc18eaa1e0b391e4ec96e2248ea8afeaa6` |
| core/ProfitExitPlanner.js | partial | 261/338 | 1–180, 258–338 | `0d51678b5746e5b15811550560a4d6f06834435a94812b70ad25b04fda5f2ef3` |
| core/ReplayClosedCandleBoundary.js | full | 32/32 | 1–32 | `dae0b940c1f11321326472449cdb78fa2271ea00e8af5dea0e9943d8d292657e` |
| core/RiskManager.js | full | 145/145 | 1–145 | `4b7ba8b85de938eb410e2053764eb92f4799ffea8fd08e571afbaf48c19b23f0` |
| core/RuntimeAuditSink.js | full | 469/469 | 1–469 | `66b08094c50cad8179b75f138fe0bd4689cc35bd66720629ef93d19196cb1704` |
| core/SessionRouter.js | partial | 1312/2032 | 53–154, 157–552, 1033–1126, 1169–1244, 1327–1970 | `75c6285df4c9db67f41589d3f3e1da6ee7c6a4e73caa19256d029141a6c8f563` |
| core/StateManager.js | partial | 985/5114 | 660–820, 1219–1329, 1375–1525, 3054–3236, 3444–3600, 3740–3825, 4220–4355 | `9eb964c9622d1b4ec899b70fb4c84202e165d2a228dc65e3d047bd2d84ecccaf` |
| core/StrategyOrchestrator.js | partial | 1829/3121 | 817–1000, 1201–1284, 1543–3065, 3084–3121 | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` |
| core/Supervisor.js | partial | 339/1066 | 143–200, 435–610, 651–755 | `42b3891f7685e496d7899a67ad077c740b0e72babfd93fd5be9370160c88a8ac` |
| core/SymbolTradingContext.js | full | 135/135 | 1–135 | `b51a97564d335c1d1687f58de52abeadf80603ecc93def6f9d4792c7c73e117f` |
| core/TRAIDecisionModule.js | partial | 290/1195 | 34–174, 190–338 | `b0f50bb1a43f353ce8608812815a24dc5a35f335bf69a08500b508b32209d701` |
| core/TRAIPatternIntegration.js | partial | 215/243 | 1–215 | `899dd389c58c6cc5c00f6b074f791588b385d0e34424a383f3a6f332e1dd119e` |
| core/TRAIWebContext.js | partial | 125/303 | 170–294 | `001d8c6ce77fdd352adebed714f5d8e0f003c8c871de00ea602cc18b532d81d8` |
| core/TraceSpine.js | full | 335/335 | 1–335 | `c8bfd002d3225ea55599edbd577e5723deb4b93eb36ce84ee0a64623986ec7a5` |
| core/TradeJournal.js | partial | 167/1512 | 847–1013 | `b44734bdbc0db3f415c8a6da94b2472e03fa87f413bd3eeacdb21a79e7c51e97` |
| core/TradeJournalBridge.js | partial | 430/1767 | 445–483, 527–652, 1009–1153, 1545–1570, 1643–1736 | `d0018f5a26d42fc3e8c0b58125e815e3c5d9ac435f513d08e7ed66a74570e4e5` |
| core/TradeReplayCapture.js | partial | 344/436 | 1–98, 135–252, 309–436 | `9486de296e800801415d41c752edbcccdf98646905d8e9fb15beef5eafef879a` |
| core/TradingLoop.js | partial | 1021/2312 | 977–1104, 1250–2118, 2157–2180 | `fceab3a78d85ca4f8f4d5deb0681dace5c23d6cbadc7d29813b1194f7982ce5e` |
| core/TtpCutoffEnforcer.js | partial | 104/989 | 41–110, 681–714 | `8f9fbdc66d6818c50916511c89e8346c14f420f065097f2cd3362cfc13256876` |
| core/UnifiedPatternMemory.js | partial | 1041/1210 | 1–586, 652–870, 890–1014, 1100–1210 | `25129ac09fbf3f1e1c98e6d805cd6d2a8dce6e7165bb4eb0967bb58e9b15d712` |
| core/WebSocketManager.js | partial | 380/527 | 1–380 | `318df3b733589c19862a36edd4e19189120e780e88ae8b8b8fe1a8777df7e98b` |
| core/WebhookOrderAdapter.js | partial | 180/236 | 1–180 | `7c15d70259bd1a502ece9fccd9dbf26bc5e4512d9ddf862399b8d4a91b7c5ec2` |
| core/WhaleFilings.js | partial | 100/282 | 1–100 | `0227af520fb17f59091d5a28466316fc0089616c0f81307fd383a35162713272` |
| core/exit/StopLossChecker.js | full | 86/86 | 1–86 | `417f319632b7935a451ba599c0ea770dc2c2530a126abb150136bec0a903249d` |
| core/indicators/IndicatorEngine.js | partial | 239/1680 | 194–432 | `1d144ca06465809b222295d2fa7239f85442fbbdced854f9b2e4c57106392bf9` |
| core/persistent_llm_client.js | partial | 317/828 | 100–241, 380–431, 607–729 | `fe775717cd69489036a244d890d5c50ec5daf2d27f75a2b8f228234a9e5b6039` |
| core/session-router/TransitionStore.js | partial | 260/629 | 121–174, 202–334, 557–629 | `534cd8b626287720feaa9d44fa403ca5e07d238127ba12758e2b175674fec524` |
| core/trai_core.js | partial | 387/1132 | 75–218, 355–526, 850–920 | `29d7f4df3e0380fd6875a8e8b26c6f0cce443a62692e62e9c749e768ab92e810` |
| deploy/create-package.sh | full | 86/86 | 1–86 | `b40a8e666f22d08f18a69ef525fbd671bbf90fa6a637999d7ad53188917c69ea` |
| ecosystem.config.js | full | 103/103 | 1–103 | `26a2a68118ea16c2e3c06b75b51c3aed1fe89fc56fcb0912e5095fea9716b555` |
| ecosystem.watch.config.js | full | 5/5 | 1–5 | `bfe66e3341ec964df7b5c0cfed525bd344238c27d4b2a3fa064a8a9df8a55cda` |
| foundation/ConfigLoader.js | partial | 1252/4658 | 24–66, 338–680, 770–865, 900–1180, 2159–2358, 2498–2571, 4188–4402 | `254a1b9ec86ece1032282cf27df7ce97bca2a2db000810cd6550f88a9d35fb8b` |
| foundation/MarketCalendar.js | partial | 150/536 | 1–150 | `a8696a6efceb8607e137748c974967c74c64cb489baf0c3f8f6735294d8563a6` |
| foundation/ohlc-normalize.js | full | 112/112 | 1–112 | `d2e36fa331c19c859efb60b00b34e276a5bc4b9caa9e8d073808832b3390d0df` |
| instrument.js | full | 68/68 | 1–68 | `2cd89f545e9fc21a13ad03f0a14aa6fbad8b53812b28cc09c5e7d1073e86acb7` |
| kraken_adapter_simple.js | partial | 369/1480 | 198–242, 500–580, 882–937, 1059–1245 | `4078a049b53a52ec7b235dacf857b47ca92ef5bcff5d3617fb566cd25e7fc5bf` |
| modules/DonchianBreakout.js | partial | 114/190 | 73–186 | `3f94f405ea7ac48cdf8084a13f5dad4547bd8f2e1f85eaa87c905bf50ceebba2` |
| modules/MultiTimeframeAdapter.js | partial | 169/519 | 137–305 | `18fb966ad5e34782e24e7bc86e9b020f5a7cc647f2937ef57ec6c54a00f36e0a` |
| modules/RSI2MeanReversion.js | partial | 88/191 | 99–186 | `6e5a1f7dea7514d596df051549b150c86cfd1808db05e4051642e0bfe6ea655f` |
| ogz-meta/claudito-logger.js | partial | 467/935 | 169–238, 250–596, 601–650 | `94f42d5a5968baacfd2ed8f6601381330d28f1cc8a0267c8bbbfd0e42d426c7d` |
| ogzprime-ssl-server.js | partial | 1022/2393 | 1–393, 505–647, 1830–2315 | `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159` |
| package.json | full | 85/85 | 1–85 | `eb9038d2fcbf61fc38af4c46346679ff92e0c05bed58f929c17bcdc8b1e62f3d` |
| pine-transpiler/core/PineFeatureScanner.js | partial | 103/153 | 51–153 | `b2e56f4025f41ee7882fa91a5c524c3085a530d26dea1390b66e0c7161fe3aab` |
| pine-transpiler/core/PineRuntime.js | partial | 86/2026 | 205–254, 871–906 | `129939e8794fb661f0a4ec0718259a653f75192ca11649df7e4b1e258d379a52` |
| pine-transpiler/core/PineStrategyBridge.js | partial | 53/174 | 122–174 | `f3cee47a117158d2840b1e7601aff85c0cbb32c59ecdd429bdcc5670d98e33a6` |
| pine-transpiler/tools/pine-import.js | full | 73/73 | 1–73 | `341ad22a8681d1ae320683631ff16bec8f288bbbd4ac757eed36b95ed77371a2` |
| public/command-center.html | partial | 375/705 | 87–380, 625–705 | `6bcaf43a6bf873c085a53851be362d6e7bc570fffd7e547e1481d0a9c7114fd2` |
| public/distribution-portal.html | partial | 144/878 | 690–833 | `0c001f0f072205de0c993ec80fba036b19577e2f28f4b1f429df3b6729ca1b1b` |
| public/features.html | partial | 90/302 | 108–140, 158–214 | `a3d6cc09451c88195cfe26f73810f30359ba35d41a53e9e98370a87b12c616a5` |
| public/index.html | partial | 63/286 | 69–83, 98–145 | `9e8938d7f4c92577d7ddbdf581b5b474a169677d44024986a093cf3ea92981b5` |
| public/js/operator/trade-manager.js | full | 167/167 | 1–167 | `8a0cf7ddd86ecde4ac3f79a962fe312b0e9a0d5a456949f7364614a4d535248f` |
| public/js/panels/configuration-settings.js | partial | 135/657 | 376–441, 513–581 | `cc187751605195eae2a9afbd69e56c90061bf59259a50413f15a300ca0ea6c43` |
| public/js/panels/open-positions.js | partial | 50/1172 | 802–851 | `028e61b2d6ef3024705ec84eb4f7e0c91b861305a7c452bbb45851fe6df3b19f` |
| public/js/panels/trade-replay.js | partial | 34/1006 | 771–804 | `559caca221a5fff324534ac7e4b617674b792211b533f18ca3c3671ba540480f` |
| public/js/panels/trai-brain.js | partial | 72/1079 | 852–923 | `4514158fa830b5b363bb1c8a94e660126ac2688b575babd5e6e4e7f0a411bab8` |
| public/js/websocket.js | partial | 271/541 | 200–470 | `349c9be860e77dd503cf29dd1f88a393428dc52d43b8e1aa06cd25584bcdf532` |
| public/pricing.html | full | 181/181 | 1–181 | `4cae45f5dec39868c14f04f1f7478c9bfdaeaae6aad7b2d82113c2a1afc38dbe` |
| public/proof/track-record/app.js | partial | 47/554 | 48–94 | `a0cfa41b06e16dc4c46b8a690558933f8487695671091d8b683a12cb1f10833e` |
| public/settings.html | partial | 90/385 | 1–90 | `151c2d767051c48bfdfdb4e76b5b99d7ee08b94108d1872e0c3ee2f85b44bf7c` |
| public/stripe-checkout.js | full | 131/131 | 1–131 | `262a7b9a515f51539b71f13c6f53dfbcc102121800b591ac5641e199519203ef` |
| public/success.html | full | 30/30 | 1–30 | `cf5279e475c72ed39f12e7c2207de5244cdda8f2df1e5a5312de21220c3b4f18` |
| public/trai-widget.js | partial | 45/641 | 458–502 | `654e172fd5839eeff0807047a24aaffc6b4b4f0e95f4177914a8007ddb735ebc` |
| public/unified-dashboard-v2.html | partial | 82/1221 | 1067–1148 | `44ca3bb384237163220cdca0b92d6d4bd1082c571b260ded73c0e8be4e9c4f2f` |
| public/unified-dashboard.html | partial | 61/3467 | 1815–1830, 3189–3233 | `9e81c19183d0d0b01464768f1abb5c78f61ac7945920ed2a1eaacbdcfbc3fcd4` |
| run-empire-v2.js | partial | 2954/4050 | 1–2164, 2577–2775, 2854–3193, 3800–4050 | `a196f8a598e98773351922268b3761429117093a1d299a6ede0b4d2ecb7796d8` |
| scripts/supervisor-daemon.js | full | 575/575 | 1–575 | `4da0a416174ab0aa9e4ef496215a4980db04cc5c82f91ab2a469e20e4cf4048c` |
| scripts/test-isolated.py | full | 114/114 | 1–114 | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` |
| server/dashboard-session-auth.js | full | 135/135 | 1–135 | `75db263f518c07ae28ec9f84331daa60f7f791b92dd9388e8493ce0709722b23` |
| server/stock-data-adapter.js | partial | 125/269 | 1–125 | `e35b6de160938660a8288daa6c5b675955fe37a7284195953341aac2029e13a6` |
| start-ogzprime.sh | full | 49/49 | 1–49 | `d4af8a3e48dbd13a18b79f022ede0f7dbbb237d36339d3259675999d4cbded1c` |
| test/helpers/require-isolation.cjs | full | 17/17 | 1–17 | `00d1527890e1658f67d40af562fd7397f7e3dd53fb37d41e08bf7480560672ee` |
| tools/backtest-matrix.py | partial | 153/745 | 156–198, 356–420, 531–575 | `6fc4d360cdbe4e3749b9fe7e7bbef5a187509c2ed35f36e4b9df94ec48d09ad8` |
| tools/backtest-worker-env.js | full | 235/235 | 1–235 | `4e5b057d65dd6257a58118ca81317e215869d4feb97491914c3ee5840fdd0473` |
| tools/fee-profiles.js | full | 50/50 | 1–50 | `4839f58e8dded6d23680822dd6b6d11291a75af05eb4a9bfe4ccc560ae2cd283` |
| tools/harvest-pattern-pack.js | partial | 308/333 | 1–56, 82–333 | `cb355e711452f77d7145c651f35d8a7d031958b31d47e6668f4475c5b4ec77fa` |
| tools/parallel-backtest.js | partial | 104/910 | 359–462 | `07dbefc865903c5100e93119015656d839c953ec877ce5ef73dc5c0833a73e72` |
| tools/single-backtest.js | partial | 87/187 | 95–181 | `5417027ed2cb97420f8638408cc086978ec72d1ed9827f8167cadefdd406ccc4` |
| tools/tuning-profiles.js | full | 39/39 | 1–39 | `0dfd1d884d7e317f08bf785474769a9d7a96dbd292ce682bee909b0f0a3d813d` |
| trai_brain/memory_store.js | partial | 193/243 | 1–108, 157–241 | `6516ce04653475b4b71595c78ee7fbfe0e15e8c7ed77db6a7016edcea3afff96` |
| trai_brain/read_only_tools.js | full | 127/127 | 1–127 | `281e849c3d7384de7bda7f804e1b6e5e7df8d82d691f8bfc81d9c9038441d143` |
