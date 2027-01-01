# Independent LiquiditySweep review — 2027-01-01

**Not clean: one remaining reachable history-consumption defect.** Candidate tree `6c945f4689683f9e59a1a35832fc5803c01eb06e` correctly restores startup history in the ordinary contrasts, but skips newly restored interior observations after a later candle has advanced its cursor. The current setup can therefore remain missing even after all required native candles are supplied.

Question: **How does LiquiditySweep's consumption of supplied native history fail or cost money in production?** The review covers the changed `LiquiditySweepDetector` and its two SO call sites/daily input. I previously performed the family census; that exposure is disclosed. I did not use the writer's results or report and did not author this candidate. I inspected and executed the pinned source independently.

## Finding LS-HISTORY-INTERIOR-01

`modules/LiquiditySweepDetector.js:249–256` excludes every prior row whose time is at or below `_lastObservedCandleTime`, then advances that cursor to the current candle. This treats a newly inserted older native observation as already consumed. If the omitted rows contain the configured opening candle and outside close, lines 271–286 never establish the opening box, so the current decision remains `waiting_for_open`.

The pinned actual registered method reproduces this in both directions:

1. Supply 30 native 15-minute candles through 14:15 UTC. The owner waits for the configured 14:30 open.
2. Supply later 15:00 and 15:15 decisions while the 14:30 opening candle and 14:45 outside-close candle are missing. The owner still waits; no candidate was generated or consumed.
3. Restore those two interior rows and supply a **current 15:30 reversal** in the now-complete 35-candle history.
4. The existing owner still returns `Waiting for configured session open 14:30 UTC`. The original base's sequential observation-only reference and the candidate's fresh preloaded invocation both return the current sell at confidence `0.75`; the mirrored input returns buy at `0.75`. Both report four bars after open, within the unchanged six-bar entry window. Their complete current outputs and pre-existing state match.

This is a missing current vote under the existing strategy rules, not a request to dispatch a historical order or revive an expired/consumed setup. No historical candidate was returned in either observation reference. The consequence is an omitted eligible strategy candidate; no realized loss, fill, or profitability claim is made. It is a remaining instance of the authorized missing-history family, not claimed to be a new regression relative to the original already-unprimed owner.

Receipts: `candidate-gap.json`, `base-gap.json`, their complete `.log` files, and `fixtures/gap-probe.cjs`. Machine disposition and exact outputs: `REVIEW.json`.

## Native reachability and its boundary

The parent supplied the separate independent TPO native-admission receipt, `../review-tpo/admission-native-original.json`, after that reviewer executed the exact runner OHLC callback, actual SessionRouter fence/entry-block checks, CandleProcessor asynchronous REST recovery, runner/TradingLoop gates and full SO on the delayed-interior shape. The supplied histories were 70, 71, 72, then 102; the entry block remained false, and a revision did not schedule another entry evaluation.

`admission-source-qualification.json` pins that receipt and verifies that its callback source is byte-identical to this candidate (`442110fe2f456189795ab97d0d6e76a6c503adf4536441a156ef9737dfbc323d`). CandleProcessor, SessionRouter and the closed-candle-boundary helper whole-file hashes also match. The runner and TradingLoop whole-file hashes differ because the other candidate removes legacy TPO-only construction/update/output; their inspected diff does not alter the admission callback, entry-block/warmup gates, captured working history or Liquidity handoff. This review executes Liquidity's pinned registration and actual MTF capture on that admitted history shape. It does **not** claim another complete native-callback execution or a live broker/runtime run.

## Ordinary and contrasting behavior established

Five independently constructed inputs cover flat behavior, current short, mirrored current long, an expired entry window, and two sessions with a changed daily ATR. Each includes current, identical repeat, revised current and the next candle. Candidate preloaded startup and candidate observation-first startup each match the original base's sequential observation reference exactly: **40 paired current-stage output/state comparisons**.

- Current long and short return `0.75`; the real SO consumer calls `consumeSignal` at 1680–1681, and repeats/revisions/next calls preserve the consumed state.
- The expired setup stays expired after the configured six bars.
- Both actual SO entry/observation branches pass supplied history and daily rows at 1666–1671.
- Actual `MultiTimeframeAdapter.captureDecisionSnapshot` filters same-scope completed daily rows by decision cutoff. Each ordinary capture receives 60 daily rows but admits 59; the unfinished daily row is excluded.
- In the two-session contrast, the previous opening is validated using its contemporaneous daily ATR. The later completed daily row increases the current session's threshold to `4.821428571428571`; the current four-point opening correctly fails that threshold. Candidate output/state equals the original sequential reference. Historical prefix calls do not apply the later daily ATR early.

## Source custody and reproduction

`SOURCE.json` records base `0a100f905cf6f73c60de3089d14c83243dbf9fe2`, candidate, source hashes and overlay identities. All **679** eligible production JavaScript/JSON/TypeScript sources are verified against the exact tree before trading imports, with different working bytes replaced only inside the disposable helper snapshot. Every execution also rechecks its 42 loaded production sources. The configuration fingerprint is unchanged.

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2027-01-01/history-consumption-family/review-liquidity/fixtures/review-probe.cjs \
  --fixture ogz-meta/inbox/codex/2027-01-01/history-consumption-family/review-liquidity/fixtures/candidate-source.json \
  -- node ogz-meta/inbox/codex/2027-01-01/history-consumption-family/review-liquidity/fixtures/review-probe.cjs candidate preloaded
```

Ordinary modes retained: `base sequential`, `base preloaded`, `candidate preloaded`, `candidate observed`, with the matching base/candidate source fixture. The gap probe uses `fixtures/gap-probe.cjs` and `candidate delayed-interior`; the original-base confirmation uses `base-refreshed delayed-interior` and `fixtures/base-refreshed-source.json`.

One original-base gap attempt stopped **before production imports** when concurrent SmartMoneySweep edits no longer matched the pre-recorded dependency hash. `base-gap-stale-dependency.log` preserves that failed attempt. `source-refresh.json` records the exact same-base overlay refresh; the successful original contrast is separately retained. Earlier source fixtures and logs were not overwritten.

The candidate requires correction/review of the named delayed-interior behavior before this review can be called clean. No implementation prescription is supplied. Any correction must retain observation-only history, current decision/expiry rules, consumed setup state and repeated/revised-current behavior. No production, configuration, Git, PM2, broker or runtime changes were made by this review.
