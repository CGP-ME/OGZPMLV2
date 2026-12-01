# Independent crypto placeholder fee-profile review

**No profile-specific defect was demonstrated in the selected configuration-to-fee path.** The proposed profile resolves to 0.50% per side and reaches the actual dollar-fee consumers with the correct decimal units. A bounded native replay recorded 49 natural closes in both directions, with every recorded entry/exit fee matching its executed notional multiplied by `0.005`. This is not complete end-of-data financial reconciliation: one terminal close followed the preexisting separate diagnostic path and was outside those 49 recorded rows and their fee total.

Authority: candidate tree `e4d3db99466122b3b9cbbe6d8ab1100c838440b4` versus base commit `1ae7abbb67e530be9ceedfe47da0f8ba7ebe22e6`. Only `config/settings.json` differs, by the 17-line profile addition. Candidate settings blob: `e99e9eb31779c1bf5d34270ae7475af39cb48e39`; SHA-256: `4fab3c38d6efa2df84a3eb1ad2e1dd42da16ab2c727a46251aa0b97c5b18c0cf`. All code citations below are to this pinned candidate, preserved under `source/candidate/`, not the unrelated dirty host source.

## Producer and consumer trace

`config/settings.json:1561-1576` names the explicit profile `crypto_placeholder`, restricts its asset class to crypto, labels the rates arbitrary and temporary pending operator account fees, and supplies `fees.model=percent`, maker/taker `0.005`, round trip `0.01`, zero safety/per-share/minimum fees and slippage `0.0005`. The 0.50% rates are treated as the explicit authorization in this assignment; this review does not substitute venue fees or claim the values are verified Kraken costs. The slippage value is a distinct retained assumption, not another maker/taker charge.

The explicit fee-profile resolver requires a known name and validates canonical types (`foundation/ConfigLoader.js:4535-4543`; `tools/fee-profiles.js:9-18`). The actual worker descriptor producer checks the profile's asset applicability before writing its descriptor (`tools/backtest-worker-env.js:104-125`). ConfigLoader independently checks applicability (`foundation/ConfigLoader.js:718-727`) and applies the fee overlay after the tuning overlay (`:990-1010`). Later descriptor overrides cannot replace arbitrary fee fields because fees are absent from its permitted override paths (`:664-676`). Applying a run descriptor also requires a file-backed backtest mode (`:899-914`), so adding this explicitly selected profile does not automatically select it for ordinary paper/live launches.

`FeeModel.fromTradingConfig()` reads the resolved rates (`core/FeeModel.js:49-57`), maps entry/maker and exit/taker sides (`:113-116`) and computes percent-model order fees as notional times rate (`:119-124`). Its round-trip methods add the two actual notionals' order fees (`:133-170`). A `0.01` round-trip assumption represents equal-notional costs; actual dollar totals can differ when exit price differs.

The executor uses that model for planned entry fees (`core/OrderExecutor.js:2259-2277`, `:3372-3377`) and actual close fees. The ordinary short-cover path uses executed quantity times cover price (`:5271-5275`), records that fee (`:5277-5300`) and passes it to StateManager's fill application (`:5358-5369`). The long-close path similarly supplies `longFillFee` to its recorded row (`:4657-4686`). StateManager validates and consumes the actual supplied fill fee (`core/StateManager.js:3499-3504`). This trace matters because older convenience close/logging paths also exist; they were not used as a substitute for verifying ordinary native fill receipts.

## Executed evidence

One mandatory `scripts/test-isolated.py` invocation restored 21 exact application/configuration paths before imports. It used synthetic credentials, an empty isolated state/bank environment, synthetic BTC-USD 15m candles, and the existing descriptor override `trai.enabled=false` to prevent provider initialization. No method mocks, injected orders, application-source instrumentation, host credentials or external market data were used.

Five actual child commands ran: base fee-profile lookup, candidate lookup, the actual worker-descriptor producer, actual FeeModel methods in a fresh descriptor-configured process, and the native `run-empire-v2.js` replay. The base lookup rejected the absent profile; candidate lookup and the actual worker producer succeeded. A separate stock descriptor attempt rejected this crypto-only profile before a worker could start. Full stdout/stderr and return statuses—including the expected base failure—are retained in `run-v1/`.

| Actual consumer operation | Observed result |
|---|---:|
| Entry or maker fee on $1,000 | $5.00 |
| Exit or taker fee on $1,100 | $5.50 |
| Equal $1,000 entry/exit round trip | $10.00 / 1.00% |
| $1,000 entry and $1,100 exit round trip | $10.50 |
| Native replay | 360/360 candles, zero reported candle or state-mutation errors |
| Recorded natural closes | 49: 36 long, 13 short |
| Sum of recorded entry/exit fees | $104.00380940787493 |

For every recorded close, the entry fee equaled entry price × closed quantity × `0.005`; the exit fee equaled exit price × closed quantity × `0.005`; total fees equaled their sum; and recorded net P&L equaled raw P&L minus those fees. The recorded summary's fee total equals the row sum. `BEHAVIOR-RECEIPT.json` contains these per-row values and 240 passing evidence assertions, plus the exact persisted native report path. These are assertions about one replay, not 240 different market scenarios. Synthetic losses under the deliberately chosen costs are not a profile defect or a profitability conclusion.

## Material limitations and preexisting dependency

The native report also contains one long position marked `closed_at_window_end`. The pinned runner calls `StateManager.closePosition` directly for that terminal case and appends a diagnostic row (`core/BacktestRunner.js:273-333`), then emits it separately from recorder trades (`:487-488`). It does not supply a normal recorded fee row for that close. Consequently, the $104.00380940787493 total proves the 49 ordinary recorded closes only. It does not prove all account charges or complete ending equity. This terminal reporting dependency exists unchanged in the base; the only candidate change is the profile definition. It must remain separate from the favorable profile-path result.

The test did not exercise a real exchange/account, live/paper activation, different fee rates, a complete partial-fill/terminal-close campaign, other crypto assets/timeframes, or TRAI-on behavior. Equal maker/taker values do not test correct classification of differing liquidity rates. Native stderr retained expected empty-bank initialization, feature-unavailable warnings, concurrency/hedge refusals and other preexisting strategy diagnostics; no blanket clean-runtime claim is made. The temporary profile's actual account rates remain intentionally unresolved until Trey supplies them.

## Independence and custody

The governing document hashes were refreshed and unchanged. This reviewer had its own prior backtester/fee source knowledge and other author/review assignments in the thread, plus app-supplied memory context; it was not a fresh unexposed auditor. The parent disclosed the profile name/rates and explicit temporary-rate authorization as task context. No parent crypto author fixture, result or `VERIFICATION` content was opened before this conclusion or freeze. Only this review's exact source, own fixtures and own outputs were used. The execution wrapper was copied from this agent's frozen matrix correction utility; that earlier packet remains unchanged.

All host writes were confined to this assigned independent-review directory. Source restoration, synthetic dotenv and state/output writes occurred only in the mandatory disposable snapshot. No host application/configuration/index/runtime edits, provider/broker calls, PM2 operations, commits or pushes were performed. No Git object-writing command was used in this phase; the earlier thread-wide `git write-tree` disclosure is not retracted. `START-CUSTODY.json`, `END-CUSTODY.json`, `SOURCE-MANIFEST.json`, `RESTORE-MANIFEST.json` and `REVIEW-FREEZE.json` preserve source and custody identities. This disposition is independent evidence for the parent, not delivery or runtime-activation authorization.
