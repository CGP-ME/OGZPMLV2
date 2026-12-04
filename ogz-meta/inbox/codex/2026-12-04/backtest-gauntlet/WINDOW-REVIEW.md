# Independent evaluation-window review

Initial source conclusion frozen on 2026-12-04 before reading author fixture results. Question: how can historical replay evaluation-window ownership fail or cost money when used to judge a strategy? Clean independent Astra review under Trey's Mercury exception. No provider call, runtime request, production edit, replay or test was performed for this initial conclusion.

The close-time boundary and pre-window suppression are consistent in the reviewed source. A material acceptance gap remains: an explicitly declared evaluation interval can contain no evaluated candles while the runner returns success. Supplied prehistory also warms market/indicator inputs, but does not establish continuous stateful-strategy history. Those are separate conclusions; neither is evidence of lookahead across the upper boundary.

## Source identity and scope

Carrier commit: `16c0e100178115f0560213b8d7d92da00d76a1ea`, branch `codex/archive-legacy-env`. Working-source SHA256:

| Path | Reviewed SHA256 |
| --- | --- |
| `core/BacktestRunner.js` | `dae16c16d2808e1ec89b0e57f4ab55f6c3fcb207fdb82874fab71a514f6f6c71` |
| `foundation/ConfigLoader.js` | `9156a0746c9fd78bd49862712f722cd83492238eb5e9170ffc69d779e79cb4cd` |
| `run-empire-v2.js` | `6ecfb5ebee85c44c16e20252c04572ebcc57435a37cb8a93d51e9977a9fbbe8b` |
| `core/CandleProcessor.js` | `832f8d96c37faf5b39c48c2b86f2a2b0febb1ff564de5a7f2a211c066c8b37ff` |
| `core/TradingLoop.js` | `65fe4c168fcf383bcd3778169278f9c8d534a30fcce3a232cda5bd1c8cf9e2aa` |
| `core/StrategyOrchestrator.js` | `7d54b9e092b4cdb20fa2ddc3891f85525d7cb57bd02c5020c82d4e18010eed8b` |
| `core/ReplayClosedCandleBoundary.js` | `dae0b940c1f11321326472449cdb78fa2271ea00e8af5dea0e9943d8d292657e` |
| `modules/MultiTimeframeAdapter.js` | `18fb966ad5e34782e24e7bc86e9b020f5a7cc647f2937ef57ec6c54a00f36e0a` |
| `modules/NoWickImbalance.js` | `afc39642bcc25484da4e1439dcc6a1a8db69e20299963ae1119831917f85dc39` |
| `modules/BreakAndRetest.js` | `7fdc3f2144be8ae34de5cad9e640a0222486f52118a613221912eca23fdf7fb0` |
| `tools/parallel-backtest.js` | `5a5562b31402da052699515575ecdae0f2b65f17be90231fa6e26cc3b8cd965b` |
| `tools/matrix-sweep.js` | `a3a2b0db8f2791851a8322a61587865708c6c3c7bcc2f7a1bc017336517e91a9` |

Carrier versions of BacktestRunner and ConfigLoader hash to `28e8ffdac968bb723e4f2506ac15916140cde3cd4f7dcddadf94e81eb013a96d` and `edee5868bb4d06d0fd06691f456e01e6ed510166411cfa887ee1386195798b74`. ConfigLoader's working diff contains separately inherited changes. This review attributes only its descriptor key, window propagation and window validation additions to this repair. TradingLoop and StrategyOrchestrator also contain inherited working changes; the table identifies the actual dependencies examined. The concurrently edited Python planner and author evidence were not read before this source conclusion.

## Boundary and history ownership established by source

- The existing typed descriptor now accepts `data.evaluationWindow`, copies it with provenance into `backtest.evaluationWindow`, and validates exactly two positive, representable, increasing integer timestamps (`foundation/ConfigLoader.js:800,959–962,1844–1852`). Build/validation precedes the frozen resolved configuration (`1308,2351–2353,2384–2389`). No new environment override supplies the window.
- Native rows have explicit end times or ends derived from their declared native duration; interval validation precedes window admission. Any supplied `etime >= endTimeMs` rejects admission atomically, before ingestion (`core/BacktestRunner.js:183–216,374–394,448`). This rejects rather than silently trims future input.
- Replay batches are ordered by native `etime`. Only `etime < startTimeMs` is warmup, so a close exactly at the start is eligible; a close exactly at the end is rejected. Warmup goes through actual candle ingestion, price marks and counters, but skips decision capture, trading cycles and observation-only exit checks (`core/BacktestRunner.js:448–529`). Existing symbol exhaustion still closes positions at the last supplied native close (`532–542`), not at an invented end price.
- CandleProcessor supplies native history, indicators, MTF and designated signal inputs during ingestion (`core/CandleProcessor.js:530–573`). TradingLoop captures that frame's history and indicator state (`core/TradingLoop.js:1018–1042`). MTF capture filters by `etime <= decision candle end` and matching scope (`modules/MultiTimeframeAdapter.js:270–287`). All supplied frames at one close are ingested before any decision input is captured (`core/BacktestRunner.js:455–508`). No new future-frame exposure was established in this path.
- Actual startup initializes fresh backtest position state (`run-empire-v2.js:1211–1222`), and the live interval cycle is started only in the non-backtest branch (`2084–2147`). The production backtest dispatcher binds the actual candle/TradingLoop methods (`3642–3658`). Therefore a hypothetical restored open position bypassing exits during warmup is not a demonstrated production trigger here.

## Reachable acceptance defect: a successful run can evaluate none of its declared interval

Trigger: a valid typed descriptor declares `[startTimeMs,endTimeMs)`, and each required stream is nonempty and structurally valid but all its closes are earlier than `startTimeMs`. The admission contract checks nonempty data and the upper bound, not intersection with the evaluation interval (`core/BacktestRunner.js:69–71,207–216`). Every row is consequently ingested as warmup; both evaluation loops are skipped (`452,490,508`).

With otherwise successful ingestion and reporting, `candlesComplete` and `executionComplete` count all supplied rows and reconciled positions, so both can be true and the process can return success/exit 0 (`591–594,818–833`). The report truthfully contains `evaluationCandles: 0`, `entryEvaluationCount: 0` and `coverageBasis: provided_rows` (`709–719`), but those fields do not govern acceptance. The existing Parallel report consumer accepts executionComplete plus financial fields without window coverage (`tools/parallel-backtest.js:490–512`); that consumer was inspected for interpretation, not claimed to currently produce the new window itself. The new planner's acceptance is outside this initial source review.

Consequence: treating runner success as completion of a declared baseline or holdout can rank a strategy on an unevaluated, zero-trade interval. The new optional window creates the all-warmup successful-run case; provided-row completeness and terminal closing were already present. This is a source-demonstrated acceptance defect, not an observed production replay result. Window producers/acceptors must establish evaluated data for the intended scope before using such success as strategy evidence. No arbitrary bar minimum or trading parameter is proposed.

Related limitation: a partially covered interval can finish at the last supplied close well before its declared end and still be complete on the existing provided-row basis (`532–542,591–594,701–740`). The raw report makes that distinction inspectable; it does not prove two full calendar years or all expected trading sessions. Missing sessions, market calendars, history sufficiency and each stream's actual coverage require the dataset producer's evidence.

## Warmup limitation with a concrete stateful-strategy consequence

Pre-window history delivery is not equivalent to observing all those bars through every strategy's state machine. `ingestMarketCandle` feeds MTF only (`core/StrategyOrchestrator.js:894–902`); NoWick and BreakRetest observations occur in selector callbacks (`1874–1880,1587–1602`), reached from selector evaluation (`2125–2134`). Warmup bypasses that path entirely.

For example, a qualifying NoWick formation before the start would create a pending level only when its then-current candle is observed/evaluated; the implementation detects the latest candle and appends pending state, then later tests that state for a touch (`modules/NoWickImbalance.js:237–289`). Merely supplying that formation in the first eligible candle's history does not reconstruct the prior pending level. A formation before the boundary followed by its qualifying tap inside the interval can therefore differ from a continuously observed strategy. BreakRetest similarly owns sequential active-break/battle-zone state (`modules/BreakAndRetest.js:56–63,82–155`).

That state-delivery distinction is established by source; an affected trade or PnL amount has not been demonstrated. Fresh-start evaluation with indicator prehistory may be intentional. Continuous strategy observation across prehistory would be a different contract and is not established by this patch. The gauntlet must name which interpretation its results support; this review does not invent a strategy policy or require carrying pre-window positions.

## Remaining proof boundary

This is a source-first conclusion, not behavioral certification. It does not establish native data completeness, sufficient history for every selected strategy, real broker provenance, actual trades, profitability, cross-ticker validity or unchanged parameters across a completed gauntlet. No host module imports, fixture, replay, paid call, state change or runtime activation occurred in this review. Subsequent fixture evidence must identify exact source and distinguish scheduler/admission observations from completed production trades.
