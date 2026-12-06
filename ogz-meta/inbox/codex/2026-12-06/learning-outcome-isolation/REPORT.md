# Learning outcome isolation: where a correct position becomes misleading history

December 6, 2026 UTC (December 5 Pacific). Source: `codex/archive-legacy-env` at `8fc1172c873e926ce79c9f0bb03053d2a9b2911e` plus the ten preserved inherited working-file bodies. Trey requested isolation of the possible outcomes until the responsible path was found. This is a diagnostic delivery; production code, configuration, live state and learned banks were not changed.

## Finding

The accounting owner and the learning owner disagree about what constitutes a trade outcome. StateManager accumulates the position's fills and costs and produces one completed net result. OrderExecutor separately sends each exit's gross price percentage to learning, including partial exits. That record loses executed direction and trade identity. The normal learned query then converts success rate into market direction. These are specific producer/consumer failures, not evidence that the completed-position accounting repair has regressed.

The same partial-outcome behavior was executed through both paper exits and broker reconciliation with a synthetic transport. For pending orders, repeated unchanged cumulative evidence did **not** retrain or reapply accounting; after terminal completion, a repeated reconciliation call took the settled-order shortcut. Distinguish that correct retry behavior from the callable learning writer's lack of trade-ID deduplication.

## Reproduction and boundaries

[RESULTS.json](RESULTS.json) retains all 42 complete case objects, the command, configuration/source identities, four attempt hashes and 53 loaded-source identities. [outcomes.cjs](fixtures/outcomes.cjs) invokes current production methods through `python3 scripts/test-isolated.py`; no production methods are replaced. Fifteen source/config/helper files are hashed before imports. A synthetic dotenv exists only inside the disposable environment, which excludes real credentials, state, banks and broker/network access. Periodic memory timers are disabled in the fixture; persistence is exercised only through its explicit disposable save/reload case.

- 24 method cases isolate direction/result signs, the sample threshold, query identity, repeated writer delivery, feature selection, exact versus fuzzy retrieval, the optional fast path, disposable persistence and the backtest read boundary.
- 12 cases use actual `StateManager.openPosition` and `OrderExecutor.executeTrade` paper exits: long and short full wins, full losses, flat closes, winning positions with losing final legs, losing positions with winning final legs, and gross wins that become net losses after an explicit synthetic entry expense.
- Six cases use actual executor submission, reconciliation, fill accounting and learning with a synthetic broker transport: long/short full fills, long/short cumulative partial fills and long/short fills observed one day after their event time. Reconciliation is called again after each observed state. Pending-state repeats reread unchanged cumulative evidence; terminal-state repeats return through the settled-order shortcut without another broker read.

The clock, position-entry records and exit decisions are supplied by the fixture. For the paper cases, the supplied quote compensates for the unchanged configured slippage so the actual simulated fill has the explicitly specified price. Complete signal generation, winner competition, sizing, automatic exit decisions, journal/dashboard delivery, real broker behavior, live-bank contents and actual monetary loss are not established. The registered CandlePattern evaluator is executed directly in the memory cases; its result is a candidate, not proof that a trade would be selected or submitted. This is a finite branch/outcome matrix, not an exhaustive enumeration of arbitrary market inputs or the entire learning module.

The first attempt stopped after 29 case records because the synthetic entry-fee setup omitted the saved broker-order progress required by StateManager. It was a fixture precondition failure. The setup was corrected using the real `saveBrokerOrder` method and a matching synthetic execution receipt; the fixture's missing log callback was also supplied as an in-memory output collector. The second run completed all 36 initial cases. The third added four broker-route cases and completed all 40. After the independent source review identified a delayed-reconciliation timestamp mismatch, the fourth added mirrored delayed-event cases and completed all 42. Each run took about one second. Raw logs remain in the private local evidence directory; their hashes are published. No timeout or early-stop acceptance is claimed.

Expected limitations visible in the successful run include an absent dashboard socket and low-quality warnings from PerformanceAnalyzer for deliberately sparse synthetic entry records. No dashboard or performance-quality acceptance is inferred from this probe. The broker cases attach no journal bridge and retain their undelivered receipt queues; their scope is accounting and learning, not journal delivery.

## Observed outcome matrix

| Isolated case | Observed result | Meaning and limit |
| --- | --- | --- |
| Ten positive long outcomes / ten positive short outcomes | Both yield a CandlePattern buy candidate with confidence `1`; stored outcomes have no direction | Profitability is being converted into direction. `1` is the observed score, not a validated win probability. |
| Ten negative long outcomes / ten negative short outcomes | The learned query returns sell with confidence `0`; CandlePattern returns no candidate | These cases do not establish sell orders. |
| Ten flat outcomes, either direction | Zero wins/losses, ten retained outcomes; insufficient-data score `0.5`, hold candidate | Flat outcomes are not included in the minimum's wins-plus-losses count. No flat-outcome policy change is inferred. |
| Nine positive short outcomes | Insufficient-data score `0.5`, hold candidate | Confirms the configured ten-result boundary. |
| Query same features while changing only direction or only strategy | Same learned statistics and confidence `1` | Those supplied fields do not filter the history. |
| Change only symbol, timeframe, account or execution mode | No matching result | These existing scope boundaries work in this matrix. Broker/class alternatives were source-inspected, not independently executed here. |
| Deliver the same trade ID ten times directly to the outcome writer | Ten learning samples and a buy candidate with confidence `1` | Callable-writer risk. It is not proof that production retries actually deliver duplicates. |
| Keep the winning candidate fixed; reverse two supplied pattern entries | Writer records whichever valid feature vector is first, even when it is the losing candidate's vector | Actual evaluator and writer exercised with two actual extractor layouts; full live pattern assembly was source-traced, not executed. |
| Change the feature signature while preserving its normalized shape | Actual DTW counter increases, exact counter does not; successful-short history still yields buy | Confirms fuzzy retrieval takes the same direction-producing path; this is stronger evidence than the `DTW_MATCH` label alone. |
| Query a different feature-vector length | No result | The length boundary works; it does not distinguish different equal-length schemas. |
| Ten outcomes and zero/two/ten observations through optional fast path | Hold at zero observations; confidence `4.6` and a displayed 500% win rate at two; confidence `1` at ten | It divides wins by observation count. Direct optional-method result only; the normal caller does not set the fast-path flag. |
| Save and reload a disposable bank | Winning-short history still yields buy | Persistence does not restore discarded direction. No real bank was touched. |
| Switch the disposable memory to backtest scope | Decision reads disabled; query null; evaluation hold with confidence `0` | Preserves the existing harvest-only rule. A normal backtest does not validate this learned paper/live decision path. |
| Paper long/short full win, loss or flat | One completed position and one gross-percentage learning result | Gross and net coincide in these zero-fee controls. |
| Paper long/short: 6 units at +10%, 2 at +5%, 2 at -10% | Account and completed position correctly show **+$50 / +5%**; learning records **three outcomes: +10%, +5%, -10%** | Learning already has samples while 4 and then 2 units remain open. The completed winner is treated as two wins and one loss. |
| Paper long/short: 6 units at -10%, 2 at -5%, 2 at +10% | Account and completed position correctly show **-$50 / -5%**; learning records **-10%, -5%, +10%** | The completed loser is treated as two losses and one win. |
| Paper long/short: $1 gross gain, explicit $2 synthetic entry expense | Account and completed position correctly show **-$1 / -0.1%**; learning records **+0.1%, win** | Proves the gross/net disconnect without changing any fee configuration or adding stock fees. This is a synthetic expense boundary, not a claim about current stock charges. |
| Broker long/short full fill | One completed position and one learning outcome | Same completion owner as paper. Only the transport is synthetic. |
| Broker long/short cumulative fills 6, 8, 10 units | One +$50 position; three learning outcomes +10%, +5%, -10% | Incremental broker execution has the same partial-sample defect. |
| Repeat reconciliation after each observed broker state | Accounting, remaining quantity, completed count and memory remain identical; one submitted order | Pending orders reread unchanged evidence; terminal orders use the settled shortcut. These repeats produced no duplicate orders or learned samples. |
| Long/short fill observed one day after its broker event time | Completed-position close time preserves the event; learned-outcome timestamp is exactly 86,400,000 ms newer | Delayed reconciliation makes old outcomes appear newly occurred to the decay calculation. |

## Exact source owners

| Stage | Source evidence | Responsibility |
| --- | --- | --- |
| Completed-position economics | `core/StateManager.js:238`, `:3756`, `:3829` | Accumulates fill economics and produces the net record only when there is no active remainder. The matrix reconciles each paper completed record against account realized P&L. |
| Paper exit result | `core/OrderExecutor.js:4669`, `:4701`, `:5294`, `:5324` | Builds a gross price-percentage result for the current exit leg. |
| Learning dispatch | `core/OrderExecutor.js:4822`, `:5059`, `:5439`, `:5692` | Calls learning after applying each fill, without requiring completed-position ownership or consuming its net result. |
| Broker fill increments | `core/OrderExecutor.js:227`, `:256` | Each positive cumulative fill delta enters the same completion method. Zero delta skips that completion; already-settled orders return earlier (`:221`). Both controls avoid repeated learning in these cases. |
| Feature and identity writer | `core/OrderExecutor.js:2075`, `:2120` | Chooses the first available feature vector, not the winning setup; outgoing history omits direction, trade ID and frozen recipe/policy identity. |
| Pattern array and candidate ownership | `core/TradingLoop.js:1999`, `:2027`; `core/StrategyOrchestrator.js:1641` | The supplied array can contain named-candle/core-extractor features before learned-pattern features; CandlePattern independently selects by confidence. Both extractors produce nine components with different meanings. |
| Memory writer | `core/UnifiedPatternMemory.js:319`, `:355`, `:1047` | Counts the supplied gross sign, omits direction/ID, and copies the percentage into both P&L fields. Direction/strategy do not participate in its scoped feature key (`:937`; `core/PatternScope.js:48`). |
| Normal retrieval | `core/UnifiedPatternMemory.js:399`, `:435`, `:1137` | Exact and fuzzy confidence feed the same profitability-to-direction conversion. The checker carries this into the candidate (`core/EnhancedPatternRecognition.js:407`). |
| Optional retrieval | `core/EnhancedPatternRecognition.js:605`, `:626`; `core/UnifiedPatternMemory.js:303`, `:1097` | Optional fast path uses observation count as the outcome denominator and average P&L for direction. No fast-path execution by the normal live caller is claimed. |
| Outcome event time | `core/OrderExecutor.js:3975`, `:2125`; `core/UnifiedPatternMemory.js:357`, `:541`, `:1060` | Execution preserves broker event time; learning replaces it with processing time and uses that timestamp for confidence decay. |

## Coherent repair boundary

Use the existing completed-position accounting owner to supply the learning outcome once the position is actually complete, with net economics, event time and durable position identity. Partial fills must continue to update accounting and exit receipts; they must not masquerade as independent completed positions in learned history. Preserve the entry's actual strategy, executed direction and explicitly identified feature recipe through the existing writers and readers. Do not introduce another P&L calculator, money-path wrapper or independent sizing controller.

The independent source review also identifies a recovery gap: accounting saves its fill/progress before the later learning call, while saved broker receipts retry journal delivery rather than learning (`core/StateManager.js:3940`; `core/OrderExecutor.js:190`). Memory persistence is periodic (`core/UnifiedPatternMemory.js:254`). An interruption between these owners can leave an outcome unlearned or not yet saved, with no new cumulative fill delta to retrigger it. This is a source-supported gap, not an executed crash simulation. The repair must make outcome delivery accountable and idempotent at this existing boundary; adding only a final-fill check would not resolve it. No new recovery framework is selected by this report.

The writer and query must agree on what is being evaluated. A success ratio cannot establish market direction. The outstanding choice remains whether history qualifies the originating strategy's existing directional setup or acts as a separate directional candidate. The recommended contract is the former, but it has not been implemented or silently adopted. Ordinary sizing-cap basis and boost eligibility also remain unresolved.

Previously stored records with missing identity must remain preserved and explicitly unqualified; reconstruct only from authoritative correlated receipts where available, never by guessing direction or discarding banks. The scope of affected real history is unknown because this investigation did not inspect it. Backtest harvest-only behavior must remain intact. The optional fast path needs the same contract if retained, but its synthetic denominator result does not justify claiming it caused a current live trade.

## Independent review and delivery status

A fully aligned independent Astra reviewer received one neutral source-first question about partial/completed exit outcomes and their identity, with no author diagnosis or fixture results. The parent verified all 39 unchanged alignment identities and the refreshed current-context reads before releasing the assignment. Source-first findings and subsequent artifact reconciliation are recorded in [REVIEW.md](REVIEW.md).

This packet identifies and reproduces defects; it does not deliver a production repair, prove real-world losses, change the learning policy or close Stops 3/4/9. No paid Mercury call, PM2 operation, branch change, real order, bank migration or Jest suite was performed. The detailed changelog and the central walk index link this evidence so the next repair does not restart the investigation.
