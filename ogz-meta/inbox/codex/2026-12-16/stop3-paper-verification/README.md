# Stop 3 delivered repairs: source, paper activation and actual observations

December 16, 2026, Pacific. Source HEAD `ee43d4fbbe0e31024996a1b928816b2ab5ac578a`,
branch `codex/archive-legacy-env`, with the explicitly preserved working source.

**The twelve source repairs remain delivered and have bounded behavior/review
evidence. Their combined source was activated in paper. Startup ownership worked;
the complete exit/handoff path failed verification because another caller filled
two simulated exits from stale marks. Stop 3 remains open.** A later natural BTC
entry proves one selected strategy's entry-to-saved-policy connection. It does
not turn every unobserved strategy condition into a runtime pass.

## What can be crossed off, and at which evidence level

The [twelve-row matrix](repair-matrix/README.md) links every individual commit,
author behavior receipt, independent review, current owner comparison and remaining
limit. Its [manifest](repair-matrix/source-receipt-manifest.json) pins 36 source-owner
records and 112 receipt/report hashes. The matrix is an inventory, not another
independent review. Final runtime evidence below supersedes its interim,
parent-reported activation paragraph without changing its frozen source findings.

| Item | Result established here | What it does not establish |
| --- | --- | --- |
| Twelve delivered repairs | Existing behavior evidence retained; exact current owners/overlaps reconciled; source activation recorded | Every strategy firing naturally, every exit variant, or universal customer Save/render acceptance |
| Combined working LIMIT/budget/position path | Parent actual-owner save/reload/fill proof, plus independent 24-assertion/five-case review | Native venue acceptance, every concurrent/configuration combination, or a guaranteed post-fill dollar ceiling |
| Existing non-flat paper recovery/startup | Six-case actual-owner rehearsal, fresh account reconciliation, saved stocks ownership restored, feed authenticated, history loaded, runner ready | A successful complete stocks-to-crypto flatten/handoff; the subsequent two stale-mark closes failed |
| Natural decision loop | Five authenticated dashboard `signal_analysis` deliveries during the five-minute window; all HOLD | A positive candidate or fill within that window, or browser rendering |
| Later natural BTC entry | At 1:15:01 PM PST, one simulated 15m EMASMACrossover short persisted with selected owner, score attribution, higher-frame checks and frozen EMA input | Natural EMA reversal completion, calibrated score meaning, or all-strategy acceptance |
| Current-price exit custody | Actual runtime counterexample independently confirmed | Not repaired by this verification task; do not accept the two affected outcomes as current-price performance evidence |

The [parent LIMIT probe](current-limit-budget-v2.log) runs actual working
ConfigLoader, OrderExecutor, StateManager, PolicyBuilder, ExitContractManager,
OrderRouter and JournalBridge owners inside the mandatory isolation launcher.
Both BUY and SHORT preserve a $500/5-share LIMIT plan at 100 across pending-order
save/reload, fill at the eligible limit, retain their frozen policy, and refuse a
duplicate fill. The first fixture attempt used a historical candle without moving
the synthetic clock to its event; it was correctly refused. Both the first fixture
and failed log are retained; only the fixture clock changed before the successful
run. This is not a hidden production retry or changed trading rule.

The parent probe can be repeated only through the offline isolation launcher:

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/stop3-paper-verification/fixtures/current-limit-budget.cjs -- node ogz-meta/inbox/codex/2026-12-16/stop3-paper-verification/fixtures/current-limit-budget.cjs
```

The [independent combined-source review](independent-limit-review/independent-review.md)
found no confirmed fixed-share execution/accounting defect in its bounded cases.
Its initially suspected favorable-short-fill ceiling issue was corrected after
checking the contract: five fixed shares filled at 101 have actual notional 505,
even when the plan used 500 at 100. The planning control does not establish a hard
post-fill dollar ceiling. No sizing policy was changed. Read its full limitations.

The [recovery rehearsal](recovery-rehearsal/README.md) preserves saved positions,
pending simulated orders and symbol halts; it refuses unresolved recovery, account,
intent and owner mismatches. It stops before live connection/hydration. The actual
runtime sequence below supplies those later observations separately.

## Authorized real paper operations and preservation

At 1:03 PM PST the four canonical processes were online, but the old bot remained
in `RECOVERY_REQUIRED` with two saved simulated stock positions. The [before
receipt](before.json) pins process/source/configuration identity. Private copies
of paper state, transition state, transition events and broker intents were hashed
before stopping; their [public manifest](preserved-before-stop.json) contains no
account contents. The previous 2,109 closed rows, COIN/MARA symbol halts and saved
position policies were retained.

Fresh read-only Alpaca paper account/position/open-order observations verified the
same account as the prior activation and saved positions, with zero native positions
and open orders. These saved trades are simulated local positions, not real broker
holdings. The [fresh receipt](paper-account-observation.json) hashes the identity;
the raw account response stays private. No order was submitted by these probes.

Under Trey's existing restart/reload authorization, only `ogz-prime-v2` was stopped.
With its PID gone and source/config/state checks repeated, the existing
`TransitionStore.recordTransitionEvent('SESSION_BROKER_RECONCILED', ...)` API
recorded the [operator recovery assertion](operator-recovery.json). The 3,860 latest
broker intents were committed, prior event bytes remained intact, and paper state
was unchanged. Entries remained frozen; startup independently rechecked ownership
and readiness. No journal deletion or hand-edited recovery flag was used.

At **1:06:07 PM PST / 21:06:07 UTC**, the command was:

```text
pm2 restart ecosystem.config.js --only ogz-prime-v2 --update-env
```

The launch used the canonical ecosystem environment. Bot PID changed from
3597167 to 3843146; supervisor, WebSocket relay and Stripe PIDs/start times remained
unchanged. The [after receipt](after.json) compares `/proc` launch keys for all four
processes, verifies the bot's paper profile and canonical cwd, and records no drift
in 679 captured source/configuration files or the credential file. This is
source/start/process/log continuity, not an in-memory byte attestation of every
loaded module. Existing working differences are explicitly qualified by the matrix
and reviews; they were not committed or rewritten here.

The restored stocks owner authenticated and hydrated 35 symbol/frame pairs. All
35 count-completeness flags were true; runner readiness and its 15-second exit
monitor were logged. Full history count is distinct from a current execution mark.
The old COIN/MARA feed halts remained; this operation did not clear their records.

## The actual failed exit check

SessionRouter rejected both stocks' 21:00 UTC historical marks at 21:06:40 UTC,
using the existing `dataFeed.staleDataMaxAgeMs=120000` from `config/internals.json`.
The separate exit monitor then asked for maximum-hold exits, and the paper market
fill producer used those same old marks:

| Position | Selected mark | Mark age at execution start | Simulated fill |
| --- | ---: | ---: | ---: |
| NVDA short, 2 shares | 123.06 | 421.270 seconds | 123.12153 |
| RIOT long, 12 shares | 16.735 | 423.503 seconds | 16.7266325 |

Existing 0.0005 slippage explains the exact fill arithmetic. It does not make the
old marks valid. The [independent review](exit-price-review/independent-review.md)
traces real hydration/mark timestamps, both refusals, exit-monitor calls,
MaxHoldChecker, simulated fills and saved full closes. Its [sanitized evidence](exit-price-review/receipt.json)
retains source lines, event timing and selected completed-record facts.

`TradingLoop._getTradeExitContext` selects a state price and reads its timestamp;
`_checkExitsOnly` checks positivity but does not carry a coherent current-price
eligibility contract to the simulated market fill. The maximum-hold reason can be
valid while its fill price is not. A repair confined to MaxHold would leave this
shared price consumer inconsistent. Fresh broker-confirmed fills have different
ownership and must remain distinct from local simulation.

The independent lineage comparison found the same unguarded TradingLoop caller
in prior activated source `541b7f95`, with its file hash matching that activation's
manifest. The caller therefore predates these repairs; this is not evidence that
the delivered freshness refusal was reversed. The prior activated Executor had
working differences, so the report qualifies its separate committed-source
comparison instead of equating those bytes.

These two paper closes are preserved, explicitly disputed execution evidence.
Their prior history was not rewritten, and no alternative fill price or corrected
profit was invented. This packet does not prove their downstream learning/export
containment. The source repair and any treatment of those downstream records remain
open. No actual broker order or real-account loss is established by these closes.

## Subsequent running observations

Once those simulated positions closed, the router activated crypto. That observed
transition is not accepted as a correctly priced flatten/handoff. The [hydration
receipt](hydration-observation.json) records all seven BTC frames: 1m and 5m returned
721 candles each against requests for 8,640 and 1,728, with `historyComplete=false`;
the other five counts were complete. Do not turn feed connection into a claim that
every requested history length was supplied. No additional backfill repair was
performed in this task.

The authenticated [dashboard observation](activation-dashboard-observation.json)
ran 1:06:05–1:11:05 PM PST, received price/candle/trace/state traffic, and completed
with no connection errors. It observed five [natural HOLD analyses](natural-analysis-summary.json).
The initial `bot_unavailable` settings response occurred during the intentional
stop; later settings responses matched the four inspected observability controls
and runtime fingerprint `23af35670c403e86e119787a7f75e9008199620ba80079a4e289ff490de1ffb3`.
This is authenticated message delivery, not a browser-render or universal settings
Save-to-consumer test. The bounded raw capture is private, not committed.

After that observation window, [saved-position evidence](natural-entry-observation.json)
records the new 15m BTC paper short at 1:15:01 PM PST: EMASMACrossover, approximately
0.003106525 BTC, simulated entry 43,760.7087, notional 135.9437384810706. Its decision
records original score 0.8344262295, adjusted score 0.9116106557, three higher-frame
confirmations, and the preserved strategy-owned EMA9/EMA20 definition/values in
the entry contract, frozen policy and decision ledger. Policy hashes agree. The
score is not a measured win probability; learning remains explicitly shadow-only.
No natural EMA reversal close was observed by this receipt.

The bounded stderr window also retains the earlier pre-stop recovery warnings,
the expected WebSocket close on stopping, one startup trace-scope-unavailable
message before activation, the two stale-price refusals, and an ntfy timeout.
The old hold messages are not recurring post-repair failures. The trace warning
and deferred ntfy issue are disclosed, not repaired or hidden here.

## Where this leaves Stop 3

The twelve listed source corrections are no longer an undifferentiated open
implementation list. Their exact evidence and unobserved runtime conditions are
itemized. The immediate new acceptance blocker is the exit-price evidence bypass.
It must be repaired at the common price/consumer boundary and exercised through
the affected paper callers before the stale closes can count as a passed check.

The remaining [whole-stop inventory](../../2026-12-15/stop3-whole-review/README.md)
is historical source research, not twelve newly recurring defects. After removing
the twelve delivered corrections from its implementation list, it still identifies:

- LiquiditySweep next-open/entry intent and session-clock selectability, disabled
  MarketRegime vocabulary, and bounded checks of zero ATR/minimum and volume input.
- Honest consumers/customer controls for OGZTPO votes, EMA periods, confidence
  sizing and the inherited aggregate-exposure control; actual nonfiring reasons.
- Learning readiness/custody and the requested history-based sizing mechanism,
  which is still shadow-only, plus per-strategy acceptance not supplied by one entry.
- The explicitly pending potential-upside tie mechanism. Do not replace it with
  an invented expected-profit figure or ask Trey to choose profitable numbers.

These retained items have different evidence levels and require freshness checks
when reached; they are not all newly observed runtime incidents. The two incomplete
BTC history counts and startup trace warning remain visible observations with
their boundaries. Profitable parameter calibration and the full multi-year gauntlet
are later work, not substitutes for customer-configurable plumbing.

No production source, configured value, strategy set or learned-bank content was
edited by this verification task. Real paper runtime did append state/history and
create the two disputed closes and the later entry. Documentation, fixtures and
sanitized receipts are this delivery. Mercury was not called; the fully aligned
independent Astra reviews use Trey's explicit exception. Stop 3 stays open and the
conditional `astra-lastwalk` branch switch has not occurred.
