# SmartMoneySweep crypto-history shortage: cause and scope

Investigated December 8, 2026, on `codex/archive-legacy-env` at source base
`aefe78b77fdcf57e4894e1ff262c75eb1be51fa0`, with the inherited working differences
qualified in the [saved-cache observation](cache-observation.json).

**The observed shortage is explained by the configured qualifying-history demand
and the available native history. No new normal-switch or restart path that
deletes an already sufficient, valid cache was established.** The earlier cache
repair remains in place. This investigation does not justify reducing the required
history, substituting other candles, or building another collector by assumption.

## Direct saved-cache observation

At 09:20:50 Pacific, the cache last saved at 09:20:22 contained:

| Kraken BTC-USD frame | Retained rows | Qualifying rows | Required rows | Qualifying dates |
| --- | ---: | ---: | ---: | --- |
| 1m | 640 | 390 | 1,950 | December 7: 390 |
| 5m | 444 | 234 | 390 | December 5, 6 and 7: 78 each |

These are counts from a frozen read of the saved version-3 cache, not a new strategy
evaluation or provider response. The privately retained selected slots permit
rechecking the count. The JSON receipt pins the complete cache hash, configuration
values, source hashes and timestamps. The count uses SMS's actual December clock;
it does not certify that clock in other months. Raw cache data was not published.
The complete-cache hash and capture/save times are collector-recorded facts;
only the selected slots were retained for independent recounting, not the entire
cache body. The qualifying dates include weekends: this is the configured clock
window, not a verified stock-exchange trading calendar.

## Producer-to-consumer trace

1. [Current strategy configuration](../../../../../config/settings.json)
   declares five profile days, zero explicit bar override, RTH-only qualification
   and the 09:30–16:00 Eastern cash window. There is no crypto-specific exemption.
   [SmartMoneySweep.getHistoryRequirement](../../../../../modules/SmartMoneySweep.js)
   converts that to 1,950 one-minute or 390 five-minute qualifying rows, and requests
   8,640 or 1,728 raw rows respectively. Changing the window or count would change
   the strategy's declared inputs; no such change was made.
2. [Active-broker hydration](../../../../../run-empire-v2.js) takes the declared
   request size from CandleStore and calls `broker.getCandles` once per native
   frame. [The Kraken producer](../../../../../kraken_adapter_simple.js)
   converts the count to `since`. A larger count is not evidence of deeper coverage.
3. Kraken's [current OHLC endpoint documentation](https://docs.kraken.com/api-reference/market-data/get-ohlc-data)
   states a limit of 720 committed recent entries plus the forming entry; older
   entries cannot be obtained by changing `since`. This was checked in official
   documentation, not by issuing a fresh provider request. Kraken's separate
   [native OHLCVT archive](https://support.kraken.com/articles/360047124832-downloadable-historical-ohlcvt-open-high-low-close-volume-trades-data)
   was documented through September 30, 2026 when checked; that is not a source
   for the missing recent December sessions. No archive was downloaded or imported.
4. [SessionRouter](../../../../../core/SessionRouter.js) removes Kraken's active
   OHLC listeners when switching to stocks. When returning to crypto, it performs
   active-broker REST hydration before attaching the crypto callback. A connected
   Kraken socket during stocks is therefore not proof of CandleStore intake.
   Conversely, the listener switch alone does not prove history is irretrievable:
   a successful return hydration can recover candles still in the provider window.
5. [CandleStore](../../../../../core/CandleStore.js) retains the declared qualifying
   history alongside the ordinary working window. Save merges by native identity
   and observation time, preserving inactive broker/symbol/frame slots. Restore
   supplies older validated native rows inside active-broker hydration; it does
   not represent old history as current feed delivery.
6. [TradingLoop](../../../../../core/TradingLoop.js) freezes completed matching
   history through the decision cutoff. SMS's consumer reports unavailable when
   its qualifying count is short, and the runtime trace publishes that reason.
   No smaller or off-session profile is silently selected.

## Independent review and what remains

The previously fully aligned Astra reviewer independently traced these source
owners before receiving the author's current findings or cache counts. Its source
conclusion agrees on the acquisition constraint and did not establish ordinary
switch/restart deletion. It made no provider calls, tests, runtime operations or
edits. Its provider-cap statement was conditional on the adapter documentation;
the parent's official-document lookup above separately establishes that limit.
The subsequent independent artifact review recounted both selected slots, checked
their unique ordered timestamps and completed native scope, matched all ten source
hashes and the declared settings, and confirmed the official provider statements.
It found no blocking claim error within the stated source/cache boundary.

The existing [isolated cache/shortage controls](../../2026-12-07/smart-money-history/shared-history/README.md)
already distinguish a sufficient retained cache from a cold 721-row reply.
They were not rerun or presented as new runtime proof. This investigation made no
production change, new feed, setting change, restart or forced trade. The ordinary
retention and successful hydration path can accumulate qualifying rows, but this
snapshot does not prove when either frame will become ready or that a later
natural SMS candidate will execute. Those observations remain required.

One separate known source defect remains visible: SMS approximates Eastern DST
by calendar month, unlike the existing calendar owner. Parts of March/November
can be classified by the wrong hour. This is not the cause of the December count
shortage and is retained for a separately verified session-clock correction.
Daily automatic count semantics and the intended crypto use of the configured
cash window are also not redefined here. Stop 3 remains open.
