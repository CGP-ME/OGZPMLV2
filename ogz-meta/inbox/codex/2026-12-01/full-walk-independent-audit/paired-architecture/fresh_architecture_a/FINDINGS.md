# Independent findings — original submission

These findings apply to the exact working bytes in source-manifest.json. Static findings were not reproduced against a running bot or real account. Two component behaviors were observed through the required isolated launcher with synthetic inputs and no production-method mocks. A passed fixture means its assertions observed the stated behavior; it is not agreement that the behavior satisfies the requirement.

Priority here describes consequence and the required follow-up before relying on the affected capability. It is not a claim of current deployed loss. No repair, runtime activation, peer vote or follow-up investigation is authorized by this document. A proposed producer/consumer correction is a bounded subject for Trey's later decision.

## F01 — A backtest constructor can consume a learned bank even with a fresh state and persistence disabled

**Classification:** Confirmed component behavior; direct requirement mismatch. **Consequence:** contaminated historical evidence if a matching bank is present.

**Trigger and path:** Start a typed backtest whose data directory contains `unified-patterns.backtest.<ticker>.json` or its backup. UnifiedPatternMemory always invokes `_load()` in its constructor. The backtest condition only disables saving; it does not disable reading. Legacy single/parallel workers share a `data/backtest` directory, so the source provides a concrete storage path where the condition can recur.

**Evidence:** [constructor](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:205), [read/write distinction](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:233), [loader](/opt/ogzprime/OGZPMLV2/core/UnifiedPatternMemory.js:724), [shared worker directory](/opt/ogzprime/OGZPMLV2/tools/parallel-backtest.js:372). Graph E40. The exact [fixture receipt](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/fresh_architecture_a/experiment-v1.receipt.json) reports exit 0: backtest mode, `freshStart=true`, persistence false, one loaded synthetic pattern, and `learned_success` confidence 1.

**Contrary evidence and limits:** The newer Python matrix worker uses a fresh per-cell directory. The isolation launcher excludes actual learned banks. Neither check proves that any real historical run consumed operator data; none was inspected. Mode/class storage separation and scoped pattern records are useful protections, but do not enforce the no-bank-read rule.

**Smallest later correction to investigate:** Make the production backtest bank owner explicitly initialize without reading learned input, while retaining an isolated output-harvest path. Check both primary and backup reads and each worker's directory contract. Do not replace the requirement with an assumption that a directory happens to be empty.

## F02 — The harvested pattern-pack producer emits dimensions its consumer cannot match

**Classification:** Confirmed producer/consumer mismatch. **Consequence:** harvested learning silently remains neutral in the TRAI observer.

**Trigger and path:** Build a qualifying pack with `buildPatternPack`, load it with TRAIPatternIntegration, and evaluate an otherwise corresponding signal. Every emitted pattern contains `strategy`, `confidenceTier` and `exitType`. `_extractDimensions` does not emit strategy or exitType and uses `confTier` instead of confidenceTier. `_matchesDimensions` rejects any missing dimension.

**Evidence:** [producer](/opt/ogzprime/OGZPMLV2/tools/harvest-pattern-pack.js:202), [extractor](/opt/ogzprime/OGZPMLV2/core/TRAIPatternIntegration.js:148), [matcher](/opt/ogzprime/OGZPMLV2/core/TRAIPatternIntegration.js:203), [actual observer caller](/opt/ogzprime/OGZPMLV2/core/TRAIDecisionModule.js:231). Graph E68. The [second isolated receipt](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/fresh_architecture_a/harvest-v1.receipt.json) shows an actual generated one-pattern pack loading successfully and returning zero matches, confidence multiplier 1.

**Contrary evidence and limits:** A manually supplied pack using only compatible dimensions can match. UnifiedPatternMemory is a separate functioning path. Current TRAI is an asynchronous observer, so this result does not prove changed order size or a lost live trade. Exit type is future outcome information, not automatically a valid entry-time predictor.

**Smallest later correction to investigate:** Define one shared, causally available dimension contract for harvest and evaluation; identify which dimensions are available before entry and which belong only in reporting. Align names and units without inventing an exit outcome at entry. Add a production producer-to-consumer check only within that approved change.

## F03 — Equal-confidence candidates use existing candidate order, not the required confluence/upside tie-breaks

**Classification:** Static policy mismatch. **Consequence:** a different strategy and its exit contract can win solely because of prior ordering.

**Trigger and path:** Two qualified candidates have equal rankingScore. `qualified[0]` wins; the losing candidate's receipt explicitly says existing candidate order. Supporting strategies are counted only after the winner is chosen. No potential-upside comparison exists in that selection block.

**Evidence:** [selection and tie receipt](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2823), [post-selection confluence](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2875). Graph E20–E23.

**Contrary evidence and limits:** Ranking is deterministic and its rejection receipt is truthful. Regime, volume-profile and MTF effects already influence rankingScore. A tie was not executed here, and no numerical financial loss is claimed. The operator's requested upside metric is not fully specified by this implementation.

**Smallest later correction to investigate:** Have the selection producer calculate and preserve the operator-approved comparison fields before choosing the winner, with the same fields passed to consumers and receipts. Trey must resolve the upside definition and any confidence-versus-ranking policy ambiguity; the investigator must not invent coefficients.

## F04 — The implemented allocation rule differs from the later normal-5%/boosted-7.5% requirement

**Classification:** Static requirement reconciliation. **Consequence:** actual intended allocation is materially different from the stated normal allocation.

**Trigger and path:** A normal accepted entry uses the current `basePositionSize=0.01` and enabled confidence scaling. The multiplier is `clamp(0.5 + (confidence - 0.5) * 4, 0.5, 2.5)`, then confluence/regime scaling applies. With confidence .5 and unit confluence/regime multipliers, requested allocation is .5% of equity before caps, not 5%. The final cap also includes 5% of available balance and 25% aggregate equity exposure.

**Evidence:** [settings](/opt/ogzprime/OGZPMLV2/config/settings.json:1589), [coefficients](/opt/ogzprime/OGZPMLV2/config/internals.json:4), [producer calculation](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:3287), [final limits](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:2601). The arithmetic example is a direct static derivation, not an executed order.

**Contrary evidence and limits:** Caps account for open/pending exposure and available capital. The 7.5% absolute cap exists. Per-trade limits are explicitly allowed by the requirement, so clipping a boosted size at a smaller configured limit is not independently labeled a defect. Backtest tuning profiles can override these values and must be assessed from their own configuration receipts.

**Smallest later correction to investigate:** Resolve the normal and boosted policy at its canonical configuration/plan producer, preserve final per-trade and aggregate limits, and emit requested versus constrained allocation distinctly. Do not simply raise a cap or substitute another confidence curve.

## F05 — PID is enabled in settings but has no established active feedback path

**Classification:** Static integration gap. **Consequence:** operators cannot rely on PID adaptation from an enabled flag.

**Trigger and path:** Run the canonical bot with current `pid.enabled=true`. PIDController's lazy singleton is defined but the bounded caller search finds no call from the runner or canonical implementation directories. DynamicPositionSizer is explicitly null in the runner. Importing PIDController through ModuleAutoLoader does not invoke its lazy constructor.

**Evidence:** [setting](/opt/ogzprime/OGZPMLV2/config/settings.json:1666), [lazy instance](/opt/ogzprime/OGZPMLV2/core/PIDController.js:365), [disabled sizer object](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:1068), `caller-searches.json` entry `pid_callers`.

**Contrary evidence and limits:** PID mathematics and configured parameters do exist. The current executor implements a different direct confidence-sizing calculation. The absence claim is limited to the recorded source/caller scope; no dynamic execution-coverage trace was taken.

**Smallest later correction to investigate:** Establish an approved owner for PID inputs, output application, bounds, persistence and source receipts, or make the inactive status explicit. Wiring it into orders would grant new authority and requires Trey's decision, not a research edit.

## F06 — Window-end closure is outside the ordinary recorder/fee result pipeline

**Classification:** Static accounting/report limit. **Consequence:** headline historical totals cannot be treated as reconciled liquidation equity when positions remain open at the window boundary.

**Trigger and path:** Historical input ends with an active long or short position. BacktestRunner directly calls StateManager.closePosition at the last candle price. It builds `windowEndPositions`, while the headline summary derives from BacktestRecorder. The ordinary executor's fill, fee/slippage, learning and recorded-row path is bypassed for this closure.

**Evidence:** [direct close](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:295), [separate row](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:303), [summary](/opt/ogzprime/OGZPMLV2/core/BacktestRunner.js:445), [ordinary recorder call](/opt/ogzprime/OGZPMLV2/core/OrderExecutor.js:4711). Graph E64–E65.

**Contrary evidence and limits:** The runner explicitly publishes window-end positions and error counts; the Python matrix's limitation text already rejects a liquidation-equity interpretation. No historical dataset was run here and no actual ranking change or PnL amount is claimed. The correct end-of-window policy still needs a decision: liquidation through production execution versus separately marked unrealized exposure.

**Smallest later correction to investigate:** Give the boundary an explicit shared accounting contract. Either route an approved synthetic liquidation through the same production fill/recorder path, or keep exposure open and report marked/unrealized equity separately. Do not present either policy as chosen by this audit.

## F07 — The browser Command Center does not implement the requested production-backtest submission path

**Classification:** Product integration gap relative to the October 13 Stop 11 requirement. **Consequence:** uploading market data and seeing browser charts does not prove a production backtest ran.

**Trigger and path:** A user uploads a CSV into Command Center expecting the bot's production strategies/execution and a run receipt. The page processes files locally, supports imported trade analysis and its own TradingView-style SL/TP calculation, but has no discovered fetch/WebSocket submission to a production worker. Generic OHLC rows do not call the actual runner.

**Evidence:** [browser processing](/opt/ogzprime/OGZPMLV2/public/command-center.html:262), [local processing/storage](/opt/ogzprime/OGZPMLV2/public/command-center.html:625), [separate simple API](/opt/ogzprime/OGZPMLV2/backtest/backtest-api.js:406), [production CLI](/opt/ogzprime/OGZPMLV2/tools/single-backtest.js:149). Graph E59–E69.

**Contrary evidence and limits:** Imported-trade analysis is useful and current feature copy describes CSV analysis. Production CLI and isolated matrix execution exist independently. The optional backtest API is not a substitute: it invokes a different simplified engine and is absent from canonical PM2 services. No browser was driven and no deployed route was requested.

**Smallest later correction to investigate:** An approved run-submission owner must connect validated uploads to isolated production workers, preserve descriptor/source/config/data identity and return structured progress/results. Keep imported-trade analysis labeled separately from executed production results.

## F08 — Pine import produces a module but the drop-in path to the canonical runner is incomplete

**Classification:** Static product integration gap. **Consequence:** a generated strategy does not automatically become an evaluated, contract-owned production strategy.

**Trigger and path:** Import a supported `.pine` file using the supplied tool and expect the public “drop files in” behavior. The importer writes a wrapper around PineRuntime in its modules directory. The canonical runner's loader scans core/utils, and its StrategyOrchestrator registers built-ins; the custom registration method has no discovered external caller installing generated modules.

**Evidence:** [import output](/opt/ogzprime/OGZPMLV2/pine-transpiler/tools/pine-import.js:38), [runtime](/opt/ogzprime/OGZPMLV2/pine-transpiler/core/PineRuntime.js:871), [loader](/opt/ogzprime/OGZPMLV2/core/ModuleAutoLoader.js:312), [registration API](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:3084), `caller-searches.json`, [public promise](/opt/ogzprime/OGZPMLV2/public/features.html:137). Graph E70.

**Contrary evidence and limits:** A lexer, parser, runtime, TA library and bridge exist. A separate parity tool references a generated module. Unsupported features are detected, and a developer can manually write integration code. This is not a claim that all Pine semantics fail or that no tool can evaluate Pine.

**Smallest later correction to investigate:** Define and verify the importer-to-registration contract, per-symbol/frame instance ownership, strategy exit ownership and supported-feature receipt before exposing automatic installation. Do not grant imported scripts unrestricted execution authority.

## F09 — The requested unexpected-crash flattening has no established surviving execution owner

**Classification:** Requirement/authority gap; real-broker consequence conditional. **Consequence:** bot-owned broker exposure can outlive the process that monitors its exits.

**Trigger and path:** The bot suffers an unexpected process death while broker exposure exists. Its in-process exit monitor and SessionRouter disappear. Graceful shutdown disconnects and saves, while the supervisor can inspect/restart/advice but has no broker execution owner or broker credential role. SIGKILL or machine/process failure cannot be handled by a callback inside the dead process.

**Evidence:** [shutdown](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:3800), [uncaught exception handler](/opt/ogzprime/OGZPMLV2/run-empire-v2.js:4007), [supervisor role credentials](/opt/ogzprime/OGZPMLV2/foundation/ConfigLoader.js:353), [recovery advisory](/opt/ogzprime/OGZPMLV2/scripts/supervisor-daemon.js:309). Graph E10–E15.

**Contrary evidence and limits:** Session transitions and certain market-data faults do attempt tracked exits while the bot is alive. The examined default boots paper and live launch profiles are blocked; no actual broker position or process state was inspected. Provider-side protective orders, an external human or a separately deployed service may exist, but none is established by this source map. Intentional operator stops must remain distinct from unexpected deaths.

**Smallest later correction to investigate:** Trey must choose and authorize the surviving owner, bot-owned position identity, broker permissions, intentional-stop signal, duplicate-order/unknown-receipt handling and recovery evidence. A restart or blanket account liquidation is not an adequate substitute for that ownership design.

## F10 — The model HTTP route bypasses the dashboard session gate and accepts caller token budgets

**Classification:** Static service-level access/cost boundary. **Consequence:** anyone able to reach the route can ask the configured provider to perform work without dashboard authentication; external cost exposure is conditional.

**Trigger and path:** POST a nonempty prompt to `/api/trai/analyze` on a reachable relay service. The handler directly initializes the configured model client and forwards `maxTokens || client.maxTokens`. No route authentication or global session/rate-limit middleware was found before this handler. The provider client enforces a minimum but the examined path does not establish a caller budget ceiling.

**Evidence:** [middleware and route order](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:140), [entry](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:505), [request budget handoff](/opt/ogzprime/OGZPMLV2/ogzprime-ssl-server.js:616), [provider client budget handling](/opt/ogzprime/OGZPMLV2/core/persistent_llm_client.js:187), `caller-searches.json` entry `model_route_auth`. Graph E45.

**Contrary evidence and limits:** WebSocket authentication, one-use dashboard tickets and ownership routing are implemented. The relay binds according to its configuration; public reverse-proxy routing and upstream protections were not inspected. Missing provider credentials can fail the call, and provider limits can constrain it. No request, credential, billing balance or exploitation was observed.

**Smallest later correction to investigate:** Define the intended public versus operator model-service access policy, then enforce it at the HTTP producer boundary with bounded validated request sizes/budgets and appropriate request ownership. Do not assume the WS gate protects HTTP endpoints.

## F11 — The Starter purchase button has no configured checkout tier mapping

**Classification:** Static broken product contract. **Consequence:** the source route returns 400 for the advertised Starter tier when this frontend/backend pair is served together.

**Trigger and path:** The Starter button submits `{tier:'starter'}`. The checkout resolves `priceId || PRICE_MAP[tier]`; current canonical map has core and pro only. Missing resolution returns `Invalid tier or priceId`.

**Evidence:** [pricing button](/opt/ogzprime/OGZPMLV2/public/pricing.html:76), [POST contract](/opt/ogzprime/OGZPMLV2/public/pricing.html:162), [map](/opt/ogzprime/OGZPMLV2/config/settings.json:3882), [400 path](/opt/ogzprime/OGZPMLV2/public/stripe-checkout.js:77). Graph E55.

**Contrary evidence and limits:** Core/pro mappings and a raw-priceId API path exist. The actual public-host proxy and Stripe catalog were not requested, so this is not a confirmed deployed checkout incident.

**Smallest later correction to investigate:** Reconcile the advertised tier list with the canonical configured mapping and an approved real Stripe product identity, then verify the frontend/backend contract without creating a real customer transaction.

## F12 — The stated month-long trial and the configured seven-day trial disagree

**Classification:** Static commercial promise mismatch. **Consequence:** a customer following the advertised offer can receive a shorter trial from this checkout implementation.

**Trigger and path:** Create a Core/Pro checkout from the current pricing page and current checkout configuration. Marketing promises a first month; `trialPeriodDays` is 7 and is passed directly to Stripe's subscription_data.

**Evidence:** [marketing](/opt/ogzprime/OGZPMLV2/public/index.html:74), [configuration](/opt/ogzprime/OGZPMLV2/config/settings.json:3879), [consumer](/opt/ogzprime/OGZPMLV2/public/stripe-checkout.js:91). Graph E56.

**Contrary evidence and limits:** The static success page says seven days, confirming an internal presentation conflict rather than proving Stripe actually charged anyone early. No real checkout/session was created or retrieved.

**Smallest later correction to investigate:** Trey must select the intended offer. Update its single configuration owner and every displayed promise together in a separately authorized logical change.

## F13 — Payment success presentation is not connected to a verified fulfillment receipt

**Classification:** Source boundary gap with unknown external fulfillment. **Consequence:** the page can claim activation and emailed credentials without evidence that payment, access or delivery occurred.

**Trigger and path:** Navigate directly to the static success page, or follow a checkout redirect. The page makes activation/email statements but contains no checkout-status verification. The backend's status route only reads Stripe and returns fields. No webhook-to-entitlement/license/email owner was found in the recorded checkout/server/deploy search; the distribution portal still has placeholder/simulated download paths.

**Evidence:** [success](/opt/ogzprime/OGZPMLV2/public/success.html:24), [status route](/opt/ogzprime/OGZPMLV2/public/stripe-checkout.js:109), [portal](/opt/ogzprime/OGZPMLV2/public/distribution-portal.html:800), `caller-searches.json` entry `customer_fulfillment`. Graph E57–E58.

**Contrary evidence and limits:** Stripe checkout and a real source packaging script exist. Manual delivery, Make automation or another external system could handle customers; they were not inspected and are not declared absent. This finding is about unsupported success assertions and the missing evidenced repository connection.

**Smallest later correction to investigate:** Identify the actual fulfillment owner and its authoritative, idempotent receipt. Only show paid/activated/delivered states after the corresponding receipt; keep pending/unverified states explicit. Connecting or operating a customer service requires separate authorization.

## F14 — Optional proof publication can assign unscoped trade logs to a configured account label

**Classification:** Static conditional publication defect. **Consequence:** public account-specific performance can include trades from another broker/account/mode if publication is enabled over mixed input.

**Trigger and path:** Enable proof publication and feed the logger trades from more than one runtime account/scope, such as across scheduled stock/crypto sessions or account changes. `trade()` stores trade/symbol/PnL/fees and partial information but omits broker/account/mode/frame identity. `writeTrackRecordData()` filters by configured start time, then writes the configured account's public record. The original scope cannot be recovered from those rows.

**Evidence:** [log producer](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:601), [time-only filter](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:427), [publication gate](/opt/ogzprime/OGZPMLV2/ogz-meta/claudito-logger.js:643), [current setting](/opt/ogzprime/OGZPMLV2/config/settings.json:3915). Graph E71–E72.

**Contrary evidence and limits:** Publication is currently false in examined settings. The writer validates configured account-label/start-balance agreement, drawdown scale and duplicate timestamps. The main TradeJournal is scope-aware. No raw proof log, public proof JSON or actual mislabeling was inspected.

**Smallest later correction to investigate:** Preserve immutable account/mode scope at the proof log producer and require matching scope at the public writer; explicitly reject legacy unscoped input. Any publication or repair of existing public data remains separately authorized.

## F15 — Current typed fee profiles do not cover crypto historical runs

**Classification:** Static product/configuration coverage gap. **Consequence:** a typed crypto backtest requiring an explicit valid fee profile cannot use either current named definition.

**Trigger and path:** Build a crypto backtest descriptor and choose one of the current fee-profile definitions. Both `ttp_real` and `zero` are restricted to stocks. The fee-profile consumer rejects a profile that does not cover the selected asset class; the newer matrix planner similarly requires explicit class coverage.

**Evidence:** [definitions](/opt/ogzprime/OGZPMLV2/config/settings.json:1525), [fee-profile resolver](/opt/ogzprime/OGZPMLV2/tools/fee-profiles.js:1), [asset-class rejection](/opt/ogzprime/OGZPMLV2/tools/backtest-worker-env.js:107), [matrix validation](/opt/ogzprime/OGZPMLV2/tools/backtest-matrix.py:187).

**Contrary evidence and limits:** Failing before a run is more truthful than silently inventing fees. Other legacy paths may bypass typed profiles; their existence would not establish a canonical correct crypto fee posture. No real fee schedule was fetched and no paid/broker call was made.

**Smallest later correction to investigate:** Trey must approve the crypto fee assumptions and their source. Add an explicit compatible profile and verify its producer/consumer units; do not extend a stock per-share profile or call a zero-fee assumption real by default.

## Displayed promises and policy questions that remain separate from the findings

| Surface | Verified source distinction | Required clarification or proof |
|---|---|---|
| Daily loss/drawdown and stuck-process kill-switch promises | RiskManager is reporting-only; TTP checks are conditional; KillSwitch has no discovered runtime checker caller; a dead/stuck event loop cannot execute its own file poll. | Reconcile current operator risk doctrine and public language. Do not reinstate a generic veto without authorization. Sources: RiskManager:114, EvalRuleEngine:22, KillSwitch:71, public/features.html:108. |
| TRAI dangerous-day halts and opportunity boosts | Runtime TRAI is an async observer with veto false; HTTP market/news enrichment is a different process path. | Demonstrate an approved information-to-decision edge before claiming intervention. Sources: TradingLoop:1460, TRAIDecisionModule:289, public/features.html:173. |
| Eleven broker adapters | Catalog presence, importability, native data, account identity and execution-evidence support are different capabilities; current runner routes Alpaca/Kraken. | Verify each advertised supported operation/account profile, or qualify the catalog claim. Sources: BrokerRegistry:256, run-empire-v2.js:828, public/index.html:119. |
| Multi-account customer operation | Scoped trade records and broker routes exist, but the examined PM2 topology has one bot; checkout has no proved per-customer account/provisioning binding. | An external deployment arrangement may exist; inspect it only under later authorization. |
| Confidential read-only TRAI tools | ReadOnlyToolbox exposes explicit repo/log reads; a current autonomous invocation loop was not found. | File path/symlink and ignore-policy enforcement need focused review before exposing tool authority. No current prompt-to-private-file exploit is asserted. |
| General Fourth Shape compliance | Many internal validators still throw; external fail-safe paths vary between flatten attempts, entry halts, reported unavailability and observer catches. | A whole-repo producer-path proof for every throw is beyond this first-pass map. No blanket compliance claim is made. |

The supported settings/stop/replay interfaces, native-frame fences, per-asset entry reservation, source receipts, account-scoped journal and conditional broker reconciliation are implemented controls with source evidence in the architecture report. Their individual limits and the specific gaps above remain separate questions for later review.
