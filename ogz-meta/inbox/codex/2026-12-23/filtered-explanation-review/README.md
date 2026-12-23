# Independent review: entry-candidate explanation

**Disposition: no candidate-introduced blocker reproduced in this bounded review.** The candidate distinguishes a missing signal from a signal rejected before selection, preserves the actual rejection in dashboard frames and autopsy records, and reports direction blocking truthfully. The 13 final cases made the same decisions and execution handoffs in base and candidate. The review does not establish live deployment, browser behavior, or fills.

Question assigned by the parent: **How can the strategy-candidate evaluation path misstate the reason no entry was selected or executed?** Evidence was chosen independently before reading any author findings or fixtures. Only the author's three final SHA-256 identities were obtained directly. The complete candidate diff and current source were inspected; no author conclusions/results were read.

Base: `bd20c4cee5c804397fdbf51b6e28fb481b744dfd`. Candidate: that base plus exactly these working-source bytes:

| Path | Candidate SHA-256 |
| --- | --- |
| `core/StrategyOrchestrator.js` | `79c6efb15bc95ede8d0ff91b759f69190739c1c97f877a404f831799fa840640` |
| `core/TradingLoop.js` | `2dd3bac04260db5cc1f3859ec964a06b9d5f8e63e06e39dd14da078192e29832` |
| `public/js/panels/confidence-heatbar.js` | `a11a8ce496a9464d5bb41e0d116ece501b4481e1c503139faa0618a8cf990480` |

The independently captured [source manifest](source-manifest.json) includes every one of the 856 eligible base-source hashes, all three base/candidate hashes, capture HEAD, and fixture hashes. [candidate.diff](candidate.diff) is the inspected change. The source fixture restores base dependencies before applying the three candidate replacements, verifies every hash, and refuses execution outside the launcher's distinct filesystem/network/process namespaces. Concurrent inherited working-tree code is not the reviewed candidate.

**Executed evidence.** Final receipts are [base-final.log.gz](base-final.log.gz) and [candidate-final.log.gz](candidate-final.log.gz). Each contains a `SOURCE_PIN`, 13 `REVIEW_RESULT` records, and `SUITE_SUMMARY {"cases":13,"failures":0}`. The independent [comparison](comparison.json) passed **80 explicit checks** across the two variants, including unchanged decisions/directions/confidence/handoffs, exact rejection propagation, confirmation status, persisted autopsy reasons, and heatbar state.

The real `ConfigLoader`, built-in `CandlePattern` and `RSIStrategy` evaluators, `IndicatorCalculator` RSI computation, `StrategyOrchestrator.evaluate`, `TradingLoop._analyze`, decision gates, `DecisionAutopsyLogger`, dashboard frame projection, and heatbar callbacks executed. All 26 final cases persisted actual autopsy JSONL records inside isolation; those records are embedded in the receipts. This was not a test of a rewritten decision algorithm.

Synthetic upstream observations enter at `_gatherData`; the market feed, pattern detector, and full indicator pipeline are not under review. Fixture-only `backtest-all` configuration selects the relevant built-ins. Confirmation contrasts set the minimum to 1 only inside the disposable snapshot; the default is retained in ordinary cases. One contrast sets the decision minimum to 90%, and one sets `short_only`, also only in isolation. The malformed-policy case deletes one fixture configuration field. Production settings and enable switches were never changed by this review. The execution callback records the actual handoff and returns `success:false, reason:isolated_fixture_no_broker`; it neither calls a broker nor tests actual OrderExecutor fills. The heatbar source runs in a minimal DOM API shim, so assertions establish text/status/title/winner semantics, not browser layout or visual quality.

| Case | Base observation | Candidate observation | Entry handoff in both |
| --- | --- | --- | --- |
| Ordinary selected pattern | BUY, confidence 80% | Same winner and confidence | 1 |
| No pattern signal | “Confidence 0.0% < 50% minimum” | “No signals detected” | 0 |
| ATR 0.010% below 0.4% | Generic 0% confidence explanation; rejected signal absent from heatbar | Names `atr_pre_entry_filter`, actual ATR and threshold; 80% signal marked REJECTED | 0 |
| Required confirmation missing | Generic 0% confidence explanation | `required_confirmations_not_met`; 0/1 required; all 3 frames unavailable | 0 |
| One contrary higher frame | Generic 0% confidence explanation | 0/1 required; `1h: not_confirmed`, other 2 unavailable | 0 |
| Required confirmation met | BUY, 80% | Same | 1 |
| Missing confirmation-policy field | Generic 0% confidence explanation | Exact missing configuration path and strategy unavailability; one heatbar row rather than a duplicate | 0 |
| Missing latest candle timeframe | Generic 0% confidence explanation | `MultiTimeframe: mtf_missing_candle_timeframe` in the waiting message | 0 |
| Real RSI confidence 53.5% below its 60% contract minimum | Generic 0% confidence explanation | Names `exit_contract_confidence_gate` and actual percentages; retains the rejected RSI row | 0 |
| Pattern winner plus RSI rejection | Winner alone in heatbar | Same winner plus correctly rejected RSI row | 1 |
| Selected 80% below fixture decision minimum 90% | Correct confidence-threshold message | Same | 0 |
| Buy selected while `short_only` | “Confidence 0% < 0% minimum” | “Blocked: direction_filter” | 0 |
| Occupied assets at max positions | “Blocked: max_positions” | Same | 0 |

The ordinary selected cycle was additionally followed by a real no-signal evaluation and broadcast. Candidate `signal_analysis` clears the prior winning display immediately; the base handler ignores the empty signal array. The following `bot_thinking` frame has no winner in both versions. This establishes handling of the empty event itself; it does not claim that a stale winner necessarily survives a normally completed base broadcast pair.

**Causal consequence.** In the unchanged production control path, an 80% candidate can be rejected by ATR before selection, or an actual RSI candidate can be rejected by its strategy exit-contract minimum. The old display turned both into a 0% global-confidence explanation. That can direct an operator toward changing the wrong setting or treating the strategy as silent. The candidate carries the existing producer's cause through the real decision and display consumers. No direct monetary loss, live customer incident, or changed trading result was inferred from these synthetic probes.

Source evidence for the tested chain: [confirmation producer](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:1350), [native pattern strategy](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:1710), [ATR rejection](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2417), [reasons and HOLD result](/opt/ogzprime/OGZPMLV2/core/StrategyOrchestrator.js:2727), [direction-block broadcast](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:1468), [frame projection](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:2239), [message selection](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:2287), [heatbar statuses](/opt/ogzprime/OGZPMLV2/public/js/panels/confidence-heatbar.js:272), and [heatbar subscriptions](/opt/ogzprime/OGZPMLV2/public/js/panels/confidence-heatbar.js:328). Socket dispatch was inspected, not executed: [websocket.js:443](/opt/ogzprime/OGZPMLV2/public/js/websocket.js:443) passes the full decoded frame to registered handlers.

**Named limits and unchanged behavior.**

- A service-only absence such as `MultiTimeframe` appears in `signal_analysis` as UNAVAILABLE, then disappears from the heatbar when `bot_thinking` replaces it with `orchestrator.strategies` rows. That array does not contain the service. The accompanying thinking message retains the exact cause. This is the unchanged roster boundary at [TradingLoop.js:2324](/opt/ogzprime/OGZPMLV2/core/TradingLoop.js:2324), not a newly changed entry decision. The candidate is not a complete persistent service-status display.
- A winner means selected strategy. It does not mean a filled order. `signal_analysis` and the heatbar may retain the selected winner when direction, confidence, or max-position admission blocks the entry; `bot_thinking` names the block. The broadcast also occurs before the execution handoff. The fixture's deliberate unsuccessful callback demonstrates why these frames cannot be cited as fill proof.
- The autopsy's broad `skipReason` remains `hold_direction` for pre-selection rejection; its `orchestratorDecision.reasons` now contains the exact rejection and matches the broadcast. This review does not claim every observability surface was redesigned.
- No production process, real state, credentials, broker, PM2, paid model, public dashboard, or live WebSocket was accessed. No production/shared-doc writes, Git/index changes, or new settings values were delivered. Full browser routing, all-strategy behavior, actual execution failures, and runtime activation remain unverified here.

Two early fixture setup runs are preserved separately: `candidate-run-1.log.gz` stopped at the existing typed backtest-descriptor/dashboard validation; `candidate-run-2.log.gz` used the module export incorrectly and never reached candidate behavior. Those are harness errors, not candidate findings. Both were corrected before successful execution. `candidate-run-3.log.gz` and `base-run-1.log.gz` are earlier successful exploratory receipts; the final pair adds persisted autopsy evidence and the actual next-cycle empty producer.

Reproduce either final variant from the repo root (substitute `base` for `candidate` for the contrast):

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/filtered-explanation-review/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/filtered-explanation-review/fixtures/source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-23/filtered-explanation-review/fixtures/review.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-23/filtered-explanation-review/fixtures/source-variant.py \
  candidate node ogz-meta/inbox/codex/2026-12-23/filtered-explanation-review/fixtures/review.cjs
```

Compare saved receipts without importing production modules:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/filtered-explanation-review/fixtures/compare.py
```

Output: `{"casesPerVariant":13,"checksPassed":80,"verdict":"No candidate-introduced blocker reproduced in the bounded explanation path"}`. Review completeness and runtime activation are separate: this bounded source/isolated review is complete; it grants no new activation authority.
