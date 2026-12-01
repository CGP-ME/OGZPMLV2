# Coverage and source identity

Author: `fresh_architecture_b`, 2026-12-01. This is the completed independent whole-product first pass under the unchanged `PAIR-PROMPT.md`, SHA-256 `c884fb30e3d191f65fc2832b632304432fbd3ffaafa997686e923dd9039e82c9`. The parent verified Phase 1 and explicitly released Phase 2. The accepted receipt was the first file written in this individual output directory.

The examination follows the actual current implementation; it does not claim every repository line was reviewed. The source manifest distinguishes actual reading, lexical inventory, caller search and an accidental generated-artifact scan. The graph has **58 nodes and 86 evidence-bearing edges**. Four isolated component checks completed in fixture v2; the earlier fixture's own caller error and full failed receipt are retained.

## Counts that mean reading

| Coverage measure | Count | Meaning |
|---|---:|---|
| Complete operating documents in accepted Phase 1 | 9 / 1,485 lines | Full reads, separate from technical investigation |
| Partial operating requirement file | 187 requirement lines plus one boundary-heading line | Lines 1-168, 234-252, and line 173 heading; excluded Part B prose not read |
| Implementation/tooling files actually read | 95 | Named spans in the table below and manifest |
| Fully read implementation/tooling files | 28 | Merged span covers the entire file |
| Partially read implementation/tooling files | 67 | Unread spans remain explicit |
| Unique implementation/tooling lines read | 25,768 | Repeated spans counted once |
| Line-numbered read records | 172 | Includes duplicate reads and the permitted 187-line requirement reread |
| Initial lexical inventory | 391 files / 822 candidate `require` matches | Not full reads or verified call edges; includes the disclosed scope exception |
| Expanded caller-search inventory | 396 files | Text-search scope; not 396 fully reviewed files |
| Accidentally scanned generated JSON inputs | 20 | Separate scope exception, no data rows retained or used as proof |
| Manifest union | 398 paths | Inventory plus actual reads; each has an explicit coverage classification |

All counts are derived from retained receipts, not estimates. Operating reads are in `ALIGNMENT-RECEIPT.md` and `source-manifest.json`'s separate `operating_alignment` array. The technical table below deliberately excludes the requirement reread from implementation totals. The manifest's inventory entries preserve their original hashes without reopening unexamined or excluded inputs.

## Exact source version and inherited work

The selected branch is `codex/archive-legacy-env`. At accepted alignment, HEAD was `7cca10cd515bd3163c62a885b45a021504646657` and its tree was `c4cc687a96885f3bf3b1626e5fc6049dc39eea48`. The final permitted Git metadata, including current HEAD/tree/status and cached-diff exit status, is captured verbatim in `source-identity.json`.

HEAD advanced while the parent owned research work. I did not inspect intervening commit contents or use HEAD as a substitute for the working tree. All 95 actually read implementation/tooling files retained the same SHA-256 throughout their recorded reads and the final hash check. All ten operating/requirement document hashes still matched the accepted receipt. This establishes no observed source drift in the examined files, including inherited dirty configuration/execution files; it does not qualify unexamined paths or a running process. No Git mutation occurred.

Initial metadata reported 21 inherited tracked modifications. The final status reports 20, with the parent research README no longer listed. The remaining status includes CHANGELOG, both canonical config files, execution/state/orchestration/config modules, five strategy modules, the relay, three tests and Mercury's react loop. These files were not edited by this investigator. The index's cached diff was empty. Untracked status, stashes, remote SHA and RAG freshness were not investigated.

## How discovery proceeded and where searches apply

The examination began with package/launcher/process declarations, actual runner composition and public entrypoints. Literal imports and explicit constructors routed subsequent reads; comments and names were treated as leads. The source inventory covered root entrypoint files and the source areas `core`, `modules`, `brokers`, `foundation`, `server`, `public`, `pine-transpiler`, `trai_brain`, `scripts`, `tools`, `deploy` and `backtest`, with explicit history/test/private-directory exclusions. `inventory_source.py` preserves the precise original selection logic, including the filter mistake disclosed in `LIMITATIONS.md`; it must not be rerun as an approved source-only filter.

Current-source caller searches are retained with their exact regexes, file hashes and matching line text. Initial searches covered PID consumers, Pine callers, ML connections, aggregation, read-only TRAI tool dispatch, customer fulfillment and bot-state delivery. The expanded search followed explicit local imports and application module directories after the file listing omitted the actual PatternBasedExitModel source. It covered PID consumers, pattern exit evaluation, ML connections, news execution authority, `.aggregate(` calls and TRAI read-only tool calls. Negative claims in the findings apply to these recorded searches and traced entrypoints, not every possible dynamic/plugin/external caller.

The expanded search contains 396 paths, including the 20 accidentally scanned generated JSON inputs. Those inputs produced no retained content match and are not counted as actual reads or evidence of behavior. `scope-exception-provenance.json` and `LIMITATIONS.md` identify exact paths, operations and receipt fields. No broad history, peer report or private-state search was used to construct the map.

## Product boundaries covered

| Product boundary | Current producers/consumers followed | Evidence obtained | Remaining proof |
|---|---|---|---|
| Startup/process ownership | package → canonical shell → ConfigLoader → PM2 definitions → runner; singleton; relay/checkout/supervisor | Actual source ownership, profiles, boot readiness and shutdown paths | Running processes, actual environment, supervisor deployment, abrupt-kill rehearsal |
| Canonical configuration/credentials | settings + internals → role snapshots; typed backtest descriptor; browser → relay → bot writer → receipt | Ownership, revision/hash checks, role boundaries and frozen policy | Real credential values intentionally excluded; live receipt round trip not run |
| Market data/timing | Alpaca/Kraken native adapters → scoped ingress → CandleStore/contexts/indicators → MTF closed-frame snapshot | Units, timestamps, epoch/identity fences, revisions and liveness recovery | Provider contracts and reconnect sequences not contacted; alternate brokers not deeply proved |
| Strategies/selection/sizing | actual strategy registration → evaluated candidate ranking → confluence → executor sizing/caps/reservations | Selection order, limits, one-asset guard and identified requirement gaps | Every strategy formula and market regime not exhaustively exercised; boost/upside policy needs definition |
| Execution/exits | OrderExecutor → router/adapter or paper simulation → StateManager; frozen exit contracts and stop/profit planners | Order/fill authority, quantity units, unknown-submit handling, strategy-owned exits | Every partial fill, cancellation, rejection, price gap and real fee contract |
| State/accounting/recovery | StateManager ↔ scoped journals/bridge/replay; SessionRouter ↔ transition store/account snapshots | Equity/fees/PnL ownership, recovery gates, handoff/fence and report contracts | Real stores/journals/positions deliberately not read; no runtime recovery rehearsal |
| Patterns/ML/PID | feature extraction → enhanced pattern recognition → scoped UPM; PID module; PatternBasedExitModel tracking | Five category separation, learned-read boundary, actual callers and unconnected consumers | Statistical calibration, all harvest/premium promotion, trained model deployment and real bank contents |
| TRAI | trading advisory path and persistent LLM client; relay information routes; read-only tool exports | Advisory versus execution authority, tool-dispatch gap, auth boundary and provider requests | Provider responses, external service configuration, prompt quality and intended expanded authority |
| Historical execution | backtest shell/CLI → descriptor → runner → actual bot callbacks → Recorder/report; alternate API/engine | Production-module route, input identity, terminal-accounting boundary; isolated UPM/Runner checks | Full historical run, real dataset quality, strategy metrics, real fees/PnL and alternate engine parity |
| Dashboard/control/reporting | relay/session auth → HTML/JS socket → bot-state/journal/live-report; settings; command palette; stop edits | Actual control ownership and receipts; pause/resume omission reproduced in callback | Browser/TLS lifecycle and visual behavior; reverse proxy exposure/rewrite |
| CSV/Pine/research frontend | Command Center file parser/metrics; Pine import/runtime/bridge; public route consumers | OHLCV transformation reproduced, Pine path distinguished from active native strategies | Browser production-backtest GUI connection, every file format and Pine compatibility |
| Customer/access/purchase | pricing → checkout config/Stripe request → static success; tier flags; distribution/legacy control pages | Tier/trial mismatches, fulfillment/entitlement boundaries and local-only UI promises | Stripe account, external fulfillment/webhooks, actual license delivery and customer operations |
| Deployment/public claims | Docker/package scripts; service listeners; website/proof presentation | Missing Docker command, binding/config boundaries, public promises versus mapped implementation | Build/install, proxy/DNS/TLS/CDN, dependency security, deployed public proof and commercial acceptance |
| Observability/additional discovered infrastructure | TraceSpine, decision ledger, journal, replay, imported Claudito logger; TTP cutoff | Trace/correlation and state/report ownership, conditional sinks and external action boundaries | Durable sink reliability, every trace payload and actual operational alarm response |

## Operator requirement reconciliation

| Requirement | Current evidence status |
|---|---|
| One trade per asset across strategy/direction/frame | Existing StateManager asset guard and pending-entry reservation paths traced; static safeguard, not a concurrency proof for every caller |
| Broker-native configured candles | Current Alpaca/Kraken ingress and MTF source traced; aggregator class is not sufficient to establish use, and expanded `.aggregate(` search had no caller |
| Two canonical configuration sources | Role snapshots, candidate validation/write ownership and saved/applied receipts mapped |
| Truthful fills, fees, state and reports | Strong execution/journal contracts mapped; terminal backtest summary omission is B02; not all numeric contracts exercised |
| Strategy-owned entries/exits | Registration, candidate strategy identity and frozen trade exit policy mapped; pattern exit tracking has no evaluation edge (B08) |
| Confidence, then confluence, then upside | Candidate ranking/tie behavior and later confluence mapped; unresolved tie-break mismatch is B06 |
| 5% normal, 7.5% boosted, 25% aggregate | Current 1% base, confidence scaling and 5% ordinary cap do not implement the stated normal/boost behavior (B05); aggregate guard exists |
| Paper on boot | Canonical launch source resolves paper; actual running mode not inspected |
| Unexpected crash flatten, distinct from intentional stop | Existing fault/recovery paths traced; surviving process authority is not established (B04) |
| Backtest production modules, no learned inputs, isolated harvest | Main historical route uses production callbacks; persistence-off still reads prior bank (B01); category separation is mapped |
| Five separate bank categories | Live/paper stocks/crypto and backtest scope/bucket logic read; real contents and promotion quality excluded |
| ML, PID, TRAI and frontend included | All were examined. PID outputs and pattern-exit evaluations lack connected callers; trained inference/tool/learning authority remains qualified, not assumed or deferred |
| October 13 Stop 11 data-input GUI | Existing Command Center parses OHLCV as trades and has no established production-run/report connection (B10) |
| Fourth Shape | Existing external fault halt/reconcile/flatten paths mapped; no new throw, policy, execution authority or repair proposed as an authorized action |

## Verification and remaining limits

`validation.json` records graph node/edge uniqueness, complete producer/consumer references, all required edge fields, source-anchor read coverage, Markdown citation coverage and source hash comparisons. Four `.mmd` maps passed structural text/reference checks; this is not a rendered-diagram screenshot. The exact isolated fixture versions, invocation arrays and unedited streams remain in this directory. Fixture v2's successful exit establishes only its four documented component observations.

No application/configuration/runtime/Git changes, deployments, provider/Mercury calls or child agents occurred. No live behavior is inferred from source, and no finding authorizes follow-up work. Historical exposure, the accidental generated-artifact scans, mocked boundaries, external dependencies and unexamined areas are stated in `LIMITATIONS.md`.

## Exact implementation read spans and hashes

The following table is derived from `source-reads.jsonl`. Line spans are inclusive. Hashes cover the complete file bytes at the examined version, including unexamined spans; `full` or `partial` describes actual reading only. `source-manifest.json` additionally preserves inventory-only paths, original per-file hashes, read timestamps, and operating-document coverage.

<!-- EXACT_READ_TABLE_BEGIN -->
| Source | Coverage | Unique lines / file lines | Actual merged read spans | SHA-256 |
|---|---|---:|---|---|
| `Dockerfile` | full | 87 / 87 | 1-87 | `e2d0c06f46d0b388565902d512d5c432f224a48fc0b5f5db22ec69cddcf32a4f` |
| `TierFeatureFlags.js` | full | 258 / 258 | 1-258 | `273c3be752a94d47244596c8b0cc0961d291c53a3390d305813abb81d01f3d55` |
| `backtest.sh` | full | 121 / 121 | 1-121 | `9ab864e542adec22b82f534faea826a3e58c47a14f3ada942bd1080405ed900b` |
| `backtest/backtest-api.js` | partial | 193 / 798 | 28-95, 160-236, 395-422, 779-798 | `42e709f3f9daabdb8bbdbc52bc44f490d7065f64c57879d9c2f8a6548be27b97` |
| `brokers/AlpacaAdapter.js` | partial | 267 / 1364 | 36-83, 703-763, 806-843, 1220-1339 | `c42ad3486f914d43c4056461de0659b3d796ba9595aafd10d509c8ede555d78d` |
| `brokers/BrokerFactory.js` | full | 65 / 65 | 1-65 | `3a5172db5d0b5b6deab3aedc494d6d289038a39b1ef5c6dc44015e582f988e6c` |
| `brokers/BrokerRegistry.js` | partial | 155 / 275 | 1-155 | `2533590a406e3cc1572e4dc7734e9d1502a5c23bdaa658ad326e1e74ff5d5da2` |
| `brokers/KrakenIBrokerAdapter.js` | partial | 277 / 586 | 14-76, 159-285, 317-330, 363-435 | `8f7f045d5d7e6ec24088dc696601c8ee41522839878c3d3e7f6d9166262e6a52` |
| `config/internals.json` | partial | 306 / 2939 | 11-57, 208-310, 1404-1422, 2679-2815 | `a459c02d7f5143e6b0c91c997d531636eb12ed1d666d8b9873682b6ea06f093b` |
| `config/settings.json` | partial | 717 / 3931 | 169-419, 1540-1650, 1655-1695, 3152-3167, 3568-3750, 3817-3931 | `8b14bc3e976a0881e2f1d092c3f0ea302722bb64ebf8b2260752450ea51a467f` |
| `core/BacktestRecorder.js` | partial | 232 / 807 | 140-250, 568-688 | `3377ecc4bf9f6c52056a6daed50909c9f860e28c7fb6078ce979bc4aac6c77a6` |
| `core/BacktestRunner.js` | full | 580 / 580 | 1-580 | `251a095951d2b2fe686df147461d2dcc14d52b1b0b11178e5c71f2b8d2fc9d0e` |
| `core/BotStateFrame.js` | full | 181 / 181 | 1-181 | `873a02e9ee1ed1d0e484b05db41190dfabdaaaa35d614bc940770fd019aefb4e` |
| `core/CandleAggregator.js` | partial | 180 / 230 | 1-180 | `905ebcd54e300cf3679d250e2e4c3ba93114f62ccf0325a47bc2177807f91a8a` |
| `core/CandleProcessor.js` | partial | 338 / 1266 | 362-580, 929-1047 | `ee750ecee3ea9bffea57687ba3470a9c9b336b4677c2fc7ffda0cab39f88ddd9` |
| `core/CandleStore.js` | partial | 89 / 363 | 16-104 | `4dfcd6b8af14c02f2f7c95e5967f5d6bd327f751b86a1b1c42923ec65e7cdfe0` |
| `core/CryptoMarketFeed.js` | partial | 59 / 322 | 50-76, 253-284 | `62cf9a4840c9ea8519c752ac09bd6854aba0b4887c5bb336cec50194dd74b489` |
| `core/DashboardBroadcaster.js` | partial | 131 / 197 | 18-148 | `bb3c6543e1de4a156617e65bf86b6dcce8d23b1f3fefe5f2d642592076542b0b` |
| `core/DecisionLedgerLogger.js` | full | 134 / 134 | 1-134 | `367aa42bc0d6f2be49129b61190e446fe6b7ef806c8f6175227d36d6d0476fb1` |
| `core/EnhancedPatternRecognition.js` | partial | 244 / 785 | 163-250, 378-455, 594-620, 678-728 | `750cbb3a7b40056a949d70ead9249af65d5566c1b0751179eeccbd940e2c862e` |
| `core/ExitContractManager.js` | partial | 447 / 1111 | 256-426, 676-800, 910-1060 | `57b49b897f638786ef2745c59db642ae4cf2c2622a49eec134da4f4687ce0dcf` |
| `core/FeatureExtractor.js` | partial | 147 / 319 | 22-168 | `b5be346ab3c8d62be1c42b2ca81b7161ff1c26f7b9bbd918e1cdab352ae7daf4` |
| `core/FeatureFlagManager.js` | partial | 144 / 323 | 59-164, 212-223, 278-303 | `38d64b660fe2a4e93efa6cd2c402c07d3596d641cd08ccf0fb01ed7806569efd` |
| `core/FeeModel.js` | full | 174 / 174 | 1-174 | `1cfc40f1d61f553ed48abc66aff05e563d4357a729080dfd7969ff0a1cacd74a` |
| `core/ModuleAutoLoader.js` | partial | 195 / 452 | 59-120, 167-246, 306-358 | `182e0df810fd622767b0aa0ddda326210865b0ea8cc06185b25e08c35c716b78` |
| `core/ModuleInitializer.js` | full | 39 / 39 | 1-39 | `bda4267081c6b13cf64ce3d42be79bdb12e6f1161f98a47ac1f50e7b39d45beb` |
| `core/OrderExecutor.js` | partial | 1685 / 5835 | 39-111, 177-286, 405-455, 1745-1835, 1837-1898, 2056-2130, 2578-2695, 3023-3525, 3708-3910, 4267-4278, 4930-4958, 4986-5022, 5028-5205, 5225-5233, 5535-5565, 5658-5760 | `dd2eb22f274825093c8e1dc6a05f2d1ae8aee0447c38ab8602515971ccc21b76` |
| `core/OrderRouter.js` | partial | 222 / 663 | 31-252 | `2413addbfeb41edce08d11096c5a98d1b08d4a389519c7195bd3b2259cb6bf2b` |
| `core/PIDController.js` | full | 378 / 378 | 1-378 | `0547d70f57b72b1a6f44ea5562a4d21036c4b31bdd4bb24711e7959ac93213d4` |
| `core/PatternBasedExitModel.js` | partial | 182 / 529 | 1-144, 492-529 | `ab3976d2905f489c0d1d130fe310330cca78546c04906e8cd24998fe69dcba52` |
| `core/PatternScope.js` | full | 93 / 93 | 1-93 | `872a2a74cb4ad1085a665505f228a2d30b8c4adfeaaa143b92d2b7aa4b41a9ce` |
| `core/PerformanceAnalyzer.js` | partial | 179 / 1175 | 55-92, 177-251, 1018-1083 | `c7c39eca75304124e1f9f197d0cd885759115dc7b3ade45c1ba0c5a5b8214ab2` |
| `core/PnLTracker.js` | full | 90 / 90 | 1-90 | `93d1dbd9d98e2f156e7a0dc65bb54d987cd37518c725a5c58b0fb085f04e407c` |
| `core/PolicyBuilder.js` | partial | 43 / 574 | 532-574 | `a60fc316131b44d50b6f665f2bc423cc18eaa1e0b391e4ec96e2248ea8afeaa6` |
| `core/ProfitExitPlanner.js` | partial | 41 / 338 | 298-338 | `0d51678b5746e5b15811550560a4d6f06834435a94812b70ad25b04fda5f2ef3` |
| `core/ReplayClosedCandleBoundary.js` | full | 32 / 32 | 1-32 | `dae0b940c1f11321326472449cdb78fa2271ea00e8af5dea0e9943d8d292657e` |
| `core/RiskManager.js` | full | 145 / 145 | 1-145 | `4b7ba8b85de938eb410e2053764eb92f4799ffea8fd08e571afbaf48c19b23f0` |
| `core/SessionRouter.js` | partial | 960 / 2032 | 54-153, 288-366, 415-527, 870-900, 1063-1126, 1169-1244, 1327-1701, 1830-1951 | `75c6285df4c9db67f41589d3f3e1da6ee7c6a4e73caa19256d029141a6c8f563` |
| `core/SingletonLock.js` | partial | 216 / 503 | 13-163, 316-380 | `b6e89a882656150397c35e58f0b6772c582ba638f398296fc9074434961f3c84` |
| `core/StateManager.js` | partial | 1178 / 5114 | 522-620, 698-738, 810-854, 926-953, 1219-1475, 1648-1750, 1916-2000, 3116-3265, 3444-3560, 4220-4355, 4964-5080 | `9eb964c9622d1b4ec899b70fb4c84202e165d2a228dc65e3d047bd2d84ecccaf` |
| `core/StrategyOrchestrator.js` | partial | 1016 / 3121 | 817-924, 975-1025, 1216-1305, 1540-1630, 1710-1785, 2075-2125, 2130-2218, 2270-2410, 2600-2630, 2778-3065 | `df3ecf1d07f8043307de060bab64f5393da869f5d24fcb88cb9b387b76b8639c` |
| `core/Supervisor.js` | partial | 211 / 1066 | 435-541, 651-754 | `42b3891f7685e496d7899a67ad077c740b0e72babfd93fd5be9370160c88a8ac` |
| `core/SymbolTradingContext.js` | partial | 72 / 135 | 45-116 | `b51a97564d335c1d1687f58de52abeadf80603ecc93def6f9d4792c7c73e117f` |
| `core/TRAIDecisionModule.js` | partial | 306 / 1195 | 39-171, 186-358 | `b0f50bb1a43f353ce8608812815a24dc5a35f335bf69a08500b508b32209d701` |
| `core/TRAIPatternIntegration.js` | partial | 125 / 243 | 23-147 | `899dd389c58c6cc5c00f6b074f791588b385d0e34424a383f3a6f332e1dd119e` |
| `core/TraceSpine.js` | partial | 21 / 335 | 315-335 | `c8bfd002d3225ea55599edbd577e5723deb4b93eb36ce84ee0a64623986ec7a5` |
| `core/TradeJournal.js` | partial | 160 / 1512 | 649-715, 847-903, 1270-1305 | `b44734bdbc0db3f415c8a6da94b2472e03fa87f413bd3eeacdb21a79e7c51e97` |
| `core/TradeJournalBridge.js` | partial | 432 / 1767 | 445-483, 580-681, 701-789, 1009-1093, 1545-1661 | `d0018f5a26d42fc3e8c0b58125e815e3c5d9ac435f513d08e7ed66a74570e4e5` |
| `core/TradeReplayCapture.js` | partial | 170 / 436 | 96-156, 217-259, 285-350 | `9486de296e800801415d41c752edbcccdf98646905d8e9fb15beef5eafef879a` |
| `core/TradingLoop.js` | partial | 630 / 2312 | 977-1104, 1250-1385, 1460-1505, 1590-1660, 1848-1938, 1983-2118, 2157-2178 | `fceab3a78d85ca4f8f4d5deb0681dace5c23d6cbadc7d29813b1194f7982ce5e` |
| `core/TtpCutoffEnforcer.js` | partial | 289 / 989 | 1-94, 510-640, 782-845 | `8f9fbdc66d6818c50916511c89e8346c14f420f065097f2cd3362cfc13256876` |
| `core/UnifiedPatternMemory.js` | partial | 961 / 1210 | 1-464, 652-972, 1033-1142, 1145-1210 | `25129ac09fbf3f1e1c98e6d805cd6d2a8dce6e7165bb4eb0967bb58e9b15d712` |
| `core/WebSocketManager.js` | partial | 267 / 527 | 22-208, 289-368 | `318df3b733589c19862a36edd4e19189120e780e88ae8b8b8fe1a8777df7e98b` |
| `core/exit/StopLossChecker.js` | full | 86 / 86 | 1-86 | `417f319632b7935a451ba599c0ea770dc2c2530a126abb150136bec0a903249d` |
| `core/indicators/IndicatorEngine.js` | partial | 77 / 1680 | 211-248, 372-410 | `1d144ca06465809b222295d2fa7239f85442fbbdced854f9b2e4c57106392bf9` |
| `core/persistent_llm_client.js` | partial | 181 / 828 | 1-120, 180-240 | `fe775717cd69489036a244d890d5c50ec5daf2d27f75a2b8f228234a9e5b6039` |
| `core/session-router/TransitionStore.js` | partial | 183 / 629 | 55-66, 121-174, 392-435, 557-629 | `534cd8b626287720feaa9d44fa403ca5e07d238127ba12758e2b175674fec524` |
| `core/trai_core.js` | partial | 433 / 1132 | 40-181, 265-325, 372-494, 780-886 | `29d7f4df3e0380fd6875a8e8b26c6f0cce443a62692e62e9c749e768ab92e810` |
| `deploy/create-package.sh` | full | 86 / 86 | 1-86 | `b40a8e666f22d08f18a69ef525fbd671bbf90fa6a637999d7ad53188917c69ea` |
| `ecosystem.config.js` | full | 103 / 103 | 1-103 | `26a2a68118ea16c2e3c06b75b51c3aed1fe89fc56fcb0912e5095fea9716b555` |
| `foundation/ConfigLoader.js` | partial | 1201 / 4658 | 24-66, 335-417, 435-1080, 2185-2358, 2498-2571, 4222-4402 | `254a1b9ec86ece1032282cf27df7ce97bca2a2db000810cd6550f88a9d35fb8b` |
| `kraken_adapter_simple.js` | partial | 305 / 1480 | 75-150, 333-410, 1059-1158, 1245-1295 | `4078a049b53a52ec7b235dacf857b47ca92ef5bcff5d3617fb566cd25e7fc5bf` |
| `modules/MultiTimeframeAdapter.js` | partial | 235 / 519 | 60-294 | `18fb966ad5e34782e24e7bc86e9b020f5a7cc647f2937ef57ec6c54a00f36e0a` |
| `ogz-meta/claudito-logger.js` | partial | 271 / 935 | 1-170, 388-402, 595-680 | `94f42d5a5968baacfd2ed8f6601381330d28f1cc8a0267c8bbbfd0e42d426c7d` |
| `ogzprime-ssl-server.js` | partial | 1061 / 2393 | 80-350, 505-688, 825-870, 1157-1205, 1208-1271, 1874-2305, 2376-2390 | `0589e47ab9239a90e396a0764794ff1590e33ab6dbbbe146ebaacf7083874159` |
| `package.json` | full | 85 / 85 | 1-85 | `eb9038d2fcbf61fc38af4c46346679ff92e0c05bed58f929c17bcdc8b1e62f3d` |
| `pine-transpiler/core/PineRuntime.js` | partial | 287 / 2026 | 1-175, 205-254, 805-866 | `129939e8794fb661f0a4ec0718259a653f75192ca11649df7e4b1e258d379a52` |
| `pine-transpiler/core/PineStrategyBridge.js` | full | 174 / 174 | 1-174 | `f3cee47a117158d2840b1e7601aff85c0cbb32c59ecdd429bdcc5670d98e33a6` |
| `pine-transpiler/modules/SmartMoneySweep-v4.js` | partial | 15 / 730 | 716-730 | `37d840c7f199293d190cde43f10e40462ce34d4cca69e72dd36bd3eead3087dd` |
| `pine-transpiler/tools/pine-import.js` | full | 73 / 73 | 1-73 | `341ad22a8681d1ae320683631ff16bec8f288bbbd4ac757eed36b95ed77371a2` |
| `public/command-center.html` | partial | 378 / 705 | 90-260, 320-440, 620-705 | `6bcaf43a6bf873c085a53851be362d6e7bc570fffd7e547e1481d0a9c7114fd2` |
| `public/control-panel.html` | partial | 83 / 118 | 34-116 | `74488f13ea39e65935712b660934675aa37919a528d3cc859dd524d0da621dcd` |
| `public/customer-control-panel.html` | partial | 93 / 674 | 582-674 | `2864d9863f41c2295473fc7e7f927cd117138487ce047dd331bdf10b75e777c7` |
| `public/distribution-portal.html` | partial | 89 / 878 | 691-735, 789-832 | `0c001f0f072205de0c993ec80fba036b19577e2f28f4b1f429df3b6729ca1b1b` |
| `public/index.html` | partial | 68 / 286 | 118-185 | `9e8938d7f4c92577d7ddbdf581b5b474a169677d44024986a093cf3ea92981b5` |
| `public/js/command-palette.js` | partial | 79 / 1067 | 410-470, 590-607 | `a7bfebc57c0a9c17f624aa6de51e893f17c3ccc0f483d944110163688e5dcbd5` |
| `public/js/panels/configuration-settings.js` | partial | 96 / 657 | 430-474, 500-550 | `cc187751605195eae2a9afbd69e56c90061bf59259a50413f15a300ca0ea6c43` |
| `public/js/panels/live-report.js` | partial | 72 / 1219 | 929-1000 | `7d6e930c37d439ada3f25c5ca2c96ef917673178abbf1aafce7578ba42f9d242` |
| `public/js/run-frontend-empire-v2.js` | partial | 110 / 709 | 1-110 | `ea7891f80af511f6affad18a8e76af11493bed8ab94682283ee12aa102700c19` |
| `public/js/websocket.js` | partial | 138 / 541 | 228-267, 355-452 | `349c9be860e77dd503cf29dd1f88a393428dc52d43b8e1aa06cd25584bcdf532` |
| `public/pricing.html` | partial | 123 / 181 | 40-130, 150-181 | `4cae45f5dec39868c14f04f1f7478c9bfdaeaae6aad7b2d82113c2a1afc38dbe` |
| `public/proof/index.html` | partial | 45 / 299 | 176-220 | `4777d0f7586a6eb160eaa621c1aabfa31ca3802d9f826c3f905716b64235aa8a` |
| `public/proof/track-record/app.js` | partial | 50 / 554 | 1-50 | `a0cfa41b06e16dc4c46b8a690558933f8487695671091d8b683a12cb1f10833e` |
| `public/stripe-checkout.js` | full | 131 / 131 | 1-131 | `262a7b9a515f51539b71f13c6f53dfbcc102121800b591ac5641e199519203ef` |
| `public/success.html` | full | 30 / 30 | 1-30 | `cf5279e475c72ed39f12e7c2207de5244cdda8f2df1e5a5312de21220c3b4f18` |
| `public/unified-dashboard-v2.html` | partial | 51 / 1221 | 1110-1160 | `44ca3bb384237163220cdca0b92d6d4bd1082c571b260ded73c0e8be4e9c4f2f` |
| `run-empire-v2.js` | partial | 2216 / 4050 | 1-240, 249-309, 374-413, 477-507, 611-1558, 1679-1827, 1976-2164, 3097-3179, 3303-3430, 3480-3614, 3633-3661, 3868-4050 | `a196f8a598e98773351922268b3761429117093a1d299a6ede0b4d2ecb7796d8` |
| `scripts/supervisor-daemon.js` | partial | 521 / 575 | 31-95, 120-575 | `4da0a416174ab0aa9e4ef496215a4980db04cc5c82f91ab2a469e20e4cf4048c` |
| `scripts/test-isolated.py` | full | 114 / 114 | 1-114 | `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5` |
| `server/dashboard-session-auth.js` | full | 135 / 135 | 1-135 | `75db263f518c07ae28ec9f84331daa60f7f791b92dd9388e8493ce0709722b23` |
| `server/stock-data-adapter.js` | partial | 54 / 269 | 62-115 | `e35b6de160938660a8288daa6c5b675955fe37a7284195953341aac2029e13a6` |
| `start-ogzprime.sh` | full | 49 / 49 | 1-49 | `d4af8a3e48dbd13a18b79f022ede0f7dbbb237d36339d3259675999d4cbded1c` |
| `tools/single-backtest.js` | full | 187 / 187 | 1-187 | `5417027ed2cb97420f8638408cc086978ec72d1ed9827f8167cadefdd406ccc4` |
| `trai_brain/read_only_tools.js` | full | 127 / 127 | 1-127 | `281e849c3d7384de7bda7f804e1b6e5e7df8d82d691f8bfc81d9c9038441d143` |
| `trai_brain/trai_core.js` | full | 9 / 9 | 1-9 | `e6932156b3cac221eb134df55af716316299b7b319ae5750ed9a93d19d462f55` |
<!-- EXACT_READ_TABLE_END -->
