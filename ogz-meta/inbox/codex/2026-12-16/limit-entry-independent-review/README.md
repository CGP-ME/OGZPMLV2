# Independent LIMIT entry contract review — 2026-12-16

The candidate needs a correction before this behavior is accepted: its simulated stock LIMIT orders can remain open across the native order's DAY expiry and fill on a later trading day. One actionable P2 finding is established below. This is a bounded entry-contract review, not a whole-bot verdict or evidence of runtime activation.

Question supplied independently: **How can a selected strategy LIMIT entry fail or cost money between selection, venue submission and recorded position?**

- Base: `0374364ac55189c2a09eaddd1a8e0c771e2e6798`.
- Candidate tree: `d117d97fb5f3d023251740abb2f558129187aa1e`.
- Candidate changes eight files. Exact blobs, complete-file sizes and SHA256 values are in [source-manifest.json](source-manifest.json).
- Review began with pinned code, actual callers and the complete base-to-candidate diff. Author fixtures and results were not read. The supplied private source manifest was used only for source identity.
- The helper reads hash-verified source text pinned to the candidate, rather than relying on the concurrently dirty checkout. The working OrderExecutor and runner already differ from the pinned candidate; this report does not approve those additional changes.

## Finding LIMIT-01 — P2: simulated stock LIMIT orders outlive native DAY orders

**Reachable trigger.** An ORB/FVG stock entry selects a resting LIMIT during regular trading hours. Its price is not reached that day. A multi-day replay continues into the next trading day, when price reaches the old limit. The candidate's simulated order is still open and fills, although the corresponding Alpaca order is configured as DAY and would have been canceled at the previous close.

**Producer and consumer evidence, all at the pinned candidate:**

- `modules/OpeningRangeBreakout.js:456-508` produces the FVG LIMIT entry, and `core/StrategyOrchestrator.js:1835-1883,2865-2875` carries the selected order type and limit price.
- `core/OrderExecutor.js:95-102` submits the native LIMIT without an explicit TIF override. `brokers/AlpacaAdapter.js:498-508` supplies `broker.alpacaOrder.timeInForce`; `config/internals.json:891` sets that value to `day`. The native adapter does not mark the order extended-hours eligible.
- `core/OrderExecutor.js:229-239` saves the simulated pending order with creation time, but without the native time-in-force or its expiry. `_simulatedLimitEvidence`, especially `272-283`, accepts any later matching candle whose start is at or after order creation. Its terminal conditions are an already saved terminal result, explicit cancellation, or a fill; no session expiry is checked.
- `core/TradingLoop.js:1310-1313` supplies subsequent native candle evidence to this method in paper and backtest modes. `core/BacktestRunner.js:460-525` continues to run the normal cycles over successive supplied dates. Its explicit cancellation at `417` is reached when a symbol exhausts its supplied streams (`541-550`), not at each daily close. Static backtest session startup is also explicit at `core/SessionRouter.js:308-312`.
- An unresolved saved order owns the symbol and remaining capital (`core/OrderExecutor.js:55-65,3187-3195`; `core/StateManager.js:901-904`). Thus an order left alive beyond its native lifetime can also block a fresh same-symbol entry and retain capital until an impossible later fill or end-of-data cancellation.

The venue expectation is independently documented: regular-hours Alpaca DAY orders expire after that day's close if still unfilled; an order initially submitted after the close has different next-day queuing semantics. This reproduction submits during regular hours, so that exception does not apply. [Alpaca order time-in-force documentation](https://docs.alpaca.markets/us/docs/orders-at-alpaca#time-in-force).

**Observed isolated result.** A simulated buy limit of 95 submitted on `2026-12-16T15:06:00Z` remained unfilled on a later same-day candle with low 101. A `2026-12-17T15:00:00Z` candle with open 94/high 97/low 93/close 96 then generated a fill of ten shares at 94, timestamped `2026-12-17T15:01:00Z`. The receipt records `nativeAlpacaTimeInForce: "day"`, `retainedLateSameDay: 1`, and `additionalFills: 1` under `dayOrderNextSession`. Both dates are successive regular weekdays; both order submission and next-day fill are during regular US equity hours.

**Consequence.** Paper/replay positions and resulting profit/loss can include entries that the corresponding native venue order could not make. Stale pending orders can also suppress the next day's intended entries. This is a missing part of the newly added simulated pending-order lifecycle, not a requested change to strategy timing or profitability parameters. The base had no equivalent simulated resting LIMIT lifecycle in this method; no broader claim about historical reversals was investigated. Preserve the venue order's existing lifetime and prevent an expired simulated order from consuming later candles; do not invent a new strategy expiry value.

**Existing calendar ownership.** `foundation/MarketCalendar.js` is already the production US-equity session owner. Its configured timezone/session minutes are loaded at `522-527`; `getNYTimeParts` at `381-401` supplies the NY session date and minute of day; `getMarketPhase` at `413-443` supplies `isRTH` and the day's `rthCloseMinute`, including its existing half-day branch. `core/SessionRouter.js:24,387-388` and `core/CandleProcessor.js:732-750` already consume those calendar surfaces. The candidate does not supply an order-level expiry timestamp from that owner to `_submitSimulatedLimit` or `_simulatedLimitEvidence`. SessionRouter's scheduled checks are installed only for scheduled mode (`339-356`), and `_checkTransition` returns immediately in static mode (`383`), so they cannot substitute for DAY expiry in static multi-day backtests. This identifies an existing source for session facts; it does not certify every holiday rule or prescribe a new timeout.

## Exact-method verification and limits

Command, executed once through the mandated launcher, exit **0**:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/limit-entry-independent-review/fixtures/pinned-source.json --fixture ogz-meta/inbox/codex/2026-12-16/limit-entry-independent-review/fixtures/limit-contract.cjs -- node ogz-meta/inbox/codex/2026-12-16/limit-entry-independent-review/fixtures/limit-contract.cjs
```

Receipt: [limit-contract.log](limit-contract.log.gz), 611 lines / 18,943 bytes, SHA256 `21835436f17d6d8c0ecab1b7b89fd21ac5ecf670347242f45fbcb967983c179f`. The complete receipt was read. An initial combined read was truncated by unrelated git-status output; the log was then read again by itself in full. The successful exit means the assertions established the recorded behavior, including the failing DAY-parity observation; it does not mean the candidate has no defects.

The fixture parses and executes exact candidate method bodies for order price resolution, native/simulated submission, worker serialization, reconciliation, execution-evidence checks, and saved-order updates. FeeModel and AssetRegistry use their pinned source. Broker responses, adapter metadata, state persistence, clock and final accounting/report sinks are synthetic and labeled as such. The final accounting sink invokes the real `_resolveExecutedEntryPlan` and saved-order accounting update, but does **not** prove real position-file persistence, journal writing or account-balance reconciliation. No broker requests or provider calls occur.

| Boundary exercised | Result and practical limit |
| --- | --- |
| Alpaca price rules | Buy `279.345` becomes `279.34`; sell becomes `279.35`; exact `128.17` stays unchanged. Sub-dollar sell `0.99995` is re-resolved to `1.00`, and buy to `0.9999`. This preserves the requested maximum buy/minimum sell price under the venue rule. |
| Kraken metadata prices | BTC uses supplied pair tick `0.1`; SHIB uses `0.00000001`. Missing pair metadata and wrong broker ownership return explicit unavailability. No invented price increment is used. |
| Native pending order | Submission sends LIMIT price text `99.12` and ten shares. Acceptance alone creates no fill. Subsequent cumulative evidence applies four shares at 98 and six at 97; another poll does not apply them again. External broker responses are synthetic. |
| Simulated resting order | A pre-submission bar and another symbol's bar do not fill it. A post-submission gap opening through the limit fills at the favorable opening price. Simulation remains explicitly `brokerFillConfirmed: false`. |
| Busy reconciliation | A candle arriving while the same saved order's worker is busy queues behind that worker. A joined poll waits. The queued candle fills once and the worker map is released. This covers the selected interleaving, not every possible process failure. |
| Short entry and immediate execution | A resting short limit 105 fills on a later open 106; a marketable buy limit 100 with submission mark 99 fills at 99. |
| Cancellation | Canceling an unfilled simulated order settles it with no accounting fill. |
| Native DAY lifetime | **Mismatch reproduced:** an unfilled regular-hours stock order fills next day in simulation. |
| Unsupported webhook LIMIT | The existing route cannot independently read/cancel a resting order, and this candidate refuses that LIMIT route explicitly. |

The price-rule expectations were checked against [Alpaca's limit-price precision rules](https://docs.alpaca.markets/us/docs/orders-at-alpaca#sub-penny-increments-for-limit-orders) and [Kraken's AssetPairs metadata contract](https://docs.kraken.com/api-reference/market-data/get-tradable-asset-pairs). The Kraken fixture provides synthetic metadata using the documented fields; no current exchange metadata was fetched or claimed.

## Source boundaries examined

The complete eight-file diff was read. Targeted candidate source reads traced these boundaries (ranges denote actual reviewed sections, not whole-file coverage claims):

- ORB/FVG signal producer: `modules/OpeningRangeBreakout.js:370-510`; selected-strategy producer and final returned result: `core/StrategyOrchestrator.js:1820-1905,2800-2982`.
- Order execution: `core/OrderExecutor.js:45-380,2510-2815,2970-3020,3150-3225,3285-3355,3900-3960,4058-4320,4410-4565`, plus the changed submission/route hunks. This covers side/type intent, rounded entry price and quantity, saved-order occupancy, pending work, fill-derived entry geometry and the real open-position consumer. Unrelated exit sections were not re-audited as part of this review.
- Saved-order ownership and accounting: `core/StateManager.js:880-912,1230-1320,1450-1510`.
- Native-candle capture and pending-order consumption: `core/TradingLoop.js:950-1205,1250-1400`; replay chronology/end cancellation: `core/BacktestRunner.js:390-570`; runner reconciliation monitor and callback wiring at `2535-2580` and the changed `3618` binding.
- OrderRouter's added decimal helpers, `resolveLimitPrice` and native send/owner methods: added diff and `55-355`. Alpaca native request and added price rules: `485-540` and the added method around `1017`. Kraken adapter constructor/startup, native order request and added price-rule method: `1-135,175-220` and the method around `522`. The underlying Kraken adapter's metadata producer and order text consumer: `kraken_adapter_simple.js:70-90,125-185,882-923`.
- Pinned settings/internals and AssetRegistry/FeeModel paths supplying broker, symbol, fee and tick inputs. Full source copies and hashes are retained for repeatability; merely copying a complete file is not claimed as reading it all.
- Follow-up calendar-owner check: all `foundation/MarketCalendar.js:1-540`, `core/SessionRouter.js:295-405`, and `core/CandleProcessor.js:715-765`; verified the existing calendar surface and its exact consumers without executing or changing them.

No additional actionable defect was established in selection-to-plan order-type propagation, side-preserving venue price rounding, native accepted/partial/filled distinction, the selected busy-worker interleaving, or fill-price propagation into the inspected real position consumer. This statement is limited to those paths and source versions.

Unverified: full selector-to-journal execution by this reviewer; real disk recovery/restart; real broker connectivity, metadata freshness, liquidity, partial-fill scheduling and cancellation races; every daylight-saving/holiday/early-close lifecycle; actual paper-process behavior; live venue orders; slippage/queue-position realism; profitability or calibration. These gaps are not silently upgraded by the author's separately reported integration result, which was not read for this independent review.

## Workspace and delivery

Branch remained `codex/archive-legacy-env`. Parent deliveries during this review advanced HEAD to `366a2f14` after `0162e08f` and `0374364a`; the review source stays pinned to the explicit candidate above. The shared checkout retained unrelated tracked and untracked work. No production file, index, commit, PM2 process, setting, credential, operator state, transition store or memory file was mutated by this reviewer. Only this scoped fixture/report/receipt directory was written. The single helper slot was released immediately after the run. Parent owns correction, shared worklog, re-review, atomic delivery and any separately authorized activation.


Delivery archive note: complete large source pins and logs are retained losslessly as `.gz` files. Original names, sizes and SHA256 values in this report describe the decompressed bytes. Before reproducing a historical command, decompress its named JSON fixture back to that original path; the isolation launcher itself does not accept `.gz` fixture arguments. The parent entry packet records the archive manifest.
