# Independent accounting follow-up

2026-12-04. Same bounded question: do the revised economics checks correspond to actual fill, fee-allocation and execution-account producers? Clean independent Astra source review under Trey's Mercury exception. No author outputs, tests, replays, trading imports, provider calls or runtime requests were used.

**Disposition: no reachable material discrepancy established in the refreshed accounting path.** The two earlier proof gaps are addressed at source: proportional entry-fee allocation is now checked explicitly, and aggregate net PnL is compared with StateManager's actual realized PnL and open-position count. This supports reconciliation of recorded economics against the simulated execution account, within the stated numeric tolerances. It is not live-broker accounting proof or evidence that a particular replay passed.

## Source identity

Carrier: `16c0e100178115f0560213b8d7d92da00d76a1ea`, branch `codex/archive-legacy-env`. Actual working-source SHA256:

| Path | SHA256 |
| --- | --- |
| `tools/backtest-matrix.py` | `245332a9b17a13df10ae32e6d97be5d0b08afde5ea11864b1317da6aa2ed7f26` |
| `core/BacktestRunner.js` | `3cb05658952b689b6e7ee6f5689b6e0c465696fc163e0a01c3a1b1da9bb2db61` |
| `core/BacktestRecorder.js` | `9495406b3788429c587bf0bd963aa28220b483919150735763c07f2d67345b9c` |
| `core/StateManager.js` | `4dfea14ea7fe4428f20a33de5ac53680c1086f0c58c682ec87b5a75a430baa3a` |
| `core/OrderExecutor.js` | `a68aa6be17ea44dc04b04b7fb47d82e97987013747b10a2c5ac68f11314e2732` |
| `run-empire-v2.js` | `6ecfb5ebee85c44c16e20252c04572ebcc57435a37cb8a93d51e9977a9fbbe8b` |
| `public/js/position-results.js` | `a9dcadbb92a685218dd790f49a09fe9ef512d7d1cc0aa367034a28d7e2569d97` |

StateManager and OrderExecutor retain inherited working changes. These identities qualify the dependencies used; they are not a claim that every reviewed byte is in the carrier commit. Parent staging occurred during the review; this reviewer did not stage or change source. Python initially hashed to `0de8bd7f2e05422d048e03ac486eac03b922f6f168dc57f3f6b573c2837c2ca8`; its final working/index version is identified above. The full accounting function, numeric predicate and worker acceptance block were reread at that final identity and remain textually unchanged. Unrelated planner behavior is not certified by this bounded accounting review. The original `ACCOUNTING-REVIEW.md` is preserved at SHA256 `6b273d0cf0785b96c0c236295b636cb9041afb76b07d84632e4606808e819a43`.

## Entry-fee and quantity correspondence

The checker now requires finite `entryOrderFeeDollars`, positive entry/closed quantities, and verifies each row's allocated entry fee as `entryOrderFeeDollars * closedOrderQuantity / entryOrderQuantity` (`tools/backtest-matrix.py:375–388`). It also requires the original quantity and original entry fee to stay constant across a position's exits, one final exit, cumulative closed quantity equal to entered quantity, and cumulative allocated entry fees equal to the original order fee (`392–405`). Gross, fee totals and net totals remain separately compared (`382–391,406–412`).

That is the actual recorder contract (`core/BacktestRecorder.js:176–218`), including partial exits: allocate the one original entry fee across closed quantity; do not recalculate an order minimum per exit. StateManager determines the original fee on entry through the configured FeeModel (`core/StateManager.js:1346–1354`), and OrderExecutor supplies that stored fee and the executed exit quantity to the recorder (`core/OrderExecutor.js:4737–4748,5361–5372`). The same exit-fee variables go to `StateManager.applyFill` (`4813–4824,5430–5441`). No contradictory fee or quantity owner was established.

## Execution-account correspondence

The new `executionAccount` is produced directly from `stateManager.get('initialBalance')`, `stateManager.get('realizedPnL')` and the account-wide remaining trade count (`core/BacktestRunner.js:696–701`). `get` reads actual state, and `getAllTrades` returns all active trade values (`core/StateManager.js:683–684,3101–3103`). The runner obtains the remaining count after awaiting the last symbol close (`core/BacktestRunner.js:543–565`); report construction follows without another await. This is a separate accounting owner from recorder-summary arithmetic.

Fresh backtest initialization supplies the same configured starting balance to recorder and execution state (`run-empire-v2.js:738–743,1208–1222`). StateManager initializes realized PnL to zero and positions to empty (`core/StateManager.js:692–719`), subtracts the entry fee on open (`1546–1559`), and adds each exit's directional gross PnL less its exit fee (`3734–3755,3929–3939`). Therefore, after full closure, StateManager realized PnL should equal the recorder's sum of gross PnL minus all allocated entry and exit fees. Comparing the unchanged cash-principal `balance` field would have been the wrong comparison; the new code uses the correct realized-PnL field.

The checker now rejects a missing/wrong owner, unequal initial balance, any reported open positions, nonfinite realized PnL, or a realized-PnL/net-fill mismatch (`tools/backtest-matrix.py:413–418`). It retains the actual account subset in its result (`419–420`). The worker refuses a completed outcome if accounting mismatches (`613–618`), in addition to existing runner-completion and count checks (`605–610`).

## Zero trades and remaining proof limits

The earlier zero-trade producer correction remains intact: the recorder's ordinary zero-initialized reductions publish zero net and fees with actual balances (`core/BacktestRecorder.js:578–579,632–647`). Together with fresh execution state, that is compatible with the checker and intended `no_trades` outcome; no missing-money defaults were added.

The receipt verifies report arithmetic, proportional entry-fee allocation, aggregate simulated-account net and absence of open positions. It does not independently match every recorded exit to a retained fill identifier, verify every quantity alias/unit or per-row balance transition, or prove that offsetting per-position errors cannot cancel in the aggregate account comparison. The inspected execution/recorder producers share the relevant quantity and fee values and retain existing position/fill validation; no reachable discrepancy of those kinds was established. These are limits on the receipt's granularity, not demonstrated losses or a reason to invent a broader exit audit.

Monetary comparisons use relative tolerance `1e-9` and absolute tolerance `1e-7`; cumulative quantity uses relative/absolute `1e-9`. A reconciliation claim is subject to those tolerances. External fee schedules, actual broker fills, persisted-state reread after process shutdown, real account balances, dataset completeness and profitability are outside this source review. No author execution result is certified here. Only this follow-up report was written; the original review remains frozen.
