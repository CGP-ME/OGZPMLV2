# Independent accounting-receipt review

2026-12-04. Question: can `reconcile_economics` label a recorded run reconciled when fill quantities, allocated entry/exit fees or account movement disagree with their actual producers? Source-first independent Astra review under Trey's Mercury exception. No author run outputs were read, and no test, replay, trading import, provider call, runtime request, staging or production edit was performed.

**Disposition:** the original zero-trade false failure was concrete and its producer correction is supported by the refreshed source. No actual producer-generated money discrepancy is established by this read-only review. The new check establishes recorded-row arithmetic and summary consistency; it does **not** independently reconcile those rows against execution state, and it does not verify the supplied entry-order fee allocation. An unqualified claim of execution-account reconciliation would exceed this evidence.

## Source identities

Carrier: `16c0e100178115f0560213b8d7d92da00d76a1ea`, branch `codex/archive-legacy-env`. Working-source SHA256:

| Path | SHA256 |
| --- | --- |
| `tools/backtest-matrix.py` | `fbbfb324db86669019da174c8953cb67225f47e35e0a910cb3c15248738c99c4` |
| `core/BacktestRecorder.js`, initial | `4dd0b30709e877ddd50b39b7019afaa48b90243139900f03ad2d0744f749cab9` |
| `core/BacktestRecorder.js`, corrected | `9495406b3788429c587bf0bd963aa28220b483919150735763c07f2d67345b9c` |
| `core/BacktestRunner.js` | `9dd5561ac9910330c77ab3fd80c6d033409ccedb088b29c9a276a81773f0e189` |
| `core/OrderExecutor.js` | `a68aa6be17ea44dc04b04b7fb47d82e97987013747b10a2c5ac68f11314e2732` |
| `core/StateManager.js` | `4dfea14ea7fe4428f20a33de5ac53680c1086f0c58c682ec87b5a75a430baa3a` |
| `public/js/position-results.js` | `a9dcadbb92a685218dd790f49a09fe9ef512d7d1cc0aa367034a28d7e2569d97` |

OrderExecutor and StateManager contain inherited working changes; these are the actual dependency bytes reviewed, not a claim that the carrier commit contains them. The checker hash stayed unchanged during this review. Only the parent changed the recorder after the independent initial finding; its exact four-line deletion and full resulting summary method were inspected.

## Concrete finding and source resolution: zero trades

Initial reachable trigger: a completed replay produces no entries/exits. The original `BacktestRecorder.getSummary():574–575` returned only counts, position reconciliation and a message; it omitted `netPnlDollars` and `totalFeesPaid`. BacktestRunner added `initialBalance`, `finalBalance` and `totalPnL`, but not the omitted fields (`core/BacktestRunner.js:675–682`).

`reconcile_economics` requires both omitted fields to be finite (`tools/backtest-matrix.py:397–403`). Consequently a legitimate zero-trade run failed with `recorded_economics_do_not_reconcile` before reaching the intended `no_trades` result (`598–603`). This could incorrectly classify quiet baseline/holdout cells as execution/accounting failures and prevent their truthful comparison. The finding was sent to the parent before any author result was supplied. The parent subsequently reported an isolated reproduction; that output was not examined or adopted as this review's own execution evidence.

Resolution inspected: the corrected recorder removes only that empty early return. Empty rows now pass through the existing zero-initialized reductions (`core/BacktestRecorder.js:578–579`) and ordinary economic summary (`632–647`). Balances remain the recorder's actual starting/current balances, counts are zero, best/worst trades remain null (`588–591,672–681`), and no checker defaults are introduced. This resolves the identified producer/checker mismatch by source inspection. Actual corrected-run verification remains separate.

## What the arithmetic check establishes

`tools/backtest-matrix.py:375–396` checks finite recorded economics, recomputes directional gross PnL as price difference times closed quantity, verifies fee addition and net subtraction, and checks that each recorded position's total closed quantity matches its recorded entry quantity with one final exit. `397–403` compares those computed totals to summary values.

These formulas agree with the normal producer semantics: OrderExecutor supplies the executed exit quantity as both exit and closed quantity and carries the original position quantity and entry fee (`core/OrderExecutor.js:4663–4672,4737–4748`; short equivalent `5361–5372`). BacktestRecorder computes gross from the closed entry notional, allocates the original entry-order fee proportionally, and adds the supplied exit-fill fee (`core/BacktestRecorder.js:176–218`). It does not recalculate an entry-order minimum for each partial exit.

The existing runner also requires its position collector to have no errors or pending positions before declaring execution complete (`core/BacktestRunner.js:577–578,599–602`). That collector checks positive quantities, immutable entry fields, partial/final ordering and cumulative closure with a stricter floating-point tolerance (`public/js/position-results.js:22–52`). Python's broader quantity tolerance alone is therefore not a demonstrated bypass of current completed-run acceptance. No second quantity defect is asserted without a reachable producer path.

## Evidence gaps in the stronger reconciliation claim

**Allocated fees and fill correspondence are not independently checked.** The function reads the already allocated `entryFeeDollars` and `exitFeeDollars` and adds them (`tools/backtest-matrix.py:376–388`). It never compares `entryFeeDollars` to `entryOrderFeeDollars * closedOrderQuantity / entryOrderQuantity`, although the recorder exports the original fee and uses precisely that allocation (`core/BacktestRecorder.js:204–209,267–287`). It also does not compare the recorded exit/closed quantity aliases, units, remaining quantities, or per-row balance transitions.

Therefore a disagreement confined to those unexamined fields would not change the checker's result; internally consistent derived totals could still be labeled `reconciled`. This is a source-established verification blind spot, not evidence that the current producer emitted such a disagreement. In the inspected normal path the same executed quantity and exit-fee variables are sent to the recorder and to `StateManager.applyFill` (`core/OrderExecutor.js:4719–4748,4813–4824,5343–5372,5430–5441`). The fill builder validates quantity/price/fee and derives notional from executed quantity (`2339–2376`); StateManager validates fill notional, units and remaining quantity (`core/StateManager.js:3557–3582,3696–3731`). No contrary executed fill was observed.

**The account-movement comparison is a report identity, not an independent account observation.** BacktestRunner computes `totalPnL` from recorder rows and then sets `finalBalance = initialBalance + totalPnL` (`core/BacktestRunner.js:579,588–593,678–682`). Comparing that difference with the same rows cannot establish agreement with execution-state money. The actual account accounting charges the entry fee on open and subsequently adds gross exit PnL less exit fee (`core/StateManager.js:1546–1559,3734–3755,3929–3939`). The worker knows its isolated state path (`tools/backtest-matrix.py:480`), but the reviewed check accepts only the report and does not read retained execution state or fills (`371–405,560–575`).

If state and recorder diverged while the report remained internally consistent, this arithmetic check would not detect it. Current producer tracing shows the intended correspondence; it does not supply an independent measured account boundary. Claiming actual account reconciliation requires that separate evidence, or the current receipt must be described as report-arithmetic reconciliation. No actual account divergence, charged-fee error or loss is established here.

The inspected source supports a bounded arithmetic check after the zero-trade producer correction. It does not establish that a gauntlet ran, that simulated fills match a live broker, that fees match an external broker statement, or that any strategy is profitable. No broader exit-policy audit was performed.
