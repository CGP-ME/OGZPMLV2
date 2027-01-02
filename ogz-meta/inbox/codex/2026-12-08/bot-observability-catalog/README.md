# What you can know by observing OGZPrime

Living observability catalog requested by Trey on December 8, 2026 (Pacific).
Its purpose is to keep an inspectable list of the bot's explanations, provenance
and receipts as the walk progresses, ready to inform a future customer docsheet.
This is an internal evidence index, not published marketing or whole-bot acceptance.

## Maintenance instructions

- Keep this one catalog current during relevant authorized work. Add a capability
  when evidence establishes it; update an existing entry when its behavior,
  visibility or limitations change. Do not start an unrelated audit at every boot.
- Preserve stable `OBS-` identifiers. Each entry names the question a person can
  answer, the actual producer/consumer, the inspection surface, a dated evidence
  link and the practical limits. Keep relevant source/commit identity in the linked
  receipt; do not present an old run as verification of a new build.
- Use precise evidence levels: **source inspected**, **isolated behavior**,
  **completed replay**, **natural paper runtime**, and **customer-visible delivery**.
  These are separate observations, not interchangeable completion badges.
- Record unknown, unavailable, contradictory and superseded evidence explicitly.
  An event's existence does not prove its numbers are correct; reconcile it with
  its producer and downstream result. A decision is not a fill, a broker connection
  is not valid data, and a filled history buffer is not strategy readiness.
- Link detailed changes and verification from `CHANGELOG.md`. Keep raw account
  data, credentials, tokens, private journals and bank contents out of this catalog.
  A customer docsheet will need curated examples and proof of the actual surface
  customers receive. This request does not itself publish anything.
- Trey reaffirmed on December 16 that a repair requested for runtime verification
  is incomplete until the intended running owner loads it and the affected behavior
  is observed. Keep absence of errors distinct from evidence that the repaired path
  actually ran. Customer-adjustable plumbing is the current goal; calibration later
  does not excuse an unconnected setting or a missing explanation.

The separate [provisional-values register](../../2026-12-10/provisional-values-register/README.md)
tracks which adjustable numbers and choices still need calibration. Keep its value
status separate from the observable-mechanism evidence recorded here.

### December 24 — Saved entry sizing reaches the dashboard (OBS-002, OBS-008, OBS-018)

- **Operator question:** What amount did this strategy actually enter, which equity and multipliers determined it, and which limits applied at that entry?
- **Authoritative path:** OrderExecutor entry receipt -> saved StateManager decision ledger and journal -> scoped dashboard position `entrySizing` -> Entry sizing receipts panel. The panel formats recorded data and no longer calculates its own price/confidence/ATR policy.
- **Evidence:** [Before/after and independent source review](../../2026-12-24/stop3-customer-browser/README.md) execute long/short entries, journal/state/projection joins, partial/full exits, cold reload and Socket/renderer custody. The recorded entry survives unrelated ticks; missing/flat/disconnected states remain explicit.
- **Paper/customer-visible proof:** [December 24 live joins](../../2026-12-24/stop3-customer-browser/runtime-browser-verification.json) establish the pushed running-owner projection, preserved BTC position/journal, three fresh snapshots and the real public Chromium row: $181.86 entry, $6,314.69 equity at entry, 2.88% allocation, 1.9200x confidence and 1.5000x combined factor. All thirteen numeric cells and the saved formula match. Canonical values/credentials and prior completed records are preserved.
- **Limits:** This shows historical entry sizing, not a new order, future risk guarantee or profitability result. The observed window does not prove a new natural entry or real broker fill. Full-server/browser observation closes the original isolated-renderer gap for this saved position only. The next-snapshot detail interaction is verified separately in the same packet.

### December 24 — Customer Save identity and truthful mixed timing (OBS-001, OBS-002, OBS-022)

- **Operator question:** Which bot owns these settings, did it acknowledge my Save, and does the page accurately say when the setting takes effect?
- **Path/surface:** ConfigLoader descriptors -> selected-owner WebSocket response -> configuration-settings field/review badges and filters -> Save -> actual owner writer/acknowledgement -> reload.
- **Evidence:** [Browser and independent execution packet](../../2026-12-24/stop3-customer-browser/README.md) observes twenty selected controls and their canonical values, eleven provisional learning labels, invalid-input refusal, a correlated unchanged-value Save and reload. The mixed-timing correction is visible in both real browser filters and review; served bytes equal the reviewed candidate. Independent isolated changed Save 9 -> 10 reaches the existing EMA consumer on its next observation.
- **Limits:** The live Save does not change trading policy. Isolated changed-value evidence and real browser no-op evidence are distinct; this does not certify every control, profitable values or whole-dashboard accuracy. Sizing preview, lifetime P&L/session labeling and unmapped trace observations retain their separately named dispositions in the packet.

### December 23 — Strategy exit declarations reflect executable rules (OBS-010, OBS-017)

- **Operator question:** Does a saved exit contract name a condition the production exit checker can actually act on?
- **Producer/consumer:** ConfigLoader strategy defaults -> ExitContractManager -> frozen policy/StateManager position -> exit checker and saved-position inspection.
- **Evidence:** [Exact-source declaration repair](../../2026-12-23/inherited-exit-declarations/DELIVERY.md) removes nine inert names from eight new contract defaults. Independent actual opens, cold restores and exit evaluations preserve working stop/profit/time/Donchian results. Existing positions retain their entry-time policy and original labels.
- **Limits:** Isolated mechanism and persistence evidence; no new invalidation implementation, retrospective position rewrite, profitability or exact-revision runtime activation claim. Inspect entry configuration when reading older contracts.

### December 23 — Loaded batch and natural explanation receipts (OBS-001, OBS-002, OBS-005, OBS-006, OBS-007, OBS-010, OBS-013, OBS-016, OBS-017, OBS-018)

- **Operator questions:** Which reviewed code/configuration loaded, were saved positions preserved, and do current prices, equity, strategy ownership and rejection explanations agree with their owners?
- **Actual paper evidence:** [Four-minute authenticated observation](../../2026-12-23/stop3-current-runtime/README.md) reconciles all four restarts/launch environments, 679 source hashes, both canonical config hashes, 16 position fields and 2,280 prior completed records. Nine equity/owner snapshots and all seven native frames agree. Six natural decisions preserve actual rejected candidates, confidence and ATR reasons; all six sizing controls are delivered as editable with their owner/value.
- **Limits:** No natural new entry, browser Save/rendering or live short-REST scenario in this window. Other service snapshots are not exported bot-settings receipts. Bot stderr continuity was lost; historical messages are not claimed as current incidents. The source manifest explicitly qualifies inherited work. Isolated fills and cached-history contrasts retain their independent proof level; Stop 3 remains open.

### December 23 — Available native history reaches decision inputs (OBS-005, OBS-010, OBS-016)

- **Operator question:** Did the next decision use the valid native history already available, or was it omitted from the working window?
- **Path/surfaces:** Native CandleStore cache -> runner hydration -> CandleProcessor working history/indicators -> captured TradingLoop input -> strategy evaluation and feature availability. NATIVE_HISTORY_RESTORE and the existing decision/autopsy receipts identify restoration and readiness separately.
- **Evidence:** [Delivered producer correction](../../2026-12-23/native-history-working-repair/DELIVERY.md) includes native-close author contrasts and independent chronological-reference checks. Short REST plus valid cached history now reaches the next actual decision; full REST is unchanged. No locally constructed candle is introduced.
- **Limits:** Isolated production execution; activation and natural cache restoration remain pending. Cache absence, wrong venue or invalid provenance cannot supply missing history. A populated working buffer does not certify every strategy's requested history. Genuinely unavailable features and their completed-learning dispositions remain separately visible.

### December 23 — Actual reasons for candidate rejection (OBS-006, OBS-007, OBS-013)

- **Operator question:** Did no strategy produce a signal, or was an actual candidate rejected before entry, and by which existing rule?
- **Path/surfaces:** StrategyOrchestrator filteredResults/unavailability -> TradingLoop signal_analysis/bot_thinking and persisted autopsy -> confidence heatbar rejection/status/title. Actual confidence and higher-frame confirmation counts survive; direction-filter blocks name their cause. Rejected siblings remain visible beside the selected winner.
- **Evidence:** [Pinned delivery](../../2026-12-23/filtered-explanation-repair/DELIVERY.md), 17 author contrasts and independent 13 per-version scenarios with 26 persisted autopsies. Selection/handoffs are unchanged. This is isolated production execution plus DOM shim, not browser/live proof.
- **Limits:** A winner is selection, not a fill. Service-only unavailability is named in the thinking message but not retained in the strategy roster. Runtime activation and natural rejection observations remain pending; no new calibration value.

### December 16 — Current settings inventory and acceptance boundary (OBS-001, OBS-002, OBS-022)

- **Question:** Which numbers are configured, where can they be adjusted, and which
  evidence proves the running bot used them?
- **Current inspection:** The [values register](../../2026-12-10/provisional-values-register/README.md)
  now links a complete numeric census of the two canonical files, with committed and
  working values kept distinct. The actual working ConfigLoader returned 1,540
  descriptors in an isolated paper-role read. Paths, units, labels and declared
  application timing are retained in the [receipt](../../2026-12-16/control-register-reconciliation/README.md).
- **Proof level:** Current source enumeration and isolated descriptor generation.
  It changes no configured number and proves no universal Save/consumer/browser
  behavior. Historical natural-runtime and customer-visible proofs below retain
  their original date/build limits. The December 16 strategy repair batch still
  requires runtime acceptance; its delivery record is not evidence of activation.
- **Visible gaps:** The register explicitly tracks the source-owned EMA period pair,
  internal confidence-sizing curve, inherited exposure control and unfinished
  customer round-trip evidence. They remain plumbing work, not profitability tuning.

### December 16 — Activated repair evidence and failed exit-price check (OBS-002, OBS-006, OBS-008, OBS-016, OBS-017, OBS-018)

- **Questions:** Did the delivered repairs load, did the selected strategy preserve
  its own inputs, and did a recorded paper close use a current price?
- **Path/surfaces:** Canonical ecosystem launch -> process/source/config receipt;
  saved-session recovery -> native history -> runner; selected strategy -> saved
  decision/exit policy; history mark -> SessionRouter/TradingLoop -> paper fill ->
  StateManager. The [verification packet](../../2026-12-16/stop3-paper-verification/README.md)
  joins these surfaces and its twelve-row matrix distinguishes each repair's proof.
- **Natural paper evidence:** At 1:06 PM PST, only the bot restarted, restored its
  saved stocks owner and reached readiness. A five-minute authenticated dashboard
  window delivered five HOLD analyses. A later natural 15m BTC short preserved
  EMASMACrossover selection, original/adjusted score attribution, three higher-frame
  checks and matching strategy-owned EMA input in the frozen policy/decision record.
  Its EMA reversal exit was not observed; the score is not a win probability.
- **Failed truth check:** SessionRouter refused two old stock marks, but the separate
  exit monitor used them for simulated maximum-hold fills. The [independent trace](../../2026-12-16/stop3-paper-verification/exit-price-review/independent-review.md)
  establishes 421/423-second marks against the existing 120-second current-price
  limit. Those two recorded closes remain disputed, not accepted performance proof.
  Downstream learning/export containment is not proved by this receipt.
- **Limits:** Activation is not every strategy condition firing. Authenticated
  messages are not browser rendering. BTC 1m/5m history count-completeness remained
  false. Source comparisons, isolated review, paper observations and absent customer
  proof remain separate; Stop 3 is open. No new instrumentation or website publication.

## Coverage and freshness

The running inventory has **22 entries** covering paths already inspected or
exercised during the walk. It is a starting inventory, not an assertion that all
observable behavior in the repository has been cataloged. The remaining inventory
areas below stay visible as we reach them.

The initial source inventory was checked on December 8 against `aefe78b7` and its qualified
working tree on `codex/archive-legacy-env`. The tree retains unrelated edits,
including ConfigLoader, StateManager and OrderExecutor; source references alone
do not bless those edits. Runtime and replay claims below belong to the exact
builds, dates and finite observation windows in their linked receipts. Creating
the initial inventory performed no new replay, activation or browser test;
subsequent entries identify their own dated verification and activation evidence.

## Configuration and running-build identity

### OBS-001 — Where did this setting or number come from?

- **Answer available:** The resolved configuration can identify the owning source,
  revision and fingerprints of `config/settings.json` and `config/internals.json`,
  plus the applicable process role. Decision receipts can be joined to that identity.
- **Path and inspection:** [ConfigLoader](../../../../../foundation/ConfigLoader.js)
  `snapshot` / `getReceipt` -> startup configuration output and TradingLoop's
  persisted `configuration` field -> relay configuration responses.
- **Evidence:** [November 17 configuration ownership and live round trip](../../2026-11-17/stop1-closeout/RECEIPTS.md)
  and [December 7 natural decision/configuration agreement](../../2026-12-07/smart-money-history/history-receipt/activation/README.md).
- **Limit:** Matching fingerprints establish configuration identity, not good
  parameter choices, profitability or absence of every possible future override.
  Historical editable-field counts are not a current configuration census.

### OBS-002 — Did this process actually load the delivered repair?

- **Answer available:** A retained activation comparison identifies the source
  files, intended process, mode, launch environment, PID/start change and subsequent
  natural operation. It separates pushed code from code loaded by a process.
- **Path and inspection:** Canonical `ecosystem.config.js` -> PM2/process metadata
  -> startup logs -> source/configuration manifests and joined paper receipts.
- **Evidence:** [December 7 activation and source custody](../../2026-12-07/smart-money-history/history-receipt/activation/README.md).
- **Limit:** This is an engineering verification procedure with retained evidence,
  not a claimed always-on customer deployment-attestation feature. PM2 `online`
  alone proves neither repair activation nor correct trading.

## Market input and strategy readiness

### OBS-003 — Which asset, broker and native timeframe did this decision use?

- **Answer available:** A trace can connect analysis, strategy decision, skip and
  saved decision by analysis ID, symbol, timeframe and execution scope. Completed
  history also carries its cutoff and broker origin.
- **Path and inspection:** [CandleProcessor](../../../../../core/CandleProcessor.js)
  / [CandleStore](../../../../../core/CandleStore.js) ->
  [TradingLoop](../../../../../core/TradingLoop.js) captured input ->
  `ANALYSIS_START`, `STRATEGY_DECISION`, `DECISION_SKIP`, `DECISION_AUTOPSY` and
  persisted autopsy rows.
- **Evidence:** [December 7 natural 1m trace join](../../2026-12-07/decision-trace-scope/activation/README.md)
  and [native-history custody](../../2026-12-07/smart-money-history/shared-history/README.md).
- **Limit:** A joined trace proves the named decision's identity. It does not
  establish uninterrupted feed coverage or correct attribution of every other event.

### OBS-004 — Why is SmartMoneySweep unable to evaluate this frame?

- **Answer available:** Required, available, qualifying and selected history counts,
  together with strategy, broker, symbol, timeframe, source, cutoff, status and reason.
  A shortage is distinguishable from a valid evaluation that found no entry.
- **Path and inspection:** [SmartMoneySweep](../../../../../modules/SmartMoneySweep.js)
  `describeHistory` -> StrategyOrchestrator's evaluation-owned `historyReadiness`
  -> TradingLoop `STRATEGY_HISTORY` -> stdout and the dashboard live-report event.
- **Evidence:** [December 7 actual profile counts and authenticated delivery](../../2026-12-07/smart-money-history/history-receipt/activation/README.md),
  backed by [isolated shortage/recovery behavior](../../2026-12-07/smart-money-history/shared-history/README.md).
  The [December 8 BTC shortage trace and saved-cache counts](../smart-money-crypto-history/README.md)
  distinguish configured history demand from the recent-history provider limit;
  that follow-up is source/cache inspection, not a new strategy execution.
  The [session-clock reproduction and repair](../smart-money-session-clock/README.md)
  check which candle timestamps were selected, not just their count. Its isolated
  results distinguish correct configured hours from an equal-sized wrong window;
  its [December 8 paper activation](../smart-money-session-clock/activation/README.md)
  joins 26 analyses to saved decisions and two dashboard history payloads to
  backend facts. That bounded activation window recorded three remaining feed
  halts. The [later recovery observation](../stock-native-recovery/README.md)
  found all three cleared automatically; OBS-014 records that separate path.
  Profile readiness alone does not establish transport health or permission to trade.
- **Limit:** This readiness record currently describes SMS, not every strategy.
  It proves input qualification, not a winning signal, permission to trade or
  current transport health. Daily automatic counts and short-frame Kraken history
  shortages remain explicit. The panel shows its latest event, not a persistent
  all-strategy readiness table.

### OBS-005 — Was older native history really retained and restored?

- **Answer available:** Restore/save receipts and the persisted native cache expose
  the number and scope of retained rows, origin/completion metadata and write status.
- **Path and inspection:** [Runner](../../../../../run-empire-v2.js)
  `loadCandleHistory` / `saveCandleHistory` and CandleStore ->
  `NATIVE_HISTORY_RESTORE`, `NATIVE_HISTORY_SAVE` and the version-3 candle cache.
- **Evidence:** [December 7 cache restoration and row verification](../../2026-12-07/smart-money-history/history-receipt/activation/README.md).
- **Limit:** A requested count is not provider coverage. Historical rows are not
  fresh-feed evidence. Atomic file publication does not prove power-loss durability
  or preservation of candles received since the last successful save.

## Decisions and money

### OBS-006 — Which strategy won, and what did its competitors report?

- **Answer available:** The saved decision contains the winner, attribution,
  candidate and filtered-strategy details, original/adjusted confidence data,
  reasons, regime, confluence, MTF snapshot and named gates when supplied by the
  evaluated producers.
- **Path and inspection:** [StrategyOrchestrator](../../../../../core/StrategyOrchestrator.js)
  results -> TradingLoop `_ledgerStrategySignal`, `_autopsyCompetingStrategies`
  and `_writeDecisionAutopsy` -> decision/ledger files and trace notifications.
- **Evidence:** Current TradingLoop source plus [December 4 production-path competition replay](../../2026-12-04/backtest-competition/README.md)
  and [December 7 natural decision persistence](../../2026-12-07/smart-money-history/history-receipt/activation/README.md).
  [December 9 selector reproduction](../../2026-12-09/stop3-winner-selection/README.md)
  records the then-existing exact-score ties retaining candidate order even with
  higher-frame data and different stated targets.
  [December 9 natural tie observations](../../2026-12-09/stop3-confirmation-ownership/README.md)
  identify three saved RIOT decisions where PropSafeEMAPullback and EMATrendRetest
  both propose longs at the same exact score; candidate order selects PropSafe.
  Each entry is then skipped because the asset already has a position. The
  bounded observation covers 10,551 paper rows, including 738 with candidates;
  it does not establish a losing fill or a better counterfactual trade.
  The [December 10 confirmation selector repair](../../2026-12-10/confirmation-selection/README.md)
  now compares each candidate's produced higher-frame confirmation count after an
  exact ranking-score tie. Eight before/after observations cover both directions,
  registration order, owner-specific sizing/exits, missing evidence and no qualified
  winner. A completed 256-candle native replay retains the new selection receipt in
  all 39 closed-position ledgers. The narrator receives the actual qualified winner;
  its no-winner event is explicit. The [separate paper activation](../../2026-12-10/confirmation-selection/activation/README.md)
  joins six fresh analyses to saved autopsies under the new build/configuration.
  All six naturally report HOLD with no candidates; it does not establish a
  natural confirmation tie, selected proposal or fill.
- **Limit:** A confidence score is not automatically a calibrated win probability.
  Recorded reasoning is not proof that every strategy or tie-break is correct.
  The replay does not compute hypothetical profits for unselected candidates.
  Trey directed leaving the upside comparison open for exit-variant backtesting
  on December 9. Equal scores and equal confirmation counts still retain candidate
  order, explicitly labeled `candidate_order_unresolved_upside`; they do not establish
  a completed upside comparison. Confirmation counts use the owner's selected checks,
  not a calibrated probability or normalized quality score.
- **December 12 producer review:** [All-strategy research and parent review](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/strategies/PARENT-REVIEW.md)
  maps all sixteen owners and their emitted reasons/settings/exit contracts.
  One isolated actual-method diagnostic shows BreakRetest can report three battle
  candles after two distinct candles; its flag comparison also includes the current
  extreme. Other source findings identify lost limit intent and missing inputs to
  selected exit conditions. A persisted reason is therefore inspectable evidence,
  not proof its producer counted or interpreted the setup correctly. No new natural
  paper or customer-visible proof was collected; dormant/conditional routes remain
  separately labeled in the research inventory.

### OBS-007 — Why did the bot hold or refuse an entry?

- **Answer available:** Decision status, action, skip/block reason, minimum-confidence
  comparison, direction filter, failed gates and occupied-asset counts can be
  inspected beside the candidate decision and its persistence status.
- **Path and inspection:** TradingLoop's decision/autopsy producers and
  [DecisionAutopsyLogger](../../../../../core/DecisionAutopsyLogger.js) ->
  `DECISION_SKIP`, `DECISION_AUTOPSY`, its write-failure events and persisted rows.
- **Evidence:** [Natural HOLD and saved reason](../../2026-12-07/decision-trace-scope/activation/README.md);
  [isolated same-asset refusal receipt](../../2026-12-04/same-asset-entry-receipt/RESULTS.json).
- **Limit:** The skip event may list several reasons while the saved autopsy records
  its primary reason. Missing receipts are unknown, not successful evaluation.
  Entry refusals, executor outcomes and actual fills remain different stages.

### OBS-008 — Why is an existing trade still open, or being exited?

- **Answer available:** Exit-only decision records can carry trade ID, evaluation
  result, exit/hold reason and the trade's entry configuration and frozen policy hash.
- **Path and inspection:** TradingLoop exit evaluation -> autopsy `exitEvaluations`,
  `decision.exitReason`, `skipReason` -> persisted decision records. The
  `no_exit_condition` record identifies a hold by the exit path.
- **Evidence:** Current TradingLoop source and [December 6 paper window with separate exit-only passes](../../2026-12-06/completed-learning-activation/README.md).
- **Limit:** The initial catalog has not verified every exit branch or the full
  customer presentation. An exit intention does not establish broker execution,
  successful flattening after a crash or complete crash protection.
  [December 12 exit research](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/COMPARISON.md)
  identifies missing regime transport, optional tier/target gaps and a separate
  stop-persistence boundary (OBS-018). It supplies source and isolated evidence,
  not new paper-runtime or browser acceptance for these branches.

### OBS-009 — Does the reported result include every partial exit and fee?

- **Answer available:** Completed-position records can be reconciled against each
  exit leg, recorded entry/exit fees, net outcome and execution-account totals.
  Unavailable legacy economics remain distinguishable from a genuine zero.
- **Path and inspection:** [StateManager](../../../../../core/StateManager.js)
  position/exit accumulation -> journal and completed-position/decision outcomes
  -> recorder/report consumers. Inspect the actual trade rows and totals together.
- **Evidence:** [December 2 long/short partial-exit reproduction and repair](../../2026-12-02/backtester-position-outcomes/README.md)
  and [completed replay/account reconciliation](../../2026-12-04/backtest-gauntlet/README.md).
- **Limit:** The evidence is synthetic execution and historical replay for the
  identified builds, not all live-broker fills. Old ambiguous outcomes are not
  silently repaired. Correct arithmetic is not profitability.
  [December 12 State/journal observations](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/REPORT.md)
  again show correct completed-position and supplied-fee arithmetic. They also
  show that journal `totalTrades`/win rate count closed fills: one losing position
  with two opposite-result exits yields two fills and a 50% fill win rate. The
  live-report labels do not establish completed-position statistics. Native
  broker fees remain separate from configured accounting estimates; no actual
  fee schedule or browser was checked. The optional TRAI first-leg discrepancy
  requires a seeded association absent from the current observer path (OBS-019).

## Learning, experiments and delivery

### OBS-010 — What did learning measure, and can these histories be compared?

- **Answer available:** Feature values travel with a readable measurement definition
  and schema hash; recorded observation/outcome scopes identify the relevant bank
  and context. Classified and unclassified history can be distinguished.
- **Path and inspection:** [FeatureExtractor](../../../../../core/FeatureExtractor.js)
  -> analysis/entry/outcome custody ->
  [UnifiedPatternMemory](../../../../../core/UnifiedPatternMemory.js) and TRAI
  handoffs; inspect schema-bearing receipts, bank summaries and pipeline snapshots.
- **Evidence:** [Measurement contract and isolated custody checks](../../2026-12-06/pattern-feature-contract/README.md)
  and [natural classified-observation persistence](../../2026-12-06/pattern-feature-contract/activation/README.md).
  The [December 10 entry Matrix replay](../../2026-12-10/matrix-entry-variants/README.md)
  exposed five completed trades with missing entry features despite reconciled
  accounts. The [flat-candle producer repair](../../2026-12-10/flat-candle-learning/README.md)
  retains eight real measurements under an explicit partial schema when only
  body/range is undefined. The repeated 15 cases retain 246 completed positions
  and identical compared economics; learned outcome counts rise from 241 to 246,
  with no `no_entry_features` skips. Focused production-method receipts separately
  verify long/short stored identities, schema separation and paper save/reload.
  Inspect `FEATURE_VECTOR_PARTIAL`, its definition's `unavailableFeatures`, and
  the existing outcome/health receipts to distinguish omission from a numeric zero.
  [Paper activation](../../2026-12-10/flat-candle-learning/activation/README.md)
  verifies the loaded source/configuration, retained position/banks and five natural
  analyses. No flat-candle position completes in that bounded runtime window.
  [December 11 startup-readiness reproduction](../../2026-12-11/startup-learning-readiness/README.md)
  joins a 19-candle entry decision to its completed trade and `no_entry_features`
  skip: four positions close, three outcomes are counted. Supplying two real earlier
  candles yields four counted outcomes, but the fourth position changes; this is
  a source-history diagnosis, not an unchanged-decision repair. The existing
  decision history count, learning snapshot, skip log and report expose the gap.
- **Limit:** Natural saved observations are not proof of a naturally completed
  learning cycle or exactly-once delivery. A schema identifies the declared
  measurement layout/settings, not the entire trading configuration or predictive skill.
  Replay outcome counts are not per-trade crash-safe delivery proof. Early replay
  warmup can still lack Bollinger history; malformed/missing inputs stay unavailable.
  No historical live-bank repair, new natural completed cycle or customer browser
  display of the partial definition is established by the isolated repair receipts.
- **December 12 learning research:** [Frozen lifecycle report and parent review](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/learning/PARENT-REVIEW.md)
  adds source maps of persistence, restore, pruning, score populations and reporting.
  An isolated method probe finds perfect DTW similarity between differently labeled
  feature values, promoted-before-neutral pruning reversed at a synthetic cap, and
  different flat-outcome denominators. Scope/schema negative controls still reject
  transfer. Source shows accepted-in-memory is not a durable-save acknowledgment,
  and some dashboard fields use obsolete names or omit score meaning. No private
  bank loss, current corruption or browser failure was observed. The original tool
  output and a corrected manual-capture discrepancy are preserved explicitly.

### OBS-011 — Did historical success originate a new buy or sell?

- **Answer available:** Historical pattern evidence and strategy direction can be
  inspected separately. The repaired producer no longer turns a pooled historical
  success rate into an originating trade direction.
- **Path and inspection:** Pattern-memory/checker observations ->
  StrategyOrchestrator candidate selection and its learning/decision attribution.
- **Evidence:** [December 7 before/after direction-authority repair](../../2026-12-07/learned-direction-authority/README.md)
  and [qualified activation evidence](../../2026-12-07/learned-direction-authority/activation/README.md).
- **Limit:** The decisive adverse cases are isolated behavior evidence; activation
  did not reproduce that exact setup naturally. Configurable history-based sizing
  is a separate unfinished mechanism, not a feature promised by this entry.
- **December 12 source status:** Current learning snapshots remain shadow/applied=false;
  PID has no active caller in the bounded inventory and DynamicPositionSizer is
  disconnected. [Active and optional consumer map](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/learning/ARCHITECTURE.md)
  distinguishes those facts from enabled-looking settings. Optional learned-exit
  evaluation is not authorized by this inventory. There is no new runtime proof.

### OBS-012 — Can a historical experiment explain selection and reconcile results?

- **Answer available:** Backtester/Matrix/gauntlet receipts identify supplied native
  history, source/configuration, strategy selection, time windows, explicit fee
  assumptions, decisions, completed positions and execution-account reconciliation.
- **Path and inspection:** Existing experiment planner -> isolated production
  `run-empire-v2.js` -> decision rows / BacktestRecorder -> reports, timelines and
  reconciliation results. Operator commands: [backtester guide](../../../../../backtester/README.md).
- **Evidence:** [Frozen-strategy gauntlet](../../2026-12-04/backtest-gauntlet/README.md),
  [enabled-strategy competition](../../2026-12-04/backtest-competition/README.md),
  and [explicit fee-option verification](../../2026-12-04/backtest-opt-in-fees/RESULTS.json).
- **December 9 exit-selection extension:** Named variants identify one strategy's
  requested exit settings, resolved configuration and the completed trade's frozen
  policy. Direct matches, mismatches, derived geometry and absent trade evidence
  are distinct. `tools/backtest-matrix.py` carries that identity through isolated
  settings -> existing strategy/contract/policy/executor -> report and CSV. Each
  variant receives every declared window and ticker; a failed case stays visible
  while independent cases continue. [Selection, replay and scheduler receipts](../../2026-12-09/strategy-exit-selectability/README.md)
  distinguish all-owner plan checks, controlled scheduling failures and completed
  CandlePattern replays. These establish an operator CLI surface, not a dashboard
  selector, live activation or a completed all-strategy exit campaign.
- **Limit:** Completed short windows prove those mechanics. The full two-year,
  earlier-two-year, later-two-year and cross-ticker campaign remains unperformed
  in the linked evidence. Supplied history, genuinely withheld data, adequate
  warmup, large-run capacity and profitability require their own proof. Separate
  per-ticker accounts do not simulate a shared-capital portfolio.
- **December 12 research qualification:** [Frozen backtesting investigation and parent review](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/backtesting/PARENT-REVIEW.md)
  confirm the canonical shared-code path while finding an earlier Python admission
  step can discard contradictory outer-file identity. Actual isolated page functions
  also show unsupported defaults/coercions in generic and TradingView import branches;
  these are separate from the repaired native OGZ CSV parser. Source checks identify
  parallel CLI failure-status propagation, realized-only drawdown sampling and pooled
  trial-count limitations. A balanced final account does not establish intratrade
  marked-equity risk or independent statistical evidence. This wave did not run a
  full replay, multi-year campaign or customer browser and does not supersede valid
  existing completed-position/fee receipts. No runtime activation occurred.

### OBS-013 — Did the backend explanation actually reach the dashboard?

- **Answer available:** Event fields received by an authenticated dashboard client
  can be compared with the originating trace and the JavaScript actually served.
- **Path and inspection:** [TraceSpine](../../../../../core/TraceSpine.js) /
  runtime trace owner -> WebSocket relay ->
  [live-report panel](../../../../../public/js/panels/live-report.js).
- **Evidence:** [December 7 authenticated SMS history delivery](../../2026-12-07/smart-money-history/history-receipt/activation/README.md)
  and [panel-handler behavior](../../2026-12-07/smart-money-history/history-receipt/README.md).
- **Limit:** The retained live proof is local authenticated delivery plus served-file
  identity; formatting was exercised separately. It is not a fresh external-browser
  screenshot or proof that every customer sees every event. Trace settings,
  disconnections and backpressure still affect delivery.

- **December 12 customer qualification:** [Source map and parent review](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/customer-surfaces/PARENT-REVIEW.md)
  distinguish real decision/receipt paths from incorrect consumers. The main
  dashboard can refresh its bot light from independent quotes; some widgets count
  entry/exit events rather than completed positions, hide a partial remainder,
  or omit a negative dollar sign. V2 health, canonical financial state and native
  completed-position imports have separate contracts. This was source inspection,
  not a browser demonstration. No claim of universal dashboard correctness follows
  from relay connectivity or a single working panel.

### OBS-014 — Did a symbol's feed recover, and why was its halt cleared?

- **Answer available:** A feed recovery event identifies the symbol, scoped cause,
  history/reconciliation outcome and recovery status. The saved halt map can be
  checked independently of process uptime. A quiet native interval can also carry
  an explicit REST-backed `verified_quiet` result.
- **Path and inspection:** Runner `_inspectNativeSilence`,
  `hydrateActiveTimeframeFromRest` and `_resolveCandleDataHalt` ->
  `NATIVE_FEED_EVIDENCE`, `NATIVE_FEED_RECOVERED`, `REST_HYDRATION_COMPLETE` ->
  StateManager's saved `symbolEntryHalts`.
- **Evidence:** [December 8 natural paper recovery](../stock-native-recovery/README.md)
  records TSLA, MARA and RIOT recovery, zero saved symbol halts at the subsequent
  observation, and twelve `verified_quiet` checks in the bounded log window.
- **Limit:** These are engineering log/state observations, not verified customer
  presentation or proof that every recovery branch works. Clearing a feed-data halt
  does not clear unrelated money-safety halts or prove uninterrupted future feed
  health. The same investigation reproduced synchronous historical calculation
  cost; its unapplied repair proposal has no live-runtime proof.

### OBS-015 — Where was historical candle loading time spent?

- **Answer available:** `CANDLE_HISTORY_APPLIED` records scope, source, received
  rows, working rows, newly accepted rows, newer observations retained, start time
  and application elapsed milliseconds. It separates publication work from
  network request latency and distinguishes older retained history from working
  indicator input.
- **Path and inspection:** Runner hydration/cache restore -> CandleProcessor
  historical batch -> CandleStore/IndicatorEngine and existing signals ->
  TraceSpine stdout/subscriber/dashboard transport when enabled.
- **Evidence:** [December 9 handoff repair](../../2026-12-09/history-batch-handoff/README.md)
  includes real-method timing, numerical parity, retained-checkpoint recovery,
  newer-native preservation and scoped receipt assertions. Its
  [paper activation](../../2026-12-09/history-batch-handoff/activation/README.md)
  records all seven native BTC REST publication batches totaling 2,569 ms of application
  work and their exact delivery to an authenticated dashboard observer.
- **Limit:** The receipt measures synchronous application of one frame, not the
  entire download or all startup work. The older per-candle boot trace IDs are now
  allocated before application and cannot measure individual application times.
  This entry does not claim an already verified customer-facing timing panel.

### OBS-016 — What confirmed this strategy's entry, and how did it affect size?

- **Answer available:** A proposal identifies its own confirmation policy, provisional
  status, selected higher frames, actual SMA/MACD/RSI inputs, candle end times,
  confirmed/not-confirmed/unavailable/not-applicable statuses, eligibility and score
  adjustment. The winner's receipt names its sizing factor alongside the existing
  direction-confluence and regime factors. The filled ledger records final dollars
  after account limits and quantity rounding.
- **Path and inspection:** Canonical `strategies.<name>.entryConfirmation` -> ConfigLoader
  settings view/writer -> broker completion handoff -> MultiTimeframeAdapter completed
  decision snapshot -> StrategyOrchestrator pre-selection evaluation -> candidate
  attribution/TradingLoop autopsy -> OrderExecutor plan and completed position ledger.
  TradingLoop also includes the owner receipt in its dashboard decision payload.
  Customer adjustment uses `/control-panel.html` -> Strategy -> strategy name,
  or a search for `entryConfirmation`. The existing schema-driven panel exposes
  all nine controls per strategy and sends revision/hash-qualified edits to the
  selected bot's settings writer; it requires an applied receipt before confirming.
  The [provisional-values register](../../2026-12-10/provisional-values-register/README.md)
  identifies the initial values and outstanding calibration work for all 16 owners.
  Its higher-timeframe census lists each owner separately, the applicable frame
  subsets, earlier MTF adjustments and shared indicator inputs. It distinguishes
  score-changing controls from annotation-only values and names editing limits.
  The December 10 selector uses these counts to resolve exact-score ties even when
  the provisional minimum/score bonus are zero and size multiplier is one (OBS-006).
  Matrix `strategy_entries` experiments now expose the requested versus resolved
  owner policy, recorded candidate confirmations/rejections and filled-trade policy
  checks in `consumerEvidence.entryVariant`; per-cell decision timelines remain
  distinct from fills. Its multi-frame gauntlet preserves each variant across all
  declared windows and tickers.
- **Evidence:** [December 9 entry scaffold](../../2026-12-09/strategy-entry-scaffolding/README.md)
  records source review, 41 isolated observations across all 16 owners, the actual
  Kraken-shaped completion handoff, and three completed 256-candle replays with 39
  positions each. Neutral controls preserve all 25 compared economic fields. A
  non-neutral owner multiplier changes actual filled size and is retained in receipts.
  The [paper activation](../../2026-12-09/strategy-entry-scaffolding/activation/README.md)
  of `c898a22d` verifies all 144 new settings through an authenticated dashboard
  response against canonical files and the bot's runtime fingerprint. Five natural
  analyses and 15 exit-monitor autopsies are persisted with that configuration.
  The [December 10 customer-controls trace](../../2026-12-10/customer-settings-confirmation/README.md)
  confirms the served page/script hashes, all 144 editable schema flags and their
  current canonical values, and traces the actual renderer and Save handler.
  The [December 10 selector activation](../../2026-12-10/confirmation-selection/activation/README.md)
  again matches all 144 settings through authenticated dashboard transport and
  the bot fingerprint. Its bounded window contains no new candidate confirmation
  payload or fill; the existing positive controlled/replay evidence stays separate.
  The [December 10 entry Matrix receipt](../../2026-12-10/matrix-entry-variants/README.md)
  records actual production replays for the new experiment controls, including a
  changed filled quantity and an explicitly unfulfilled confirmation requirement.
- **Limit:** These are configurable confirmations using the existing MTF indicator
  service, not complete strategy reruns on every higher frame. Score changes also
  feed existing confidence sizing and exits. Defaults are provisional and add no new
  requirement or boost; missing data stays visible. The activation window has no
  new entry proposal, so natural confirmation/fill transport is not yet demonstrated.
  SmartMoneySweep's 1m history remains explicitly insufficient. Local dashboard
  transport proof is not browser rendering, full-gauntlet performance or whole-bot
  acceptance. The December 10 read-only Chromium attempt could not launch because
  a host library is missing; no browser Save round trip or live value edit is claimed.
  [December 12 cumulative-fill research](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/sizing-fills/REPORT.md)
  qualifies the filled-ledger claim: on the retained conditional native route,
  State/journal cumulative quantity and VWAP update while explanatory ledger
  fields still describe the first fill. OBS-017 records that distinction.

### OBS-017 — Was this order planned, accepted or actually filled, and for how much?

- **Answer available:** Native order intent/progress, cumulative position facts and
  journal entry/exit receipts distinguish submitted quantity, accepted-only state,
  applied fills, remaining reservation and duplicate observations. Paper fills are
  simulated; they are not exchange confirmations.
- **Path and inspection:** OrderExecutor `ORDER_PLAN` and durable client intent ->
  OrderRouter/broker evidence -> StateManager cumulative fill/progress ->
  TradeJournalBridge/TradeJournal. Inspect raw plan, order status, cumulative
  position and decision ledger together rather than one field labeled final.
- **Evidence:** [December 12 sizing/fill packet](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/sizing-fills/REPORT.md)
  and [interface comparison](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/COMPARISON.md)
  retain source plus isolated concurrent reservation, lost-response, duplicate,
  partial-fill save/load and cancel-with-fill observations.
- **Limit:** Native/webhook routes used synthetic live contexts; canonical startup
  currently admits paper/backtest. Webhook entry acknowledgment is insufficient
  fill proof, and its path nevertheless opens a position. Cumulative ledger
  fields can remain first-fill snapshots. ORB limit intent is ignored by immediate
  simulated fills. No actual venue, complete combined lifecycle or browser proof.

### OBS-018 — Is the displayed stop saved, and would this position be managed after restart?

- **Answer available:** Engineering inspection can compare the owned in-memory
  stop/excursion state with State's persisted position and startup admission/monitor
  receipts. A stop visible in memory alone does not prove durable protection.
- **Path and inspection:** ExitContractManager mutates the owned trade -> later
  StateManager save; SessionRouter broker REST admission -> runner startup ->
  reconciliation worker and exit monitor. Compare those stages independently.
- **Evidence:** [December 12 exit persistence and admission cases](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/exits-reconciliation/REPORT.md)
  reproduce a stop of 109.34 in memory while disk still holds 98. Seeded live
  exposure blocks admission before the mapped management startup; flat live and
  narrow simulated-paper restoration have positive method evidence.
- **Limit:** Normal shutdown saves; the stop case did not kill a process. Live
  recovery cases are conditional and do not establish current exposure or running
  behavior. No new recovery/flatten policy or verified customer control is implied.

### OBS-019 — Is TRAI explaining a real observation, a model response or an executed trade?

- **Answer available:** Source and captured frames distinguish asynchronous
  observer recommendations, HTTP answers and deterministic narration from actual
  strategy/execution receipts. Current observer output has no order authority.
- **Path and inspection:** TradingLoop `_runTRAI` -> TRAIDecisionModule -> history,
  JSONL and `bot_thinking`; HTTP market/news -> product model client -> dashboard
  answer/events. Inspect input evidence, identity, completion status and consumer
  fields. Engineering Mercury's review/RAG is a separate path.
- **Evidence:** [December 12 TRAI packet](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/trai/REPORT.md)
  and [outcome comparison](../../2026-12-01/full-walk-independent-audit/2026-12-11-wave/trai/INTERFACE-COMPARISON.md)
  provide source and nine isolated diagnostic groups. Execution receives null;
  the conditional first-exit-leg learner requires a separately seeded association.
- **Limit:** Missing candles can become invented RSI in HTTP prompts; incomplete
  responses and rule fallback can lose their provenance. Observer IDs/scope/outcome
  joins and log-write failure receipts are incomplete. Activity lights do not prove
  provider health. Some external strings reach raw HTML; no script exploit/browser
  run was performed. Actual providers, current banks, ingress and runtime remain
  unverified. A displayed explanation is not yet an auditable executed-trade join.

### OBS-020 — What does Pine support, and what does its parity result prove?

- **Answer available:** Current source exposes admission refusals, named unavailable
  results and local comparison counts. The [versioned semantic matrix and parent review](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/pine-semantics/PARENT-REVIEW.md)
  distinguish implemented features, host restrictions, semantic differences and
  missing external evidence across 34 contracts.
- **Path and inspection:** Local importer -> scanner/generated runtime -> parser,
  history/TA and strategy bridge -> parity harness or native comparator. Inspect
  original source/version, host context, unavailable records, action count and
  comparison fields. Native SmartMoneySweep and direct dashboard PineTALib calls
  are separate consumers.
- **Evidence and limit:** December 12 source/official-document research, compared
  after freeze with the earlier paired investigation. The current match flag uses
  sets of bar index/direction; it does not certify timestamps, multiplicity,
  quantities, order types, closes or simulated fills. A proposed external protocol
  specifies those observations. No new execution, TradingView export, customer
  browser, live integration or full-language/percentage compatibility is proved.

### OBS-021 — Which records preserve the audit, and can missing writes be detected?

- **December 14 logging boundary:** [Current closeout plan](../../2026-12-14/logging-closeout-plan/README.md)
  identifies the console/dashboard enablement coupling in TraceSpine and the
  dominant EVAL-TRACE prefix in one bounded log sample. The bot is now deliberately
  stopped under the separately delivered restart repair. Diagnostic retention and
  complete customer-history delivery remain proposed/unverified; no logging or
  audit-deletion policy was activated by that restart repair.
- **Answer available:** The [information-ownership research and parent review](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/observability-storage/PARENT-REVIEW.md)
  identify financial/recovery records, replay tails, learned state, unique review
  evidence and reproducible source expansions by their actual producers/readers.
  Their age, extension or a closed position alone does not prove disposability.
- **Path and inspection:** State/TradeJournal reconstruction and visibility
  failures; replay checkpoints and post-exit capture; learning saves; Mercury
  source manifests, evidence and cost readers; PM2 capture versus application
  file writers. The ownership matrix identifies each inspection surface and limit.
- **Evidence:** December 12 source research and focused parent source checks,
  followed by a comparison with the pending retention design. No files were
  archived, deleted or restored and no runtime failure was injected.
- **Limit:** Decision-ledger, TRAI and telemetry writers have identified failure-
  reporting gaps. A successful socket send, append, rename or archive checksum
  establishes different facts; none alone proves customer delivery, power-loss
  durability or restored reader behavior. The proposed retention design remains
  unimplemented. Financial-history migration is not needed for source-copy cleanup.

### OBS-022 — Did my control reach the intended owner and actually take effect?

- **December 14 restart-authority follow-through:** [Maintenance and stop receipts](../../2026-12-14/pm2-stop-intent/MAINTENANCE.md)
  show the exact needrestart exclusion installed, the bot deliberately stopped,
  both PM2 saved lists agreeing with that stop, and the other three services
  retaining their process identities. The native shutdown reported no cleanup
  failures and two simulated paper positions remained saved. Deferred package
  restarts still require operator maintenance; no actual host restart was rehearsed.
- **December 14 operator-stop evidence:** [PM2 stop-intent repair](../../2026-12-14/pm2-stop-intent/README.md)
  traces systemd -> daemon snapshot -> resurrect/prepare. Installed-PM2 isolated
  behavior preserves deliberate stops and ordinary app-crash recovery; the loaded
  host drop-in is verified without restarting apps. Inspect the unit's effective
  settings, the saved app status and actual PM2 process state separately. This
  engineering surface is not a customer UI or protection against failed snapshot
  writes, power loss or independent start commands.
- **Answer available:** Settings and fixed-stop source paths expose request/owner,
  revision, persistence and effect receipts. A socket send alone does not answer
  this question; the inspected pause/resume palette path is dropped by the relay,
  while fixed-stop response loss can leave the browser indefinitely pending.
- **Path and inspection:** ConfigurationSettings -> relay -> ConfigLoader and
  settings_result; OpenPositions -> relay -> StateManager -> stop checker and
  trade_stop_result; CommandPalette -> relay -> bot WebSocketManager.
- **Evidence:** [December 12 customer architecture and review](../../2026-12-01/full-walk-independent-audit/2026-12-12-wave/customer-surfaces/PARENT-REVIEW.md).
  Source establishes the different contracts. The only new executed observation
  was a synthetic authentication-helper check, not a control or browser operation.
- **Limit:** Do not interpret a lost receipt as failed execution or resubmit a
  money command blindly. Browser, reconnect, selected-owner and actual effect
  proof remain required for a delivered control repair. The legacy emergency
  mock page does not establish a working flatten capability.

## Remaining inventory as the walk proceeds

Trey's December 12 requirement is to retain and display the complete sanitized
customer audit while efficiently retiring developer output and redundant review
working copies. The [storage retention design](../../2026-12-12/storage-retention-design/README.md)
maps that requirement to these observable facts. It is proposed work awaiting
review, not a new verified capability or permission to erase the source records.

These areas need their own source-to-observation entries; listing them here does
not assert that the entire capability is absent or defective:

- Every strategy's setup evidence, entry conditions and rejection vocabulary;
  confidence/confluence attribution and customer-adjustable controls.
- Proposed size -> risk/cap adjustments -> submitted quantity -> actual fill;
  order, cancellation, broker-truth reconciliation and duplicate-entry custody.
- Full strategy-owned exits, per-trade recovery, watchdog sampling and failure
  handling, automatic session switching and actual recovery/flatten results.
- The complete journal/state/fee lifecycle, outcome-learning delivery and bank
  qualification/retention beyond the specific verified branches above.
- TRAI's input, tool/RAG evidence, advisories versus execution authority, failures,
  model response provenance and actual customer-visible explanation.
- Pine transpilation/parity, imported historical-data provenance and CSV display
  correctness; broader website/dashboard visibility and access permissions.

For a future public docsheet, derive each statement from a supported entry and
show a curated example on the actual customer surface. Keep engineering-only
inspection procedures distinct from features customers can directly access.
Recheck the evidence against the release being sold and retain unresolved limits.

### December 14 delivery update — Console detail versus structured trace

The [isolated delivery receipt](../../2026-12-14/logging-delivery/trace-routing.log)
shows actual TraceSpine events reaching a loopback dashboard socket with console
detail disabled, with and without subscribers. Console enablement no longer owns
that delivery path. [Independent source review](../../2026-12-14/logging-delivery/TRACE-ROUTING-REVIEW.md)
found no introduced defect and identified a separate existing StateManager empty-
context producer gap. Transport remains best effort; no live paper or actual browser
acceptance is claimed. The bot is deliberately stopped. Required financial records
remain under their existing owners; this is not a retention or complete audit claim.

## 2026-12-14 — Optional developer trace detail under customer control

Operator question: can I reduce console detail without losing structured trace delivery?
Canonical owner: `config/settings.json:observability.evalTraceEnabled=false`; existing settings panel labels it **Developer console trace detail**. ConfigLoader save acknowledgment replaces the runtime snapshot; the runner getter feeds TraceSpine on the next event. No internals duplicate remains. [Pinned isolated save/getter receipt](../../2026-12-14/logging-delivery/console-setting-pinned.log) and [independent source review](../../2026-12-14/logging-delivery/CONSOLE-SETTING-REVIEW.md) establish this mechanism. Actual browser and stopped-bot activation remain unproved. Other console statements, empty-context producers and socket delivery limitations remain outside this flag.

## 2026-12-14 — Distinguish a failed diagnostic record from an exit veto

Question: did recording fail, and did that diagnostic failure prevent an already selected protective exit? TradingLoop emits a customer-safe failed-autopsy frame with `persisted=false`, the selected operation timeframe and `protectiveExitNotBlocked=true` for SELL/COVER. It then reaches the existing executor, whose financial/state requirements remain. The current live-report shows reason/timeframe; the new Boolean is available in the wire event, not separately rendered. [Before/after isolated evidence and independent review](../../2026-12-14/logging-delivery/AUTOPSY-EXIT-REVIEW.md) distinguish four real writer failures with execution doubles from broker/runtime proof. Bot stopped; actual fills, durable trace delivery and complete successful-autopsy attribution are not established by this change.

### 2026-12-14 — Can I distinguish failed state saving from an unjournaled completed close?

StateManager's thirteen integrity/stop emitters now use its owned dashboard socket and current canonical trace configuration. TraceSpine bounds three raw failure classes while preserving supplied outcome flags; the loaded live-report panel recognizes all ten event names and renders save/mutation failure, unjournaled/untrusted status and reconciliation requirements without replacing false or absent facts. [Source, isolated WebSocket/panel receipts and independent review](../../2026-12-14/logging-delivery/STATE-TRACE-OPERATIONS.md). Proof is actual producers and consumer with DOM doubles, not an authenticated browser or activated paper process. Socket delivery remains transient and the panel keeps the latest event. The bot stays stopped; financial owners and trading behavior are unchanged.

### 2026-12-14 — Can a completed review release duplicate source while preserving what it reviewed?

Mercury capture/ask/tool/peer owners now retain exact source/base objects, manifests and individual reader leases. Completion receipts distinguish released, deferred and blocked expansions; resumed reads reconstruct admitted bytes rather than current checkout content. [Seventeen isolated behavior groups and complete independent review](../../2026-12-14/mercury-source-retention/README.md) cover real Git/GC, concurrent readers and I/O failures with provider doubles. This is engineering custody, not a customer trading signal or paid model correctness proof. Local retention refs are not automatically backed up by branch push, and interrupted/unique evidence remains preserved.

### 2026-12-14 — Which diagnostics expired, under whose policy, and did cleanup actually run?

The diagnostic maintenance owner reads `settings.observability.diagnostics` and the canonical PM2 directory each check. Its status records policy revision/hash, exact selected-file totals or explicit unknowns, removal cause/range and errors. Daily receipts preserve compact cumulative expiry facts. `python3 scripts/diagnostic-retention.py --status` includes receipt age; inspect its systemd timer/service as well. [Mechanism, customer fields, exact limitations, isolated turnover and review](../../2026-12-14/logging-delivery/RETENTION-OPERATIONS.md). This removes only eight classified console paths and has no trading authority. Customer settings save requires the selected bot owner; a live configuration-panel save is not claimed while stopped. Runtime installation receipts are separate from isolated proof.

### 2026-12-14 — Actual retention and archive custody closeout

Operator questions: did cleanup really free space, what was removed, can I recover the old console record, and did financial records/processes change? The archive helper's capture/release receipts preserve source/archive identities and remaining-byte offsets. The installed retention service's status/daily receipts record exact diagnostic ranges, configuration revision/hash, reason and errors; its timer/service expose last execution and outcome. [Delivery index and actual operational evidence](../../2026-12-14/logging-delivery/README.md).

Actual archived-original prefix release removed 50,248,364,032 bytes while retaining 2,839,174,298 compressed bytes locally. First scheduled-owner activation retired another 431,542,272 bytes from WebSocket stdout; later automatic runs succeeded under the same policy. All eight saved tails/inodes matched. Protected-data comparisons and the independent closeout review found all 3,661 original prefixes intact; only the active supervisor ledger grew. Three service PIDs stayed the same and the bot stayed deliberately stopped.

This is VPS maintenance proof, not bot-runtime/customer-browser acceptance. Complete new archives have not been transferred to Q; the old handoff covers an earlier stdout capture. Remaining historical engineering copies are classified, not blanket-deleted. Broader read capabilities belong to trusted maintenance code and do not constitute complete security containment. Bot-facing trace changes still await authorized activation and actual customer-surface observation.

### 2026-12-15 — Did the delivered logging changes remain present and installed?

[Fresh delivery verification](../../2026-12-15/logging-delivery-verification/README.md) compares local/remote commit identity, delivered and inherited source hashes, installed maintenance files, actual supporting-process launch environments and the saved stopped-bot state. The retention owner still reports successful checks and measured console size below its periodic target. This proves the recorded source/install observations; it does not prove the stopped bot loaded its changes, authenticate a browser, remove remaining historical evidence or close Stop 3.

## December 15 — Actual paper activation and startup hold

[The paper activation receipt](../../2026-12-15/logging-paper-activation/README.md)
adds fresh evidence to OBS-001, OBS-002, OBS-013, OBS-018 and OBS-022. The bot
loaded canonical paper configuration; all four new diagnostic controls matched
its authenticated settings response. Both structured SessionRouter failure events
reached the authenticated dashboard connection while detailed console tracing
was disabled. This proves that failure transport under the new setting, not
browser rendering, every state-integrity event, natural selection or trading.

The saved paper-state file, two stock positions and 2,109 closed trades remained
byte-identical. The startup target was crypto, while the previous activated owner
was stocks. Existing same-session reconciliation rejected that mismatch before
broker connection. PM2 reports online, but the runner is held in
RECOVERY_REQUIRED and produced no natural analyses in the observation window.
The source path and dated transition events are linked in the receipt; no recovery
record was cleared. Source delivery, runtime loading and operational acceptance
remain separate facts. Bank snapshot timestamps changed, while all stored pattern
records and outcome counts matched the prestart snapshot via its retained backup.

## December 15 — Whole Stop 3 acceptance boundary

[The whole-stop inventory](../../2026-12-15/stop3-whole-review/README.md)
reconciles OBS-006, OBS-007, OBS-010, OBS-011, OBS-012 and OBS-016 with current
source and retained evidence. Original-score attribution, per-owner confirmation,
actual winner selection and explicit pending upside are present. Source identity
and bounded historical replay evidence do not certify every strategy producer.
The inventory includes all sixteen registered owners and the existing research
findings, with source/isolated/runtime limits kept distinct.

Current no-signal dashboard rows still use zero-confidence placeholders without
full producer reasons. Historical learning remains shadow-only, and cold-start
indicator history can omit a completed learning outcome. These are explicit
limits on what an operator can know or rely upon, not silently accepted features.
Normal paper decision/fill proof is currently blocked by the startup session
ownership hold documented above. Calibration and profitable defaults remain
separate from proving these mechanisms.

## December 16 — BreakRetest event chronology (OBS-006)

- **Operator question:** Did this setup count distinct completed candles, and did its confirmation cross the preceding flag range?
- **Producer/consumer:** `BreakAndRetest.update/observe` owns each symbol/timeframe event; StrategyOrchestrator consumes its direction, confidence, battle count, wick count and structural geometry. Repeated/older events no longer advance or replay the setup; neutral output describes the resulting state.
- **Inspection/evidence:** [Actual before/after strategy rows](../../2026-12-16/breakretest-chronology/README.md) and [independent pinned-source sequences](../../2026-12-16/break-retest-independent-review/README.md), December 16. Source plus isolated behavior, both directions, actual public strategy methods; author 86/86 after assertions and independent confirmation/expiry/geometry checks.
- **Remaining limits:** No new natural paper or customer-rendered receipt. The review separately reproduces a still-open current-candle inclusion error during key-level refresh. This closes event-count/flag-range mechanics only, not every BreakRetest setup, score calibration or Stop 3.

## December 16 — Candle-pattern trend contribution (OBS-006)

- **Operator question:** Does a pattern's reported confidence actually include the configured contribution from its supplied trend?
- **Producer/consumer:** IndicatorEngine `superTrendDirection` → captured TradingLoop trend → CandlePatternDetector → inclusion floor and strategy competition. The detector now reads canonical `up/down`; null or unknown values receive no trend contribution.
- **Inspection/evidence:** [Four actual engine/detector/gathering before/after cases](../../2026-12-16/candle-pattern-trend-input/README.md) and [independent pinned-source review](../../2026-12-16/candle-pattern-trend-review/README.md), December 16. Both retain exact source identities and numeric observations; existing 0.15 bonus is unchanged.
- **Remaining limits:** Source/isolated proof of the vocabulary connection only. Independent review reproduced an inherited SuperTrend producer defect that can alternate direction on steady bars. That repair remains open; this entry does not certify trend accuracy, natural paper selection, profitability or customer rendering, and this batch is not activated.

### 2026-12-16 — BreakRetest preceding-level provenance

- **Operator question:** Did the setup break a previously established level, or did the same candle create the level used to judge itself?
- **Path:** Native completed-candle capture → TradingLoop captured symbol/timeframe history → scoped BreakAndRetest instance → `_updateKeyLevels` uses the preceding configured history → later break/retest/battle signal and structural exit geometry.
- **Inspection:** Module event/signal metadata and [before/after receipts](../../2026-12-16/breakretest-level-chronology/README.md); [independent caller/module review](../../2026-12-16/startup-ownership/independent-breakretest-level-review/README.md). The dated packet is `ogz-meta/inbox/codex/2026-12-16/breakretest-level-chronology/`.
- **Evidence:** Before current-bar extrema can suppress first/refresh-bar breaks; after exactly 96 preceding rows determine the configured levels, with both directions and retained chronology verified. Independent five-case module proof also passes.
- **Limit:** Source and isolated module evidence only. No fresh paper-runtime, browser visibility, calibrated thresholds or profitability acceptance; existing configurable values remain unchanged.

### 2026-12-16 — SuperTrend direction and candle-confidence evidence

- **Operator question:** Does the trend bonus reflect the candle sequence, or can unchanged candles flip the vote because stale indicator bands were retained?
- **Path:** Native symbol/timeframe IndicatorEngine → final SuperTrend bands and published direction → captured TradingLoop snapshot → CandlePatternDetector trend bonus → eligible strategy candidate.
- **Inspection:** [Source/behavior receipt](../../2026-12-16/supertrend-band-state/README.md) and [independent review](../../2026-12-16/supertrend-independent-review/README.md) retain engine state, candle sequences, confidence, configured floor, source hashes and lifecycle evidence.
- **Evidence:** Both-direction steady-candle counterexamples no longer alternate; matching final patterns have stable confidence/admission. Independent checks cover actual configured storage rollover, update/revision, hydration and reset.
- **Limit:** No new dashboard surface or natural paper observation. Existing numeric choices remain provisional, complete TradingView parity is not claimed, and temporary band crossing after a gap is possible under the retained convention. Customer profitability is outside this mechanical proof.

## December 16 — Startup execution ownership and close evidence (OBS-018, OBS-008)

- **Operator question:** Which saved session owns this position, what keeps startup/handoff waiting, and was a close actually completed?
- **Producer/consumer:** Last activated transition scope -> fresh broker/account restore -> runner connection/reconciliation/native hydration -> SessionRouter readiness and ordinary handoff. Common source-close results distinguish reference-price evidence, no-dispatch price rejection, actual execution and remaining position.
- **Inspection/evidence:** `SESSION_ROUTER_STARTUP_SOURCE_RESTORE`, `SESSION_SOURCE_EXIT_PRICE_UNAVAILABLE`, pending-order and complete/partial wind-down events; [12-case final lifecycle and 17-case execution receipts](../../2026-12-16/startup-ownership/README.md), [independent exact-source review](../../2026-12-16/startup-owner-independent-review/REVIEW-v4.md). Native fill input is independently distinct from the saved reference.
- **Limits:** Source and isolated proof only; real process recovery/activation and customer display remain unproved. Existing durable recovery is not silently cleared. Native non-flat startup admission and partial-fill narration are not changed by this repair. Supporting working-source differences are named in the receipts.

### 2026-12-16 — OBS-006: LiquiditySweep native daily input and current state

- **Operator question:** Did this setup use completed native daily history from its own symbol/account, and is the displayed module state the same instance that evaluated it?
- **Producer/consumer:** Broker hydration/streaming -> CandleProcessor -> scoped MultiTimeframeAdapter decision snapshot -> StrategyOrchestrator's LiquiditySweep instance -> native daily ATR/prior levels. PipelineSnapshot reads that same symbol/timeframe instance; the duplicate root detector and local daily construction are removed.
- **Inspection:** [Before/after native input receipts](../../2026-12-16/liquidity-native-history/README.md) and [independent source/method review](../../2026-12-16/liquidity-native-independent-review/README.md). Packet contains exact candidate tree, actual loaded hashes, native cutoff/account exclusions and real setup observations.
- **Proof level/limits:** Source and isolated actual-method proof. Snapshot phase/pending signal is current state, not the last emitted decision; use the existing orchestrator decision/autopsy/ledger paths for that separate question. No paper activation, venue-history fetch, browser or persisted decision proof in this repair. Session policy, opening-window coverage, next-open intent and zero-ATR handling remain separate. No calibration or configuration value changed.

### 2026-12-16 — OBS-003: Civil-date provenance for the half-day close

- **Operator question:** Does the stock close countdown and liquidation cutoff use the declared market date rather than the host process timezone's interpretation of a date string?
- **Path/surface:** MarketCalendar Thanksgiving producer -> Black Friday holiday -> regular close -> SessionRouter countdown and EvalRuleEngine market-time state. [Actual before/after and independent consumer receipts](../../2026-12-16/calendar-civil-date/README.md).
- **Proof/limits:** Source and isolated real-class/method proof across published 2026–2028 dates. At 12:55 ET the repaired consumer reports five minutes to the existing 13:00 close, with the existing 12:50 liquidation boundary. No actual broker liquidation, runtime/dashboard activation or certification of all holiday/extended-session behavior. Configuration values are unchanged.

### 2026-12-16 — Strategy LIMIT intent, accepted-order evidence and cancellation order

- **Operator question:** Did the order preserve the winning strategy's LIMIT price/type, which venue rule made that price executable, and did a fill actually precede cancellation?
- **Producer/consumer:** ORB signal -> selected StrategyOrchestrator result -> OrderExecutor plan -> venue-owned price/lifetime metadata -> native request or existing simulated broker-order custody -> common accounting/journal. Captured completed candles settle in the existing symbol/order queues before later force-flatten cancellation; the new-entry gate remains independent.
- **Inspection:** ORDER_PLAN price/type/rule fields, BROKER_EXECUTION_SUBMITTED/FILL/terminal evidence, original saved broker order/reservation, and [source/behavior packet](../../2026-12-16/strategy-entry-intent/README.md). [Independent caller review](../../2026-12-16/limit-entry-independent-review/final-v5/README.md) distinguishes actual mode construction, queue ordering and explicit accounting/close fixture boundaries.
- **Proof/limits:** Source and isolated real-owner lifecycle plus targeted caller proof. An unfilled limit creates no position; a touching captured candle precedes a later cancellation; an earlier cancellation prevents later fill. Simulated events are labeled. No live acceptance, exchange queue/liquidity model, full runner or customer-visible proof. Offline Kraken price metadata can remain unavailable; no substitution is permitted. No runtime activation or new numeric control.

## 2026-12-16 — Can I identify the native candles behind an ORB opening range?

- **Operator question:** Does the range cover the entire configured opening interval, and which real timeframe supplied it?
- **Path and inspection:** `CandleProcessor` → per-symbol `MultiTimeframeAdapter.captureDecisionSnapshot` → `TradingLoop.captureDecisionInput` → both ORB registration calls → `OpeningRangeBreakout.getState().openingRangeCoverage`. The state names cutoff, interval boundaries, selected frame, coverage milliseconds, examined intervals/gaps and overlap status. An unavailable range remains explicit; no local candle is fabricated.
- **Evidence:** [Before/after native-window receipt](../../2026-12-16/orb-native-window/README.md), [independent review](../../2026-12-16/startup-ownership/orb-native-independent-review/README.md), [delivery source identity](../../2026-12-16/orb-native-window/delivery-source-identity.json). Source plus isolated actual-owner checks establish late/coarse/restart/gap behavior and preserved long/short FVG levels. The earlier July collection repair remains present but did not establish this coverage contract.
- **Limits:** This is an inspectable module state, not verified customer dashboard exposure. No paper-runtime activation or complete broker-arrival proof in this delivery. Finalized ranges retain their existing correction behavior; historical missed entries are not replayed. The reviewer’s separate LIMIT selected-result finding is repaired by preceding `5e9327ab`, not by the opening-range module.

## 2026-12-16 — Which EMA readings actually authorize a strategy reversal exit?

- **Operator question:** Are the entry and exit EMA readings from the winning strategy's own formula and timeframe, and is missing historical evidence visible?
- **Path:** `EMASMACrossoverSignal` records its existing EMA9/20 values/definition → winning SO exit contract → `PolicyBuilder`/frozen policy → Executor/StateManager persistence → `ExitContractManager` using the saved trade's timeframe history. Returned `emaCrossReversal` evidence names entry/current values, definition and availability; unavailable inputs use `EXIT_POLICY_ALARM` and leave other exits active.
- **Inspection/evidence:** [Actual save/reload and before/after proof](../../2026-12-16/startup-ownership/ema-reversal-input/PINNED-VERIFICATION.md), [independent source/caller review](../../2026-12-16/ema-reversal-independent-review/README.md), [source identities](../../2026-12-16/startup-ownership/ema-reversal-input/delivery-source-identity.json). Both directions preserve entry math and reach reversal decisions using their own formula; generic EMA changes do not rewrite saved policy.
- **Limits:** Existing legacy policies cannot establish omitted entry measurements. Isolated inspection/trace-call proof does not establish dashboard rendering, broker close, runtime activation or profitability. The existing strategy 9/20 pair is source-defined, not a newly exposed customer selector; the values register records that gap explicitly.

## 2026-12-16 — Did a regime-change exit compare the same measurement at entry and exit?

- **Operator question:** Which market regime and detector definition were recorded for this trade, and did its own timeframe actually change regime?
- **Producer/consumer:** RegimeDetector measurement → captured entry context → selected strategy contract → frozen policy/actual persisted `regimeAtEntry` → both TradingLoop exit contexts → ExitContractManager comparison. Returned `regimeChange` evidence carries entry/current definitions and labels; unavailable legacy/mismatched input emits the existing `EXIT_POLICY_ALARM` while other exits continue.
- **Inspection/evidence:** [Author actual-owner/save-load receipt](../../2026-12-16/startup-ownership/regime-change-input/README.md), [independent exact-tree review](../../2026-12-16/regime-input-independent-review/README.md), [delivered source identity](../../2026-12-16/startup-ownership/regime-change-input/delivery-source-identity.json). Source and isolated proof cover unchanged classifications, actual RSI2 entry, same/change decisions, both caller instructions, saved policy and explicit unavailable evidence. Author working dependencies and clean review boundaries are recorded separately.
- **Limits:** No inferred history for old positions; changed detector/ATR definitions do not masquerade as market changes. Stop-loss remains active. No broker fill, runtime activation or customer-visible alarm delivery was established; this introduces no calibrated value or new settings control.

## 2026-12-16 — Which native interval and current setting produced the SMS opening range?

- **Operator question:** Does SmartMoneySweep's reported range cover the configured opening window, and does an accepted window change actually replace the old measurement?
- **Path/surface:** Captured per-symbol native MTF snapshot → both registered SMS paths → native interval coverage → IVB direction/condition/confidence/target. The scoped module's `ivbCoverage` and emitted `signalData.ivbCoverage` identify interval, selected native frame, gaps and availability. Dynamic ConfigLoader publication reaches the retained module; changed bounds reset only existing IVB state before the next observation.
- **Evidence:** [Complete delivery](../../2026-12-16/smart-money-native-window/DELIVERY.md), [initial counterexample](../../2026-12-16/sms-native-independent-review/README.md), [actual isolated settings publication](../../2026-12-16/startup-ownership/sms-window-config-state/README.md), [independent correction](../../2026-12-16/sms-native-independent-review/config-handoff/README.md). Source/isolated actual-owner proof establishes native coverage, current-config signal equality and retained CVD/consumed identities. Original review and output-transport failures are preserved.
- **Limits:** State/signal inspection is established; dashboard rendering and natural paper observations are not. Missing IVB does not invent a new veto on existing other conditions. Full Pine parity remains unverified at the separately reported loader boundary. Existing values are unchanged and uncalibrated; no runtime activation occurred.

## 2026-12-17 — Can an exit receipt prove that its simulated price was current?

- **Operator question:** Can a completed paper trade use a mark that another execution caller already rejected as too old?
- **Path/surface:** StateManager price/event-time maps -> SessionRouter eligibility/refusal versus TradingLoop exit monitor -> ExitContractManager/MaxHoldChecker -> OrderExecutor simulated fill -> StateManager completed record and journal output. Existing `ORDER_EXECUTE_START` and `STATE_MUTATION` events expose the chosen reference, fill and close; correlate them with the source mark's event time rather than treating a successful close as price validation.
- **Executed evidence:** [Current-source reproduction](../../2026-12-18/stale-price-reproduction/README.md) demonstrates both short and long stale closes after actual session-close refusal; completed records survive save/load. The same cases with one-second-old marks provide fresh-price controls. Source hashes and complete output accompany the fixture. [Earlier natural paper observation](../../2026-12-16/stop3-paper-verification/README.md) records the original incidents separately.
- **Limits:** The existing receipt does not establish execution-price freshness. This is a reproduced defect, not a repaired capability. Synthetic open positions and a controlled clock exercise production exit/recording methods without full runner boot, real broker access, learning or browser proof. No new telemetry or customer control was added; other review hypotheses remain unconfirmed by this packet.

## 2026-12-19 — Which observation authorized this simulated fill? (OBS-008, OBS-017)

- **Operator question:** What symbol, price and observation time were selected, how old were they at execution, and did the bot record a fill or explicitly refuse one?
- **Producer/consumer:** StateManager's actual price/time maps -> coherent observation from candle/exit-monitor, session-close, stock-cutoff or replay-terminal caller -> OrderExecutor local simulation. Existing `EXECUTE_HANDOFF`, `ORDER_EXECUTE_START` and `ORDER_BLOCKED` surfaces carry that observation; execution results retain the evaluated evidence. Pending LIMIT evidence distinguishes its original quote time from simulated execution time and later native-candle matching.
- **Executed evidence:** [Pinned source and actual execution/replay receipts](../../2026-12-19/execution-price-custody/README.md). Both original stale-price directions now retain the position; fresh and native-confirmed-fill contrasts work; reservation delay cannot refresh an old quote. LIMIT persistence/reload and actual full-runner entry/exit accounting were exercised. The normal replay matches the parent in 25 compared fields.
- **Current limits:** Source repair `54eaed77` is pushed and activated after independent Astra review. [Paper activation receipts](../../2026-12-19/execution-price-custody/RUNTIME.md) show preserved state/configuration, native history restoration, natural analyses and exit monitoring. No natural execution occurred in the bounded window, so the new price-evidence fields remain unobserved on a naturally triggered paper fill. Synthetic stale observations are not new broker incidents; no browser rendering or every-strategy acceptance is implied. Earlier disputed paper outcomes and their downstream learning/export containment remain open. The existing 120,000-ms policy is unchanged, and no new numeric/customer setting was added.

## 2026-12-19 — Can the open-position payload identify its strategy owner?

- **Operator question:** Does the dashboard position name the strategy that owns its saved position and exit contract?
- **Producer/consumer:** Saved trade `entryStrategy` and `exitContract.strategyName` -> StateManager `_buildScopedDashboardPositions` -> authenticated `state_update.positions[].strategy`. Current serializer reads different fields (`trade.strategy`/`trade.source`).
- **Runtime evidence:** [Bounded before/after activation observation](../../2026-12-19/execution-price-custody/RUNTIME.md) captures an existing BTC paper position owned by `EMATrendRetest` whose dashboard strategy is null before restart and in eight subsequent updates. This is an observed missing label, not a hypothetical mapping concern or a new repair regression.
- **Limits/status:** Saved ownership is present; this customer payload does not expose it correctly. Separate Stop 3 source repair and verification are open. No browser-rendering or broader position payload correctness claim is made.


## 2026-12-19 — Did execution honor the selected limit? (OBS-008)

- **Operator question:** Which order type and price did the strategy request, which limit did the broker rules resolve, and did those instructions survive into the position and receipts?
- **Producer/consumer:** LiquiditySweepDetector -> StrategyOrchestrator selection -> existing OrderExecutor entry plan and LIMIT lifecycle -> both StateManager position writers -> TradeJournalBridge/TradeJournal -> dashboard `trade.entryInstructions`. Existing ORB instructions follow the same receipt path. Requested fields remain distinct from resolved values and actual fill price.
- **Executed evidence:** [Current source, exact candidate and qualified working receipts](../../2026-12-19/liquidity-entry-custody/README.md) cover both directions, marketable/resting limits, no touch, expiry, duplicate evidence, persisted/reloaded pending state, actual journal and trade payload. Existing ORB LIMIT and TSM MARKET contrasts are retained. Full-runner regression evidence is separate from LiquiditySweep strategy coverage.
- **Current status/limits:** Revised LIMIT source independently reviewed with no remaining candidate-specific defect reproduced; activated in paper as `16d68346`. [Runtime proof](../../2026-12-19/liquidity-entry-custody/RUNTIME.md) verifies canonical startup, preserved position and resumed analysis/exit monitoring. No natural LIMIT order occurred during that bounded window. Hammer next-candle-open timing remains open; this capability concerns LIMIT instructions. A simulated favorable immediate fill is permitted by a limit; an unfavorable mark must remain pending. OHLC fill modeling is not a real broker fill or profitability proof. Browser rendering and natural LIMIT execution are unverified. TradeReplayCapture remains a separate schema without these fields. At-limit fills recover the strategy levels; favorable fills retain the existing percentage exit distances rather than absolute-price custody. No new numeric setting or backfilled historical provenance.

### December 20 — Equity trust and price availability disagree (OBS-013, OBS-016, OBS-017)

- **Operator question:** Does a trusted equity/available-capital result prove that every open position used its own valid price?
- **Producer/consumers:** StateManager symbol marks -> getEquity/getAvailableCapital -> executor sizing caller and candle reporting. The separate dashboard pricing classifier reports missing symbols; execution-price validation checks observation time. These surfaces currently disagree.
- **Executed evidence:** [Exact delivered and qualified working source](../../2026-12-20/equity-packet-intake/README.md) both use an unrelated caller price when a position's own mark is absent, label the valuation trusted, and retain the behavior across real isolated save/reload. Both also accept a future mark for valuation while execution rejects it. Long/short and correct-own-price contrasts are retained.
- **Inspection/limits:** `equityIntegrity.status`, `getAvailableCapital`, `pnlStatus`/`pnlMissingPriceSymbols` and execution-price evidence must be distinguished. The trusted label alone is not evidence of price validity. This is isolated production-method proof with synthetic positions; no full order-sizing, real account incident, browser observation, repair or activation is claimed. No new instrumentation or numeric control.

### December 21 — Own-symbol valuation, unavailable sizing and honest display (OBS-013, OBS-016, OBS-017)

- **Operator question:** Which held symbol prevents an account valuation, did that
  prevent a new entry, and did valid pricing restore the normal path?
- **Producer/consumer:** StateManager's own-symbol price map -> getEquity /
  getAvailableCapital -> OrderExecutor's existing entry-capital decision; account
  state and CandleProcessor price packets -> header/risk/size/open-position panels.
- **Inspection:** `equityIntegrity.code=equity_symbol_price_unavailable`, its
  `missingPriceSymbols`, null equity/capital, and `ORDER_BLOCKED` with
  `reason=equity_unavailable`. Panel fields display unavailable instead of stale
  equity, the entry price as a current price, or partial/fabricated P&L.
- **Dated proof:** [December 21 receipts](../../2026-12-21/equity-contract/README.md)
  execute before/repaired working and exact candidate paths, both directions,
  save/reload, recovery, priced exits and real panel handler/render assignments.
  Exact base/candidate runner replays complete 40 positions with unchanged
  compared economics. Independent Astra execution review found no newly introduced
  blocking defect in this bounded repair; independent execution is not claimed
  as perfectly blind review. [Paper activation](../../2026-12-21/equity-contract/RUNTIME.md)
  loaded delivery 7857f431: six live account snapshots reconciled from position
  quantities/prices, and 497 account-bearing price packets agreed between their
  top-level/nested fields. Canonical launch environments, saved position custody
  and existing halt records were preserved. No natural missing-price fault or
  new fill occurred in that window; fault behavior remains isolated execution proof.
- **Limits:** Recording DOM/socket is not real-browser proof. Own-symbol price
  presence is not temporal validity: the future-mark producer defect remains open.
  No new sizing or calibration value was selected; existing settings are preserved.

### December 22 — Price observation clocks and recovery (OBS-013, OBS-016, OBS-017)

- **Operator question:** Did this symbol mark exist by its observation clock, did it affect account sizing, and can the symbol recover from invalid input?
- **Producer/consumer:** Native receipt / REST request / replay batch / saved restore -> StateManager mark writer -> valuation and execution; invalid native observation -> existing symbol recovery owner before candle analysis. Fresh state resets the price and timestamp maps together. A native timestamp fault invalidates that frame's native-health watermark; REST alone cannot certify resumed native delivery.
- **Inspection:** `LAST_PRICE_INFLUENCE.observedAtMs` versus event time, `markUpdated`, `LAST_PRICE_REJECTED`, `LAST_PRICE_RESTORE_REJECTED`, existing native-feed halt/recovery receipts, `equityIntegrity` and actual executor sizing.
- **Dated evidence:** [December 22 source and execution packet](../../2026-12-22/price-time-contract/README.md) retains exact base/candidate and qualified working proofs: long/short sizing, save/reload, earlier replay reset, actual paper flatten/refusal/recovery, older revision, and completed 256-candle/40-position production replays with 25 fields unchanged.
- **Natural paper runtime:** Repair `a15e470b` is activated. The [December 22 runtime receipt](../../2026-12-22/price-time-contract/RUNTIME.md) verifies 1,155 accepted native observations across all seven frames, seven older REST marks that did not rewind the price, eight independently reconciled account snapshots and 1,155 account-bearing price payloads. Saved-position ownership, all prior closed records, both existing halts and canonical source/configuration identities are preserved; only the bot restarted.
- **Limits/status:** Independent review completed with the first-candidate recovery finding reproduced and corrected. Fault cases remain isolated with synthetic broker boundaries; no live bad timestamp or real-browser proof is claimed. This supersedes the earlier future-mark activation gap. No calibration value changed. The diagnostic snapshot's `REGIME_SOURCE_NOT_ATTACHED` and initial `PRICE_NOT_READY` messages remain a separate observation; later priced account transport does not certify that snapshot path. Stop 3 remains open.

### December 22 — Selected budget, share minimum and simulated fill (OBS-006)

- **Question:** Did the stock-share minimum increase the order beyond the selected budget, and does the planned quantity account for the simulator's configured fill price?
- **Path:** `OrderExecutor._buildEntryPlan` -> `_applyStockShareRange` -> actual simulated fill -> StateManager position -> entry journal -> save/reload. The existing `stock_share_range_impossible` receipt names an infeasible minimum; an accepted order retains its selected and actual amounts.
- **Evidence:** [Pinned before/after execution](../../2026-12-22/stock-budget-delivery/README.md) and [independent review](../../2026-12-22/stock-budget-independent/README.md) exercise both directions, ordinary and conflicting share ranges, simulation slippage, LIMIT and market paths. The minimum no longer promotes the tested $17 budget into a $20 position. Configuration validation matches the editable slippage domain.
- **Limits:** Isolated execution/persistence, not a natural stock trigger or browser proof. LIMIT quantity is fixed; a better short fill can legitimately have higher executed notional than its plan. Fees are separate from notional. Aggregate exposure and equity-basis reconciliation remain separate open work.

### December 23 — Optional fees, modeled costs and loaded controls (OBS-006, OBS-017)

- **Question:** Which commission model is applied, can an explicit backtest flag change it, and do recorded fees reconcile with account results?
- **Producer/consumer:** Canonical `fees` / named fee-profile descriptor -> ConfigLoader -> FeeModel -> OrderExecutor/StateManager -> journal and BacktestRecorder. The authenticated settings response exposes model, maker/taker, per-share/minimum and slippage controls.
- **Evidence:** [Default delivery and replay](../../2026-12-22/fees-default-delivery/README.md), [independent execution](../../2026-12-22/fees-default-review/README.md). Ordinary default commissions are zero; explicit existing profiles remain selectable. The December 23 read-only runtime response matches the six exposed canonical controls.
- **Limits:** Loaded controls are not a natural new fill or browser Save/render proof. Broker actual fees versus configured estimates and the separately reproduced legacy short-close fee-sign defect remain explicit; no broker rates or profitability were certified.

### December 23 — MarketRegime directional provenance (OBS-002, OBS-006)

- **Question:** Does the optional MarketRegime strategy recognize the regime and indicator directions that the actual producers emit?
- **Path:** IndicatorEngine / RegimeDetector -> TradingLoop captured projection -> retained MarketRegime registration -> orchestrator confirmation/selection/exit contract. ConfigLoader's existing enable switch remains the owner of participation.
- **Evidence:** [Before/after producer-consumer execution](../../2026-12-22/market-regime-contract/README.md) and [independent exact-source review](../../2026-12-22/market-regime-review/README.md) establish directional mapping, contrasting regimes and disabled normal routing.
- **Limits:** All seven operator profiles still disable MarketRegime. No natural enabled decision, fill, calibration or browser proof is claimed; activation remains separate. Unavailable/opposing confirmation receipts retain existing policy, not invented confirmations.

### December 23 — Canonical position owner in dashboard data (OBS-008, OBS-013)

- **Question/path:** Which strategy owns an active position? OrderExecutor entryStrategy -> persisted StateManager trade -> scoped position projection -> WebSocket position packet -> OpenPositions handler/state.
- **Evidence:** [Executed entry/journal/reload/payload/consumer repair](../../2026-12-22/dashboard-position-owner/README.md) and [independent partial/full-exit review](../../2026-12-22/dashboard-position-owner-review/README.md). The canonical owner wins over stale aliases; supported legacy values remain and unknown stays null. Natural pre-repair BTC packets lost the saved RSI owner, joined privately by position identity.
- **Limits:** source/isolated evidence plus natural before-repair transport; post-activation observation remains separate. The current row template does not display a strategy label, although panel data retains the field. No browser-visible ownership or whole Stop 3 acceptance is claimed.

### December 23 — Activated ownership and custody receipts (OBS-002, OBS-008, OBS-013)

- **Actual observation:** [Authorized paper activation](../../2026-12-22/dashboard-position-owner/RUNTIME.md) yielded seven actual dashboard messages with the saved EMASMACrossover owner, seven reconciled account snapshots and preserved position/closed-history custody. All four services stayed online with one bot-only restart and 679 matching source files.
- **Boundary:** Correct packet ownership is observed; strategy-label rendering remains unfinished. MarketRegime is loaded but remains operator-disabled, with enabled behavior proved only in isolation. No forced trade, new fill or browser proof; named startup/ntfy diagnostics remain explicit.

### December 23 — Replay preserves entry-order intent (OBS-008, OBS-017)

- **Question:** Which order type and limit did the strategy request, which instructions did execution resolve, and can the replay retain the distinction?
- **Path/surface:** OrderExecutor instruction producer -> saved trade -> TradeJournalBridge -> ENTRY journal and TradeReplayCapture entry -> completed replay JSON.
- **Evidence:** [Pinned before/after and independent review](../../2026-12-23/replay-entry-instructions/README.md) execute real long/short MARKET/LIMIT entries, normalization, saved state/journal and replay reload. The missing replay field is repaired without changing dispatch.
- **Limits:** Existing historical entries remain unknown. Replay exit facts in this check are synthetic storage inputs. Runtime activation/natural new entry, browser rendering and actual broker fills remain unproved by this delivery. No new provisional value.

### December 23 — Position strategy label (OBS-008, OBS-013)

- **Question/surface:** Which strategy owns each open position? The position row now displays its existing owner value and explicitly labels unavailable ownership.
- **Path/evidence:** Activated StateManager owner projection -> existing OpenPositions normalizer -> textContent owner cell. [Pinned handler/template executions, independent review and served-source hash](../../2026-12-23/position-owner-label/README.md) cover refresh, both directions, unknown ownership and closure.
- **Limits:** Actual local HTTP serves the candidate; natural backend packets were verified separately. No real-browser pixel/layout/freshness proof. Legacy scalar messages lack owner provenance. No trading rule or calibrated value changes.

### December 23 — Equity denominator in entry sizing (OBS-016, OBS-017)

- **Question:** Is a configured percentage taken from total trustworthy equity or from the smaller amount left after existing reservations?
- **Path/surface:** StateManager.getEquity/getAvailableCapital -> OrderExecutor base/cap calculations -> executed quantity, decisionLedger.positionSizing and journal ENTRY. Existing receipts show both accountEquity and accountBalance, finalSizeUsd and finalPercent.
- **Evidence:** [Equity delivery](../../2026-12-23/exposure-delivery/EQUITY-DELIVERY.md), actual independent long/short entries, marked/reserved accounts and journal reload on 856 pinned sources. Missing marks remain explicitly unavailable; flat-account economics are unchanged.
- **Limits:** Isolated execution. Runtime activation/new-entry proof and aggregate admission are separate. No values were calibrated or changed.

### December 23 — Aggregate entry room and competing orders (OBS-016, OBS-017, OBS-022)

- **Question:** How much account room remained, including entries still awaiting admission or saved as pending orders, and did the customer-selected limit reach the entry?
- **Path/surface:** ConfigLoader settings view/save -> positionSizing.maxTotalExposure -> OrderExecutor pendingEntries and StateManager active/unfilled order commitments -> ORDER_PLAN budget and executed/journaled quantity. Admission reserves before await; persisted owners count once.
- **Evidence:** [Aggregate delivery](../../2026-12-23/exposure-delivery/AGGREGATE-DELIVERY.md), independent overlapping admission, reject/release, LIMIT/native fill/duplicate, journal reload and zero-setting exit-independence executions. Synthetic $200 budget finishes $190.045; source default remains 0.25.
- **Limits:** Isolated entry-admission proof; no continuous mark-to-market guarantee, all-broker fill or browser/runtime claim. A separate historical-time exit/journal lead remains explicitly qualified in the report.

### December 23 — Customer confidence curve reaches entry sizing (OBS-001, OBS-016, OBS-017, OBS-022)

- **Question:** Did my confidence-size controls reach the next plan/fill, and which configuration supplied them?
- **Path/surface:** settings.positionSizing.confidenceSizing -> ConfigLoader view/save or typed descriptor -> per-entry Executor curve -> plan/configuration receipt -> active decisionLedger.positionSizing and ENTRY journal. Sole owner is settings; the internals duplicate is removed.
- **Evidence:** [Curve delivery](../../2026-12-23/confidence-sizing-controls/README.md): exact-source before/after actual entries, save/reload, invalid inputs and descriptor parity; independently selected planning/reload cases also pass. Defaults remain 0.5 minimum, 2.5 maximum, 0.5 pivot multiplier, 0.5 pivot confidence, slope4. Actual rounded fill is distinguished from pre-rounding budget.
- **Limits:** Other declared sizing/cap controls still apply. Scores are not demonstrated win probabilities. Isolated proof does not establish runtime/browser use or calibration; activation/natural receipts pending.

### December 23 — Dashboard viewer and bot identity

- **Question:** Can an ordinary authenticated viewer replace the bot's displayed evidence or receive bot-only requests simply by declaring that role?
- **Path/surface:** HTTP session ticket -> WebSocket authentication -> identify role owner -> relay/cache and journal/settings request targets. Role requires the existing bot credential result.
- **Evidence:** [Delivery and independent actual server/client cases](../../2026-12-23/dashboard-bot-identity/DELIVERY.md) reproduce the old role claim and verify refusal, real-bot replies, retained cache and continuing dashboard use.
- **Limits:** Isolated role verification; local HTTP token containment passes. Public hostname unreachable; repository-wide scan has historical unclassified flags. This does not establish runtime activation, browser display or OS process identity.

### December 23 — Completed-trade learning eligibility

- **Question:** Was the completed position eligible to teach pattern memory, and if not, were its entry features missing or recording explicitly disabled?
- **Path/surface:** OrderExecutor's preserved entry-feature selector -> execution fill -> StateManager completed record and decision-ledger outcome -> existing later memory attempt. Inspect learningOutcomeEligibility.status/reason/featureSchema/featureCount.
- **Evidence:** [Delivery and independent cold reload](../../2026-12-23/completed-learning-eligibility/DELIVERY.md) preserve accounting across both directions and partial/full exits; valid and truly unavailable features were executed.
- **Limits:** outcomeRecorded:null is eligibility, not a successful or disk-persisted memory write. Historical records remain unlabeled. Isolated proof; runtime and browser observation pending.

### December 23 — Primary EMA period ownership (OBS-008, OBS-016, OBS-018, OBS-022)

- **Question:** Did my chosen primary EMA periods produce this entry, and will the saved trade use its own periods after I change the settings?
- **Path/surface:** settings.strategies.EMASMACrossover.fastPeriod/slowPeriod -> ConfigLoader settings/typed descriptor -> EMASMACrossoverSignal -> selected exit contract -> frozen position policy -> ExitContractManager reversal -> actual SELL/COVER. Inspect the configuration receipt, EMA definition and entry measurements, and reversal observation. Current customer field maxima expose the actual working-history capacity.
- **Evidence:** [Exact delivery and independent review](../../2026-12-23/ema-period-controls/delivery/README.md) reproduce the initially invalid 9/300 owner, then prove explicit admission failure above capacity and valid 9/250 entries, persistence and owner-specific exits. Parent composed-candidate runs include native history and a complete custom-period replay.
- **Limits:** These are isolated and completed-replay observations. Current runtime activation, natural reversal and customer browser Save/render remain pending. Defaults stay 9/20 and are not a profitability recommendation.

### December 23 — Requested native entry timing versus actual execution (OBS-006, OBS-008, OBS-017)

- **Question:** Did the selected strategy wait for its requested next native interval, and what happened if that interval was missed?
- **Path/surface:** LiquiditySweep native signal boundaries -> selected entryTiming -> existing saved brokerOrders deferred owner -> fenced native trade/forming/open observation -> symbol queue -> Executor eligibility/expiry -> position/journal/replay entryInstructions. Inspect ORDER_DEFERRED, DEFERRED_ENTRY_RELEASED or DEFERRED_ENTRY_EXPIRED, requested interval, current observation/execution time and released reservation.
- **Evidence:** [Exact eight-file delivery and independent corrected review](../../2026-12-23/liquidity-entry-timing-repair/delivery/README.md) execute both directions, ordinary and late native inputs, cold saved owner, async interval crossing, competing ownership and independent exits. Whole replay uses actual next-row opens and reports no invented fill when absent.
- **Limits:** First eligible native observation is not a guarantee of the exchange's literal opening print. Expiry uses existing reconciliation activity, not a new timer. Paper/runtime activation and naturally selected behavior, browser rendering and real broker/webhook fills remain pending. No timing number is newly calibrated.

### December 23 — Explain qualified historical sizing and final limits (OBS-007, OBS-010, OBS-017, OBS-018)

- **Operator question:** Which retained completed outcomes supported this size adjustment, why did it qualify or not qualify, and what limited the final order?
- **Producer/consumer:** Existing UnifiedPatternMemory scope/signature/outcomes -> selected strategy qualification after Orchestrator ranking -> Executor sizing calculation -> saved position/decision ledger/entry journal. Customer settings use the existing canonical settings writer and configuration view.
- **Evidence/surfaces:** [Six-file staged delivery and independent execution](../../2026-12-23/learned-pattern-sizing/delivery/README.md) preserve population, filters, sample/win/loss/breakeven counts, similarity, thresholds, tier, requested factor and dollars, actual computed limits and rounded plan. Disabled/unsuitable history has an explicit reason; it cannot invent direction or change ranking.
- **Limits:** Synthetic isolated order/state/journal and configuration Save evidence, not natural runtime qualification, browser display, real fills or profitability. Provisional controls remain disabled by default. Backtest harvest-only policy still disables learned decision reads; accepting descriptor controls is not an applied replay boost. Runtime activation remains separately tracked.

### December 23 — Final batch loaded and observed (OBS-001, OBS-006, OBS-007, OBS-008, OBS-010, OBS-016, OBS-017, OBS-018, OBS-022)

- **Operator question:** Are the delivered controls actually loaded, is the saved position still owned by the same strategy, and does the running bot explain its current decision and account equity?
- **Path/surface:** Canonical ecosystem launch environment and source -> fresh four-service processes -> authenticated bot settings replies -> native price/decision/position packets. Compare the two config hashes, twenty selected editable controls, recorded position ownership and equity equation.
- **Observed evidence:** [December 23 activation and four-minute runtime receipt](../../2026-12-23/stop3-final-batch-runtime/README.md) loads source 56f66c27, settings 31/internals 18. All 679 manifest files match the delivered commit. The saved BTC quantity, 16 checked fields and 2,282 completed records survive. Sixteen settings replies, nine equity/owner snapshots, 1,323 admitted native marks across all seven frames, seven history restores and five natural signal messages were retained. Nine rejected candidates keep their scores, owner higher-frame confirmations and ATR reasons.
- **Later natural close/entry:** [Separate follow-up](../../2026-12-23/stop3-final-batch-runtime/natural-followup.json) joins an EMA paper full close at 02:59:47.794 and subsequent EMA entry at 03:00:00.813. State/journal/accounting and one completed learned outcome agree on $3.017847979628584 net and long/EMA ownership. The new $224.07969060311137 plan uses $6,316.7054858895335 equity; confidence curve, limits, quantity, entry instructions and owned exit settings agree across state/journal/replay. The completed count reaches 2,283 without changing the prior records.
- **Limits:** No qualifying learned boost, selected deferred LiquiditySweep entry or browser interaction occurred. Learned sizing is explicitly disabled in the exposed current setting; recording the completed outcome is a separate observed behavior. The 5% normal cap continues to apply alongside the loaded 7.5% absolute/25% aggregate limits; the later natural entry is below those ceilings. Retained bot stderr samples show same-inode shrink, not subsequent regrowth; historical messages are excluded, so no blanket zero-error claim. Other services have fresh process/source/environment evidence rather than exported in-memory snapshots. Raw account-bearing evidence remains private.

### December 24 — Which account period and baseline does the header report? (OBS-016, OBS-017)

- **Operator question:** Is the displayed gain/loss the saved account's total result, does it use the current account baseline, and what happens when a snapshot is unavailable?
- **Producer/consumer:** StateManager account equity and saved `initialBalance` -> explicit `totalPnL`/closed-trade statistics -> relay-owned `state_update` -> actual Socket -> HeaderStrip headline, counts and connected loss display.
- **Correction/evidence:** [Bounded execution and browser packet](../../2026-12-24/header-pnl-truth/README.md) reproduces the public "session" mislabel and a retained-browser baseline turning a loss into a gain in isolated actual code. The reviewed correction consumes the explicit current values, displays "since start", and clears missing/browser-disconnected figures. Independent actual production paths cover eighteen scenarios; the delivered header also passes eight author observations. Actual public Chromium receives the exact reviewed header on initial load, natural update and reload, without a source override; dollars, percentage, baseline, count and loss band agree with the account frame. The rendered before/after header was visually inspected; 200/no-store and no page exceptions were observed. Four unchanged process identities and config/credential fingerprints establish that no restart or settings mutation was used.
- **Existing numbers:** Header display bands 20%/50%, capped at 100%, remain unchanged and explicitly are not execution permission or a session loss limit. Their ownership is recorded in the [running values sheet](../../2026-12-10/provisional-values-register/README.md). No trading value was selected.
- **Bot-disconnect follow-through:** Trey subsequently approved the [existing server/header notification repair](../../2026-12-24/header-disconnect/README.md). The relay publishes the disconnected owner; the header clears that owner's figures and waits for a replacement snapshot. Ten author observations and eleven independent real-WebSocket cases establish the bounded lifecycle. Source `dad3177d` was pushed and the relay activated. [Actual public-browser proof](../../2026-12-24/header-disconnect/browser-verification.json) observes the bot-close at 06:25:31 UTC, unavailable account figures/WAIT with the dashboard still connected, and fresh replacement-owner values about three seconds later; a subsequent natural snapshot also matches. Reviewed bytes were served without override, with no page errors. One viewer socket opened and zero closed. Saved position/records and config/credential identity were preserved. Separate posture/status lights, other panel lifecycles and silently connected stalls are outside this result; unconditional freshness, real broker fills, profitability and full dashboard/Stop-3 acceptance are not claimed.


### December 24 — Observation-only native frame explanation (OBS-003)

- **Operator question:** Was this native candle received, and why did its timeframe not trigger entry evaluation?
- **Authoritative path:** Runner's configured observation/evaluation membership -> `CANDLE_OBSERVATION_ONLY` with `configured_for_observation_not_entry` -> existing relay/Socket -> Live Report trace and scope metadata.
- **Evidence:** [Bounded before/after packet](../../2026-12-24/observation-trace-display/README.md). Natural public-browser BTC-USD 30m/1d events reproduced the false unmapped/action-required message. Actual Socket/panel execution retains exact reason/scope and checks eight before/after cases, including unknown/missing events and explicit operator-action warnings.
- **Customer-visible proof:** [Natural public-browser receipt](../../2026-12-24/observation-trace-display/browser-after.json) at 07:00:36 UTC observes both native frames with the correct explanation, no remediation warning and unchanged source/configuration identity. The actual visible trace screenshot was inspected. Independent producer-to-consumer execution found no actionable defect. This four-line correction and its receipts form one atomic delivery. No frame configuration, producer, strategy rule, value or trading behavior is changed. Other strategy nonfiring explanations remain separately tracked in original Stop 3 item 7.


### December 24 — Does measured zero ATR obey the customer's minimum? (OBS-007, OBS-013, OBS-022)

- **Operator question:** Did an entry candidate pass the actual configured ATR minimum, including zero, and can I see why it was rejected?
- **Authoritative path:** IndicatorEngine ATR -> StrategyOrchestrator's existing global/strategy/timeframe minimum -> filtered candidate -> TradingLoop autopsy, signal_analysis, bot_thinking and strategy_stack. The existing customer filter and minimum controls remain the owners.
- **Executed evidence:** [Before/after and real isolated Save](../../2026-12-24/atr-zero-repair/README.md) and [independent pinned-source review](../../2026-12-24/atr-zero-review/README.md) reproduce the zero bypass and corrected HOLD. Positive floor rejects measured zero; zero floor permits zero; disabled stays disabled; threshold precedence, equality, ordinary positive ATR and exact rejection fields are preserved. Independent review executed both directions with actual indicators and EMA.
- **Limits:** Source and isolated consumer proof, with source delivery accompanying this entry. Actual paper activation/browser observation remains pending. A valid isolated period-one trigger is not an observed incident under host period fourteen. Existing unavailable/invalid ATR skips this filter and is represented as unknown, not a measured zero. No new configured number, calibration claim, broker fill or whole-item-6 acceptance; the separate volume requirement remains open.


### December 24 — Can the displayed volume profile be trusted as measured volume? (OBS-006, OBS-010, OBS-013)

- **Current finding:** [Executed measurement report](../../2026-12-24/measurement-closeout/delivery/REPORT.md) shows invented weight from zero/unavailable volume and stale current profile authority after an invalid rebuild, with actual EMA ranking consequences. This disproves acceptance of that contract for the captured source; it is not a claim of a current broker loss or of a delivered repair.
- **Path:** Object normalization / CandleHelper -> VolumeProfile current levels -> StrategyOrchestrator ranking. The [actual backfill contrast](../../2026-12-24/measurement-closeout/delivery/SCOPE-PROPOSAL.md) distinguishes fabricated object zero from canonical unavailable volume at recovery admission.
- **Limit/decision:** No volume source changes. Correcting upstream missing-data preservation affects candle-admission behavior and requires Trey's scope decision. A profile-only change would leave that requirement incomplete. All source identities, ordinary contrasts and earlier fixture attempts are retained in the compact archive; full live transport, browser and recovery consequences are not claimed executed.


### December 24 — Was a learning write retained at the configured capacity? (OBS-007, OBS-010, OBS-021)

- **Operator question:** Did this observation or completed outcome remain in the learning bank, or did configured capacity refuse it?
- **Owner/consumer:** UnifiedPatternMemory status/recency pruning and mutation acknowledgment -> actual TradingLoop observation readback / EnhancedPatternRecognition / OrderExecutor completed-outcome recording. The existing output now exposes `reason=pattern_capacity`, scoped signature and limit, and successful-write counters do not advance for an immediately discarded record.
- **Evidence:** [Author rank and real-caller packet](../../2026-12-24/learning-boundary-closeout/pruning-repair/README.md), [original independent blocker](../../2026-12-24/learning-prune-review/delivery/ORIGINAL-VERDICT.md), and [revised actual-caller review](../../2026-12-24/learning-prune-review/delivery/REVISED-VERDICT.md). Promoted rank zero survives; discarded observations no longer abort analysis; discarded outcomes produce the existing rejection instead of success. Admitted writes, status/age/recency order, save/reload and configured consumers are checked in isolation.
- **Limit:** Source/isolated evidence with this delivery; paper activation is pending. The receipt currently exists in operator logs and return values, not a newly demonstrated dedicated customer dashboard notice. Retained now is not permanent/crash-durable storage. L-01 feature matching and existing original custody requirements remain open. No actual historical lost promoted record, forced production cap event or profitable boost is asserted.

### December 24 — Activated measurement and retention evidence (OBS-007, OBS-010, OBS-021)

- **Question:** Is the reviewed code actually running, do ordinary learning observations continue at capacity, and can the customer see why the ATR filter rejected a candidate?
- **Actual surface/path:** Activated StrategyOrchestrator/UPM -> natural paper TradingLoop -> authenticated websocket -> actual public customer heatbar. The [runtime packet](../../2026-12-24/measurement-learning-activation/README.md) joins source/process/config identity, preserved saved position/completed economics, natural pruning plus successful observation, and received 1m/5m/15m ATR reasons to rendered DOM/tooltips and an inspected screenshot.
- **Proof level:** Actual paper runtime and ordinary public-browser presentation. Source `a70a04a0` includes separately reviewed ATR `ec4e4d4b` and retained-write `a70a04a0`. Settings and learned-sizing enablement were unchanged. Zero-ATR and full-promoted-bank refusal remain isolated source execution; neither was injected into production.
- **Limits:** No new dedicated capacity-refusal UI, real broker fill, natural learned-size boost, historical restoration or full learning acceptance. Three prior symbol halts remain. The independent receipt check corrected stale-preflight wording and preserved both relay and bot stdout continuity gaps; source/runtime/customer claims remain separately bounded.

### December 24 — OGZTPO offered-control truth (OBS-007)

- **Question:** Do the Two-Pole Oscillator settings offered to the customer reach the registered strategy?
- **Path and correction:** Canonical OGZTPO settings → ConfigLoader descriptors/Save → control-panel settings view; integration `update().signal` → registered strategy. Five vote-only controls and orphan `getVotes()` are removed at their owners because no active strategy consumed them. Remaining controls and values are preserved.
- **Inspection/evidence:** [Executed complete-method comparisons](../../2026-12-24/tpo-control-removal/delivery/REPORT.md) and [independent Save/strategy review](../../2026-12-24/tpo-control-removal-review/delivery/VERDICT.md) demonstrate 35→30 descriptors, rejection without mutation of removed keys, working retained Save/reload and unchanged long/short/no-entry outputs. Customer absence after activation is still pending in this source-delivery entry.
- **Limits:** This does not certify every strategy control or make tuning numbers profitable. Replay exits are not completed; runtime and customer-visible proof remain separate. Original optional MADynamicSR meaning and full nonfiring explanations stay open.

### December 24 — Two-Pole customer control removal observed after activation (OBS-007)

The [actual public-browser receipt](../../2026-12-24/tpo-control-activation/README.md) supersedes the activation-pending limit in the preceding TPO source entry. Source `df3b4e0b` is loaded; the real settings response and DOM contain 30 OGZTPO fields versus the captured former 35. All five inactive vote fields are gone; every remaining descriptor/value matches. Screenshots and received-frame/served-source identities are retained. No live Save, natural TPO fill, completed exit or profitable calibration is claimed. Other strategy controls remain subject to their existing original dispositions; this is not blanket acceptance.

### December 25 — Why did a strategy never become a candidate? (OBS-006, OBS-007, OBS-013)

- **Operator question:** Did the strategy produce no setup, report unavailable data, or propose a trade that failed the existing confidence minimum? What score and reason were actually reported?
- **Owner/consumer:** Actual strategy return -> StrategyOrchestrator registration/collection `nonCandidateResults` -> TradingLoop autopsy and entry ledger, signal_analysis and bot_thinking -> current confidence heatbar and legacy strategy HUD. Reporting-only records stay outside selection.
- **Executed evidence:** [Nineteen actual-method before/after pairs](../../2026-12-25/strategy-nonfiring-reasons/README.md) cover six confidence-threshold siblings, ordinary entries, directions, named no-signal and genuinely absent reasons. Saved position/journal retain a mixed-competition rejection. [Independent execution](../../2026-12-25/nonfiring-review/delivery/VERDICT.md) covers nine contrasts and both complete frontend consumers. The first draft's score-unit error was corrected before source delivery; exact fraction provenance is retained.
- **Surface and limit:** REJECTED carries measured score/reason; NO CANDIDATE does not invent zero; an absent producer reason is explicitly identified. Actual public before receipt shows the prior unexplained zeros. New-backend activation/customer after proof is pending at source delivery. This does not establish complete internal reason coverage, legacy container availability, every strategy control or profitability. Original Stop 3 item 7 remains partial.

### December 25 — Explanation activation and actual display limits (OBS-006, OBS-007, OBS-013)

[Actual paper/customer receipts](../../2026-12-25/strategy-nonfiring-reasons/runtime/README.md) supersede the preceding source entry's activation gap: backend `7f203581` is loaded, fourteen natural noncandidate rows join to received owner/status/reason, and MADynamicSR's `trend_slope_flat` is retained in its row's tooltip text. The other supplied absences remain honestly unknown. The screenshot revealed wrapped/clipped status text; the same heatbar's CSS now keeps text on one line and supports horizontal scrolling. Actual 1920/1280/390px comparisons preserve fifteen rows, remove measured clipping/wrapping and reach the final row. Payload/DOM correctness and readability are separate recorded checks.

The exact legacy consumer is served, but the existing legacy page removes its target container; no natural legacy HUD render is claimed. Isolated before/after still proves its consumer semantics. Bot/relay stdout shrink gaps prevent complete-window claims. Only the paper bot restarted, the saved BTC custody and 2,328 completed records were preserved, and canonical settings did not change. This establishes this explanation delivery, not complete per-strategy internal reasons or whole Stop 3 acceptance.

[Independent actual-page layout review](../../2026-12-25/heatbar-layout-review/delivery/VERDICT.md) separately confirms exact served source, readable labels at 1440/768/390px and horizontal wheel access to both ends. At 320×700 an unchanged floating TRAI button overlaps part of the bar; that existing surface limit remains recorded rather than included in an all-screen usability claim. The CSS changes no score/status/reason computation.

### December 25 — What the five MASR trend controls actually change

- **Operator question:** Does a saved trend control require alignment, change ranking, or alter the underlying setup?
- **Owner/consumer evidence:** [Executed control packet](../../2026-12-25/masr-control-effects/README.md) joins actual ConfigLoader descriptors/Save/frozen snapshots/reload to retained MADynamicSR slope decisions and native-MTF orchestrator ranking. The two slope controls change and restore setup eligibility. The hourly switch enables a ranking penalty with a minimum-score floor; the four-hour boost only applies to aligned one-hour entries.
- **Surface/limit:** The existing customer settings view exposes these five controls. The “require hourly trend alignment” label currently overstates its effect: conflicting-hour single candidates remain selected. The legacy trendGate key is absent from the view and its Save is rejected. This is isolated actual-method evidence with explicit source identities, not a browser Save or running-owner reload; the wording-versus-eligibility decision remains with Trey. No new control, calibration or production behavior was introduced.

### December 25 — Independent verification of what the existing receipts establish (OBS-006, OBS-007, OBS-010, OBS-013, OBS-016, OBS-021, OBS-022)

- **Operator questions:** Are the earlier fixes still supported by current execution? Which measured inputs affect ranking, which strategy explanations are absent, and does a retained learned outcome mean it is already saved to disk?
- **Evidence:** [Two independently frozen current-code passes and reconciliation](../../2026-12-25/stop3-independent-closeout/README.md) retain all eight original Stop 3 requirements. The authoritative owner/consumer traces cover actual startup, strategy, selector, executor, state/journal/replay, bank and dashboard payload/consumer paths with declared synthetic seams. The parent separately reopened the outputs and loaded-source identities; this is not another fresh public-browser or production activation claim.
- **Current distinctions:** VolumeProfile invents weight for zero/missing volume and can retain stale levels; both lanes demonstrate ranking consequences, not a winner flip or loss. Supplied strategy reasons now survive transport; some producers still provide none. Populated-bank reporting can still expose unavailable counts and omit historical-score meaning. Completed sizing correctly counts breakevens; legacy nonflat statistics and detector occurrences must not be presented as the same population.
- **Custody/meaning limit:** Memory retention acknowledgments precede scheduled saving. Explicit save/cold reload works; an injected save failure is absent from the population-health response. Controlled labeled-feature matching and malformed saved records remain bounded evidence, not claims of a wrong ordinary match or real-bank corruption. Learned sizing is disabled; learning itself is not globally disabled. No new visibility mechanism, gate, configuration or durability guarantee was introduced.
- **Inspection surface:** Follow the existing [eight-item disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md) to the named commands, complete outputs and preserved earlier natural paper/customer receipts. Their dates, missing events, legacy mounting limit and other stated surface limits remain explicit. This update catalogs verified knowledge and gaps; it does not certify whole-stop acceptance or publish marketing claims.

### December 26 — Can current profile levels be distinguished from unavailable or historical levels? (OBS-006, OBS-010, OBS-013)

- **Operator question:** Is the strategy's volume-profile boost supported by current measured volume, and can an unavailable window leave old levels in use?
- **Candidate owner/consumer evidence:** [Current item-6 packet](../../2026-12-26/volume-measurement-repair/README.md) executes VolumeProfile -> actual decision/ranking consumers. The uncommitted candidate exposes `available`/`reason`, removes current levels for zero or invalid input before normal cadence, retains previous levels explicitly as historical, and restores authority when valid input returns. Independent execution identified a highest-price histogram omission; the corrected owner allocates that candle to the final bin and passes the bounded independent follow-up review.
- **Inspection surface:** The retained fixture outputs show the actual profile DTO, configured ranking effect and source identities. Existing production capture at `TradingLoop.captureDecisionInput` and the orchestrator's attributed volume-profile score change are the traced consumers. No new customer panel is claimed. Histogram `totalVolume` remains the existing weighted sum, not the raw broker-volume sum.
- **Limits:** These are isolated candidate observations only. Upstream missing-volume erasure remains pending the admission decision, and no commit, runtime activation or actual-browser result is claimed. The live product must not yet be advertised as having completed this capability. No canonical value or calibration changed.

### December 29 — Measured volume survives intake and affected-symbol recovery (OBS-006, OBS-010, OBS-013)

- **Operator question:** Is a volume number actually measured, does an invalid broker value leave the symbol active, and does a profile boost use valid current evidence?
- **Owner/consumer path:** Active Alpaca/Kraken REST/native conversion -> shared `normalizeVolume`/CandleHelper -> runner native/hydration or CandleProcessor fixed-range gap owner -> existing symbol quarantine/flatten/reconciliation; valid candles -> VolumeProfile -> actual TradingLoop capture/orchestrator score attribution. Measured zero is preserved; an all-zero window has no usable profile distribution.
- **Executed evidence:** [The complete intake packet](../../2026-12-29/volume-intake-repair/README.md) retains fourteen native invalid-volume contrasts, six ordinary/zero contrasts, twenty actual active-broker REST conversions, profile/actual EMA checks and unchanged price-time response. Independent review caught a gap path that retried without quarantining; its frozen rejection and corrected affected-only close/ordinary contrasts remain visible. No configuration value changed.
- **Inspection surfaces:** Existing profile DTO `available`/`reason`, current versus explicitly previous levels, attributed `volume_profile_boost`, symbol data-halt/recovery traces and the exact retained outputs. The real chart's incoming candle volume, store and histogram series are separately joined in the customer-browser receipt; source activation/customer-after verification is still pending at this source-delivery stage. There is no newly added volume-profile panel.
- **Limits:** Fault/recovery, zero-window, bin-allocation and score comparisons are synthetic isolated execution with declared seams. They establish the mechanism and do not claim an observed bad live broker feed, a live-money fill, calibrated weights or whole Stop 3 acceptance. The existing weighting formula still makes histogram totals weighted values. Actual runtime results will be appended after the authorized paper activation.

### December 29 — Actual activated volume reaches the customer's chart (OBS-006, OBS-010, OBS-013)

- **Operator question:** After loading the repair, does the visible candle-volume series preserve the broker measurement, and did the paper position/history survive activation?
- **Producer/consumer and inspection surface:** Incoming BTC-USD/1m candle -> actual dashboard chart store -> Lightweight Charts histogram series on the authenticated public dashboard. [The runtime packet](../../2026-12-29/volume-intake-repair/runtime/README.md) records three post-activation numerical joins followed by thirty additional matching updates, exact served panel hashes and two natural decision frames. The existing emitted configuration proof names paper mode and its canonical source; private state comparisons retain the saved BTC position and 2,394 prior completed records.
- **Dated evidence:** Source `96dd9001`, one paper-bot restart at 23:12 UTC, browser observations through 23:14:05 and final source/custody/process capture at 23:15:22 on December 29. The independent follow-up checks stored underlying artifacts; it is separate from the author's actual live browser observation. The startup and failed helper-attempt receipts are retained.
- **Limits and surfaced issue:** Updates are not distinct candle/trade counts. A current HOLD and its existing filter explanations were observed; a natural volume-profile boost was not. Exact zero/invalid/profile/bin/recovery behavior remains isolated proof, not a live bad-feed experiment or profitability claim. No new customer panel or configuration value. TRAI initialization returned HTTP 401 `invalid_api_key`; the credential file is unchanged, and these chart/decision receipts do not claim that provider works. Every original Stop 3 requirement remains in the existing disposition.

### January 1 — Which existing requirement kept this strategy from proposing an entry? (OBS-006, OBS-007, OBS-013)

- **Owner/consumer path:** The built-in strategy owner supplies its actual warmup, measurement, trend, threshold, session, setup or confirmation reason. Existing registrations preserve directionless `evaluation` records into `StrategyOrchestrator.nonCandidateResults`, `TradingLoop`'s `signal_analysis` and `bot_thinking.strategy_stack`, then the existing heatbar status/tooltip.
- **Inspection surface:** Actual public `unified-dashboard-v2.html` confidence heatbar; corresponding received decision payloads and retained candidate/position/journal receipts. A no-entry explanation is distinct from a candidate confidence or a winner rejection.
- **Dated evidence:** [January 1 packet](../../2027-01-01/strategy-producer-reasons/README.md) records actual public-before missing reasons, 49 paired decision-to-record cases and 157 retained reason-bearing payload rows, plus owner-level contrasts with unchanged candidates/state. Independent pinned Astra execution is clean within its stated bounds. Source delivery follows; actual customer-after proof is still pending at this source checkpoint.
- **Limits:** Synthetic pipeline execution does not establish all market inputs, real exchange fills or profitability. Disabled MarketRegime remains an isolated contrast; observation-only calls keep their existing behavior. Legacy mounting, MASR control meaning and the rest of item 7 retain their explicit disposition. No value or customer control changed; the provisional-values register remains intact.

### January 1 — Producer reasons observed on the actual customer heatbar

- **Question and result:** Why did this strategy not propose an entry? After source `37d56d41` was loaded at 11:09:39 UTC, the actual dashboard received 26 explained no-candidate rows across two fresh frames; ten previously missing owners matched the same symbol/timeframe/account scope. Exact incoming reason/status -> served heatbar title/status joins are retained in the [runtime packet](../../2027-01-01/strategy-producer-reasons/runtime/README.md).
- **Inspection:** Public `unified-dashboard-v2.html`, existing confidence heatbar. Examples identify the actual RSI threshold, missing BreakRetest setup, TPO warmup and configured session requirement. Paired masked/canonical rows are not distinct owner counts. Served source and no-store match; no synthetic frame or settings change.
- **Limits:** The actual natural window supplements the independent/source pipeline proofs; it does not cover all future conditions, optional disabled strategies, real fills, profitability or the legacy page. Existing session/threshold values are displayed, not recalibrated. TRAI still has its separately recorded authentication error. All original disposition limits and the provisional-values register remain intact.

### January 1 — Does received history actually warm the strategy? (OBS-005, OBS-006, OBS-007, OBS-010)

- **Question/path:** REST hydration -> CandleProcessor working history -> registered strategy -> scoped TPO oscillator history -> no-entry reason -> actual customer heatbar. A filled working buffer and an honest reason do not establish strategy readiness.
- **Dated evidence:** [TPO warmup investigation](../../2027-01-01/tpo-history-warmup/README.md) joins retained startup counts (including 576 BTC-USD/15m candles) with the actual 1m TPO `1/30` reason. Independent isolated production execution supplies 250 fifteen-minute candles but records one owned sample; sequential history reaches readiness. Identical pre-explanation source behavior establishes that the explanation exposed an existing consumption gap.
- **Limits/status:** Reproduced and unrepaired. Actual browser observation and isolated fifteen-minute execution are distinct evidence classes. No new panel, setting, production edit, restart, whole-strategy certification or assertion about missed trades. The existing disposition's item 4 retains the corrective work; item 7 retains explanation-delivery credit.

### January 1 — History availability versus strategy-owned readiness (OBS-005, OBS-006, OBS-007, OBS-010)

- **Question:** Did valid historical candles actually initialize the strategy's oscillator/setup state, or merely fill a shared buffer?
- **Path:** Native REST/cached history -> CandleProcessor working/retained frames -> registered scoped strategy owner -> current candidate/no-entry explanation -> existing decision payload and customer heatbar. Historical observation does not dispatch historical entries.
- **Evidence:** [Causal-family inventory](../../2027-01-01/history-consumption-family/README.md) retains sixteen-owner source mapping, eight demonstrated stateful consumption gaps and actual intake contrasts. [TPO candidate proof](../../2027-01-01/history-consumption-family/tpo/README.md) checks cold history, current updates, incremental recovery and owner scoping against existing chronological behavior. The unused runner-level TPO is removed and module health refers to the actual registered owner.
- **Status/limits:** Independent review, separate owner deliveries and final actual paper/customer proof remain pending at this entry. No new UI or instrumentation, strategy values, market calibration, profitability claim or whole-Stop-3 acceptance. The existing provisional-values register is unchanged.

TPO source checkpoint: independent executable review of tree `124e41d9371b523fe933b0e04e3636a9d35b523a` is complete and clean within its recorded scope. The first review reproduced a supported delayed REST interior-gap omission; corrected execution consumes all 102 supplied observations while preserving live age 73. Original failure and final source hashes remain in the family packet. TPO delivery does not close the seven sibling repairs or the still-pending actual paper/customer activation. No original requirement is waived.

### January 1 — Native history now initializes the observed strategy (OBS-005, OBS-006, OBS-007, OBS-010)

- **Operator question:** After restart, is the strategy actually calculating from the history already received, rather than waiting for new candles to rebuild its state?
- **Producer/consumer path:** Native REST/cached history -> CandleProcessor -> existing scoped strategy owner -> current candidate/reason -> TradingLoop decision payload -> existing served confidence heatbar. Eight stateful owners are corrected and independently reviewed; earlier historical observations cannot dispatch historical entries.
- **Inspection and dated evidence:** [Actual paper/customer packet](../../2027-01-01/history-consumption-family/runtime/README.md), January 1 at 14:09 UTC. The unchanged 30-bar TPO reports `No valid TPO crossover on this candle` 45.018 seconds after process startup. Two natural canonical/masked frames carry 26 no-candidate rows; every reason joins its rendered DOM tooltip. Startup logs separately record seven native timeframe hydrations. Existing settings/state/socket identity, 679 source hashes, canonical configs and saved position/history are reconciled.
- **Proof level and limits:** Independent isolated owner and composed-source behavior, followed by actual paper activation and public-browser observation of the named TPO condition. It is not the literal first decision, a natural fill by each owner, a new dashboard feature, injected live fault, profitable calibration or whole-stop acceptance. Canonical/masked rows are not separate strategies. Genuine missing broker history remains unavailable. Existing TRAI authentication failure is still visible and open. No new parameter; the provisional-values register is unchanged.

### January 1 — Pattern evidence populations and meaning (OBS-010)

- **Operator questions:** How many patterns are retained, how many observations/outcomes has the active bank accepted, and is the displayed score a historical measurement or a trading instruction?
- **Producer/consumer:** UnifiedPatternMemory.getStats -> EnhancedPatternRecognition.getMemoryStats/analyzePatterns -> runner pattern_analysis -> Socket -> existing PatternCard; BacktestRunner prints the same public statistics. The card's selected symbol follows the existing canonical explicit-selection owner. Historical-score meaning and absence of direction authority survive primary/secondary DTOs.
- **Surface/evidence:** [L-08 reporting packet](../../2027-01-01/learning-reporting/README.md) retains isolated owner/gather/display execution, bounded whole-method backtest comparison, independent review and actual before-browser BTC symbol mismatch. The visible card labels stored patterns, cumulative accepted observations/outcomes across all bank scopes, snapshot time, historical outcome score and no buy/sell authority. A detection without an outcome is OBSERVED, not an OPEN trade. Source/activation/customer-after statuses remain separate in that packet.
- **Limits:** Counters are recorded accepted calls, not deduplicated trades or reconstructed migration history; they do not prove save health, durable completion, profitability or calibrated win probability. Existing matching/recipe/restored-input/custody items are not closed by reporting. LiveReadouts' separate last-name-on-disconnect behavior is not certified. The prepared final browser observation must show the natural payload and displayed values agree; a commit alone is insufficient.

January 1, 16:15–16:20 UTC actual observation supersedes the preceding L-08 activation-pending checkpoint: [four natural report/display joins](../../2027-01-01/learning-reporting/runtime/README.md) retain 12 exact population values and four historical-score/no-direction meanings on the public v2 card, including a fresh page/new connection. The coordinator inspected both screenshots. Visible counts were 10,000 retained patterns, 97,279→97,282 accepted observations and 770 recorded outcomes. The initial helper's unobserved old-socket-close assertion remains failed and preserved; separate retained-evidence verification establishes the required new-connection/customer contract, not old-socket closure or a forced bot failure. Source, canonical configuration and selected saved-position custody match the activation receipts. This surface does not establish bank durability, unique-trade populations, profitable/calibrated scores or all learning boundaries.

### January 1 — Was accepted learning actually written to a local snapshot? (OBS-010)

- **Operator question:** Do these counts describe accepted memory or a completed local snapshot, and did the latest write fail?
- **Owner/path:** UnifiedPatternMemory's existing snapshot writer records attempt/success/error code and written counts. `getStats` passes through EnhancedPatternRecognition and the runner's existing `pattern_analysis` to PatternCard. Existing health/OrderExecutor diagnostics name a failed write without changing execution authority.
- **Inspection surface:** The actual v2 card separately labels current in-memory retained patterns/observations/outcomes, local write status, attempt time/error and last-written snapshot time/counts. The saved counts can trail memory until the existing scheduled save. Missing status remains unavailable; new bank/process begins not attempted.
- **Evidence:** [January 1 save-status packet](../../2027-01-01/learning-save-status/README.md) retains actual isolated filesystem failure, recovery, handoff and public-consumer execution, independent review and source pins. Source proof is complete within that scope. Actual paper activation, natural save and browser/disk joins are pending at this source checkpoint.
- **Limits:** Counts are accepted-call populations, not unique trades or profitability. Completed local write/rename does not establish fsync, backup or power-loss durability. No customer control or provisional trading number was added; save interval and all canonical values remain unchanged.

January 1, 18:21–18:29 UTC actual observation supersedes the preceding save-status activation-pending checkpoint. [The runtime/customer/disk packet](../../2027-01-01/learning-save-status/runtime/README.md) records the normal 18:26:40.452 local write, eight natural report/DOM joins and a fresh page/new connection. The actual file and displayed saved receipt agree on 10,000 patterns, 97,494 observations and 772 outcomes while current memory advances to 97,499 observations. Both screenshots were inspected; source/config/process custody and 2,495 prior completed records reconcile. Customers can distinguish accepted memory from the last completed snapshot and see write status/time without an invented durable-growth or pending-record count. Live failure/disconnect, fsync/backup/power-loss durability and whole-learning correctness remain outside this observation.

### January 1 — Does learned similarity compare the same measurements? (OBS-010)

- **Operator question:** Does a similarity score compare RSI with RSI and volume with volume, and is that score different from historical success and trade direction?
- **Owner/path:** FeatureExtractor named normalized coordinates and schema -> UnifiedPatternMemory's two existing lookup paths -> EPR historical evidence / existing qualified-sizing and local TRAI consumers. One comparison uses absolute differences at the same index and the unchanged configured distance scale. No second normalization or cross-index alignment remains.
- **Inspection surface:** Existing settings field `patternMemory.dtwThreshold` is labeled "Pattern memory feature similarity threshold"; its legacy key preserves customer settings. Historical records are named `LEARNED_PATTERN`, with outcome-history meaning and no direction authority. Existing `dtwMatches` is a retained cumulative non-exact-match key, not evidence that time warping still runs.
- **Evidence:** [The coordinate-matching packet](../../2027-01-01/learning-coordinate-matching/README.md) contains baseline/candidate actual extractor, owner, gather and selection executions plus independent review. The controlled near-unit match now scores 0.941358024691358; exact agreement stays 1. The ordinary gather-order contrast prevents the direct-query sizing boost in these changed-key cases. Actual browser/runtime observation is recorded separately in that packet after activation.
- **Limits:** A similarity score is not calibrated win probability or proof that a trade should be taken. Thresholds can still admit the changed vector. Numerical coordinate arithmetic is isolated evidence, not a reconstructed private live-bank comparison; natural counter/report observations have their own limits. No sizing enablement, profitability, durability, recipe migration or whole-learning acceptance is claimed.

January 1, 19:16–19:23 UTC [actual observation](../../2027-01-01/learning-coordinate-matching/runtime/README.md): pushed source `204b2956` is loaded, the public control panel shows the editable feature-similarity threshold at 0.62, and six fresh same-owner/scope reports join the current card across a page refresh. All three screenshots were visually inspected. Customers see historical score and explicit no-direction meaning. Exact-match activity advances by 11; the non-exact counter stays 1076 and no learned-pattern match frame appears. Therefore **natural successful non-exact comparison remains unobserved**; neither historical counter presence nor this UI check supplies live arithmetic proof. No changed-value browser Save or enabled boost is claimed. Source/config/process and saved-position/completed-history custody are joined separately in the packet.

Trey's same-handoff reaffirmation: full disclosure and components saying what they are doing are part of the product scope. Catalog entries must continue to distinguish customer-visible evaluations/reasons/unavailability from developer-only receipts. A successful calculation alone does not close a missing explanation on the actual customer surface.

### January 1 — Indicator setting application versus learned-origin disclosure

- **Operator question:** Does an indicator-period change actually recalculate measurements, and can historical learning identify the settings behind its evidence?
- **Path/surfaces:** ConfigLoader Save/receipt → existing IndicatorEngine retained-history rebuild → FeatureExtractor → observation/outcome memory → gather/orchestrator and existing pattern card. Entry/autopsy configuration fingerprints are a separate existing identity receipt.
- **Evidence:** [L-06 current-code verification](../../2027-01-01/learning-recipe-provenance/README.md) executes unchanged RSI14 and hot RSI14→7; the hot engine agrees with a fresh engine. Existing selection/sizing is unchanged. Existing public scripts retain historical/not-calibrated/no-direction wording.
- **Limits:** Synthetic isolated execution and offline DOM host; no new actual-browser, real-bank or order-effect proof. Per-record indicator recipe is absent, so the customer cannot identify that origin from the current learned evidence. Same schema means layout/normalization, not demonstrated same recipe. The disclosure gap is retained without claiming a new repair or selecting historical eligibility policy.


### January 2 — Which indicator settings produced this learned measurement? (OBS-010)

- **Question:** Did current observation, matched stored vector and retained completed outcomes use recorded indicator settings, or is their origin unknown?
- **Path:** IndicatorEngine snapshot -> FeatureExtractor origin beside the existing definition/schema -> TradingLoop/checker -> memory observation and per-outcome records; saved trade/TradeJournal and learning snapshot preserve origin -> runner Pattern Card payload -> existing public consumer.
- **Surface/evidence:** [L-06 repair and receipts](../../2027-01-02/learning-measurement-origin/README.md) execute supported Save, current/historical disclosure, both-direction outcome custody, journal/memory cold reload and public scripts. Thirty-three selected decision/measurement comparisons are unchanged. The expandable customer section is Measurement origins.
- **Limits:** Independent executable Astra review is complete; source `1e377991` is pushed and activated. The [actual browser receipt](../../2027-01-02/learning-measurement-origin/runtime/README.md) shows six fresh current-origin reports across initial load/reload, matching canonical settings and rendered card. All six have no matched-origin information; natural historical/mixed-origin and new completed-outcome cases remain unobserved. Historical absence is shown as unknown, never inferred. Retained-outcome origin counts are not lifetime coverage; settings disclosure changes neither matching nor sizing. Existing original learning requirements remain accounted for.
