# Strategy LIMIT entry contract — 2026-12-16

This packet records the reviewed source change for preserving the selected strategy's LIMIT intent through planning, native broker submission and simulated order custody. Independent review rejected the earlier candidates for concrete LIMIT-lifetime and cancellation-ordering mismatches. Candidate v5 has a clean independent Astra review under Trey's unpaid-Mercury exception; the parent is preparing its atomic delivery. It does not mark all Stop 3 strategy inputs or entry timing complete.

## Original defect and current change

OpeningRangeBreakout produces LIMIT order type and level geometry. The registered candidate retained that intent, but StrategyOrchestrator omitted it from its selected result and OrderExecutor always submitted native market entries. The prior producer-to-submission fixture captured both buy and short cases becoming market/null instead of retaining their limit. The selector omission traces to the original `e25b6c4f` implementation; no completed handoff repair has been established as subsequently reversed.

The selected result now carries orderTypeHint and limitPrice. The existing executor and router own validation, venue precision and execution. Native Alpaca/Kraken requests retain limit type and a fixed decimal price from the venue's actual rule. The requested buy maximum rounds down and sell minimum rounds up to a valid tick before sizing; the requested/executable price and metadata provenance remain in ORDER_PLAN. No new intermediary module, trading threshold or fee value is introduced.

Paper/replay limit entries use the existing saved broker-order state and reservations. An unfilled limit creates no position; later eligible native candles can supply explicitly simulated fill evidence. The same fill/accounting/journal path applies the position once. Open orders survive state reload and reserve capital; cancellation releases only the unfilled reservation. Periodic reconciliation and one-time candle evidence are serialized per existing order so a busy background worker cannot discard the touching candle. Replay end requests cancellation before closing remaining positions.

The acknowledged-only webhook route cannot establish resting-limit fills, so this candidate records an explicit blocked/unsubmitted result for that unsupported contract. It does not silently replace the requested limit with market execution.

## Source and evidence boundaries

[Candidate v5 identity](candidate-source-identity-v5.json) pins tree `bb0f0418bb33e2db5ca38ea0690a61e3dbbbedd9` against `0ecb0459b3522d1e2a6bc832bc014eb2969047f2`. The nine required source files exclude inherited executor sizing/slippage edits and parallel strategy changes. Each source-only fixture restores the pinned candidate before importing production modules inside mandatory helper isolation. A source archive is reproducibility evidence, not another live checkout.

The retained before run reproduces actual ORB producer → selected winner → planner → native request losing LIMIT type and price in both directions. Candidate integration exercises those real owners and later saved-order custody with synthetic broker responses and OHLC. The actual Executor, StateManager, PolicyBuilder, ExitContractManager and TradeJournalBridge prove save/reload, fill, cancellation, reservation and accounting. Concurrent-worker probes identify their explicit persistence/accounting doubles separately.

### Rejected candidates and corrections

- Original worker/precision review: [complete independent review](../startup-ownership/independent-orb-review/README.md). Busy reconciliation could discard one-time candle evidence; unrounded prices could violate venue ticks. Existing worker serialization and venue-owned decimal rules address these producers.
- Candidate v2 `d117d97f`: its [bounded integration results](pinned-candidate-v2-result.json) passed, but the [independent review](../limit-entry-independent-review/README.md) established that simulated stock orders outlived native DAY orders. That success was not sufficient acceptance. The lifetime correction preserves the native venue's declared TIF/session contract.
- Candidate v3 `f607a941`: [clean pinned integration](candidate-verification-v3-result.json) and [23 lifetime cases](candidate-lifetime-v3-result.json) passed, but [independent review](../limit-entry-independent-review/final-v3/README.md) then reproduced a later cancellation retiring an order before its already queued eligible candle could settle. Candidate v4 places cancellation persistence in that same order's queue. Earlier captured evidence settles first; later cancellation cannot erase it.
- Candidate v4 `6dc17685`: order-worker ordering was corrected, but the [actual constructor/caller review](../limit-entry-independent-review/final-v4/README.md) found that the runner never supplied `paperTrading` to TradingLoop and refused new-entry-blocked candles before pending orders could consume them. Earlier method fixtures supplied the flag themselves and did not establish this caller boundary. Candidate v5 injects the existing canonical flag, retains candle settlement and the existing entry gate in the same symbol queue, and makes force-flatten wait for that captured work before cancellation. Entry permission remains unchanged. The v3 method-level race is retained with its separate [caller qualification](../limit-entry-independent-review/final-v3/CALLER-QUALIFICATION.md).
- Lifetime verification also exposed the existing calendar civil-date bug. That producer was separately corrected, verified, reviewed and delivered as `0ecb0459`; the lifetime fixture was not changed to avoid the failing holiday.

[Venue-owner evidence](../startup-ownership/venue-limit-price/README.md) covers exact tick rounding and actual request builders with no network calls. [Lifetime author evidence](../startup-ownership/venue-limit-lifetime/README.md) documents DAY/GTC rules, regular sessions, holidays, early close, delayed final evidence and legacy unavailable contracts. Its original working-source proof is separately qualified; the parent candidate-v3/v4/v5 overlays exclude inherited source changes.

Failed helper packaging attempts are retained: the launcher correctly refused an unsupported compressed fixture suffix before importing target code. Final candidate fixtures carry compressed source in explicit `.cjs` source files accepted by the unchanged isolation launcher. Earlier fixture-only equity/path corrections remain in their dated logs. No failed attempt is counted as a successful behavior check.

[Pinned v5 integration](candidate-verification-v5-result.json) and [complete output](candidate-verification-v5.log.gz) retain the four existing behavior groups with exit 0. The [final independent review](../limit-entry-independent-review/final-v5/README.md) reports no remaining actionable defect in the focused contract. Its eight caller/queue cases use the real constructor expressions, runner dispatch, symbol queue and SessionRouter cancellation order; accounting and actual close execution are explicit recorder boundaries. Actual saved-position/accounting/reload evidence is supplied separately by the real-owner lifecycle fixture above. These are distinct proofs, not a claim that one fixture booted the entire bot.

## Limits

This is not live broker acceptance, a full replay runner, a natural paper trade or runtime activation. Candle-based simulation uses the declared later complete-bar range, not an exchange queue or intrabar path. It never uses a bar that began before order submission. No profitability or parameter-calibration claim.

The existing file-only Kraken replay may have no connected AssetPairs metadata; then provider-valid limit precision is unavailable and the entry is explicitly blocked. This candidate does not fetch venue data inside offline replay or invent price decimals. Future historical precision needs a provenance-bearing dataset/configuration contract. LiquiditySweep's separate next-candle-open intent and other native-history/time-window inputs remain separately open; this packet does not claim they are corrected.

No real broker request, runtime state/journal change, PM2 restart, environment reload or fee setting edit was performed. Independent review is complete; source delivery and activation remain separate. No runtime activation is part of this commit.

## Reproducing candidate v5

The explicit source fixtures contain only pinned repository sources and synthetic fixture inputs, with per-file hash checks. They are consumed solely after the launcher creates its disposable namespace. No launcher change, host trading-module import, credentials or operator state is needed.

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/candidate-source-v5.cjs --fixture ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/candidate-run-v5.cjs --fixture ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/observe-intent-v2.cjs --fixture ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/limit-lifecycle-v5.cjs --fixture ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/worker-queue-v5.cjs --fixture ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/lifetime-source-pin-v5.cjs --fixture ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/venue-limit-lifetime-v5.cjs -- node ogz-meta/inbox/codex/2026-12-16/strategy-entry-intent/fixtures/candidate-run-v5.cjs
```

Historical compressed JSON source fixtures, if needed for an earlier review, must first be losslessly decompressed back to their named JSON fixture before invoking that review's recorded launcher command. A `.gz` filename itself is not an accepted `--fixture` input. Earlier failed/rejected candidate sources are not the active implementation.
