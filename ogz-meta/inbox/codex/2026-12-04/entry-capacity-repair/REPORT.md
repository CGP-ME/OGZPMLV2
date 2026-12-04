# Entry capacity ownership repair

Authorized scope: reproduce and clear the verified position-slot handoff failure. Base `c2c687267ce8420988417770ffe4be310da1e4af`, branch `codex/archive-legacy-env`, 2026-12-04. Production candidate: `891e0d462b63129d2511d2915f7868763f8d00c8`.

## Failure and source repair

The inherited implementation counted active positions and requests currently executing. After an accepted but unfilled broker order returned, its request disappeared from that count. The saved broker order still reserved dollars, but no longer occupied a position slot. With a configured maximum of three, four sequential orders were sent. Both long and short reproductions demonstrate this.

`OrderExecutor.getOccupiedEntrySymbols` now derives one set from existing active positions, unsettled entry orders and in-flight requests. A partial fill and its outstanding order count as one asset. Settled records retained for reporting occupy no slot. Exit orders do not create an additional entry slot.

The current request is reserved before the first await and excluded only from its own admission comparison. Ownership is released in `executeTrade`'s `finally`; an accepted unresolved order remains represented by its existing durable broker record. The inherited forwarding `executeTrade`/`_executeTrade` split was removed: acquisition and release live directly in the execution method. No new wrapper, persistence store, watchdog, trading halt, fallback or throw was added. Reconciliation can always account an existing fill and exits can proceed at capacity.

TradingLoop's admission, max-position risk receipt and decision-autopsy count use this same owner. The autopsy identifies the count's basis and separately records the number of active trades. ConfigLoader's editable label now describes occupied assets rather than positions per symbol. The numeric setting remains three. Compared with the old committed code, this enforces the configured maximum across distinct assets; the inherited working proposal already attempted that book-wide behavior. One trade per ticker remains a separate occupancy rule. No sizing percentages, dollar-budget formulas or fee settings are adopted in this commit.

## Actual behavior evidence

The fixture uses actual executor submission, broker-order persistence, reconciliation, entry/exit accounting, contract/policy construction, PerformanceAnalyzer and TradingLoop risk-receipt methods inside `scripts/test-isolated.py`. Broker responses are explicit synthetic transport, and the pre-order admission collaborator is explicitly allowed or held/declined for the concurrency case. This is not a full TradingLoop replay or EvalRuleEngine acceptance run.

Three final helpers completed normally:

| Run | Result |
| --- | --- |
| Before repair, shared dependencies | Two reproductions: BUY and SELL_SHORT each sent four accepted/unfilled orders despite maximum three. |
| Repaired working source | 23 retained observations; all assertions passed. |
| Exact candidate with committed dependencies | Same 23 observations passed, retaining committed sizing and fee settings. Other inherited production changes are replaced with their base versions only inside the disposable sandbox. |

The repaired runs establish:

- Three accepted unfilled assets refuse the fourth before transport. A fresh executor instance reconstructs the same capacity from saved broker orders.
- Partial entry fills of 7, then 14, then 21 shares retain exactly one occupied asset. Capacity does not prevent recording those fills.
- Cancellation acknowledgment alone keeps the unresolved order counted. Terminal zero-fill cancellation releases its slot and the next asset can enter.
- Terminal cancellation with a seven-share fill preserves the resulting position and its slot.
- For both long and short positions, a confirmed seven-share partial exit leaves 14 shares and retains the slot. Closing the remainder releases it, even while settled broker records remain for undelivered journal receipts. Another asset can then enter.
- Explicit rejection releases the reservation. Unavailable broker execution evidence retains it. An extra asset is refused while that uncertainty remains.
- Concurrent requests reserve three assets before yielding; the fourth is refused. An opposing request for the same asset is refused without removing the first request's reservation. Declining the three held gates releases all three and sends no orders.
- The actual TradingLoop max-position risk receipt reports three occupied assets and a failed capacity gate even when its symbol-local active-trade list is empty.

[RESULTS.json](RESULTS.json) retains every named observation and log hash. [verify.cjs](fixtures/verify.cjs) exercises the production methods; [sources.json](fixtures/sources.json) pins each compared source and committed dependency. Full logs and pre-edit preservation remain local in `private/`.

The final repaired logs each retain four `TradeLogger error: this.ctx.logTrade is not a function` messages because this capacity fixture omits the runner trade-log callback. They occur after the observed local fill accounting. These runs are not error-free or proof of trade-log delivery; the capacity transitions and persisted quantities are independently asserted.

Initial fixture runs identified two setup omissions: an invalid direction-filter literal and a missing required PerformanceAnalyzer collaborator. The fixture now reads the canonical direction setting and constructs the actual analyzer as the runner does. No production guard or behavior was weakened. Earlier forwarding-method candidates and logs are superseded by the final direct-ownership candidate and final logs.

```bash
# Use before, working or candidate as the final argument.
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-04/entry-capacity-repair/fixtures/verify.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-04/entry-capacity-repair/fixtures/sources.json \
  -- node ogz-meta/inbox/codex/2026-12-04/entry-capacity-repair/fixtures/verify.cjs candidate
```

The source preflight intentionally rejects drift from the recorded snapshot. Do not remove identity checks to run against later code.

## Boundaries

No real broker, credentials, operator state, journal, PM2 process or configuration value was changed by the probes. Journal transport was absent; retained receipt records are evidence of local ownership, not delivery. Fresh executor instances are not an OS restart. The decision-autopsy writer received source review; only its risk-receipt method was exercised here, not a complete strategy-generated decision and dashboard cycle. This does not prove arbitrary event reordering, malformed historical state, cooperation between multiple bot processes, trading profitability, the historical gauntlet or runtime activation. Unavailable broker evidence intentionally continues to occupy capacity until actual reconciliation resolves it. Remaining inherited changes are still held for their own disposition.
