# Independent review: inherited invalidation declarations

Date: 2026-12-23. Reviewer: `astra_stop3_delivery_review`.

**Disposition: no blocker reproduced in the supplied candidate within this behavior.** It removes nine non-executable condition names from eight new strategy contract declarations. The real exit checker did not execute those names in the base. The candidate preserves tested stop-loss, max-hold and profit exits, and it does not change an existing implemented invalidation control. Existing positions retain their entry-time instructions and policy identity after the configuration changes and after a cold state reload.

Question: **How can the attached configuration change affect strategy-owned invalidation exits and the instructions retained on positions?** Only this behavior was reviewed. No replacement exit rules or trading parameters were invented.

## Exact source

- Base: `ed36aad3632a293932d3e20b154afa51e67c8766`.
- Base settings SHA-256: `c9df48b945e7e5982f233410fd037543f62ece339dd6a46d564f9a46acc16c07`.
- Candidate settings SHA-256: `f58e12cd26a56b84b3c43fd5cf7e8e9b709831af7efbfab4e118ebbd18290a26`.
- Only `config/settings.json` changes: the eight arrays below and revision 27 → 28. All other parsed settings are unchanged.
- Each execution restored and verified **856 eligible base source files**, then overlaid only the supplied candidate settings for the candidate run. The upgrade run explicitly starts with the supplied base settings and replaces them with the supplied candidate settings inside isolation.
- Source inputs were limited to the dispatched `review-input/{source.json,candidate.patch,base-settings.json,candidate-settings.json}` and relevant pinned production source. No sibling author results, probes, fixtures or conclusions were read.

| Strategy | Base declaration | Candidate declaration |
|---|---|---|
| LiquiditySweep | `liquidity_absorbed` | empty |
| BreakRetest | `break_retest_invalidated` | empty |
| MADynamicSR | `sr_break` | empty |
| CandlePattern | `pattern_invalidated` | empty |
| OpeningRangeBreakout | `fvg_filled`, `or_break_reversal` | empty |
| SmartMoneySweep | `sweep_absorbed` | empty |
| PropSafeEMAPullback | `ema_pullback_invalidated` | empty |
| EMATrendRetest | `ema_retest_failed` | empty |

`source-manifest.json` retains every dependency hash. Parent work advanced HEAD and changed working copies of StateManager, OrderExecutor and TradingLoop during this review. Those concurrent changes did not enter these pinned executions and were not edited by the reviewer; see `preservation.json`.

## Executed production path

Every production import ran under `python3 scripts/test-isolated.py`. The fixture used the actual ConfigLoader, `ExitContractManager.createExitContract`, `PolicyBuilder.buildForTrade`, `StateManager.openPosition/save/load`, and `ExitContractManager.checkExitConditions`. Saved state was loaded and consumed in a separate Node process inside the same disposable namespace. No strategy, exit or state consumer was replaced with a stub.

The fixture supplies synthetic entry facts directly to the real StateManager owner: $100 notional at $100, one share, with complete account, action, direction, strategy, quantity, timeframe, contract and policy identity. This is position-state consumer evidence, not an OrderExecutor/broker-fill claim. Each exit contrast uses a clone of the actual opened/restored position so one evaluation cannot contaminate another. Production numerical settings and enable switches are unchanged.

Three final runs cover base, candidate, and base-opened positions upgraded to candidate settings. They contain:

- **48 actual StateManager position opens and 48 separate-process position restores**, covering all eight affected strategies in both directions in each run.
- **454 full exit evaluations**: ordinary price, adverse stop, timeout and favorable-price contrasts on opened/restored positions, plus unchanged supported invalidation controls.
- **112 direct condition checks** against the removed declarations, including old positions after the upgrade.
- **611 passing receipt comparisons**, preserved in `comparison.json`.

## Observed behavior

For every affected strategy and both directions, base and candidate returned the same semantic exit results:

| Synthetic contrast | Base and candidate result |
|---|---|
| Entry price, one minute held | Hold; no invalidation |
| Adverse price through the configured stop | `stop_loss` |
| Entry price after configured maximum hold plus one minute | `max_hold_loser` |
| Favorable 5% move | `take_profit` |

All removed strings return `{triggered:false, reason:null}` from the real base invalidation consumer even with populated opposing indicators and structural metadata. Source inspection confirms they have no switch branch; their names alone do not implement an exit. As a contrasting control, an unchanged `DonchianBreakout` contract with `donchian_channel_reentry` still returns `shouldExit:true`, `exitReason:invalidation` for both long and short positions in all three runs. This establishes that the candidate does not disable invalidation checking globally.

New candidate contracts and their frozen policies contain empty arrays. Every other normalized contract field matches the base, including stop/target/time/structural ownership and profit-management settings. The new policy records revision 28 rather than revision 27; a changed policy/configuration identity is expected for newly constructed instructions.

In the upgrade run, 16 positions are first opened under exact base settings. The fixture writes exact candidate settings inside isolation and calls the real `ConfigLoader.load({force:true, role:'bot'})`, asserting that revision 28 actually became active. New contracts then use empty arrays. Existing position contract contents, frozen contract contents, policy hashes, quantities and entry-time configuration remain unchanged. A real save and separate-process load under revision 28 preserve all 16 older positions and their revision-27 instructions. Their evaluated exits remain identical.

**Practical consequence:** the base could record an invalidation label that the consumer could never act on. The candidate stops making that declaration for new contracts. It neither adds the missing strategy invalidation logic nor retrospectively cleans old position metadata. An operator inspecting an old position can still see its original inert declaration and must use its retained entry configuration to interpret it. No candidate-introduced financial regression or actual historical loss was demonstrated.

## Source evidence

Line references below are to the pinned base production code, which the candidate does not change:

- `core/ExitContractManager.js:271-284,1058-1099`: strategy defaults come from ConfigLoader; contract creation can retain explicit signal-supplied conditions. The changed declarations are not a universal prohibition on signal overrides.
- `core/ExitContractManager.js:201-229` and `core/PolicyBuilder.js:168-170,229-231`: normalization copies and validates the declaration array. The tested new contract contains the candidate array.
- `core/PolicyBuilder.js:526-568`: the entry policy records the normalized contract and entry configuration.
- `core/StateManager.js:1335-1462,1585-1613`: the real position producer records the supplied contract, frozen policy, scope and quantities.
- `core/StateManager.js:4354-4402,4428-4509`: save/load serializes and restores active positions. It does not replace their exit declarations with current settings in the tested upgrade.
- `core/ExitContractManager.js:357-386`: a trade's retained `exitContract` owns its invalidation conditions; current defaults are consulted only if the trade lacks a contract.
- `core/ExitContractManager.js:451-648`: none of the nine removed names has a branch; the checker returns not-triggered after falling through. The unchanged Donchian branch at 457-473 is executed by the contrasting control.
- `core/ExitContractManager.js:365-430`: stop loss and max hold precede invalidation, followed by trailing/profit consumers. The direct real checks establish the stated outcomes without executing an order.

## Limits

This is exact-source, isolated producer/consumer and persisted-state evidence. It does not establish PM2 activation, live broker state, order execution/fills, profitability, strategy-entry signal reachability, or customer-visible UI behavior. No live position was inspected or migrated. The fixture exercises the contract factory and state owner directly; it does not route a strategy signal through the full orchestrator and OrderExecutor pipeline.

The comparison covers complete synthetic saved positions with valid contracts and frozen policies. It does not claim that every malformed or legacy state shape restores correctly. The actual entry trigger and custom geometry of each strategy are outside scope; the unchanged normalized defaults and tested exit branches are the evidence here. Signal-supplied overrides, missing-contract fallback, all trailing scenarios, and every other supported invalidation rule are not exhaustively exercised.

The change does **not** implement strategy-specific invalidation exits that were previously absent. It does **not** remove inert declarations from pre-existing positions. Those are explicit limits of this settings-only change, not newly introduced behavior or a demand to invent replacement rules.

## Reproduction and preserved evidence

Final receipts are `base-final.log.gz`, `candidate-final.log.gz`, and `upgrade-final.log.gz`. Each contains the source pin, actual consumer output, cold child-process output and final structured receipt. `comparison.json` contains all 611 comparisons.

The compact delivery may omit the full source payload. Rebuild it using published Git reads and the retained candidate patch:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/rebuild-source.py
```

This was executed and reproduced the original payload SHA-256 `13318513eed84881af4cf18eb2c677c2b715cb6c46184ce063a56241e0b322a3`. It uses no Git/index mutation and applies the patch only in a temporary directory inside this packet.

Run the matrix with `base` or `candidate`, and use `candidate` plus final argument `upgrade` for the settings-transition case:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/settings-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/review.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/source-variant.py \
  candidate node ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/review.cjs current
```

Recheck the saved receipts without importing trading code:

```bash
python3 ogz-meta/inbox/codex/2026-12-23/inherited-exit-declarations-review/fixtures/compare.py
```

Setup history is retained and excluded from the final counts: the initial fixture omitted fictional Kraken credentials needed by the configured paper router, and its first upgrade attempt used `forceReload` instead of the actual `force` option. The former failed at configuration boot; the latter correctly left the cached snapshot at revision 27 until the cold process loaded revision 28. Both fixture mistakes were corrected, and all three final runs were repeated with the final fixture. The reconstruction script's initial patch filename was also corrected from `.diff` to the supplied `.patch`, then its output digest was verified.

Only `inherited-exit-declarations-review/` was written. Fictional credentials, settings replacement, saved positions and journals existed only in the disposable namespace. No production/shared-document, Git/index, runtime, paid-model or external-broker writes were made. No previous packet was changed.
