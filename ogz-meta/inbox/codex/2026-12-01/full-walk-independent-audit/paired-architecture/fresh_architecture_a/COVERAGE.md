# Coverage and source identity

This is a complete first pass across the implemented product boundaries named in the assignment. It is not a complete line-by-line review of the repository. The authoritative read ledger is `source-manifest.json`; `READ-COVERAGE.md` presents the same per-file ranges in a table. Source hashes identify the working bytes, including inherited edits.

The source ledger records **115 files and 115 examined versions: 43 complete reads and 72 partial reads, with 33,278 unique source lines**. It consolidates 329 display events, excluding one empty invalid range. The operating alignment is separate: nine complete documents totaling 1,485 lines, the prescribed 187 transcript lines, and its boundary heading. The accepted receipt remains in `ALIGNMENT.md`.

`source-inventory.json` contains 371 initial metadata entries. `inventory-expanded.json` contains a later 393-path filename census. Neither count is a read count or a claim that all implementation files were discovered. The later census records its exact include/exclude command and unions the actual read paths. Some legitimate implementation names were excluded by the first inventory's broad memory/bank/audit filters; source callers subsequently led to their examination. The initial inventory also accessed historical/public-output/vendor bytes for hashing; that scope issue is disclosed in `LIMITATIONS.md` and does not receive actual-read credit.

## Source identity

At alignment, the selected branch was `codex/archive-legacy-env`, HEAD was `7cca10cd515bd3163c62a885b45a021504646657`, and its tree was `c4cc687a96885f3bf3b1626e5fc6049dc39eea48`. The index was 1,353,494 bytes with SHA-256 `58f460874fb0dc271aaea8696601b82528fd4bf83da7c100d5866e313eb9ba09`. Cached-diff checks were empty; 21 inherited tracked modifications were recorded in the accepted alignment receipt.

At the 06:14:55 UTC source checkpoint, HEAD was `08e61038ee7bed1f58b41869e7a8ef4f705af701`, its tree was `1fd8040a11a33d9fae9195861f3af7e9dc892dea`, and the index was 1,373,493 bytes with SHA-256 `96083b1736755d9a099993ff710a45a19ebdc14648106716f55d6befd6a8444d`. Cached-diff checks remained empty. The parent had explicitly said its research-only commits could advance HEAD. No examined source file changed hash. I did not inspect the parent research commits or infer their contents from HEAD movement. Unexamined files are outside that no-drift statement.

`source-identity.json` preserves the exact commands, UTC checkpoint, stdout, stderr and exits. `VALIDATION.json` records the final byte/link/graph checks; `FREEZE.json` records the sealed artifact hashes. No remote was fetched or checked. Tracking-branch text is local metadata. This investigator made no Git mutations and did not modify inherited application/configuration changes.

## Entry points and boundary coverage

The examination order began with executable/public entry points and source ownership, then followed decisions and side effects into their consumers. These rows describe coverage, not a verdict that a subsystem is correct.

| Boundary | Entry points and followed ownership | Remaining limits |
|---|---|---|
| Startup and process authority | `start-ogzprime.sh`, `ecosystem.config.js`, `run-empire-v2.js`, `scripts/supervisor-daemon.js`; PM2 service definitions, bot composition, health/advisory ownership and shutdown handlers | No current PM2, OS, service health, crash or restart observation |
| Configuration and credentials | `foundation/ConfigLoader.js`, both canonical JSON sources; role allowlists, typed descriptors, launch profiles, fingerprint/cache/write revision path | Large validator tables partly read; no dotenv, credential values or deployed environment |
| Native market data | Alpaca/Kraken routes, SessionRouter, SymbolTradingContext, CandleStore, CandleProcessor, native-frame hydration/recovery, liveness and callback scope | No provider requests, packet capture, market-clock timing or every exchange edge case |
| Indicators and decision input | IndicatorEngine revision checkpoints, MultiTimeframeAdapter closed snapshots, FeatureExtractor and enhanced pattern input | No proof of every indicator's numerical formula, retained-history boundary or calibration |
| Strategy selection | Orchestrator registration, scoped instance ownership, signal/ranking/selection DTO and supporting-confluence processing; representative Donchian and RSI2 leaf sections | Sixteen leaf implementations were not all read in full; no profitability evaluation or exhaustive strategy matrix |
| Sizing and entry | OrderExecutor reservation, duplicate exposure protection, confidence sizing, quantity/aggregate limits, fee/slippage, intent submission and receipt application | No actual order, minimum-lot catalog, exhaustive rounding/failure/interleaving proof |
| Exits and risk authority | PolicyBuilder, ExitContractManager, ProfitExitPlanner, StopLossChecker, live exit monitor, operator stop revisions, EvalRuleEngine/TtpCutoffEnforcer, reporting-only risk and kill-switch callers | Not every strategy exit checker or Fourth Shape throw path was audited; surviving crash authority remains a requirement question |
| State and recovery | StateManager, AtomicWrite, scoped TradeJournal/Bridge, replay, transition store, broker REST reconciliation, pending intents and unavailable states | No raw state/journal/positions, recovery rehearsal, durable transaction/crash injection or full process-loss matrix |
| Learned information | UnifiedPatternMemory scope/storage/read/write, FeatureExtractor, PatternScope, harvested packs and their TRAI consumer; bounded alternate-bank/PID callers | No operator banks, learning quality, statistical validity or full DTW/promotion sensitivity analysis |
| TRAI and model services | Async observer handoff, core query/conversation/tool dispatch, PersistentLLMClient, relay HTTP route, news/market/whale/calendar source adapters | No paid/model/RAG/provider calls; tool path security, external data freshness and autonomous research completeness unproved |
| Production historical path | `backtest.sh`, typed worker builders, single/parallel launchers, Python matrix isolation, BacktestRunner, BacktestRecorder, report and end-window consumers | No private historical input or whole run; no live parity, latency or liquidation-equity acceptance claim |
| Alternate historical/browser path | Command Center CSV parsing, analysis and local storage; optional backtest API's simple engine; callers to harvesting and reports | No driven browser, deployed upload/run flow or visual/chart acceptance |
| Pine | Importer, feature scanner, AST runtime, TA/bridge interfaces and orchestrator registration callers | Parser/runtime not all read; no comprehensive Pine semantic parity or automatic installation proof |
| Dashboard/control/access | Relay routes and role authentication, session/ticket handling, bot broadcast, settings revision save, open-position stop editor, replay and scope selection; independent dashboard feeds | Not every panel algorithm, CSS/minified/vendor bundle or mobile/browser state exercised; reverse proxy unknown |
| Customer and broker product | BrokerRegistry/Factory, actual Alpaca/Kraken runner constructors, profile refusal, pricing, checkout, status/success and distribution/package boundary | Other adapter leaf operations are partly searched only; real Stripe catalog, customer accounts, fulfillment, email, licenses and external automation unknown |
| Public proof and promises | Executable import of `ogz-meta/claudito-logger.js`, its trade/publication writer, browser proof consumer and current publication flag; marketing promises compared to source paths | No raw proof logs or public proof values interpreted; historical/public output hashing exception disclosed separately |
| Deployment and external operation | CI/deploy workflows, launcher, source packaging script, isolated-helper implementation and external dependency call sites | No deployment, installs, SSH, proxy/TLS inspection, dependency-security audit or remote source/current activation proof |

## Search and read accounting

`source-read-events.jsonl` records the path, hash, bytes, total lines, requested numbered-display span and time for each source display. The manifest merges valid overlapping spans per exact hash. It lists unread spans explicitly. A full classification requires every line of that version to have been displayed and read. Known tool-output truncations were followed by smaller reads; the final ledger reflects the recovered ranges. One `public/success.html` request began beyond the file end, produced no source, and was discarded; the later complete read supplies its coverage.

Initial discovery also used bounded `rg` searches, filename listings, caller/import searches and structured JSON key/value inspection. Those are partial/search evidence, not implicit full-file reads. Some early exploratory search output was truncated; it does not support exhaustive negative claims. The focused final searches in `caller-searches.json` preserve complete command/output/exit receipts for PID, Pine registration, kill-switch, TRAI tool dispatch, alternate pattern-bank callers, model-route authentication and customer fulfillment. Their absence claims apply only to their listed paths, glob filters and searched identifiers.

The main caller-search scope was the root runner plus `core`, `foundation`, `modules`, `server`, `brokers` and `utils`. Route-auth scope was the relay file. Fulfillment scope was checkout/success plus `server` and `deploy`. Audit/review/backup exclusions were explicit in the saved searches. The earlier audit-question exposure occurred before these corrected exclusions and is disclosed in `LIMITATIONS.md`.

Only the current executable proof logger was read under the assignment's exception for application code inside `ogz-meta`, after its runner import was established. Required operating documents and the prescribed operator transcript spans are separate from that exception. No peer reports, parent comparison, architecture masters/digests, prior session narratives, CHANGELOG contents, external memory files or archived memories were opened for discovery.

## Verification actually performed

Two exact v1 component fixtures ran once each through `scripts/test-isolated.py`, with synthetic inputs and no production-method mocks. Their command, output, errors, hashes and exit status are preserved. `EXPERIMENTS.md` states their observation boundaries. They do not establish full backtest correctness or current service behavior.

The final document validation checks structural JSON, graph IDs/endpoints/anchors, exact source hashes and read-span membership, source-link lines, Mermaid text structure and embedded-map equality, experiment receipts and artifact scope. It does not import the application or execute tests. The maps use a constrained standard Mermaid flowchart grammar; no browser rendering or installed Mermaid parser was invoked.

All application/runtime/external proof left open above remains open. This completed first pass supports comparison of topology and evidence; it does not establish launch readiness or authorize a fix.
