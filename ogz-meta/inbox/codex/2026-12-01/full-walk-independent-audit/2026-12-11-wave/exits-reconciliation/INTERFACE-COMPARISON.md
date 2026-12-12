# Post-freeze interface comparison — exits side

2026-12-12 UTC. Parent authorized one comparison after all three independent reports were frozen. This addendum qualifies the first exits report; it does not replace or modify that report, its source manifest, fixtures or freeze receipt. Only entry/exit fill ownership and TRAI decision/outcome ownership are compared. No new diagnostic, implementation, broader audit, broker/provider call, runtime operation, git mutation or peer messaging occurred.

## Corrections to reachability

**Exits F1 is a demonstrated defect in a seeded optional outcome bridge, not evidence that the currently called TRAI observer learns the first exit leg.** The frozen exits fixture explicitly seeds `pendingTraiDecisions`. The TRAI peer correctly identifies the missing production prerequisite: `TradingLoop.js:1903–1914` passes **null** as the TRAI execution argument. Its separate asynchronous observer only writes `_lastTraiDecision` (`2160–2173`). `OrderExecutor.js:441–455,4069–4087` requires an explicitly passed, nonpassive, matching and age-valid decision, and deliberately refuses opportunistic attachment of `_lastTraiDecision`. The current loop therefore does not populate this optional outcome bridge from its observer. No active alternative producer was established in this comparison.

The isolated +30 first-leg versus −40 completed-position discrepancy remains valid for the seeded bridge. It must not be summarized as an observed/current observer-learning error. Its first-report P1 consequence is conditional on an independently authorized caller establishing that bridge. Nothing here authorizes connecting the observer to orders or outcomes. TRAI peer T06 concerns the currently called observer's missing signal/account/outcome correlation, which is a different issue.

**Native live-order and webhook cases are retained conditional paths, not canonical startup behavior.** The sizing peer's classification is confirmed by current `ConfigLoader.js:415,448–451`: accepted launch modes are only `paper` and `backtest`. The config derives paper/backtest/live flags from that admitted mode (`1191–1203`). Webhook execution separately requires `executionMode === 'live'` and an enabled adapter (`OrderExecutor.js:1171–1173`). Live market-data source does not mean live broker execution, and a production-named profile does not override the admission rule.

This strengthens the qualifications on exits F5 (native-live cutoff orphan race), F6 (live-exposure startup admission), F7 (live webhook pricing), and native-order observations used in F1/F2/F8: their real methods were exercised with synthetic route contexts or traced statically. They do not demonstrate those routes are launchable through the current canonical loader. F6 remains a conditional recovery-policy question with a correct fail-safe refusal, not an instruction to weaken admission. No running process or environment was inspected. The first report's unconditional wording about the “normal native broker path” should be read as normal **within that retained conditional route**.

## Agreements and distinctions across the fill boundary

| Boundary | Reconciled conclusion and evidence |
|---|---|
| Entry ownership → exit ownership | Sizing establishes one-asset reservation/occupancy and required strategy/scope/quantity ownership before position creation; exits consumes that owned trade ID, remaining quantity/unit and frozen policy. The two findings agree. Neither proves exchange financing or short availability. See sizing REPORT:70–77 and exits ARCHITECTURE lifecycle table. |
| Cumulative entry fills → exit basis | Sizing's real save/load case ends with one position at 15 shares/$163/VWAP 10.8666666667, while its explanatory decision ledger retains first-fill $20/$10 (sizing F3). This is consistent with exit accounting using the canonical trade basis. The ledger defect does not prove quantity or realized PnL is wrong. Stored initial/current stop remaining at first-fill values alone also does not prove a fixed percentage stop failure: ECM derives current PnL from cumulative entry price; managed stop checking has its own active-state conditions (sizing ARCHITECTURE:127–133; exits ECM/StopLossChecker coverage). Trailing or scale-out interleaved with unfinished entry fills remains unverified. |
| ORB entry intent → owned exit geometry | Sizing F1 adds a prerequisite to the exits strategy map: preserving a strategy-named contract does not prove preservation of its intended absolute price geometry. ORB's limit entry is dropped/ignored and its percentages are applied to the simulated market fill. The peer's actual ORB/executor observation reports limit 10.21, intended stop 10.01499, fill 10.30515 and resulting stop 10.1083226443. Exit management cannot restore a lost entry instruction merely by retaining strategy ownership. This is peer isolated evidence, not a new replay here. |
| Unknown/duplicate cumulative evidence | Both lanes support durable client identity before submission, no blind replacement POST on an unknown response, cumulative quantity/notional deltas, and persisted progress preventing duplicate financial application. Sizing supplies actual disposable entry save/load; exits supplies journal-delivery retry without duplicate completed State accounting. These are complementary partial boundaries, not a complete crash/restart proof. |
| Cancel acknowledgement → final fill | Sizing's entry cancellation case correctly records terminal partial entry quantity before releasing the unfilled reservation. That does not contradict exits F2: an already owned exit tier has additional target/filled/status state, and two observation orderings produce different next-tier behavior. Likewise it does not refute exits F5: broker-only cutoff liquidation bypasses the normal durable worker and final execution reread. Order terminal, position flat and tier complete must remain separate facts. |
| Fee ownership → net outcome | Both lanes identify configured cumulative FeeModel estimates as the accounting authority, with broker fee separately retained as metadata (`OrderExecutor.js:243–252`). Sizing's reported synthetic broker fee 3/accounted fee 0 strengthens this consumer-contract finding. Exits' real journal −44 result proves allocation of **supplied** entry/exit fees; it does not prove those fees came from the broker. Neither establishes fee currency/finality, late fee-only corrections or real settlement. |
| Webhook entry versus exit | Sizing F2 creates a position from accepted-only HTTP evidence on the conditional entry route. Exits correctly observes that accepted-only exit evidence remains pending and separately identifies unproven fill-price economics after exit confirmation (F7). These different branches are not contradictory. An exit manager also cannot guarantee correct economics if its position was opened without authoritative entry-fill evidence. |

The peer receipts are cited through the frozen reports; their fixtures were not rerun or expanded. There is no combined end-to-end entry→partial-entry→managed-exit→restart acceptance result.

## TRAI outcome and callback boundary

| Consumer | Actual ownership and current classification |
|---|---|
| Main completed-position pattern outcome | Exits' `_recordClosedTradePatternOutcome` receives State's completed whole-position result once in the isolated multi-leg cases. This is separate from the observer and from the optional pending-TRAI bridge. Actual learned-bank writes were mocked, so correct payload is established, not bank publication. |
| Current TRAI observer | `TradingLoop._runTRAI` → `TRAIDecisionModule.processDecision` → history/log/display. The execution argument is null. TRAI REPORT:73–81 and ARCHITECTURE:60–62 identify no current production `updateOutcome` caller within that lane's searched scope. A displayed recommendation or intended order metadata is not a fill/outcome receipt. |
| Optional pending-TRAI outcome bridge | An explicitly associated nonpassive decision can be stored by OrderExecutor; exit calls `recordTradeOutcome` → core `recordTradeResult`. That method is not the observer module's `updateOutcome`. The exits fixture bypasses the normal association prerequisite by seeding the pending map, proving first-leg consumption only after that condition is supplied. |

**Injected post-fill failure qualification (exits F8).** The fixture deliberately replaces `performanceAnalyzer.processTrade` with a throwing function after State accounting and journal delivery. Retrying the same synthetic native broker evidence produces no new fill delta, settles the order, and does not replay later performance/risk/TRAI callbacks. It establishes the limited retry contract: journal receipts are durable/retried; these later callbacks have no equivalent replay in that exercised path. It does **not** establish that valid current input naturally makes PerformanceAnalyzer throw, the frequency of process interruption, a real restart outcome, or a missing outcome from the currently called TRAI observer. The reported zero TRAI callbacks occur in the seeded optional bridge and must not be used to claim that ordinary observer outcomes were lost. No stronger natural-error claim is added. Fourth Shape requires identifying an actual faulty producer before proposing a production exception fix; this comparison proposes none.

## Comparison coverage and source identity

All six authorized peer files were read completely, including long lines; no historical collection packet was opened. Paths below are relative to the common `2026-12-11-wave` directory. Complete actual read spans and SHA-256:

| Peer file | Read span | SHA-256 |
|---|---|---|
| `sizing-fills/REPORT.md` | 1–101 | `ba8fcd11c6d9ff19ac0e94c3ea869092b281130d41cce10c899d813251e9ead9` |
| `sizing-fills/ARCHITECTURE.md` | 1–145 | `30daf3312d7f819de6c4cc85cb94444c0c178c6fa65972dda615139a71ea2f4e` |
| `sizing-fills/COVERAGE.md` | 1–72 | `3c5099caac7bf8f3f2f6ee22d0dfff44207b4502e3449cdfb58f2c704cb16c98` |
| `trai/REPORT.md` | 1–156 | `8614a27d7b4f8be694f0bb8b27019d379ea4998548708a33dafa8a64fb941437` |
| `trai/ARCHITECTURE.md` | 1–114 | `b68c71baa851fccbd93692f5a03bf659b12b4648f5eb4b4403c7e2617bf9df24` |
| `trai/COVERAGE.md` | 1–155 | `4cbe6f398d5d114d5f4799f9163cdb9578633e815da2faa29198cb63da2e9751` |

Only these cited source ranges were additionally inspected to settle the two reachability discrepancies. All three whole-file hashes match the first exits manifest:

| Source | Comparison read spans | SHA-256 |
|---|---|---|
| `foundation/ConfigLoader.js` | 404–455; 1186–1206 | `adfce7759c6ad0b7a4be7353ff094d340fc933dfd22b8df0d59698545df5499e` |
| `core/TradingLoop.js` | 1890–1922; 2150–2179 | `b4c0a12592dba50128ea62123936bd22a7b8de7c413b8ae62553fc5465e675f3` |
| `core/OrderExecutor.js` | 435–463; 1165–1178; 4060–4096 | `20a6206ae7a9cd1da652fb12e232e627413bff045fea1f4a547b8f47f246cdec` |

Other source evidence above is already in the frozen lane reports/manifests. The original exits freeze SHA-256 is `046c444b51ef3f20d8b9730ff8f8823c231101d6003104cdbc7d0ce8525b2d98`; no frozen file was edited. Remaining limits are unchanged: real broker/provider behavior, running configuration, natural callback failures, full restart/switch, actual fees, entry-partial/managed-stop interleaving, learned-bank persistence and browser proof are unverified. Parent owns synthesis and delivery; this comparison authorizes neither activation nor additional TRAI authority.
