# Candidate rejection explanations — author handoff

Date: 2026-12-23. Author: `/root/astra_stop3_source_repair`. Status: source candidate complete; independent review and parent delivery pending. No activation performed by this author.

Real candidates rejected before selection now retain their rejection gate, reason, direction, confidence and confirmation evidence in the orchestrator explanation and dashboard messages. The existing eligibility, selection, execution thresholds, sizing and exit-contract decisions are unchanged in all 17 executed contrasts. Only generated `exitContract.createdAt` timestamps were excluded from semantic equality.

The production patch changes only `core/StrategyOrchestrator.js`, `core/TradingLoop.js`, and `public/js/panels/confidence-heatbar.js`. See [candidate.patch](candidate.patch), [source-identity.json](source-identity.json), [comparison.json](comparison.json), and [source-freshness.json](source-freshness.json).

## Source and causal path

- `StrategyOrchestrator.js:2727` turns existing `filteredResults` and unavailable receipts into explanations, including confirmation counts and per-frame status. The no-winner summary distinguishes filtered candidates, unavailable strategies and genuine no-signal outcomes. Winner explanations also retain rejected or unavailable siblings. Gate and selection calculations are unchanged.
- `TradingLoop.js:2239` preserves those receipts in `signal_analysis` and the `bot_thinking.strategy_stack`. HOLD messages use the actual block reason or orchestrator explanation; the confidence comparison is used only when an actual selected winner is below the execution threshold. The direction-filter caller at line 1509 now retains its known reason and confidence instead of discarding them through `_broadcastAndReturn`.
- `confidence-heatbar.js:272` displays rejected candidates with their actual confidence and a REJECTED label, and unavailable strategies with an UNAVAILABLE label. Both existing message handlers retain the evidence. An empty signal cycle clears stale prior rows and winner state. The actual ChainOfThought and LiveReport handlers already render the reason strings and needed no edits.

The starting source ref was `1b1424400f52c8b7eeef1b9dad0cee8bb1903073`. The three baseline files are byte-identical at the parent's review base `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`. Before/after runs use the same surrounding source, including current inherited dependencies, and differ only in the three owned source files. Each run records explicit source hashes and 54 loaded CommonJS file hashes; the three browser scripts are also hashed. The baseline overlay contains only the minimal reverse edits, checks the candidate hashes before applying them, and restores exact baseline hashes inside isolation before importing business modules. It is regenerable with `prepare-source.py`, not a duplicate source tree.

## Executed behavior

Both final runs completed successfully: [baseline command](family-before-attempt08.command.json), [candidate command](family-after-attempt02.command.json), [baseline results](family-before.json), [candidate results](family-after.json).

| Contrast | Executed result after repair |
| --- | --- |
| Confirmation unavailable, unconfirmed, partially unavailable, and met | Missing higher frames remain distinct from negative confirmations; genuine accepted candidates still win. |
| Winner with rejected sibling; winner with unavailable sibling | Winner, sizing and execution decision remain identical; sibling evidence reaches both dashboard message paths. |
| Real no-signal; unavailable-only; unavailable entry configuration | The message identifies the actual state instead of inventing a confidence-threshold cause. |
| Exit-contract confidence; exit geometry; ATR low; ATR invalid price; trend-regime eligibility | Existing rejection gate and reason survive producer-to-consumer projection. |
| Ranking threshold; execution threshold; direction filter | Ranking rejection remains distinct from execution rejection; real 85% versus 99% execution comparison is unchanged; direction block reports `direction_filter`. |

The reproduced confirmation case changed from `No signals detected` and `Waiting: Confidence 0.0% < 50% minimum` to the real TimeSeriesMomentum buy candidate, 85% confidence, `strategy_entry_confirmation`, `required_confirmations_not_met`, 0 of 1 required confirmations and 3 unavailable frames. A mixed MarketRegime winner remains the same 80% winner while the rejected 85% TimeSeriesMomentum sibling becomes visible.

Execution used real ConfigLoader, IndicatorEngine, strategy modules and registrations, StrategyOrchestrator evaluation/gates, and the actual TradingLoop analysis/broadcast path for ordinary cases. The actual browser Heatbar, ChainOfThought and LiveReport initialization, socket handlers and rendering ran in a minimal DOM/socket fixture, both freshly and across successive cycles. The execution boundary captured actual decisions and returned an explicit fixture transport failure; no broker or fill is claimed. No real state, learned bank or credentials entered the fixture.

Exact repeat commands from the repo root:

```sh
python3 ogz-meta/inbox/codex/2026-12-23/filtered-explanation-repair/run-probe.py before 08
python3 ogz-meta/inbox/codex/2026-12-23/filtered-explanation-repair/run-probe.py after 02
git diff --check -- core/StrategyOrchestrator.js core/TradingLoop.js public/js/panels/confidence-heatbar.js
```

The wrapper always invokes `python3 scripts/test-isolated.py` with explicit repo-relative `--fixture` arguments. The command receipts preserve the full argv, exit status, duration and fixture hashes. The final fixture assertions and the semantic comparison cover all 17 cases; whitespace validation passed.

## Separate inherited regression gap

`python3 scripts/test-isolated.py -- node node_modules/jest/bin/jest.js test/live-report-outcome-contract.test.js --runInBand` produced **28 passed, 1 failed**. Repeating that suite after exact baseline restoration produced the identical result and the same 50 unmapped backend event names. The failing test is `classifies every current static backend trace event name`, at test line 626. This candidate introduces no new trace event names. See [inherited-regression.json](inherited-regression.json) and the two `live-report-regression*.command.json` receipts. This suite is not green; no broader LiveReport repair was undertaken.

Earlier fixture setup iterations are retained rather than hidden. They corrected an unnecessary StateManager initialization call, a mixed-winner assertion, the last-price fixture signature and trace context, a supposed unavailable MarketRegime case that actually returned a signal, a launcher-rejected absolute fixture path, trend candles that actually met the tested threshold, and large stdout handling. The authoritative final runs are before attempt 08 and after attempt 02; earlier runs are not additional production findings.

## Limits and preservation

- These are isolated producer/consumer results, including browser JavaScript in DOM doubles. They do not establish real-browser layout, relay/authentication/cache delivery, public customer visibility, broker behavior, PM2 activation or trading profitability.
- The geometry contrast seeds retained BreakAndRetest setup state, runs its real signal producer, and supplies an intentionally inconsistent entry price. The invalid-price contrast calls the actual orchestrator/broadcast directly; the normal TradingLoop rejects missing scoped price earlier. Both prove reporting of the produced rejection, not a natural-market incident.
- Module-internal null returns that never produce candidate evidence are outside this existing `filteredResults` reporting family. No new instrumentation or default trading policy was introduced.
- Only the three authorized production paths and this packet were written. No git/index mutations, shared docs, settings, runtime operations, paid calls, or delegation were performed. [preservation.json](preservation.json) records concurrent HEAD/index and inherited-path changes; it does not claim the whole shared workspace stayed unchanged. The branch remains `codex/archive-legacy-env`.
- Independent reviewer `/root/astra_stop3_delivery_review` received only the review base, the three candidate SHA-256 values and readiness, not author results or conclusions. Candidate bytes are being held stable for that review. Parent owns review resolution, atomic delivery, shared worklog/catalog updates and any authorized activation.
