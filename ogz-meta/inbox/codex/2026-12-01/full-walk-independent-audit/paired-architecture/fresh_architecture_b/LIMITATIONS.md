# Evidence limits and research provenance

This is `fresh_architecture_b`'s original independent whole-product first pass. It establishes an implementation map and bounded component observations. It does not establish launch readiness, profitability, deployed process identity, current positions, external account behavior or complete correctness of every module.

## Source and reading boundaries

The map follows executable entrypoints, current imports/callers, actual producers and consumers, and public routes. The recorded examination comprises 95 implementation/tooling files: 28 read completely and 67 in explicit spans, totaling 25,768 unique lines. The separate requirement reread covers the permitted 187 lines of the walk specification. Phase 1's accepted receipt records nine complete operating documents and the partial requirement file, including its boundary heading.

The initial 391-file inventory and expanded 396-file caller-search inventory are not full-read counts. Regex matches include comments, strings and abandoned paths. A file being importable does not establish construction, invocation, enabled configuration, exercised behavior or deployment. Negative caller statements are bounded to the recorded inventory and query expressions. Exact file lists, hashes, actual spans and the distinction between inventory and reads are preserved in `source-manifest.json`, `source-reads.jsonl`, `caller-searches.json`, `expanded-caller-searches.json` and `lexical-imports.json`.

The examined working tree included inherited edits. Initial HEAD was `7cca10cd515bd3163c62a885b45a021504646657`; the identity receipt records the final HEAD and tree. The parent warned that research commits could advance HEAD. I did not read those commits' technical content and do not infer the contents of every intervening commit. The final metadata check found no hash drift in the 95 actually examined implementation/tooling files or the separately checked operating files. This says nothing about unexamined files or already-running process bytes. The Git index was checked read-only; I did not stage, write a tree, commit, push, change branch or create a worktree.

Source-reader receipts are append-only and record requested line spans before display. Identified truncated tool output was recovered with smaller reads before using its coverage. Repeated reads are merged rather than inflated. Full-file hashes identify the file version; they are not a claim that lines outside the recorded spans were read. Current source anchors in the graph and numbered Markdown citations were checked against the merged coverage. The maps were checked as flowchart text with valid node/edge references; no Mermaid renderer was installed or invoked.

## Independence and prior exposure

I received the shared prompt and the parent’s Phase 1 acceptance/Phase 2 release, with no prior technical findings or map. I did not read the other investigator’s output, parent comparison material, old architecture masters/digests, historical session narratives, CHANGELOG content, fix handoffs, archived memory, external memory files or rollout history. No peer exchange or vote occurred. The parent’s progress questions did not provide technical findings.

Unavoidable exposure was disclosed before Phase 2: the application supplied a memory summary mentioning earlier alignment/runner work, configuration provenance, Mercury migration, SessionRouter recovery and authentication. Mandatory operating documents contain historical implementation claims and incidents. Those were not used as a discovery order or current evidence. Source files also contain historical inline comments, including runner/module headers and StateManager repair comments. Current mechanics and callers, rather than those comments, support the findings.

Filename discovery exposed old report/backup names without opening their narratives. Some source regex searches also matched executable rehearsal-tool code, including `scripts/session-handoff-rehearsal/worker.js` and its executor context. Those matches are routing/exposure disclosures, not evidence that a rehearsal or historical audit was run. `ogz-meta/claudito-logger.js` was read because the current runner/executor import it; that narrow application-code exception was not used to read other technical narratives under `ogz-meta`.

The initial file listing omitted a directly imported, tracked `core/PatternBasedExitModel.js`. Following the actual import established that it exists, and the expanded source inventory/search includes it. No missing-file finding was retained for that model. This illustrates why inventory omissions and failed searches were not treated as proof of absence.

## Accidental generated-artifact scan and retained provenance

The inventory filter was too broad: it excluded directories named `data`, `logs`, `archive`, tests and fixtures, but did not exclude `backtest/results` or `public/performance`. Consequently its generic source operations read bytes, computed SHA-256, decoded UTF-8, split lines and scanned lexical `require(...)` expressions in the following 20 generated JSON inputs. Subsequent bounded caller searches also scanned their decoded text. That exceeded the intended source-only scope. This mistake is preserved and disclosed; these inputs were not used to establish current behavior, account state, performance, trade results or any finding. They were not reopened to prepare this disclosure or the final manifest.

Affected input paths, relative to `/opt/ogzprime/OGZPMLV2`:

- `backtest/results/7dcf4a74-23fb-4608-b21c-cffabd800938.json`
- `backtest/results/fe2296d2-a8f1-4bd2-9024-41b6c6eed55d.json`
- `public/performance/equity_2025-11-08T13-04-33-291Z.json`
- `public/performance/equity_2025-11-08T14-13-53-873Z.json`
- `public/performance/equity_2025-11-08T22-33-56-969Z.json`
- `public/performance/equity_2025-11-08T22-58-52-879Z.json`
- `public/performance/equity_2025-11-08T23-03-52-879Z.json`
- `public/performance/equity_2025-11-09T09-43-57-915Z.json`
- `public/performance/metrics_2025-11-08T13-04-33-291Z.json`
- `public/performance/metrics_2025-11-08T14-13-53-873Z.json`
- `public/performance/metrics_2025-11-08T22-33-56-969Z.json`
- `public/performance/metrics_2025-11-08T22-58-52-879Z.json`
- `public/performance/metrics_2025-11-08T23-03-52-879Z.json`
- `public/performance/metrics_2025-11-09T09-43-57-915Z.json`
- `public/performance/trades_2025-11-08T13-04-33-291Z.json`
- `public/performance/trades_2025-11-08T14-13-53-873Z.json`
- `public/performance/trades_2025-11-08T22-33-56-969Z.json`
- `public/performance/trades_2025-11-08T22-58-52-879Z.json`
- `public/performance/trades_2025-11-08T23-03-52-879Z.json`
- `public/performance/trades_2025-11-09T09-43-57-915Z.json`

The following provenance was checked only in retained artifacts, without reading those inputs again:

| Retained artifact in this submission | Information retained from the excluded inputs | Content rows from those inputs |
|---|---|---:|
| `source-inventory.json` | 20 path, SHA-256, byte count, line count and coverage-label records | 0 |
| `caller-searches.json` | 20 path, SHA-256 and line-count records | 0 regex matches |
| `expanded-caller-searches.json` | 20 path, SHA-256, byte count, line count and coverage-label records | 0 regex matches |
| `lexical-imports.json` | None | 0 lexical matches |
| `source-manifest.json` | Copies the retained inventory metadata, marked `accidental_generated_artifact_scan`; no current rehash | 0 |
| `scope-exception-provenance.json` | Affected paths, operation names, retained-field names and counts | 0 |

These artifacts retain filenames and digest/count metadata; they contain no actual data values, account identifiers or trade-record contents from the excluded inputs. The original inventory/search receipts were not rewritten. The excluded inputs themselves were not copied into this output directory. This statement is about these 20 inputs, not a blanket promise that every source file contains no public example value. Static application HTML includes sample/test material; no such value is repeated in the reports.

The parent was informed before freeze. No additional technical investigation was undertaken after the parent requested completion of the existing freeze. The final source hash checks operate only on permitted files already actually read, not on these excluded artifacts.

## Exact isolated executions

Both executions used the required `python3 scripts/test-isolated.py --fixture <repo-relative-fixture> -- node <same-fixture>` launcher. The launcher hash for both was `e8c670179485432d7b42652eea2197a6a1e9aa57d751a012e0520b31c222c7b5`. The launcher constructed a disposable source snapshot with separate namespaces, no operator environment/credentials or network, and read-only dependencies. No application module was imported or executed on the host. The fixture created synthetic scratch data inside the disposable environment. No real bank, journal, account, credentials, customer or provider was used.

| Version | Exact preserved fixture | SHA-256 | Start / finish UTC | Exit |
|---|---|---|---|---:|
| v1 | `fixtures/product-boundaries-v1.cjs` | `2e87b39ce770c3c27d5ce5fa81556d9c9aae4f9074124adae49238efec5d301b` | 2026-12-01 05:44:31.520541 / 05:44:32.085550 | 1 |
| v2 | `fixtures/product-boundaries-v2.cjs` | `ba319cb2645ac444122533cad78b99317a52b42e15034d31c82339b43ca74750` | 2026-12-01 05:44:56.049523 / 05:44:56.756435 | 0 |

The complete argument arrays, start/end times and exit statuses are in `fixture-v1.receipt.json` and `fixture-v2.receipt.json`; complete original streams are in the corresponding `.stdout.txt` and `.stderr.txt` files. The repo-relative fixture prefix in both invocations was `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/fresh_architecture_b/fixtures/`.

v1 completed its pattern and relay checks, then failed because my fixture treated `parseCSV()`'s parsed rows as finished metrics. The browser actually calls `processData(parseCSV(csv))`. v2 corrected that fixture caller and retained every earlier version/stream. No v1 failure is attributed to the product. v1 did not reach the terminal-backtest check; v2 completed all four checks. No repeat was used simply to obtain a favorable result.

| Component observation | Actual source executed | Explicit synthetic/mocked boundary | What remains unproved |
|---|---|---|---|
| Backtest bank input | Actual `UnifiedPatternMemory` class and `PatternScope`; recordOutcome/load/getConfidence | ConfigLoader returns canonical numerical policy with synthetic backtest identity/path; ten synthetic wins create the only bank; save policy disabled | Whole-engine decision or real equity effect, statistical validity, real stored contents |
| Pause/resume transport | Unchanged relay WebSocket message callback extracted from the examined source | Authenticated dashboard/bot socket objects, WebSocket OPEN constant, send capture and fake client collection; settings positive control | Actual TLS/session/WebSocket server boot, network transport, browser lifecycle or authorization implementation |
| OHLCV import | Actual Command Center detect/parse/process/metric functions | Two synthetic OHLCV rows and palette helpers; no DOM, file-picker or browser process | Rendered visual state, complete UI lifecycle or trading engine execution |
| Terminal backtest report | Actual full `BacktestRunner` module and method | One fake open StateManager trade and successful close; fake Recorder validation/output writer; no-op ingestion/trading callback; synthetic instrument/config/trace dependencies | Real StateManager fees/PnL, real execution/partial fills, durable file write, production strategy lifecycle or full historical-run correctness |

The terminal fixture's synthetic realized value comes from its fake StateManager and is labeled as such. The actual observation is the Runner's return/report payload under that successful-close input. A fake writer's captured report is not proof of durable storage. The callback fixture establishes the relay dispatch omission only, and the CSV fixture establishes transformation output only. Synthetic prices, dates and balances are arbitrary test inputs, not trading results.

## External and operational boundaries

No broker REST/stream, Stripe API, LLM/search provider, Ollama/Mongo/Mercury service, HTTP public endpoint, DNS/TLS/CDN/proxy, PM2 socket/process, running environment or remote Git SHA was contacted. No indexer, model call, RAG build, installation, deployment, actual checkout, subscription mutation or customer delivery occurred. `.env`, credential files, raw journals, real positions and learned banks were not examined. Apart from the generated-artifact scope exception described above, private trading datasets were not used.

Consequently the HTTP authentication finding is an application-source boundary, conditional on network exposure and configured provider capability. The static success/entitlement gap does not prove that an external webhook/fulfillment service is absent. A missing local Docker command is a source packaging defect; no image was built, and a separate container override could change startup. Pricing statements describe source/config requests, not an actual charge. Paper-on-boot source policy does not prove the mode of an existing process. A crash authority gap does not prove a particular live account currently has exposure.

Alternate broker files, every native strategy formula, every exchange calendar/timezone case, every indicator, every partial-fill/recovery permutation, harvest/premium promotion quality, dependency vulnerabilities and install/build behavior were not exhaustively reviewed. Inventory entries identify unexamined code without asserting it is correct. Current production methods were followed far enough to map ownership and material interfaces; this is not complete line-by-line proof of the repository.

Policy questions remain separate from defects: the criterion for a boosted allocation, the potential-upside tie-break contract, surviving crash-flatten ownership and exact TRAI tool/learning/execution authority need operator decisions where source/requirements do not supply them. The report does not invent coefficients, universal exits, probability calibration or additional execution authority.

## Freeze and next action

`FREEZE.json` records the original report/map/evidence hashes before comparison. This submission must remain unchanged after freeze; corrections require explicit addenda. The parent owns review, comparison, CHANGELOG and any atomic delivery. No finding automatically authorizes a repair, further experiment, provider review, runtime activation, peer vote or publication of raw private evidence. Trey will decide after seeing the independent comparison.
