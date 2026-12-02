# Stock fee selection and bounded working-source replay

Trey directed backtester repairs to begin while Hermes verifies the research, then specified zero stock fees with fees available through a flag. This packet records the first repair and actual bounded replay. Whole-backtester acceptance remains open under the [finish plan](../../2026-12-01/full-walk-independent-audit/backtester-finish-plan/PLAN.md).

## Fee selection

The existing fee-profile mechanism already owns the values in `config/settings.json`. The repair changes the Bash and PowerShell stock preset defaults from `ttp_real` to `zero`, explains the option in help, and prints the selected profile in PowerShell as Bash already does. The only settings edit in this repair is the zero profile's description.

```bash
./backtest.sh baseline                         # zero stock commissions
./backtest.sh baseline --fee-profile=ttp_real  # explicitly model commissions
```

PowerShell equivalents are `.\backtest.ps1 baseline` and `.\backtest.ps1 baseline -feeprofile ttp_real`. Generic single/Matrix launchers still require an explicit profile. The existing `ttp_real` model is $0.005/share with a $0.75 order minimum; it is an opt-in model, not a claim about every stock venue. Crypto's existing temporary profile remains untouched. Both stock profiles retain separately configured slippage of 0.0005.

[Fee option result](FEE-OPTION-RESULT.json) proves the actual Bash argument transport, real descriptor/ConfigLoader resolution and real FeeModel arithmetic for 10 shares: default `zero` gives $0 entry / $0 exit, explicit `ttp_real` gives $0.75 / $0.75. The isolated fixture captures the launcher's Node arguments; that part does not execute trades and is not represented as a replay. PowerShell is unavailable here, so its equivalent argument wiring received source review only. The initial fixture had a string-quoting SyntaxError before imports; its failed output is preserved locally and the corrected invocation exited zero. No Jest suite was added.

## Completed native replay

The existing isolation launcher ran the ordinary `node run-empire-v2.js` entrypoint against the exact working source. The carrier commit was `4db2fe6bf0eee3e1ac1d1dd0dbbe74ca2ed0bee5`, qualified by [852 source hashes](fixtures/source-manifest.json). Nineteen inherited changed files were included rather than restoring them to older committed bytes. The current repair adds two changed launchers and the scoped settings description. The manifest field named `inheritedChangedPaths` contains the combined 21 changed paths; `currentRepairPaths` distinguishes our repair. It does not grant approval to commit the inherited changes. Before delivery the description edit's indentation and terminal newline were restored to the inherited formatting; the captured manifest retains the exact executed bytes. This formatting correction has no fee-value change.

The [history manifest](fixtures/HISTORY-MANIFEST.json) identifies 35 broker-native streams: five configured stocks times seven frames through 1d. Existing Alpaca/IEX raw rows were selected unchanged for January 2–3, 2025, with start at/after January 1 and complete bar end no later than January 4 06:00 UTC. There was no new history acquisition, local candle aggregation or wall-clock kill timeout. Complete child output and generated artifacts remain under `attempt-01/` locally; raw histories and large logs are not published in this repair.

The capture finished in 74.56 seconds, launcher and child exit zero. [Reconciled result](BASELINE-RESULT.json):

- All 4,831 supplied candles processed; no recorded input, processing, execution or end-window failures.
- 38 close rows for 38 distinct positions: 24 long, 14 short; 21 MARA, 15 RIOT, 2 NVDA. TSLA and COIN inputs were processed without entries.
- Zero commissions; independently recalculated directional price/quantity P&L and every recorded balance step agree. $10,000 became $10,039.124160000001.
- No same-asset overlap in the recorded entry-to-exit intervals. No reported positions remained at the end.
- Exit reasons include stop loss, trailing stop, take profit, invalidation, channel trail and maximum-hold exits.

This is bounded mechanical evidence, not profitability, all-strategy maturity or live execution proof. No partial exits occurred. The subsequent completed-position repair and repeated replay are documented below; the controlled Matrix comparison is recorded below. [Actual Chrome import/save/reopen proof](../backtester-csv-numbers/README.md) now covers these generated native/Matrix samples; partial-exit population semantics remain open. Passive TRAI cannot reach its provider in mandatory isolation; its visible offline errors are not online TRAI verification. The existing 250-bar retention and strategy readiness limits are unchanged.

## Review and delivery

The [independent Astra source review](REVIEW.md) returned `no_break_found` for candidate `7e49d845a8f68674c76eb1f0d9f82ee399ae14c6` under Trey's standing Mercury exception. The parent separately verified actual fee behavior and bounded replay outputs. Only the fee-selection logical change is delivered with these supporting receipts. No live PM2 process, operator state, journal or learned bank was modified by the isolated replay. The active repair does not restart the bot.

## Completed-position repair and second replay

The next [logical repair](../backtester-position-outcomes/README.md) corrects whole-position records after partial exits and commissions. Its actual production-method cases are separate from the historical sample. [Replay comparison](REPLAY-COMPARISON.json) proves the second bounded native run matches all 38 prior rows across 25 economic fields, the final balance and all 38 persisted decision net outcomes. The second capture completed in 73.62 seconds. Its [source manifest](fixtures/source-manifest-after.json), [input manifest](fixtures/HISTORY-AFTER.json), capture helper and [lossless report](receipts/native-report-after.json.gz) retain the executed identity. Full output remains locally in `attempt-02/`. The capture helper's inherited introductory comment says “not yet run”; this section and the actual capture receipt supersede that pre-execution comment without rewriting executed helper bytes.

These runs compare economic behavior before and after a reporting-only repair. The subsequent [Matrix experiment](../backtester-matrix-fee-comparison/README.md) repeats a CandlePattern baseline and changes only the explicitly selected fee profile; it is a distinct tuning-profile run, not the same all-strategy sample. Native report metrics remain exit-row based; corrected state/ledger/header statistics concern whole completed positions. They coincide in this no-partial window, which does not establish general equivalence. No live activation occurred.
