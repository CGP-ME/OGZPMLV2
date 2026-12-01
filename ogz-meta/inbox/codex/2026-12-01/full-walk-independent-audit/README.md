# Independent full-walk audit

Trey authorized fresh Astra Max agents to examine complete walk topics independently on December 1, 2026. Agents receive current operating rules, user-authored requirements and source access. His subsequent correction requires technical discovery before reading old architectural descriptions as well as prior/peer findings. The parent's later comparison is a separate phase. Earlier exposures are disclosed in [RESEARCH-METHOD-CORRECTION.md](RESEARCH-METHOD-CORRECTION.md); the reports are not represented as wholly blind to historical architecture.

The requested subscription reset is December 1 at 14:26 PST / 22:26 UTC. The first clock check was December 1 at 01:19:33 UTC. This is a research window, not a promise to consume a particular token quantity or to claim completion at a deadline.

Trey subsequently authorized a [fresh paired architecture-discovery round](paired-architecture/README.md): two Astra Max agents received the same prompt, discovered the implementation and froze their own maps before comparison. The [completed comparison](paired-architecture/COMPARISON.md) now contrasts A with B and both with the first seven topic packets. It corrects the first Exits report's visible-control premise, retains the earlier public-writer correction, rejects the repeated fixed-5%-normal interpretation and separates additional coverage from contradictions. Earlier topic packets and the coverage queue below remain preserved; they were not supplied as architecture or findings to the fresh pair. That comparison is a historical research checkpoint. Trey later authorized the backtester repair sequence described below; it is not permission to change unrelated production behavior.

## Source and authority

- Selected branch: `codex/archive-legacy-env`.
- Starting HEAD: `01fc657227143083779f0da3eae89b32e043bc40`.
- The index was empty at start. Twenty inherited tracked modifications are recorded by current-byte hash in [BASELINE.json](BASELINE.json); no authorship or correctness is inferred.
- Main walk text: `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md`, including its later Stop 11 addition. This is the largest dated walk-spec copy located in the repository, not a claim that all later requirements were merged into it.
- Current user instructions and governing rulings resolve conflicts with historical prose. Stops 9 and 10 have no blanket deferral. Crash flattening is a requested outcome whose implementation and feasibility must be traced.
- This research does not declare a stop complete or reopen a closed stop without evidence. Existing implementation is not presumed correct, and defects are not presumed to exist.

## Assignment coverage

Each topic is examined in full, including its own producers, callers, consumers, configuration, identity, error handling, recovery and displayed/recorded facts. Adjacent-topic boundaries must be followed far enough to verify the contract, and any unfinished dependency must be named.

| Seat | Complete topic | Walk coverage | Research state |
| --- | --- | --- | --- |
| Decisions | Signal generation, score meanings, confidence contributions, candidate-specific confluence, selection and rejection receipts | Stop 3 | [Research complete; parent reviewed](decisions/PARENT-REVIEW.md). Frozen report and authority qualifications preserved. Stop 3 is not closed. |
| Sizing | Capital and reservations, sizing, exposure limits, entry eligibility, quantity/units and order construction | Stop 4 | [Research complete; parent reviewed](sizing/PARENT-REVIEW.md). Original first pass and authority correction preserved. Stop 4 is not closed. |
| Accounting | Order acknowledgements/fills, position creation, partial/final execution, fees, persistence and complete trade outcomes | Stops 5 and 7 | [Research complete; parent reviewed](accounting/PARENT-REVIEW.md). Independent report and synthetic receipts preserved. Stops 5 and 7 are not closed. |
| Exits | Strategy-owned position management, stop/target/trailing behavior, partials, manual flattening and per-trade changes | Stop 6 | [Research complete; parent reviewed](exits/PARENT-REVIEW.md), with the later [hidden-control reachability correction](paired-architecture/COMPARISON.md). Historical exposure and the public-writer inventory correction remain explicit. Stop 6 remains open. |
| Reconciliation | Broker truth, known/unknown exposure, account/mode authority, fault recovery/clearance, crashes and session switching | Stop 8 and recovery boundaries | [Research preserved; parent reviewed](reconciliation/PARENT-REVIEW.md). Conditional exposure, mock boundaries and metadata erratum retained. Stop 8 remains open. |
| Learning | Pattern production/retrieval/outcomes, five bank categories, harvesting, PID and actual decision influence | Stop 9 | [Research preserved; parent reviewed](learning/PARENT-REVIEW.md). Original, method-exposure correction and conditional limits retained. Stop 9 remains open. |
| TRAI | Context production, retrieval/tools, model path, decision correlation, learning and truthful explanations | Stop 10 | [Research preserved; parent reviewed](trai/PARENT-REVIEW.md). Separate application paths, conditional exposure, synthetic fixture limits and method disclosure retained. Stop 10 remains open. |
| Backtest | Historical execution parity, event time, execution assumptions, input/run/results, job ownership and isolation | Stop 11 historical execution | [Paired investigation complete](paired-backtester/COMPARISON.md); reviewed repairs are being delivered. Acceptance and full configured-bot parity remain open. |
| Frontend | Main website, dashboard, command center, authentication/settings, controls, backtest UI, existing purchase/access routes and truthful public surfaces | Stop 11 application surfaces and launch boundaries | Queued |
| Boot and configuration | Startup/process ownership, canonical configuration provenance, settings activation, profile/scope, paper-on-boot and deployment/service ownership | Stop 1 and launch operations | Queued |
| Market data | Broker-native timeframe intake, symbol/scope, history/live ownership, timing/completeness, recovery and dashboard delivery | Stop 2 | Queued |
| Custom strategies | Pine import/translation/runtime, indicator semantics, strategy bridge, entry/exit and configuration contracts, actual product integration | Stops 3, 6 and 11 extension boundaries | Queued |
| Broker compatibility | Every retained broker implementation and factory route, capabilities, account/symbol/quantity/order/fill/cancel semantics and actual support claims | Stops 2, 4, 5, 6 and 8 broker boundaries | Queued |

The earlier topic queue is retained as a coverage record. The two whole-system investigators completed their source passes and froze their maps. Both completed operating alignment and received the identical technical release without this earlier queue or its findings. Their partial whole-product coverage does not mark every queued topic as fully audited. Trey subsequently authorized backtester repairs and specifically selected finishing them before launching the broader research pair. The current backtester author/reviewer assignments are bounded prerequisites to that release. They do not remove strategies, TRAI, learning, recovery or other topics from the walk.

## Backtester repair status and remaining walk coverage

The current delivery sequence repairs the existing production-module replay. It does not introduce a replacement strategy simulator. Source delivery, isolated behavior evidence and live-paper acceptance remain separate.

| Delivered change | Commit | Observable evidence |
| --- | --- | --- |
| Historical fill event time | `e6859fa6` | Actual native replay and ledger timing; [receipt](backtester-fill-time/DELIVERY-MANIFEST.json). |
| Preserve actual zero-duration outcomes | `d1e246ee` | Same-candle close and actual outcome-ingress methods; [receipt](backtester-zero-duration/DELIVERY-MANIFEST.json). |
| Allocate the one charged entry fee across partial closes | `1ae7abbb` | Natural partial closes reconcile recorder and account fees; [receipt](backtester-fee-allocation/DELIVERY-MANIFEST.json). |
| Keep learned-bank history out of backtest decisions while retaining harvest output | `5a5a2d56` | Seeded-store and current-run read/write boundaries; [receipt](backtester-pattern-read-boundary/DELIVERY-MANIFEST.json). |
| Explicit temporary crypto cost profile | `627831b7` | Actual crypto fees reconcile at the authorized placeholder rates; [receipt](backtester-crypto-placeholder-fees/DELIVERY-MANIFEST.json). Actual account rates remain outstanding. |
| Operative matrix parameter ownership | `13bec5c5` | Native NoWick runs and actual structural-target consumers; [receipt](backtester-matrix-ownership/DELIVERY-MANIFEST.json). Other existing axes are not certified by this repair. |
| Admit complete candle files and count actual accepted processing | `408aacf9` | Contradictory input rejected before decisions; valid native-converted input retained; [receipt](backtester-input-admission/DELIVERY-MANIFEST.json). Provided rows are not proof of complete market history. |
| Record terminal closes through the existing executor | `7466d8fb` | Natural long, short, partial and crypto final closes reconcile recorded net to actual flat account state; [receipt](backtester-window-end/DELIVERY-MANIFEST.json). |
| Isolate worker data and fatal-audit ownership | `60a3467d` | Actual native workers and fatal-path controls retain their own outputs and preserve synthetic foreign state; [receipt](backtester-worker-state/DELIVERY-MANIFEST.json). |
| Preserve native CSV identity and import ISO timestamps | `f505b4e1` | Native close records and actual import/save methods retain checked trade facts; [receipt](backtester-export-contract/DELIVERY-MANIFEST.json). Saved-metric and precision findings below remain open. |

The following register makes the remaining backtester work visible alongside the complete walk queue above. It is a checkpoint at 2026-12-01 12:25 UTC, after remote confirmation of `f505b4e1`. A research packet, a private candidate, a pushed change and runtime acceptance are different states. The latest detailed per-change record remains `CHANGELOG.md`; subsequent delivery updates this register. All listed work remains with the parent unless a named author/reviewer is active.

| Open item | Evidence and consequence | Owner and current state |
| --- | --- | --- |
| Financial result readers | Grid dropped breakeven rows; verbose console text could replace report metrics; failed results could display invented zeroes. [Author receipt](backtester-report-consumption/repair-candidate/AUTHOR-RECEIPT.md). | Candidate `f015c43f`; A independently reviewing. Not delivered yet. |
| Automatic harvest destination | Optional matrix harvesting can replace the shared TRAI pack. Actual isolated base/candidate comparison in [receipt](backtester-harvest-output/RECEIPT.md). | Root candidate `9608bb73`; C independently reviewing. Not delivered yet. |
| Saved profit factor | Actual page methods turn an all-winning run's infinite profit factor into null and then displayed zero after save/reload. [Independent CSV review](backtester-export-contract/independent-review/REVIEW.md). | B authoring a separate correction; not verified or delivered. |
| CSV financial precision | Summing rounded CSV rows can differ from the full-precision report and final balance; the observed discrepancy is documented, not another charged fee. [Review](backtester-export-contract/independent-review/REVIEW.md). | Confirmed bounded reporting limitation; repair pending. |
| Native matrix parameter display | Current matrix output names locked stop and tier fields; the retained page still reads old stopLoss/takeProfit fields. No end-to-end current-format proof yet. | Root source-supported lead; validate producer/import/render before a repair claim. |
| Phase 10 closed-row interpretation | The manual event-state checker reads closed-outcome rows as entry actions. [Independent trace](backtester-export-contract/independent-trace/REVIEW.md). | Proven diagnostic mismatch; no automatic caller established in the searched paths. Separate correction pending. |
| Native multi-frame and multi-asset replay | Current Runner accepts one symbol/frame file; full configured-bot parity is not proved. Existing production ingestion and decision modules can be reused. [Pinned preparation](backtester-native-replay/preparation/PREPARATION.md). | Root design preparation; no new simulator or production implementation. One data-availability decision approved below. |
| Replay ordering, marks, warm-up and terminal horizon | Equal-close entry order, shared-capital order, price clocks, missing streams and end-of-run handling can affect decisions. [Preparation](backtester-native-replay/preparation/PREPARATION.md). | Explicit unresolved contract choices; do not choose silently. |
| Native input provenance and daily boundaries | Downloader fallback source and calendar-based daily ends do not automatically match Runner's declared broker and fixed-duration admission. [Preparation](backtester-native-replay/preparation/PREPARATION.md). | Source-supported discrepancies; no real-provider daily failure reproduced in this preparation. |
| Other effective matrix axes | One repaired parameter path does not certify every supported matrix dimension and consumer. [Paired findings](paired-backtester/COMPARISON.md). | Remaining inventory and actual-behavior proof pending. |
| Harvest input, feature schema and promotion | Isolating output does not certify failed/duplicate-run rejection, entry-known features, matching consumers or an approved promotion workflow. [Paired findings](paired-backtester/COMPARISON.md). | Separate requirements/producer-consumer repair scope pending. |
| Alternate replay engines and callers | Retained alternate engines must be traced to actual callers; existence alone does not establish runtime use. [Paired findings](paired-backtester/COMPARISON.md). | Reachability and retirement boundary pending; no automatic deletion authorized. |
| Actual crypto fee rates | Current explicit backtest-only placeholder is 0.50% maker and taker; it is not the account's verified rate. [Fee receipt](backtester-crypto-placeholder-fees/DELIVERY-MANIFEST.json). | Awaiting Trey/account rates; placeholder provenance remains visible. |
| Final acceptance and visible product behavior | Combined native replay, report/import/persistence, actual browser and later provider/paper traces need their own receipts. Method shims are not browser proof. | Backtester and broader walk remain open; broader research pair still waits for the agreed backtester prerequisite. |

Trey's approved replay data decision is recorded in [POLICY.md](backtester-native-replay/POLICY.md): make all native bars sharing a close timestamp available before production entry evaluation, without future-ended bars. That approval does not change strategy selection, authorize a cross-frame ranking rule, certify runtime parity or silently decide the remaining choices. Trey's visibility requirement also applies to the eventual replay result: supplied data identity/coverage, timing assumptions, configuration/fees, decisions, failures and outcomes must be inspectable. This index is the evidence/navigation surface; it is not a claim that every runtime dashboard display has been implemented.


The strategy research covers actual signal producers, entry intent, confidence/confluence, winner selection and strategy-owned exits. The TRAI packet covers its separate chat/analysis paths, context, tools, learning and displayed explanations. Learning, sizing, accounting and recovery have separate frozen packets above. Research findings do not certify these systems as working. Source tracing can proceed independently of replay; trustworthy replay is needed for meaningful historical comparisons, and broker/provider/browser behavior still needs its own proof. No stop is closed by this index update and no broader pair has been released by it.

Trey reinforced that the audit must cover what is needed to make the bot correct and launch, rather than narrowly selected modules. Every seat must identify its examined and unexamined boundaries, including alternate paths, customer/account/profile differences, interruptions and recording/display consumers. Frontend owns existing purchase/access routes and public authentication/secret boundaries; Boot owns actual deployment/service/dependency ownership; Reconciliation owns actionable fault/recovery reporting. Shared interfaces receive comparison after independent freezes. The parent's requirements checklist now names these launch boundaries. An absent product capability is recorded with the promise or caller requiring it, not silently turned into a new feature request.

The parent's [source-surface census](SOURCE-COVERAGE-CENSUS.json) inventories 422 candidate implementation/HTML paths under explicit discovery exclusions and compares them with the first three finished reports' manual/targeted file records. It is an assignment-gap check, not proof of reading or correctness. It identifies eleven Pine implementation paths and nine additional broker adapters outside those first-wave records; those complete topics remain in the coverage queue rather than being certified by the first wave. Their support/reachability status remains to be established. Other unmatched paths belong to active/queued owners or require explicit classification during synthesis. Generated/private data, historical intake, tests and reference assets are not silently counted as audited production code.

The historical [alignment coverage correction](ALIGNMENT-COVERAGE-CORRECTION.md) records four references and six archive members omitted from the first wave's receipts. Trey subsequently corrected the premise of making unverified architecture a prerequisite for independent discovery. [RESEARCH-METHOD-CORRECTION.md](RESEARCH-METHOD-CORRECTION.md) preserves the timing and cancels the remaining technical catch-up assignments. Operating-rule alignment remains mandatory; the revised dispatch postpones historical technical narratives until the independent freeze. Exposure does not by itself invalidate source/behavior evidence, but it prevents a claim of complete architectural blindness.

Backtesting and application surfaces have separate seats because each needs an entire-topic trace. Both must follow their shared request/job/result boundary; assignment separation is not permission to omit a consumer. The December 1 research push also returned GitHub's default-branch dependency alert count (110: one critical, 37 high, 62 moderate, ten low). That is an external lead, not verified applicability to this branch or evidence that this research introduced a vulnerability. The frontend/boot dependency inventory should establish actual versions, runtime use and reachability before proposing changes. No automatic dependency upgrade is authorized.

## Research deliverables

For each assigned topic:

1. Trace its complete active path and distinguish inactive/orphaned code from actual callers. State the inventory examined and what remains unexamined.
2. Compare the current behavior with user-authored requirements and current rulings. Identify genuine policy ambiguity rather than making up a trading rule.
3. For each finding, show the reachable trigger, producer, consumer, money/runtime/record consequence, exact source identity and file:line evidence. Separate observed behavior, source-supported reachability and an unproved hypothesis.
4. Include contrary evidence and correct behavior. Re-check surprising findings and inspect surrounding control flow before reporting them as defects.
5. Propose the smallest coherent producer-level correction and identify its necessary consumers, without editing production. Name the exact observable proof required.
6. When useful, exercise real production methods only through the required isolated launcher using synthetic inputs and credentials. State what was mocked and what the result does not establish. No new Jest suite, raw host module imports, real broker requests or runtime activation.
7. Save the report, source manifest and any isolated receipts only in the assigned topic directory. Do not inspect another seat's report before submitting the first independent result.

The parent checks evidence and source drift, compares independent results with existing records afterward, records unresolved disagreements, and asks Trey one policy question at a time when necessary. Research findings do not authorize implementation, new controllers, trading actions or PM2 restarts.

The [first-wave comparison](FIRST-WAVE-COMPARISON.md) reconciles only the frozen Decisions, Sizing and Accounting reports with earlier confidence/outcome research. It distinguishes shared causes, independent observations, conditional routes and policy gaps, and corrects an overly broad registration-order description. Later topic reports remain independent until their own freezes.

The [earlier Hermes comparison](PRIOR-HERMES-COMPARISON.md) checks the complete November 18 Stop 3 report against current source after the first independent wave froze. It identifies repairs that have landed, remaining observations and route-specific limits, so historical findings do not become duplicate repair requests. It does not certify runtime activation or a complete exit lifecycle.

The parent also recorded a [bounded customer checkout inspection](customer-path/REPORT.md), covering the offered tier/mapping contract, displayed trial terms and confirmation/fulfilment evidence. The future frontend seat has not received those findings; its complete independent review remains queued. This source inspection includes no purchase, customer-data access or live public-route verification.

## Delivery

The parent owns staging, changelog entries, scoped diff review, atomic commits and pushes. Reports and supporting non-secret evidence are delivered as completed logical units. Inherited production changes, raw private records and unrelated intake are excluded. No paid provider review or RAG rebuild is authorized by this research plan.

See [ALIGNMENT-DISPATCH.md](ALIGNMENT-DISPATCH.md) for the initial assignment and the explicitly recorded user-directed postponement of finding-bearing narratives during the independent first pass.
