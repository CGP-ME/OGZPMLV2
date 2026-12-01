# Actual source-read receipt — investigator B

Final source-identity check: `2026-12-01T17:27:01.438568+00:00`. Branch `codex/archive-legacy-env`; HEAD `dde3efb048bc8dffb4db49d3826f70e38ab618f0`. Local upstream ref `dde3efb048bc8dffb4db49d3826f70e38ab618f0`. No remote request was made by this investigator; the local ref is not an independent remote-freshness proof.

Technical start HEAD: `eb4fbb57c5fa172abe3fba7f5f6afbce98f3fceb`. The staged index is empty. All 19 inherited non-changelog source/configuration/test/harness files retain their start hashes. The full dirty identities are preserved in START-SOURCE-IDENTITY.json. Parent-owned documentation drift is reported below without opening its narratives.

Actual technical source line coverage: **56 files**, **38 full**, **18 partial**, **28276 distinct file-lines**. These counts exclude duplicate reads, invisible truncated output and selected-JSON-field reads. A full-file hash is never counted as reading. Search snippets/caller census supplement the listed ranges but are not counted as full-file reads. The ten alignment/walk sources are separately recorded in ALIGNMENT-RECEIPT.md.

## Truncation and reconstruction discipline

The raw source-read-manifest.jsonl records requested displays before the tool response is inspected. It is therefore not by itself a completed-read assertion. This audited receipt applies these corrections:

- Request21 displayed the initial EMASMACrossoverSignal range152-215; request22 supplied595-651. Requests24,25,26 recovered1-151,406-594,216-405, completing the file.
- Requests83,84,85 for CandleStore/CandleProcessor/runner were in a truncated aggregate and are excluded. Requests86,87,88 recovered all three ranges individually.
- Requests159-162 were redundant tail rereads in a wholly truncated aggregate. Their files had already been read in full. They are excluded, and requests163-166 independently recovered every requested tail.
- No technical range relied on by this packet remains an unresolved truncated range. Unread portions of deliberately partial files remain explicitly listed below.

## Actual ranges and source hashes

| File | Lines | Actual line ranges | SHA-256 |
| --- | ---: | --- | --- |
| `config/internals.json` | 2939 | 1-110, 1205-1240 (partial) | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` |
| `config/settings.json` | 3948 | 3152-3760 (partial) | `f70e40496f72489bf17d832123cb193a39dedc2977558cf9b39adb890fd25cae` |
| `core/BacktestRunner.js` | 742 | 305-485 (partial) | `2d9ee034496f7bc571f0f2f9f876c068e3207650e722e94e6d38c8564d3ec24f` |
| `core/CandlePatternDetector.js` | 599 | 1-599 (full) | `ccabedf2e3f2f744137a9bc0c2da14b2a3b6fedf10a92cff3a6151326f7914a8` |
| `core/CandleProcessor.js` | 1266 | 456-601 (partial) | `ee750ecee3ea9bffea57687ba3470a9c9b336b4677c2fc7ffda0cab39f88ddd9` |
| `core/CandleStore.js` | 363 | 1-103 (partial) | `4dfcd6b8af14c02f2f7c95e5967f5d6bd327f751b86a1b1c42923ec65e7cdfe0` |
| `core/DecisionLedgerLogger.js` | 134 | 1-134 (full) | `367aa42bc0d6f2be49129b61190e446fe6b7ef806c8f6175227d36d6d0476fb1` |
| `core/EnhancedPatternRecognition.js` | 786 | 378-720 (partial) | `3358f596a02c93fd2f468c5160e44493d2db38013e3f0f1d77c8e4bf5bfb9d39` |
| `core/ExitContractManager.js` | 1111 | 1-1111 (full) | `57b49b897f638786ef2745c59db642ae4cf2c2622a49eec134da4f4687ce0dcf` |
| `core/FeeModel.js` | 174 | 1-174 (full) | `1cfc40f1d61f553ed48abc66aff05e563d4357a729080dfd7969ff0a1cacd74a` |
| `core/MarketRegimeDetector.js` | 797 | 35-151 (partial) | `7e6bb22acd5f9afd75a11d72561d108a04eadfe0865aeca0adc197aafa9bc7ab` |
| `core/OgzTpoIntegration.js` | 583 | 1-583 (full) | `3c25f1f3463d0ddac84fa934401bab2b95a69511c01aace2547a6f2160001f35` |
| `core/OrderExecutor.js` | 5839 | 1-287, 1129-1230, 1427-1573, 1769-5839 (partial) | `599cc7a3badbff5c700a2be649cd1ae52b28f9119da579582326b70ff38a7e4b` |
| `core/PolicyBuilder.js` | 574 | 1-574 (full) | `a60fc316131b44d50b6f665f2bc423cc18eaa1e0b391e4ec96e2248ea8afeaa6` |
| `core/PositionSizer.js` | 188 | 1-188 (full) | `e98e07537ffcf3d857871f6aff518eddd0d06c071d979620afa8a609a5dffcba` |
| `core/ProfitExitPlanner.js` | 338 | 1-338 (full) | `0d51678b5746e5b15811550560a4d6f06834435a94812b70ad25b04fda5f2ef3` |
| `core/RegimeDetector.js` | 311 | 1-311 (full) | `f719e946821e818fbe40c2f20eaf7dda42e8bc15e6b68c664574d93f78835a48` |
| `core/StateManager.js` | 5116 | 454-521, 698-925, 1175-1525, 3054-3912, 4222-4655, 4851-4965 (partial) | `94d1c878d1f1dc1e72f4474b344428faf405ac130aa88bb2022818b485a1fd28` |
| `core/StrategyOrchestrator.js` | 3121 | 1-3121 (full) | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` |
| `core/SymbolTradingContext.js` | 135 | 35-135 (partial) | `b51a97564d335c1d1687f58de52abeadf80603ecc93def6f9d4792c7c73e117f` |
| `core/TradeJournal.js` | 1512 | 847-1013 (partial) | `b44734bdbc0db3f415c8a6da94b2472e03fa87f413bd3eeacdb21a79e7c51e97` |
| `core/TradeJournalBridge.js` | 1767 | 732-789, 1009-1153 (partial) | `d0018f5a26d42fc3e8c0b58125e815e3c5d9ac435f513d08e7ed66a74570e4e5` |
| `core/TradingLoop.js` | 2312 | 1-2312 (full) | `b22380af3e28e1085a9dd490bed9fd6f201b46adb778408e2b312f806e98d200` |
| `core/UnifiedPatternMemory.js` | 1229 | 205-475, 1047-1096, 1122-1158 (partial) | `5cb8fd7cf79f3f2b7b47872f21fb733ab5dc769f78dc540518794c26d1017fb5` |
| `core/exit/BreakEvenManager.js` | 90 | 1-90 (full) | `f2dbe9294f5b8d7d0c6d3e6eba35af76f4e825f344fbe5cd8da7dc87ebbb72b7` |
| `core/exit/MaxHoldChecker.js` | 55 | 1-55 (full) | `84aeefd5e9243466168ce63101617a9bb427c05d15fa8ca46d0fce37e337797b` |
| `core/exit/StopLossChecker.js` | 86 | 1-86 (full) | `417f319632b7935a451ba599c0ea770dc2c2530a126abb150136bec0a903249d` |
| `core/exit/TakeProfitChecker.js` | 38 | 1-38 (full) | `cf599d44caf1f985409857a3a2d7671640a1607861e5f3a3cc617777683fbf6b` |
| `foundation/ConfigLoader.js` | 4658 | 2090-2365, 2498-2580 (partial) | `254a1b9ec86ece1032282cf27df7ce97bca2a2db000810cd6550f88a9d35fb8b` |
| `modules/BreakAndRetest.js` | 664 | 1-664 (full) | `7fdc3f2144be8ae34de5cad9e640a0222486f52118a613221912eca23fdf7fb0` |
| `modules/DonchianBreakout.js` | 190 | 1-190 (full) | `3f94f405ea7ac48cdf8084a13f5dad4547bd8f2e1f85eaa87c905bf50ceebba2` |
| `modules/EMASMACrossoverSignal.js` | 651 | 1-651 (full) | `1165fea5ed6b505b518c10be20752418d6bf4373eb1fdf39c73e1575ce7fddc0` |
| `modules/EMATrendRetest.js` | 348 | 1-348 (full) | `6fee322d2101ff276da5a93dd93ad277c86424deb84dff0b4dc451aec7debdf3` |
| `modules/FairValueGapDetector.js` | 233 | 1-233 (full) | `c59c640bbedc6fa1d7ea1ac67c01dfa4e31f0edea957221cdca094a2fe8ee6bd` |
| `modules/LiquiditySweepDetector.js` | 553 | 1-553 (full) | `91f353ccd60991a2e943d434f9fdc7ef4cd2070d9f4bad7998b9b32474df5f40` |
| `modules/MADynamicSR.js` | 1171 | 1-1171 (full) | `3ffcd8c3eb4b06520f2567848b42bdd9d50cc4d8852bcf0230e8519d354cee1a` |
| `modules/NoWickImbalance.js` | 632 | 1-632 (full) | `d838e1f44cae20a3e98a175bc08c5e95f6b2fa1787e01baa5927c2471bcd341e` |
| `modules/OpeningRangeBreakout.js` | 581 | 1-581 (full) | `f2c3c0ada9e4e22c1894d19bf9cc08e566265883d9a9bdce713a33eb7d752042` |
| `modules/PropSafeEMAPullback.js` | 365 | 1-365 (full) | `2c2129affcdaa24fdeb6162fadecbfaaef1140e5362b94ac69117ed2187247c1` |
| `modules/RSI2MeanReversion.js` | 191 | 1-191 (full) | `6e5a1f7dea7514d596df051549b150c86cfd1808db05e4051642e0bfe6ea655f` |
| `modules/SmartMoneySweep.js` | 1052 | 1-1052 (full) | `777dfbd28beaebd5a88286e0173f227804554bbf232f6d81d35084819f2bca7e` |
| `modules/TimeSeriesMomentum.js` | 178 | 1-178 (full) | `f98be214b42a1bb7359312f3ff6a5db339d85c37e5f13ab1d54793b5b8ad4367` |
| `package.json` | 85 | 1-85 (full) | `eb9038d2fcbf61fc38af4c46346679ff92e0c05bed58f929c17bcdc8b1e62f3d` |
| `pine-transpiler/core/PineStrategyBridge.js` | 174 | 1-174 (full) | `f3cee47a117158d2840b1e7601aff85c0cbb32c59ecdd429bdcc5670d98e33a6` |
| `pine-transpiler/corpus/10-macd-strategy.pine` | 13 | 1-13 (full) | `081bd6e43c5424c0652af615b5bed2d2e3011121d21fbf224e460e2686db04b7` |
| `pine-transpiler/corpus/18-supertrend-strategy.pine` | 56 | 1-56 (full) | `b3b34859493456dbd754dd26c3aa7d023fae151443a2d9f6a6dc5f46963c904f` |
| `pine-transpiler/corpus/20-rsi-strategy.pine` | 99 | 1-99 (full) | `60f6938005d5f7528562a88312b6235490de192d5543af4a2eb15075610b5c76` |
| `pine-transpiler/corpus/22-bollinger-bands-strategy.pine` | 20 | 1-20 (full) | `cd54ba9036321a7a05c49cb8c1406b3c7b2323f62ef824e90f9a0455ea7b9cef` |
| `pine-transpiler/corpus/25-parabolic-sar-strategy.pine` | 55 | 1-55 (full) | `f965bd25f0f667ba7b0f3140414c52c2207e3c0a6d7682bd7345ebe577431013` |
| `pine-transpiler/modules/SmartMoneySweep-v4.js` | 730 | 1-730 (full) | `37d840c7f199293d190cde43f10e40462ce34d4cca69e72dd36bd3eead3087dd` |
| `public/js/panels/confidence-heatbar.js` | 383 | 36-150, 280-358 (partial) | `9cf6137f810bebab5413cfc61b11162ba1427ec6dcfa8d4e3333640c53fb9d4f` |
| `public/js/panels/live-report.js` | 1219 | 960-1017 (partial) | `7d6e930c37d439ada3f25c5ca2c96ef917673178abbf1aafce7578ba42f9d242` |
| `run-empire-v2.js` | 4054 | 943-1063, 1834-1972 (partial) | `d8b46386f3963305367b032e5eeb24c60e2fb4c3fb8bdc7c04b96e2e3948c437` |
| `scripts/test-isolated.py` | 114 | 1-114 (full) | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` |
| `src/indicators/ogzTwoPoleOscillator.js` | 354 | 1-354 (full) | `a0e62233882e4a24c475e0ac6767871591fd1f18459edd8098b29da410734906` |
| `tools/strategy-parity.js` | 240 | 108-153 (partial) | `59db5f1e200fcfb620bed76fe84b8e7a17695fa4b55ad3067822cab90bec158a` |

## Deliberately unread line ranges

Selected JSON fields do not turn the surrounding configuration into a complete line read. Exact field selections and their original timestamps are retained in the JSON manifest. Caller searches can expose individual lines in the ranges below, but those snippets are not promoted into full contiguous reads.

| File | Not read as complete contiguous ranges |
| --- | --- |
| `config/internals.json` | 111-1204, 1241-2939 |
| `config/settings.json` | 1-3151, 3761-3948 |
| `core/BacktestRunner.js` | 1-304, 486-742 |
| `core/CandleProcessor.js` | 1-455, 602-1266 |
| `core/CandleStore.js` | 104-363 |
| `core/EnhancedPatternRecognition.js` | 1-377, 721-786 |
| `core/MarketRegimeDetector.js` | 1-34, 152-797 |
| `core/OrderExecutor.js` | 288-1128, 1231-1426, 1574-1768 |
| `core/StateManager.js` | 1-453, 522-697, 926-1174, 1526-3053, 3913-4221, 4656-4850, 4966-5116 |
| `core/SymbolTradingContext.js` | 1-34 |
| `core/TradeJournal.js` | 1-846, 1014-1512 |
| `core/TradeJournalBridge.js` | 1-731, 790-1008, 1154-1767 |
| `core/UnifiedPatternMemory.js` | 1-204, 476-1046, 1097-1121, 1159-1229 |
| `foundation/ConfigLoader.js` | 1-2089, 2366-2497, 2581-4658 |
| `public/js/panels/confidence-heatbar.js` | 1-35, 151-279, 359-383 |
| `public/js/panels/live-report.js` | 1-959, 1018-1219 |
| `run-empire-v2.js` | 1-942, 1064-1833, 1973-4054 |
| `tools/strategy-parity.js` | 1-107, 154-240 |

## Inherited dirty-state and drift

Tracked status at this check; the enormous untracked inventory was not requested:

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

Start-dirty paths whose hashes changed:

- `CHANGELOG.md`: `5ade3262a06f250bef5370b2782a92c8303f70807bdd3c25dd49b19c14e9c112` → `3183c389befa70b8ab78a2f0612968455292dce3e8f0236134ff4972bf390f72`.

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/README.md`: `66e60fb2fd5024e3477b35537957f7ddf7e387971b90bf89b08bada9bd1d5573` → `a6dba2f1860adceab7f8e98a0d3517fabaea749a27f75ed73cbdf76632497a20`.

- `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/RESEARCH-COVERAGE.md`: `b069450fb1cab20caeda841288266bd8c7a1f179d3c506f1b275d1ff574c4f2b` → `7c134227a53a72e0ead93673a15f316f164e5e88dc9f63def2fed30ff09ab926`.

Investigated source files drifting since their recorded reads: none.

## Additional exposures and unexamined boundaries

Alignment exposure is preserved in ALIGNMENT-RECEIPT.md. During technical discovery an overbroad filename search returned historical pathnames only, with truncated filename output; those reports were not opened. A tools caller search also exposed question strings in current run-audit scripts; no answers/findings were opened, and subsequent searches excluded those audit tools. Current production comments sometimes contain historical claims; they were treated as comments, not independent proof. Public-code searches exposed snippets from retained reference/bundle paths; the current consumer path was followed, without opening peer findings.

No archived memory contents, prior investigation reports, peer output or parent coordination narratives were read before freeze. Parent messages supplied source/HEAD coordination only, not substantive peer conclusions. No paid/public research or web sources were used; all technical conclusions here depend on current local source and the named isolated diagnostics.

The active-code caller census is a bounded negative search, not proof that arbitrary external/untracked plugins cannot exist. Nineteen Pine indicator/study specimens were declaration-classified, not fully read. Detailed broker adapters, all performance consumers, every session/recovery path, real state/journals/banks, provider behavior and live browser rendering were not examined. The matrix names these gaps per strategy or shared stage.

The investigator wrote only the assigned research directory. No git tree was written; no staging/commit/push, runtime operation, production mutation or child dispatch was performed. Final packet hashes are separate in FREEZE.json/FREEZE.sha256.
