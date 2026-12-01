# Actual local source reads

Ranges record actual numbered source reads. Hash-only inventory and search-only matches are not full reads. Generated SMS embedded body has separate machine equivalence proof, not a second manual read. Truncation/exposure limitations are in EXPOSURE-NOTE.md.

58 files read fully; 11 files read partially; 11742 unique source lines read. Full operating alignment is separately recorded in ALIGNMENT-RECEIPT.md.

| Path | Total lines | Read ranges | Unread ranges | Status | SHA-256 |
|---|---:|---|---|---|---|
| `core/CandleHelper.js` | 104 | 1–104 | none | full | `33195306d283e2d0e23868849c87953ee5a6cecbbb74d1cb8c619af16701e5f3` |
| `core/IndicatorCalculator.js` | 518 | 1–150, 250–340 | 151–249, 341–518 | partial | `6f6f7c813740a5f02839584f87bf8dcf0b01fb57e9acee70377fe5a52e0ba155` |
| `core/ModuleAutoLoader.js` | 452 | 1–452 | none | full | `182e0df810fd622767b0aa0ddda326210865b0ea8cc06185b25e08c35c716b78` |
| `core/ModuleInitializer.js` | 39 | 1–39 | none | full | `bda4267081c6b13cf64ce3d42be79bdb12e6f1161f98a47ac1f50e7b39d45beb` |
| `core/OrderExecutor.js` | 5839 | 1750–1885, 2550–2695, 3020–3045, 3178–3215, 4790–4828, 5400–5440 | 1–1749, 1886–2549, 2696–3019, 3046–3177, 3216–4789, 4829–5399, 5441–5839 | partial | `599cc7a3badbff5c700a2be649cd1ae52b28f9119da579582326b70ff38a7e4b` |
| `core/StrategyOrchestrator.js` | 3121 | 1–170, 2015–2090, 2200–2490, 2750–2960, 2990–3121 | 171–2014, 2091–2199, 2491–2749, 2961–2989 | partial | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` |
| `core/TradingLoop.js` | 2312 | 1250–1274, 1345–1420, 1895–1945 | 1–1249, 1275–1344, 1421–1894, 1946–2312 | partial | `b22380af3e28e1085a9dd490bed9fd6f201b46adb778408e2b312f806e98d200` |
| `modules/SmartMoneySweep.js` | 1052 | 1–170, 260–320, 875–956 | 171–259, 321–874, 957–1052 | partial | `777dfbd28beaebd5a88286e0173f227804554bbf232f6d81d35084819f2bca7e` |
| `ogzprime-ssl-server.js` | 2393 | 435–485 | 1–434, 486–2393 | partial | `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159` |
| `package.json` | 85 | 1–85 | none | full | `eb9038d2fcbf61fc38af4c46346679ff92e0c05bed58f929c17bcdc8b1e62f3d` |
| `pine-transpiler/__tests__/PineCorpus.catalog.test.js` | 63 | 1–63 | none | full | `e4bfd9b1ee7defc9cc307a5ad3e7ed1a574d471aa5e05898a9b32ece283cc90e` |
| `pine-transpiler/__tests__/PineFeatureScanner.refusal.test.js` | 122 | 1–122 | none | full | `efe8514c0277348f128ce9e975855341edb9555e0bc5c5878907c766b59d6749` |
| `pine-transpiler/__tests__/PineParityHarness.test.js` | 194 | 1–194 | none | full | `59c4e72b3b62a0d2e810dc29a9a3c0de3a34b6fec7ab3d582e3290d36ba25a24` |
| `pine-transpiler/__tests__/PineParser.call-vs-def.test.js` | 126 | 1–126 | none | full | `cf8145c7959aa943042ec4ad00aa6c396171fb13add6184e4efa898f1b0feb2b` |
| `pine-transpiler/__tests__/PineRuntime.cast-fns.test.js` | 88 | 1–88 | none | full | `533b890120b6467f1f14ddd3d7e24427a6b2b2bb230e3ef1c0cad962a208c95e` |
| `pine-transpiler/__tests__/PineRuntime.fabrication-purge.test.js` | 161 | 1–161 | none | full | `858240f4968f1830cab8ef363725f11a312abb88cce8ab91f6d9fe8ea638f5b7` |
| `pine-transpiler/__tests__/PineRuntime.load-refusal.test.js` | 159 | 1–159 | none | full | `9d7c831a32c530b7410ae4bdbb17eac37673e424e1546464f9909877ff1cd696` |
| `pine-transpiler/__tests__/PineRuntime.noop-ta-arg.repro.test.js` | 117 | 1–117 | none | full | `96e7578403fa9a8727d582d10484a1c0942b5d64306ddbf5de8c068f7d0390c7` |
| `pine-transpiler/__tests__/PineRuntime.sms-v4-behavior.test.js` | 137 | 1–137 | none | full | `1386842e4c749bcd10758d02ac4b586b15cf311e1084377ebdbe7b7f466e9673` |
| `pine-transpiler/__tests__/PineRuntime.tv-oracle.test.js` | 140 | 1–140 | none | full | `c1f3511290532f28155924db0c02da6ef0e5c022617ae3063f48831a68c5e57f` |
| `pine-transpiler/__tests__/PineRuntime.type-violation.test.js` | 188 | 1–188 | none | full | `8cffd751cde6089ddfbd12ef7847f40c36b23ac7c22d6f2b6e32c69e6997a983` |
| `pine-transpiler/__tests__/PineTALib.edge-evidence.test.js` | 33 | 1–33 | none | full | `b3988961d1ab0994d7ab465e24c5e3f3ce86197d65dbab013b76b8f1e46cfce2` |
| `pine-transpiler/__tests__/PineTALib.golden.test.js` | 238 | 1–238 | none | full | `7e3015cf798364545093cad4cdb7083c245948f512fc560bbad0f717fe97f8b6` |
| `pine-transpiler/__tests__/PineTupleAssignment.test.js` | 85 | 1–85 | none | full | `24884bceb20502f8e3666fbc94f380e28324a66b2445f3ba77533b076749c513` |
| `pine-transpiler/core/PineArray.js` | 76 | 1–76 | none | full | `0b159a05274a25b5581ca68d262413bf72b165681d156b097d00cb39a44e2901` |
| `pine-transpiler/core/PineFeatureScanner.js` | 153 | 1–153 | none | full | `b2e56f4025f41ee7882fa91a5c524c3085a530d26dea1390b66e0c7161fe3aab` |
| `pine-transpiler/core/PineLexer.js` | 239 | 1–239 | none | full | `9d2472ab0d9e803a9882f3955f0a82e6dfb7294e400de9a743b641b0bb6eba80` |
| `pine-transpiler/core/PineParityHarness.js` | 378 | 1–378 | none | full | `fe0ed9c016fd94c734ccb219aefd6c64a009118a4d8ecb75417a53588d0307bb` |
| `pine-transpiler/core/PineParser.js` | 739 | 1–739 | none | full | `4a70e93981118f6ed923765b1bf78f45e9272b1a78ce426239b6df5c7712ac4d` |
| `pine-transpiler/core/PineRuntime.js` | 2026 | 1–2026 | none | full | `129939e8794fb661f0a4ec0718259a653f75192ca11649df7e4b1e258d379a52` |
| `pine-transpiler/core/PineStrategyBridge.js` | 174 | 1–174 | none | full | `f3cee47a117158d2840b1e7601aff85c0cbb32c59ecdd429bdcc5670d98e33a6` |
| `pine-transpiler/core/PineTALib.js` | 257 | 1–257 | none | full | `a0222c949e560c499a78e8762b22594599eed87785c9fb887542eb463f13e2bb` |
| `pine-transpiler/corpus/01-squeeze-momentum.pine` | 40 | 1–40 | none | full | `b6258d76e36eb06fea57431daa2eb09303cf9b24b2427f9090b29cdf54c33b6a` |
| `pine-transpiler/corpus/02-wavetrend.pine` | 31 | 1–31 | none | full | `4c070f1e661207273c7464efdb0bae6bb472f86e3704dc0d529f04fce0f0421c` |
| `pine-transpiler/corpus/03-supertrend.pine` | 37 | 1–37 | none | full | `3ddd7b5dc61b285ff7c3932255bd0d66ce427a9e17edcca87322b05a384a6ce8` |
| `pine-transpiler/corpus/04-ssl-channel.pine` | 13 | 1–13 | none | full | `5e74bda36605f4d11f3d4d2839b7922cc9a33095d4d9b99d52c951ee2152a45c` |
| `pine-transpiler/corpus/05-hull-suite.pine` | 52 | 1–52 | none | full | `ff1f528ededada47dcd718bd313967e6638332787824a153f89abc99c21015f9` |
| `pine-transpiler/corpus/06-qqe-mod.pine` | 94 | 1–94 | none | full | `3b288bba70fe91a7dd976037f52b934adb91ed781175122f95970fc5588511d8` |
| `pine-transpiler/corpus/07-vumanchu-cipher-b.pine` | 523 | 1–523 | none | full | `3ea17699b066cd338b27f622e77aefb77577210c89a9f30eb837d7128dd0a0a4` |
| `pine-transpiler/corpus/09-madrid-ribbon.pine` | 164 | 1–164 | none | full | `667c78a232ad36b9bef5e4b30ef608a4dd9f9b10d854061cb432365122590cb1` |
| `pine-transpiler/corpus/10-macd-strategy.pine` | 13 | 1–13 | none | full | `081bd6e43c5424c0652af615b5bed2d2e3011121d21fbf224e460e2686db04b7` |
| `pine-transpiler/corpus/11-chandelier-exit.pine` | 57 | 1–57 | none | full | `d505921fb4b9b7933b45a443cd3c13c255b30fa6c6216e7061844d3fb62eceda` |
| `pine-transpiler/corpus/12-range-filter.pine` | 120 | 1–120 | none | full | `c90d4dd2cffe40d0bb446692faf4d5fc88d7fc866d1b14b3b0a812f1ce4812b3` |
| `pine-transpiler/corpus/13-waddah-attar-explosion.pine` | 41 | 1–41 | none | full | `769eac967d93be2398014a347952ec49d3d8c3eb03a52fb94bccc3c1134cd11d` |
| `pine-transpiler/corpus/14-traders-dynamic-index.pine` | 29 | 1–29 | none | full | `7ce7520e16ebde1339e7bb171de30344eb18c3c2ff316ed280885aa36067c24a` |
| `pine-transpiler/corpus/15-fisher-transform.pine` | 35 | 1–35 | none | full | `07fb920ab76120e75035a7a802fad25b6db2439e2552a3c6f565e3db319d24c5` |
| `pine-transpiler/corpus/16-mavilimw.pine` | 37 | 1–37 | none | full | `6879bb5247ef43caf81abff22cb3c04eaddaec25eabcc254f94559eada8ca45a` |
| `pine-transpiler/corpus/17-braid-filter.pine` | 64 | 1–64 | none | full | `d02e563835a69da528b2ec8d9149b2ddac50eadb757afa708ff68ecedd8ea17a` |
| `pine-transpiler/corpus/18-supertrend-strategy.pine` | 56 | 1–56 | none | full | `b3b34859493456dbd754dd26c3aa7d023fae151443a2d9f6a6dc5f46963c904f` |
| `pine-transpiler/corpus/19-cm-williams-vix-fix.pine` | 28 | 1–28 | none | full | `f9c88a3c39f5f2f24225de9135661e2d507f37b9fb4ce529a60f237e41e710c1` |
| `pine-transpiler/corpus/20-rsi-strategy.pine` | 99 | 1–99 | none | full | `60f6938005d5f7528562a88312b6235490de192d5543af4a2eb15075610b5c76` |
| `pine-transpiler/corpus/21-ichimoku-cloud.pine` | 21 | 1–21 | none | full | `c7d69dce5460f0faec100202b74692331c8a78cf0d972d3b604fd96a3e81418a` |
| `pine-transpiler/corpus/22-bollinger-bands-strategy.pine` | 20 | 1–20 | none | full | `cd54ba9036321a7a05c49cb8c1406b3c7b2323f62ef824e90f9a0455ea7b9cef` |
| `pine-transpiler/corpus/23-adx-and-di.pine` | 32 | 1–32 | none | full | `d0853c4724651a1d3c63542a2ae767861030137cb1c75ea57a376c53a1630499` |
| `pine-transpiler/corpus/24-stochastic-rsi.pine` | 16 | 1–16 | none | full | `295cf8f6524bcbf7fceccf266d8dd39820c72639c6b504610b89b7635c901779` |
| `pine-transpiler/corpus/25-parabolic-sar-strategy.pine` | 55 | 1–55 | none | full | `f965bd25f0f667ba7b0f3140414c52c2207e3c0a6d7682bd7345ebe577431013` |
| `pine-transpiler/fixtures/parity/sms-v4.fixture.json` | 14 | 1–14 | none | full | `40dc430b1f2394ca2db6ab8d4c227762c9d797b2f410de9f2b8651b4a0c2c8bc` |
| `pine-transpiler/helpers/SessionTracker.js` | 77 | 1–77 | none | full | `438e65a48758231de8a122b1acaec19af5b7fa83843c9309d930e7d600ecd82a` |
| `pine-transpiler/modules/SmartMoneySweep-v4.js` | 730 | 1–12, 700–730 | 13–699 | partial | `37d840c7f199293d190cde43f10e40462ce34d4cca69e72dd36bd3eead3087dd` |
| `pine-transpiler/probes/tv-semantics-probe.pine` | 50 | 1–50 | none | full | `1057d2dbc7cc100e987a55dc8a632d28d3ef498562fb27edac01ef191f2edf4b` |
| `pine-transpiler/tools/pine-import.js` | 73 | 1–73 | none | full | `341ad22a8681d1ae320683631ff16bec8f288bbbd4ac757eed36b95ed77371a2` |
| `pinescript/SmartMoneySweep-v4.pine` | 707 | 1–707 | none | full | `e6ba157b99e39e2701098bee227bc9396fbb0058f54f6066c9fc9909593a4a90` |
| `public/convert-modules.js` | 30 | 1–30 | none | full | `fa67ed00cc834db45790b47c58f8785e98516217fee396a2b1c16fcfde1296aa` |
| `public/features.html` | 302 | 130–160 | 1–129, 161–302 | partial | `a3d6cc09451c88195cfe26f73810f30359ba35d41a53e9e98370a87b12c616a5` |
| `public/index.html` | 286 | 75–85 | 1–74, 86–286 | partial | `9e8938d7f4c92577d7ddbdf581b5b474a169677d44024986a093cf3ea92981b5` |
| `public/pricing.html` | 181 | 85–96 | 1–84, 97–181 | partial | `4cae45f5dec39868c14f04f1f7478c9bfdaeaae6aad7b2d82113c2a1afc38dbe` |
| `run-empire-v2.js` | 4054 | 3399–3425 | 1–3398, 3426–4054 | partial | `d8b46386f3963305367b032e5eeb24c60e2fb4c3fb8bdc7c04b96e2e3948c437` |
| `scripts/test-isolated.py` | 114 | 1–114 | none | full | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` |
| `tools/strategy-parity.js` | 240 | 1–240 | none | full | `59db5f1e200fcfb620bed76fe84b8e7a17695fa4b55ad3067822cab90bec158a` |

The generated SMS body was not reread as 687 separate manual lines; exact escaped-body equivalence is in GENERATED-SOURCE-EQUIVALENCE.json. No search match or hash-only record expands these read ranges. Subsystem README/status, historical research/technical memories/architecture narratives and peer content remain unread before freeze.

The server import at line 91 was discovered by exact search; its function body read is 435–485. Search evidence is preserved separately and is not counted in the full/partial read totals. All source hashes still match the read versions at this generation.
