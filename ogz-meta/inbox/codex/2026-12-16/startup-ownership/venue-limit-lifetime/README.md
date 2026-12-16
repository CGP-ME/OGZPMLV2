# Venue LIMIT lifetime author evidence

Author verification is complete: **23 cases passed, helper exit 0**, after the parent corrected the existing Calendar date producer. The first run exited 1 at the Black Friday half-day assertion and remains preserved below. Lifetime production source did not change between runs. Final clean-candidate review and delivery remain parent-owned. No commit, runtime activation, broker request, or operator-state action was performed by this lane.

The bounded defect is that the selected LIMIT instruction persisted as a simulated order without the lifetime or session restrictions of its native venue. Candidate tree `d117d97fb5f3d023251740abb2f558129187aa1e` could fill a saved Alpaca DAY entry using a next-day candle, while native submission sent DAY. The fixture's first case reproduced that old next-day fill through the original Executor and current real StateManager/TradeJournalBridge with synthetic state.

The owned correction is limited to `core/OrderExecutor.js`, `brokers/AlpacaAdapter.js`, and `brokers/KrakenIBrokerAdapter.js`. [owned-change.patch](owned-change.patch) is the exact incremental change against the preceding working bytes, preserving the parent's entry work and inherited sizing edits. The fixture embeds the original candidate Executor and the preceding working versions of these three files in [source-pin.json](fixtures/source-pin.json.gz).

Alpaca's existing adapter now supplies its configured DAY value and regular-session contract alongside its price rules. Kraken's adapter supplies the documented GTC semantics of the existing AddOrder request that omits `timeinforce`. The existing OrderRouter retains that metadata. Executor saves the lifetime with each accepted LIMIT order. Native LIMIT submission passes the frozen TIF to the existing transport; the native market-exit path is unchanged. Simulated DAY submission asks the existing MarketCalendar for the eligible New York date and regular close, then saves those bounds. No second calendar or strategy timeout was introduced. [Alpaca order documentation](https://docs.alpaca.markets/docs/trading/orders/), [Kraken AddOrder documentation](https://docs.kraken.com/api-reference/trading/add-order).

Simulated reconciliation evaluates an eligible closing bar before expiry. An untouched order expires through the existing terminal-order reconciliation when ordered candle evidence reaches or passes its saved close. A wall-clock poll does not expire it ahead of a delayed closing candle. If final feed evidence never arrives, its reservation remains visible until existing reconciliation or explicit cancellation can settle it. Missing or unsupported venue lifetime metadata is rejected before acceptance. A legacy saved simulated order without lifetime evidence is preserved as unavailable until explicit cancellation; it is not assigned an invented expiry.

## First run and calendar boundary

The exact first-run fixture is [venue-limit-lifetime-first.cjs](fixtures/venue-limit-lifetime-first.cjs), SHA256 `c2a6bf43cf870cee4ab8a4326e1b69195f5fd04ae31cf92d250e879e55e3049d`. The full failed output is [probe-first-failure.log](probe-first-failure.log.gz), SHA256 `18be6ed35d7b3d58c69fba7f31c88c5dbc49d89c9ac040210690b81c80965500`. [first-failure-manifest.json](first-failure-manifest.json) records its exact source hashes, configuration and result limits.

The first ten cases completed their assertions: original next-day fill; corrected BUY/SELL_SHORT overnight expiry with saved-state reload; BUY/SELL_SHORT final-bar fill; final-bar no-touch expiry; after-hours expiry; rejection of a bar crossing the close as fill evidence; premarket queue; and after-close queue. Case eleven failed before its half-day candle steps: the saved November 27, 2026 close was 960 minutes rather than the expected 780. The first fixture printed structured observations only on full success, so those first-run structured observations were not emitted. Its raw logs are retained; the revised fixture emits completed cases and the active case on error.

Current Calendar configuration is `America/New_York`, premarket 240, regular open 570, regular close 960, after-hours end 1200, half-day close 780, maximum next-open search 10 days. The isolation launcher also sets `TZ=America/New_York`. `MarketCalendar.js:170` parses the Thanksgiving date-only string as UTC; `:172` then adds one local calendar day. In that timezone the resulting Black Friday entry has Thanksgiving's date. The first matching Thanksgiving entry wins at `:209`, and November 27 is treated as a normal day. This is an existing date producer defect, not a new lifetime policy or an unsupported fictional fixture date: NYSE identifies November 27, 2026 as a 13:00 ET close. [NYSE holidays and hours](https://www.nyse.com/trade/hours-calendars).

The Black Friday expectation remained in the probe. The parent supplied separate Calendar candidate `a3ad6c7a7db3241ae200217753c3134948a56642`, source SHA256 `748fed7bb62ca5bd6d324b1eaedfd80e90e90da9b2851e8f598310fe406d706c`. The rerun used that exact file. [calendar-diagnostic.json](calendar-diagnostic.json) records Thanksgiving on November 26, Black Friday on November 27 and its close minute 780. The parent owns that correction's independent review and delivery. This lane did not edit Calendar or substitute another date to hide the failure.

## Completed author verification

[result.json](result.json) contains all 23 case results and the actual request payloads; [probe.log](probe.log.gz) retains the complete helper output. The final log SHA256 is `0305f36fbba6ed5732657424fb90cab780f5519c74e6ece79774b36d2cef55df`. [source-manifest.json](source-manifest.json) records all eleven asserted source hashes, both source versions, fixture/result/log identities and working-source qualifications. There were zero actual network calls.

| Evidence | Actual result |
| --- | --- |
| Original candidate and next-day candle | Reproduced the erroneous next-day fill. |
| Corrected BUY and SELL_SHORT, including saved-state reload | Next-day evidence expired the original DAY order, created no position and released its reservation. |
| BUY and SELL_SHORT final regular-session bar | Both filled at the synthetic executable price before expiry; timestamps remained the closing candle's end. |
| Closing no-touch, after-hours touch, and bar crossing the close | Expired without a fill; available capital returned from 9,800 to 10,000 and no occupied entry symbol remained. |
| Premarket and after-close submissions | Retained the order through ineligible candles and filled in the frozen eligible session. |
| Thanksgiving queue and Black Friday | Ignored Thanksgiving evidence, selected November 27 with 780-minute close, allowed its final bar and expired an after-close touch. |
| Summer close and spring DST weekend | Used the expected New York close/open despite the changed UTC offset. |
| Delayed final paper bar | Wall-clock poll after close retained the order; delayed eligible closing bar then filled. |
| Replay wall clock | A later real clock did not preempt the historical order; its historical closing no-touch candle expired it. |
| Configuration changed after acceptance | Existing saved DAY semantics remained unchanged. |
| Kraken continuous weekend | GTC order filled on the later Saturday candle without an equity-session expiry. |
| Unsupported configured TIF and missing venue contract | Both returned explicit unsubmitted failures with no order, position or reservation. |
| Legacy saved order without lifetime | Returned lifetime-unavailable, retained its reservation and position-free state, then settled through explicit existing cancellation. |
| Native Alpaca request builder | Sent `type: limit`, `time_in_force: day`, `limit_price: 100.00` despite a later synthetic config change; extended-hours field remained absent. |
| Native Kraken request builder | Sent LIMIT with `price: 100.0`, omitted `timeinforce` and saved the documented default-GTC receipt. |

The only unavailable-order warning in the successful log came from the deliberate legacy-without-lifetime case. It states that the original order remains reserved for reconciliation. Simulated fills correctly report `brokerFillConfirmed: false` in the result.

Exact lifetime source identities held for review:

- `core/OrderExecutor.js`: `3d92a665a2500ae3eb978c2dc436f5e2ead6db43b324e78a267af398f94e76f9`.
- `brokers/AlpacaAdapter.js`: `f4ba640a8cd73ced64713efab0d273c9bdff85506eb003c2c3e944f1f6931bff`.
- `brokers/KrakenIBrokerAdapter.js`: `01240d6893aa1871c52916d5149cdf60fd5dbb5e91a4cef7346428ca97896bf4`.
- Exact owned delta SHA256: `12e58f08fa969aa98b3e7eb0dc67afd99d4cde18ab21b697da249302190de687`.

## Verification command and limits

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/venue-limit-lifetime/fixtures/source-pin.json \
  --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/venue-limit-lifetime/fixtures/venue-limit-lifetime.cjs \
  -- node ogz-meta/inbox/codex/2026-12-16/startup-ownership/venue-limit-lifetime/fixtures/venue-limit-lifetime.cjs
```

The fixture asserts the candidate source manifest before importing the owners. It uses real Executor reconciliation, StateManager persistence/accounting and TradeJournalBridge, synthetic OHLC and isolated state, and real broker request builders with synthetic transport responses. It does not fetch provider metadata. Explicit two-unit plans intentionally isolate lifetime behavior from inherited sizing changes. It does not prove exchange queue priority, intra-bar execution ordering, provider acceptance, production fills, sizing correctness, or runtime activation. The working StateManager and Executor include inherited changes beyond the clean parent candidate; exact source hashes are recorded rather than treating working-source proof as clean-candidate proof. Parent-owned candidate review remains required after behavior verification. `git diff --check` passed for the three owned production paths, and the final incremental delta was checked byte-for-byte against `owned-change.patch`.


Delivery archive note: complete large source pins and logs are retained losslessly as `.gz` files. Original names, sizes and SHA256 values in this report describe the decompressed bytes. Before reproducing a historical command, decompress its named JSON fixture back to that original path; the isolation launcher itself does not accept `.gz` fixture arguments. The parent entry packet records the archive manifest.
