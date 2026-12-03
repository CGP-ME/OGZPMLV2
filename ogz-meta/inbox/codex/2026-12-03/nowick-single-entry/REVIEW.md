# Independent NoWick single-entry review — 2026-12-03

Question: How can NoWick setup evaluation and the resulting entry handoff through
the production strategy selector, TradingLoop and executor fail or cost money in
production?

Reviewed tree: `4f96e02af18c861a3b5498c8f1e1975b437d51b6`.
Base commit: `00e49464dd7cf5e5c4dcf0a930b7a2bc2accdf79`.
Reviewer: independent delegated agent `astra_backtest_commands`, under the
authorized independent-review exception. No paid provider call was made. The
author's conclusions and verification fixtures were not read before this review.

**Result: no blocking defect found in the six-file single-entry correction.**
This conclusion covers the reviewed setup-to-entry behavior, not all NoWick policy
or trading behavior. All source line references below refer to the pinned tree.

- `modules/NoWickImbalance.js:347-375` consumes one selected pending level and
  returns one signal; other levels remain pending. Scope remains symbol/timeframe
  owned at lines 503-519.
- `core/StrategyOrchestrator.js:2365-2398` preserves structural geometry validation;
  lines 2759-2773 select one winner; lines 2887-2929 produce one exit contract and
  result without entry fanout.
- `core/TradingLoop.js:977-1014,1045-1051` serializes analysis/execution per symbol;
  lines 1844-1889 contain one execution handoff for the selected decision.
- `core/OrderExecutor.js:1767-1799,3148-3164` refuses entry when the symbol already
  has an active trade, regardless of requested direction or timeframe. The gate
  precedes sizing/submission. `core/StateManager.js:4129-4141` normalizes the symbol
  and selects its active trades without filtering by strategy or timeframe.
- `config/settings.json:3050` sets NoWick's maximum concurrent entries to one.
  A pinned-tree search found no remaining fanout/twin identifiers in `core`,
  `modules`, `foundation`, `config`, `tools`, or `run-empire-v2.js`.

An inherited limitation remains: a NoWick setup is consumed when its signal is
emitted, before final strategy selection or order acceptance. A higher-ranked
strategy or subsequent entry rejection can discard that opportunity. Producer and
consumer evidence: module lines 347-355, selector lines 2301 and 2759-2773, and
TradingLoop evaluation at 1360 before entry checks at 1607. This predates the
correction and does not introduce another order. The review does not prescribe a
retry policy or claim this limitation was repaired.

The independent probe used real NoWick formation/trend/touch methods, its real
registration, strategy selection, exit-contract construction, TradingLoop analysis
and handoff, and executor occupied-symbol checks. Deliberate rising candle geometry
and its price-reflected falling sequence each formed two pending levels. For both
directions, one retrace produced exactly one handoff (`BUY` / `SELL_SHORT`), retained
one older pending level, carried `maxConcurrentEntries: 1`, and emitted no fanout
metadata. Four actual executor calls—both requested directions against an existing
long or short on another timeframe—returned `asset_already_open`, with zero order
submissions. All 57 imported repository module hashes matched the pinned Git tree.
The run recorded 15 observations and exited zero. Complete stdout/stderr was read.

Evidence is under
`ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/nowick-review/`:

| File | SHA-256 |
| --- | --- |
| `probe-02.log` — successful full output | `98fcc09c0e595ffd9f9add98392d82de39f3c44e654efca217890720eddaf83c` |
| `fixtures/probe.cjs` | `5cc7640ece6df2eda0f0bb6762bd9e140ce58eb75df0024f6611859d5c6c55dc` |
| `fixtures/run-review.py` | `dd14abee13371fb424285bda6fc7881e99ac611a488e54e0aaec286dd8e3cd73` |
| `fixtures/pinned-source.json` — local-only source snapshot | `5c416869f13dfdcbc2e75c967970287bc3addf7e90e9fb36dabb1d46d48ca836` |
| `probe-01.log` — retained fixture setup failure | `04a7e653ec7748501ab9af5cf3b0a7258bed2a7e295f5cfc1244bd634536fbc2` |

The initial fixture correctly stopped because the default profile required absent
credentials. The successful run uses the existing typed `current-eval` backtest
descriptor with `ttp_real`, no override values, and no ambient environment changes.
Pinned Git versions replace dirty source only inside the disposable snapshot.

Reproduce from the repo root using the retained local snapshot:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/nowick-review/fixtures/pinned-source.json \
  --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/nowick-review/fixtures/run-review.py \
  --fixture ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/nowick-review/fixtures/probe.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-03/backtester-command-contract/nowick-review/fixtures/run-review.py
```

Probe boundaries: other registered strategies are excluded from the fixture;
market/indicator inputs and observation sinks are supplied by the fixture. The
entry execution callback records the handoff without submitting an order. Occupied
positions are fixture-owned state used for separate actual executor calls. This
does not prove fills, accounting, profitability, original-indicator parity, or
runtime activation. Source review covers selection and symbol serialization;
the probe is not a concurrent broker integration test. The six production blobs
were reviewed independently of later test-only constructor-fixture updates.

No production edits, staging, commits, provider/broker calls, or runtime actions
were performed during this review. Keep the large pinned-source JSON local.
