# BreakAndRetest preceding-level chronology repair

Date: 2026-12-16. Scoped author: `strategy_chronology_repair`. This is the parent-authorized follow-up to the existing key-level refresh finding in the [independent chronology review](../break-retest-independent-review/README.md), after the earlier chronology repair was delivered as `35a19be7732c79bb0b114b62161e986b5e93550c`. Production ownership is only `modules/BreakAndRetest.js`; parent retains review, shared documentation, staging and delivery.

**The current candle no longer creates or confirms the levels against which its own break is tested.** The single code change takes the configured number of preceding candles, excluding the newest event, for both swing-zone formation and session extrema. The current close remains the reference for proximity ranking. Refresh cadence, lookback size, readiness thresholds, confidence, entry/exit settings and active-setup behavior are unchanged.

## Problem and producer/caller evidence

The current working caller in `core/StrategyOrchestrator.js:1658-1672` selects `latestCandle = candles[candles.length - 1]`, then passes that candle and the same history to the scoped module's `update` or `observe`. `modules/BreakAndRetest.js:114-125` refreshes levels before detecting a new break. Its sole `_updateKeyLevels` caller is this module update path.

Before this repair, `_updateKeyLevels` included that newest candle in its lookback. Consequently, on a refresh bar, a new high replaced the previous resistance before the candle's close could be compared against it; the mirrored low did the same for support. A valid candle cannot close beyond its own high/low plus the breakout threshold. The same contamination applied to swing confirmation and the minimum count of prior level-history candles.

The repaired producer at `modules/BreakAndRetest.js:177-184` now uses:

```js
const candles = priceHistory.slice(-config.sessionLookback - 1, -1);
```

The preceding history remains bounded at the configured 96 candles. The unchanged refresh gate is at line 179, the unchanged level-history gate at line 184, swing formation at lines 186-227, session extrema at lines 230-239, and current-price ranking at lines 241-245. No throw, missing-data default, exception handler, new setting or extra producer was added. No file outside the module and this scoped receipt directory was edited for this follow-up.

## Before and after behavior

The real public-method [fixture](fixtures/levels.cjs) generates valid synthetic native OHLC/time/volume rows. It creates all levels, ATR, breaks and retests by calling actual `update`/`observe`; no strategy method or internal state is replaced. Both long and mirrored short cases use the current configuration. One explicitly marked fixture-only override lowers the general history gate from 30 to the existing level-history gate of 20, solely to distinguish 19 preceding candles from 20; no production value is altered.

The full [before log](before.log.gz) and [after log](after.log.gz), with [before](before-run.json) and [after](after-run.json) command receipts, are summarized in [verification-summary.json](verification-summary.json).

| Boundary | Before | After |
| --- | --- | --- |
| Natural break on module bars 9 and 11 | Prior level 100 recognized; later valid confirmation emits buy/sell at 0.53. | Same behavior. |
| Identical natural break on refresh bars 10 and 20 | The current high/low replaces the prior level; active break is absent and later sequence stays neutral. | Prior level 100 is recognized; later valid confirmation emits buy/sell at 0.53. |
| Break on the first eligible evaluation | Current bar creates its own session extreme and the break is missed. | Prior level produces the valid break and later entry. |
| Configured preceding lookback | Current extreme enters the window and displaces its oldest preceding candle. | Exactly 96 preceding candles determine the extrema; the current event and an older out-of-window extreme are excluded. |
| Refresh cadence | Non-refresh bars retain prior levels. | Same cadence; an earlier completed new extreme enters at the next scheduled refresh, and repeated evaluation does not refresh again. |
| Swing confirmation | The newest event can act as the final right-hand confirmation and prematurely raise a zone's test count. | The current event is excluded; that confirmation is recognized on a later scheduled refresh after it belongs to preceding history. |
| Minimum prior level history, isolated fixture boundary | Nineteen preceding candles plus the current event satisfy a threshold of twenty. | Nineteen preceding candles do not satisfy it; twenty do. |
| Repeated and older events | Remain neutral without advancing the state. | Same behavior. |

Before: **92/128 desired assertions passed; 36 correlated assertions exposed this producer defect**. They are not 36 distinct bugs. Four scheduled-refresh misses and two first-evaluation misses were explicitly reproduced. The baseline helper's exit 0 means those expected failures were demonstrated.

After: **128/128 level-boundary assertions passed**. The already-delivered chronology fixture also ran as a child of each isolated helper on the same loaded module: **86/86 passed both before and after**. That retains its both-direction coverage of distinct break/retest/confirmation events, repeated/older timestamps, observation continuity, flag and wick paths, primary exit geometry, retest deadlines, battle expiry and timestamp aliases. These are assertions over synthetic real-method sequences, not natural-market trade counts.

Exact commands:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/breakretest-level-chronology/fixtures/levels.cjs --fixture ogz-meta/inbox/codex/2026-12-16/breakretest-chronology/fixtures/chronology.cjs -- node ogz-meta/inbox/codex/2026-12-16/breakretest-level-chronology/fixtures/levels.cjs before

python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/breakretest-level-chronology/fixtures/levels.cjs --fixture ogz-meta/inbox/codex/2026-12-16/breakretest-chronology/fixtures/chronology.cjs -- node ogz-meta/inbox/codex/2026-12-16/breakretest-level-chronology/fixtures/levels.cjs after
```

Both ran in the parent's exclusive helper slot with the mandatory launcher, no timeout or output cutoff, no retained snapshot and no real credentials or state. Before ended `2026-12-16T09:51:58.558520Z`; after ended `2026-12-16T09:52:49.014466Z`, both exit 0. The parent was notified that the slot was released. Two host-side JSON summary extraction mistakes were corrected without rerunning either helper: the shorter marker matched inside the longer marker, and JSON omitted an `undefined` observation field. Full captured helper outputs were preserved throughout.

## Source identity and historical reconciliation

[before-source.json](before-source.json), [verified-source.json](verified-source.json), [source-history.json](source-history.json) and the [exact patch](verified.patch) distinguish committed, working and helper-loaded source.

- Before module was clean against committed `35a19be7732c79bb0b114b62161e986b5e93550c`, SHA256 `5d6016ff69572dcc0bf9b0f4f60ed3304ce3aceea35361bcc66d8567238832cf`.
- After module SHA256: `9b59360ccc6aaa17b70e134ffee82906d698ecfc603325d9a21ec79da27644de`; git blob: `9cb3d55f6815a9c8f2a9da3aea28a157c7804fb4`.
- Exact patch SHA256: `5179d6bf282640b141fa0cbc9a341535c1623db90604d52f6ffbb95519f4e92c`. Diff: three insertions, one deletion, one logical producer change. `git diff --check -- modules/BreakAndRetest.js` passed.
- The new fixture, retained chronology fixture, CandleHelper and settings bytes were identical between the before/after runs. New fixture SHA256: `f16fb9415518809343eaec6b07f4c39e8742595f640f28f5574ebcbbfa674ccb`. Settings SHA256: `ab36130be536543100fd4cdf1fe65ac73d36f543d900c142cd805323046137f5`.
- Complete before output: 1,105,995 bytes, SHA256 `925db61673ecff9e0237369b6bddcecede8f419ee44d3a24686329f0b9b9a3dc`. Complete after output: 1,141,653 bytes, SHA256 `ed4e450cb19721224d22cc7eb888b4cf43ef920d459e728679a84b21477c4453`.

This defect is **not a reversal of a previously delivered level repair**. The original `37509dc3` implementation on 2026-02-23 already included the current candle at its level-history slice, before session extrema were produced. The same inclusion is present in all nine module revisions inspected through `35a19be7`, including the September config migration/revert/reapplication, the October configuration and exit-geometry work, and the newly delivered event chronology repair. The prior independent review explicitly identified this as a separate existing defect; the prior commit did not claim to correct level production. The new source therefore adds a previously absent producer boundary rather than recovering a reverted one.

## Remaining limits and handoff

Independent review of this exact module change remains the parent's next delivery requirement. No review approval, commit, push or runtime activation is claimed by this author. Shared CHANGELOG/catalog/register updates and atomic delivery belong to the parent; branch remained `codex/archive-legacy-env`, and unrelated dirty work was preserved.

The helper proves module behavior with valid completed candles supplied in the production caller's newest-last history shape. It does not exercise a full runner/orchestrator/order chain, hydration, broker fills, PM2 process memory, every live setting replacement, calibrated thresholds or profitability. The 96-bar lookback, ten-bar refresh, minimum-history values and other trading controls remain provisional at their existing values. No PM2 restart, environment, real account state, broker or provider action was performed.

## Parent delivery checkpoint

Independent Astra review completed with five independently authored real-module cases and no actionable defect in this bounded change: [review](../startup-ownership/independent-breakretest-level-review/README.md). This delivery includes the source correction, evidence, changelog and observability update under Trey's clean-Astra exception while Mercury is unavailable. Paper activation remains separate; no runtime correctness or whole-Stop-3 closeout is claimed.

The complete author logs are losslessly compressed for git delivery; [packaged-logs.json](packaged-logs.json) records both compressed and expanded identities. For inspection use `gzip -dc before.log.gz` or `gzip -dc after.log.gz`. Original local logs were retained. The command/source receipts preserve their original uncompressed identities.
