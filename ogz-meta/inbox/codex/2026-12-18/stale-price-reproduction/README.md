# Executed reproduction of stale-price paper exits

Run on December 17, 2026 Pacific / December 18 UTC. Source baseline:
`96f618e013c355698226e8edadd640970ef2d1d6`, branch `codex/archive-legacy-env`,
including the eleven explicitly preserved working-file changes. The source hashes
in [results.json](results.json) identify the actual executable inputs.

**The current production methods reproduced the defect.** SessionRouter refused
an old price, then TradingLoop's exit monitor passed that same price to the real
paper executor. It produced a simulated fill, removed the position and saved a
completed record. The record remained after actual StateManager save/load.

| Synthetic position | Price age | Existing eligibility limit | Session close | Exit monitor / executor |
| --- | ---: | ---: | --- | --- |
| NVDA short, 2 shares | 421.270 s | 120 s | Refused; no dispatch | Closed at 123.12152999999999 |
| RIOT long, 12 shares | 423.503 s | 120 s | Refused; no dispatch | Closed at 16.7266325 |
| NVDA short control | 1 s | 120 s | Price eligible | Closed at 123.12152999999999 |
| RIOT long control | 1 s | 120 s | Price eligible | Closed at 16.7266325 |

The stale mark prices and ages come from the [December 16 runtime evidence](../../2026-12-16/stop3-paper-verification/exit-price-evidence.json).
Synthetic entries use BreakRetest's existing configured 240-minute maximum hold,
held for 241 minutes, with entry prices 126 and 16.38. They are not copies of the
historical positions or a reconstruction of their profit. The two stale fill
prices nevertheless match the historical observed fills because the same mark
and configured slippage reach the same production calculation.

## What actually ran

The [fixture](fixtures/reproduce.cjs) imports the current modules unchanged:
ConfigLoader, StateManager, IndicatorEngine, PolicyBuilder, ExitContractManager,
MaxHoldChecker, SessionRouter, TradingLoop, OrderExecutor and TradeJournalBridge.
It creates synthetic open positions through StateManager, records their entry
receipts, loads synthetic candle history into the actual indicator engine,
executes SessionRouter's close method for the stale cases, and then executes
`TradingLoop.checkExitsOnly` through `OrderExecutor.executeTrade` and
`StateManager.applyFill`. Production exit decisions, execution and state mutation
are not replaced with predetermined return values.

The fresh controls change the mark's observation age to one second. All four
cases inspect actual executor results and compare completed records before and
after StateManager reload. The [complete final output](reproduction-v4.log) retains
the entry/exit journal and replay writes, as well as the state mutation traces.
The helper's exit code 0 means the reproduction completed; **it does not mean the
bot passed acceptance. Both stale cases demonstrate wrong behavior.**

Repeat with:

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-18/stale-price-reproduction/fixtures/reproduce.cjs -- node ogz-meta/inbox/codex/2026-12-18/stale-price-reproduction/fixtures/reproduce.cjs
```

## Fixture corrections and limits

- First attempt stopped because the fixture omitted the resolved `dataFeed`
  configuration from the runner context. Its fixture and output are retained.
- The second attempt reproduced both stale closes, but lacked matching entry
  receipts in its synthetic journal. That warning was a fixture setup omission.
- The third attempt exposed the fixture's incomplete entry reporting metadata
  and incorrect expectation of a boolean from `recordEntry`.
- The final attempt supplies the actual context and entry-record contract. Both
  stale closes remain, and the real journal records all four exits. Only the
  fixture changed across attempts; production sources and settings did not.
- Learning is outside this reproduction: positions have no strategy-produced
  entry features or pattern-memory service. The resulting outcome/health warnings
  are retained and are not classified as newly reproduced production defects.
- No full runner boot, live feed, broker request, customer browser or entry
  selection was exercised. Notifications use synthetic sinks. The clock is
  explicit and synthetic; production log text may independently print wall time.
- This fixture begins at saved-position creation, not a complete entry/account
  lifecycle. It proves stale exit acceptance and completed-record persistence,
  not whole-account accounting correctness or calibrated profitability.
- The isolation launcher excluded operator state, credentials, home, PM2 sockets
  and external networking. No running process or production account was changed.

## Review and disposition

The executor checked the full final output, current-module hashes, both stale
cases, fresh controls, completed-record reloads and the fixture's actual call
boundaries. No fresh independent reviewer or paid model was called. The earlier
independent runtime review remains historical supporting evidence; it is not a
review of this new fixture.

This packet adds executed evidence for the first selected failure. It does not
confirm the rest of the external source-review inventory. No production repair
or runtime activation occurred, and Stop 3 remains open. After a repair, this
same scenario must establish that stale prices cannot create simulated completed
trades while valid fresh-price exits still work; actual paper acceptance remains
a separate required observation.
