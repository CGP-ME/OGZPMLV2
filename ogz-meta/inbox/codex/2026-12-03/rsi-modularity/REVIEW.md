# Independent RSI production/selection review — December 3, 2026

**Disposition:** No introduced blocking regression found for RSI candidate production and passage through strategy selection in candidate tree `58077c20c75d74059480e487b46b224315673182` versus base commit `4f3e5dc86808aa6bd6618758a46d5b5882f94282`. This conclusion is bounded to the inspected ownership change and the exercised cases below; it is not a profitability or runtime-activation claim.

**Independence and coverage:** Astra / max, confirmed from session metadata. Parent verified full alignment before dispatch. I read every changed hunk in both changed paths and the complete 195-line RSI module, then traced configuration, candle/indicator calculation, MTF snapshot ownership, selection, TradingLoop handoff and exit-contract consumers from the pinned Git tree. No author report, other review answer or author fixture supplied the conclusion. Shared working files contain inherited edits and were not used as the reviewed production source. No paid provider call was made under Trey's clean-Astra exception.

All production line references below refer to the candidate tree unless explicitly marked **base**; shared working line numbers may differ.

**Producer and consumer findings**

1. RSI's actual decision body now resides in `modules/RSIStrategy.js:73-114`, with its configuration reader at `:8-60` and regime-MA calculation at `:116-163`. The prior inline evaluator is removed, and `core/StrategyOrchestrator.js:1627-1631` registers the module itself. There is no second signal calculation or forwarding evaluator around the old implementation. The apparent confidence lookup change is equivalent: the prior `this.minStrategyConfidence` getter still resolves precisely `ConfigLoader.get('confidence.minStrategyConfidence')` at orchestrator `:829-831`. No numerical policy, direction, comparison operator or new throw condition is introduced; the existing RSI validation throws are relocated from **base** orchestrator `:363-417`.

2. The new callbacks preserve the existing data owner. Registration binds the orchestrator's MTF readers; `:904-931` obtains the current evaluation's `ctx.extras.mtf` and invalidates cached identity by `evalCount`, which increments at `:2067`. `TradingLoop.js:1018-1043,1361-1380` supplies captured symbol/frame inputs. `MultiTimeframeAdapter.js:270-287` constructs the captured MTF arrays from matching account/broker/asset/execution scope and candles ending no later than the decision candle. The module adds no shared market-history state. Its only stored mutable reference is the existing diagnostic counter object, initialized before registration at orchestrator `:803-826`.

3. The moved RSI MTF decisions run at the same candidate phase. `StrategyOrchestrator.js:2132-2149` calls the instance method and resolves candidate identity; `:2228-2229` applies MTF treatment before collecting the candidate. The new dispatch at `:1205-1209` calls RSI's actual `applyMtfConfluence` body (`RSIStrategy.js:165-191`), using the existing common score/attribution operations at orchestrator `:1150-1202`. The 4h conflict multiplier and 1h RSI addition retain their order. Existing contract-confidence admission, ranking sort, final qualification and winner selection remain at `:2149-2175,2370-2371,2448-2469,2553,2590-2604`. I found no other production definition of the new hook, and its one production caller supplies the evaluated strategy instance.

4. Exit ownership remains attached to the selected RSI candidate. The module emits the existing `RSI` contract with its configured RSI period/exit threshold (`:108-112`). The selector consumes that hint and creates the winner's contract at `StrategyOrchestrator.js:2663-2669,2718-2722`; `ExitContractManager.js:1025-1035` retains the period/threshold, and `:518-529` consumes them for the long RSI exit. TradingLoop still applies entry/risk checks before execution (`:1609-1659,1762-1775`); the executor reads the selected strategy, size multiplier and exit contract at `OrderExecutor.js:2574-2593`. A selected signal is not a broker fill. This review does not treat RSI's preserved long-only setup as a change to the managed bidirectional policy.

**Independent isolated observations**

The [finite fixture](fixtures/independent-parity.py) transports only the isolation launcher's eligible Git source into each disposable namespace, restores the named pin before imports, and invokes the actual constructor, RSI evaluator, selector, ConfigLoader and ExitContractManager. It verified 853 source identities for the base and 854 for the candidate before the declared fixture settings changes; all 38 base and 39 candidate imported repository modules matched their respective pins. These identity counts are not counts of reviewed or individually executed modules.

The actual 12-case outputs agree across both versions for every captured field except six `exitContract.createdAt` values. Those timestamps come from the unchanged `Date.now()` producer at `ExitContractManager.js:1079` and are individually retained in the [compact comparison receipt](review-receipts/summary.json).

| Declared case | Observed result in both versions |
|---|---|
| Depressed RSI above trading MA | RSI BUY; selection score 0.9 |
| New symbol/frame with 4h conflict and aligned 1h RSI | RSI BUY; score `0.9 × 0.95 + 0.1 = 0.955`; both contributors retained |
| Return to original symbol with another frame and no MTF adjustment | RSI BUY; score returns to 0.9, without prior-input leakage |
| RSI outside its buy threshold | HOLD, no candidate |
| Price below regime MA | HOLD, no candidate |
| Insufficient RSI seed | HOLD, no candidate |
| Missing required trading-MA history | HOLD, no candidate |
| Disable RSI through actual configuration reload | HOLD; retained registration is not evaluated for an entry |
| Re-enable RSI through reload | RSI BUY; same diagnostic object retained |
| Select supported 1h regime-MA input | RSI BUY |
| Select supported 4h regime-MA input | RSI BUY |
| Required 4h regime history absent | HOLD, no candidate |

Both completed child processes exited zero. Six BUY decisions per version retain their original RSI period 5, exit threshold 50, frame, contract, sizing and attribution; the six other cases produce HOLD. No strategy exception was observed. Full child stdout/stderr and the complete structured comparison are retained privately beside the published summary.

The fixture explicitly uses synthetic candles/MTF input, the existing paper profile, RSI-only selection, and disposable changes to the existing RSI pipeline boolean and regime timeframe (`trading`, `1h`, `4h`). It creates synthetic credential strings only inside the isolated dotenv file. No production setting or host dotenv file is changed. RSI calculations, winner selection, score mutation and contract construction are not stubbed. No broker/adapter, TradingLoop execution, order or fill is exercised.

**Retained limitation and evidence gaps**

- An unavailable required RSI/MA input still becomes an ordinary null signal: module `:77-87,141-151` versus **base** orchestrator `:1762-1772,1021-1032`. The tested missing-4h case has enough trading-frame bars but no selected regime-frame history; it yields HOLD with no `unavailableStrategies` entry. That can hide input-readiness as an absence of opportunities in this result surface. It is inherited, not introduced by the move, and this review does not certify that every runtime frame has sufficient history.
- Cross-strategy competition was inspected at the unchanged selection owner, not executed in this RSI-only probe. Actual native-market capture, full trading replay, broker execution, open-position protection, all strategies and profitability remain outside this fixture. No invented trade return or live acceptance is inferred from a candidate/contract.
- The original RSI specification and optimal parameter values were not independently established. Existing configuration and comparisons were preserved; no policy tuning was authorized or performed.

**Evidence custody and reproduction**

- Base orchestrator SHA-256: `46b20f0b3d742b7a086733817405c614a3a691ceac8e4f2f11e7d6b19d73f3ae`.
- Candidate orchestrator SHA-256: `1dfedc8a023e364b31539f0acafdae038b6bb4eb8f3dff4157e0a40ca1b491da`.
- Candidate RSI module SHA-256: `d785c5453e47667d7b0bef1891824324a10d720b22237a9de49013ec38244ff0`.
- Base stdout SHA-256: `1b852a93f535bf22cb32dc653336a3fc965307f0a6b5443ea5cd5614d6739fbd`.
- Candidate stdout SHA-256: `363bc88efec897cd7b11f68becd3ebf3366eaea6e5b769346ca7f8dd700fc394`.
- Both completed stderr files SHA-256: `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e`; they contain only the isolation boundary notice.
- Private `review-receipts/parity.json` SHA-256: `183470fa6e4d28c1f6e706e9e8524d312126ee3e4c9a6c8d16b32f6fb906098b`. It records source manifests, every imported module hash, fixture/launcher identities, original case data and declared timestamp differences. The published [summary](review-receipts/summary.json) retains source identities, manifest/output hashes, case outcomes, timestamp differences and limitations without full raw output.

From the repository root, `python3 ogz-meta/inbox/codex/2026-12-03/rsi-modularity/fixtures/independent-parity.py` performs the two isolated invocations and produces local full outputs and `parity.json`. `--collect-only` requires those local outputs and checks them without replay. Re-execution replaces the named output files, so retain this receipt before a fresh run. The compact published summary was derived from the retained comparison; the helper does not overwrite it.

Two fixture setup/collector errors are preserved privately: ConfigLoader initially rejected absent isolated credentials before strategy import (`setup-*`); a subsequent assertion incorrectly expected private `rankingScore` on public results (`collector-*`). The corrected assertion uses `decisionAttribution.selectionScore.final`. After both complete runs, the host comparison initially compared wall-clock creation metadata; private `comparison-correction.json` identifies the driver used at execution, and its hash is retained in the published summary. Correcting that comparison consumed the existing successful outputs and did not rerun or change production.

Publish only this review, `fixtures/independent-parity.py`, `fixtures/independent-parity.cjs`, and `review-receipts/summary.json` from the independent review lane. Keep full outputs, the full comparison, failed-attempt records and copied source private. This list does not select or review the author's separate evidence packet.

**What I did:** independent pinned-source review and the finite actual-method comparison above; wrote only this review and its fixture/receipts. **What I did not do:** read author conclusions, modify production/configuration/state, add/run Jest, call paid providers, stage/commit/push, restart or delegate. **What I assumed:** the declared synthetic inputs are branch exercises, not market or broker evidence. No runtime loading of this candidate is assumed.
