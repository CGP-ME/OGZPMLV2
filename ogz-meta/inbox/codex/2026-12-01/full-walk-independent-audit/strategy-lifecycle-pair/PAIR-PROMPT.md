# Independent complete strategy lifecycle investigation

This is the identical technical assignment for two independent Astra Max investigators. The parent releases it only after checking each investigator's full alignment receipt. Each investigator must discover the implementation and reach their own conclusions. Do not read the other investigator's output, earlier reports, architecture narratives, repair plans or changelog before freezing your independent result.

Work in `/opt/ogzprime/OGZPMLV2` on the existing `codex/archive-legacy-env` branch. Agent `strategy_lifecycle_a` owns this directory's `a/` subdirectory; `strategy_lifecycle_b` owns `b/`. Persist your alignment receipt there before technical investigation. All other research permissions and isolation requirements from the alignment dispatch remain in force. The parent coordinates, reviews and delivers; you own research only.

## Whole-topic objective

Determine what every actual strategy does and whether its complete path implements Trey's requirements: the inputs it consumes, when and why it enters, how its intent becomes a position, how that strategy manages and exits the position, and what is recorded and displayed afterward. Establish the complete inventory before concentrating on defects. Discover the registrations, producers, callers and consumers from source; do not start with an assumed strategy count or an inherited architecture map.

Cover all actual strategies, including disabled, optional, alternate, imported/generated and orphaned paths where they exist. Distinguish configured availability from actual reachability and execution. All strategies are Trey's custom strategies; an imported/generated path is not permission to divert this assignment into a separate Pine compiler audit.

For each strategy, trace:

1. Required candles, native timeframes, symbols, history, indicators, features and warmup; timestamps and completed/forming-bar use; freshness and missing-data behavior; symbol/frame/account/profile identity; strategy-local and shared state.
2. Its actual long/short eligibility, setup, entry trigger, invalidation, order direction/type/price/quantity intent, and whether configuration and declared strategy purpose agree with the executed rules. Inspect both successful and rejected paths.
3. Confidence production and every adjustment, candidate-specific confluence, expected upside/downside, winner selection, ties, rejection reasons and attribution. A score is not assumed to be a calibrated probability. Do not invent a new confidence formula or trading policy.
4. The production consumers of that intent: sizing, reservations, one-trade-per-asset enforcement, order submission or paper execution, acknowledgment, fill/partial fill, cancellation, rejection and interrupted execution. Identify who owns state and whether the originating strategy's identity and rules survive each boundary.
5. The frozen or otherwise persisted management/exit policy, its actual owner and consumers, stop/target/partial/trailing/break-even/invalidation rules where present, permitted operator controls, time/session boundaries, final close and cleanup. Do not assume that one exit style applies to all strategies.
6. Position/book/fee and outcome recording, entry-known versus exit-known evidence, pattern/ML and TRAI consumers, and the facts exposed to the dashboard. Follow adjacent interfaces far enough to establish correctness and ownership; label remaining external-topic dependencies.
7. Effective configuration, retained alternate callers and bypasses, error handling, recovery, duplicate or stale events, state leakage across assets/frames/runs, and policy ambiguities material to correctness or money. Show correct behavior and contrary evidence alongside defects.

Completed boot/configuration and candle-feed stops are not new standalone audits. Inspect their contracts only where needed to establish a strategy's inputs and lifecycle. Backtester repairs remain halted. Historical replay can be assessed as an available proof mechanism, but do not repair, replace or build another backtester, run a broad replay campaign, or wait for that work before producing useful source evidence.

## Evidence and validation

Every finding needs a reachable trigger, consequence, precise producer/consumer source evidence, exact source identity and meaningful contrary evidence. Distinguish an observed defect, a source-supported risk, a conditional route and an unresolved hypothesis. Do not turn optional retained code into an active production defect without a caller. Do not treat a missing capability as an authorized new feature.

Use bounded, useful diagnostics of actual production methods when they can settle a material question. Run them only through `python3 scripts/test-isolated.py --fixture <your-repo-relative-fixtures/file> -- <command>` with synthetic inputs inside your own assigned fixture paths. No raw host trading-module imports, new Jest suites, real credentials/state/journals/learned banks, broker/provider/paid-model requests, PM2, dependency installation or backtest timeouts. Record inputs, actual output, injected/stubbed boundaries and limits. Synthetic signals do not establish natural signal generation, profitability, broker execution or full live-runtime correctness.

Primary public references may help verify material mathematical or strategy semantics; cite them precisely and state any inference. Do not purchase research or replace source investigation with generic trading advice. Preserve policy questions for Trey rather than choosing a formula silently.

## Deliverables and independent freeze

Save the alignment receipt, independently constructed architecture map, complete per-strategy coverage matrix, report, source/read manifest and any synthetic fixtures/receipts in your own assigned subdirectory. Include actual full and partial read ranges, unresolved truncations, source hashes, current HEAD, inherited dirty-state identity and drift checks. A file census or hash alone does not establish reading. Do not include raw private data or copy production source wholesale into the packet.

The matrix must show each strategy's inputs, entry rules, scoring/selection, execution/position ownership, management/exit, recording/learning/display, evidence strength and remaining gaps. Group shared behavior only when the common consumer is proved, while retaining each strategy's distinct contract. Name every unexamined strategy or material lifecycle stage rather than claiming total coverage from one successful example.

Recommend coherent producer-level repairs and their required acceptance evidence without implementing them. Separate defects, policy decisions and additional runtime validation. Prioritize material trading, data and truthfulness consequences. Do not manufacture cosmetic work to fill the window.

Freeze and hash your independent report and evidence before receiving any peer or prior findings. Notify the parent with the report, matrix, manifest and freeze paths plus concise substantive results and limitations. The parent will verify evidence, compare the two independent results and reconcile earlier reports afterward. If a later comparison reveals a material disagreement, both investigators receive the same evidence and retain their own conclusion; no final judge or invented consensus.

No production edits, runtime operations, staging, commits, pushes, other-agent dispatches or reading peer findings are authorized. Research outputs are not permission to implement or proof that a walk stop is complete.
