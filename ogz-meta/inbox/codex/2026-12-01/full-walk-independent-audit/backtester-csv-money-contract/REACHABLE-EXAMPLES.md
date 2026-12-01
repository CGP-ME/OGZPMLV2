# Reachable examples — not executed

These exact synthetic strings are manually traced through the pinned page. Predictions describe current source, not browser observations or a test PASS. All route through generic normalization unless otherwise noted. Line references refer to the frozen `public/command-center.html` source identity in REPORT.md.

**E1 — finite numeric contrary control.**

```csv
profit,entry_price,exit_price
25,100,110
-5,110,105
```

Lines 420–434 retain 25 and -5. Metrics yield total 20, one winner/one loser, profit factor 5, synthetic balances 10000 → 10025 → 10020, return 0.2%, fees zero. If these inputs were declared net USD outcomes, the P&L sum would be correct. The file alone still does not supply the 10000 start or prove zero fees.

**E2 — quoted separator changes both money and prices.**

```csv
profit,entry_price,exit_price
"1,234.50",100,110
```

The line split at 209 yields four cells. Mapping at 211 assigns profit `1`, entry `234.50`, exit `100`; the final `110` has no header and is ignored. The generic result is P&L 1, entry 234.50, exit 100. This occurs before any decision about supporting a grouped numeric format. A separate one-column input `profit\n$25\n` becomes zero at 429, as do `profit\n(25)\n` and `profit\n2%\n`. No invalid-cell result is returned.

**E3 — header order confuses percentage and money.**

```csv
return_pct,net_profit_usd
2,50
```

At 420, `return_pct` wins. The page labels the resulting 2 as `Net P&L +$2.00` with a derived 0.02% return on its synthetic capital, rather than retaining the distinct supplied 2 percent and 50 monetary amount. No conversion formula appears in the producer; this is selection/relabeling, not a computed currency conversion.

**E4 — event rows accepted as independent trade outcomes.**

```csv
trade_id,event,side,profit
T1,entry,buy,0
T1,exit,sell,25
```

Lines 425–431 ignore trade_id/event. The first row becomes long with zero P&L; the second becomes short with 25 P&L. Lines 439, 479–480 count two trades, one loss/one win, 50% win rate. The supplied event labels never participate. Replacing the header `side` with `type` causes `mt4` detection at 196, but dispatch at 224 still reaches the same generic processor; this is not a claim about any actual vendor's file schema.

**E5 — explicit gross and net variants require different fee treatment.**

```csv
gross_profit_usd,fees_usd,balance_after
100,3,5097
```

The code emits net-labelled P&L 100, fees zero, generated balance 10100. For a declared fixture contract where gross 100 excludes a positive cost 3 and there are no other changes, net would be 97. That contract is stated here for the example; the page does not record or validate it.

```csv
net_profit_usd,fees_usd,balance_after
97,3,5097
```

The second variant correctly retains 97; subtracting 3 again would give an incorrect 94. It still shows fees zero and generates balance 10097 rather than preserving 5097. Both routes use 429–433 and 478–485. A generic repair cannot safely equate these two fee bases.

**E6 — supplied capital ignored; missing amount equals real zero.**

```csv
starting_balance,profit,balance_after
5000,100,5100
```

The producer ignores both balance columns, generates 10000 → 10100 and reports 1%. Under the explicitly supplied simple cash-flow-free outcome meaning, the input capital implies 2%; arbitrary account statements may need more cash-flow evidence, so that arithmetic is not a general inference rule.

```csv
date,profit
2026-12-01,
2026-12-02,0
```

The first row's missing amount and second row's actual zero both become numeric zero, both count as losses, and their distinction is lost before saving. This is a monetary-presence defect, irrespective of whether the desired product calls a true break-even outcome a loss.

**E7 — non-finite value changes across save/reopen; old unknowns cannot be recovered.**

```csv
profit
Infinity
```

`Number('Infinity') || 0` remains Infinity. The summary net P&L and list P&L receive it; the initial `fmtUsd` renders `+$Infinity`. `JSON.stringify` in 737–738 turns those numeric Infinity properties into null. The list at 757 and reopened summary at 509 call `fmtUsd(null)`, producing `+$0.00`. This prediction uses the functions in source; none was executed here.

An old persisted generic result with `summary.netPnL: null` and a matching list item with `pnl: null` follows the same zero display. A finite old record can also preserve previously invented balances/fees unchanged because reopen at 795 does not invoke parsing or normalization. No real localStorage was read. Missing schema/mapping/raw inputs mean neither case can be repaired by knowing only the displayed number. By contrast, `formatProfitFactor(null)` deliberately renders N/A at 157–175.
