# Independent BreakAndRetest review — 2026-12-16

Reviewer: aligned strategy-input agent, independent of the chronology author.

Question: How can BreakAndRetest's processing of completed candle events into entry signals fail or cost money in production in this source version?

No actionable defect introduced by the candidate was established within the examined event/state boundaries. The isolated real-method sequence probe completed with exit 0, including both directions. One separate existing defect was reproduced in both base and candidate: a session-level break can disappear when its candle coincides with a scheduled key-level refresh. That finding is not a regression introduced by this candidate, and this review does not authorize adding its repair to the chronology change.

This is a bounded source and isolated-method review, not a whole-bot or paper-runtime verdict. No author report, author fixture or author result was read before reaching this assessment. No production source, git index, process, state, setting or environment was changed by this review. No external provider was called.

## Source identity and reading coverage

- Base commit: `b059a78d04b8181803bc3eae70321157ba934d4b`; base tree: `0f5e182aa8d91c62ca69ec10f11d4c08528ebb78`.
- Candidate tree: `5d710985469d99ecf85c0a9d9e5c3af5b04c1dc4`.
- The complete base/candidate diff changes only `modules/BreakAndRetest.js`: 31 insertions, 22 deletions. `git diff --check` was clean.
- Candidate module SHA256: `5d6016ff69572dcc0bf9b0f4f60ed3304ce3aceea35361bcc66d8567238832cf`. The working module still matched this hash after verification; unrelated working files were not treated as candidate source.
- [source-manifest.json](source-manifest.json) records exact candidate file sizes, line counts and hashes. Hashing a file is not a claim of reading every line of it.

Read the complete 673-line / 27,807-byte candidate module and complete diff, the complete 104-line / 3,845-byte CandleHelper, and the complete 32-line / 1,482-byte ReplayClosedCandleBoundary. An initially truncated module section was recovered in full with a separate read. Relevant pinned caller sections read were StrategyOrchestrator 748–783, 832–900, 1040–1112, 1648–1696 and 2140–2235; runner 910–1035; CandleProcessor 1060–1195; TradingLoop 1025–1085; and BacktestRunner 465–540. The entire pinned BreakRetest entry and exit configuration objects were parsed and read, together with the confidence floor at settings line 13. Caller files were not read in their entirety. A mistaken `core/ConfigLoader.js` lookup returned no file and contributes no evidence; the fixture does not use that path.

The initial broad status command produced excessive untracked output. A subsequent `git status --short --branch --untracked-files=no` recovered the tracked state. Branch remained `codex/archive-legacy-env`; BreakAndRetest was already staged by the parent. The review did not alter that index or the other dirty source/docs.

## Examined production path

The runner determines a completed decision candle before invoking a trading cycle (`run-empire-v2.js:968–1013`). ReplayClosedCandleBoundary rejects broker corrections, older closed bars and already-decided bars within the same scope (`core/ReplayClosedCandleBoundary.js:12–28`). CandleProcessor converts native timestamps and rejects noninteger conversion results (`core/CandleProcessor.js:1065–1075`). TradingLoop freezes the history and candle-derived decision fields (`core/TradingLoop.js:1030–1060`). The replay path uses the same closed-candle boundary and freezes same-close inputs before sequential execution (`core/BacktestRunner.js:498–524`). These are source observations, not an exercised full runner path in this review.

StrategyOrchestrator owns a distinct module per strategy, symbol and timeframe (`core/StrategyOrchestrator.js:847–866`). Its BreakRetest wrapper feeds the latest history candle to `observe` when entries are disabled and to `update` otherwise, filters neutral results and the confidence floor, and returns the strategy signal and structural levels (`core/StrategyOrchestrator.js:1653–1692`). The configured minimum strategy confidence is 0.35; the getter and wrapper consume that owner (`config/settings.json:13`, `core/StrategyOrchestrator.js:832–833,1675`).

The changed module rejects equal/older candle times before advancing state, separates the break from later retest processing, checks the retest deadline before accepting a late retest, appends a retest once, compares confirmation against the preceding battle range, retains the current wick for primary stop geometry, and returns neutral summaries from current state (`modules/BreakAndRetest.js:89–96,124–170,349–369,396–406,418,480`). No new throw or fallback was added.

## Independent verification

Command, run once with the parent-granted exclusive helper slot:

```text
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-16/break-retest-independent-review/fixtures/pinned-source.json --fixture ogz-meta/inbox/codex/2026-12-16/break-retest-independent-review/fixtures/independent-sequences.cjs -- node ogz-meta/inbox/codex/2026-12-16/break-retest-independent-review/fixtures/independent-sequences.cjs
```

Exit: **0**. [Complete raw receipt](independent-sequences.log), [reviewer fixture](fixtures/independent-sequences.cjs), [exact source/config fixture](fixtures/pinned-source.json).

The fixture compiles the unmodified base and candidate class sources inside the required disposable helper, asserts their hashes, and verifies the actual CandleHelper hash. It supplies the unchanged pinned configuration values through the class's real provider interface. It generates valid synthetic native OHLC/time/volume rows. All levels, ATR, active breaks and battle zones arise through real `update`/`observe` calls; no strategy method or internal state is patched. The full raw result and all recorded candles were inspected. This fixture is a scoped review receipt, not a new Jest suite.

| Boundary | Candidate result, both long and short |
| --- | --- |
| Break candle alone | Active break exists; battle count remains 0. |
| Same completed candle repeated | Neutral output; full serialized strategy state unchanged. |
| Older valid candle sent to `observe` | Neutral output; full serialized state unchanged. |
| First later retest | Battle count is exactly 1. |
| Three distinct battle candles | Correct buy/sell confirmation, battle count 3, confidence 0.53. |
| Flag confirmation with only one defending/rejection wick | Entry remains reachable through the preceding-range break; two-wick shortcut is not satisfied. |
| Confirmation wick and stop | Long stop 99.43571428571428 for close 102; short stop 100.56428571428572 for close 98. Both include the confirmation wick and configured ATR buffer. Primary targets have correct direction and 1.5R. |
| Repeated signal candle after state reset | Neutral output and unchanged state; no replayed signal. |
| Retest at configured wait 20 | Retest accepted once. |
| Retest at wait 21 | Break expires before retest; no battle or signal. |
| Observe break/retest while disabled, then enable on a later candle | Observation emits no entry; later valid confirmation emits with the correct 3-candle count. |
| Battle size 15 then a 16th candle | State survives through 15; expires before the 16th candle can emit. |
| Decisive reclaim through broken level | Setup invalidates and clears without an entry. |

The base fixture also shows why the changed count matters: the break candle already creates a 2-entry battle, and the later confirmation reports 5 candles / 3 wicks / confidence 0.69 where the candidate reports 3 candles / 1 wick / 0.53. This is mechanical evidence, not a calibrated confidence or profitability claim.

## Separate existing finding: refresh candle erases its own session break

**Priority P2; reproduced in base and candidate; outside the candidate diff.** With the default `keyLevelRefreshBars=10`, a valid completed candle that breaks a session-only high or low on the refresh bar can fail to create the corresponding active break. `_updateKeyLevels` runs before `_detectBreak` (`modules/BreakAndRetest.js:115,124–125`). It includes the current candle (`177–182`) when replacing the session high/low (`229–237`). A valid candle cannot close above its own high or below its own low, yet `_detectBreak` compares its close against that newly replaced level (`301–304,318–319`).

The independent fixture starts with a 40-candle valid flat history whose high is 100 and low is 98. After seven additional flat observations, the bullish breaker O=99, H=101, L=98.9, C=100.8 is module bar 9: level 100 remains available, the active break is recorded, and the later retest/confirmation emits `buy`. After eight flat observations, the identical breaker is module bar 10: the refresh replaces the high with 101, `activeAtBreak` is null, and the same later sequence stays neutral. The mirrored bearish setup loses its previous session low 100 to the break candle's low 99 and likewise stays neutral. The raw `scheduledLevelRefresh` rows show this for both revisions and both directions.

Consequence: BreakRetest's eligible setup and signal depend on the incidental refresh counter, so a genuine break/retest opportunity can be missed. The compared candidate signal confidence is 0.53, above the pinned wrapper's 0.35 floor, so this is not explained by that immediate filter. No actual profitable missed trade, downstream strategy selection, order placement or monetary loss was proven. This review makes no claim about the preferred level-refresh policy or its calibration; repair should be a separately authorized producer-ordering change, with its own review.

## Remaining boundaries

This review did not run broker traffic, the full runner/orchestrator/order executor chain, a paper rehearsal, all profiles, runtime configuration changes, symbol/broker handoffs, restart recovery, or production logs. It does not establish what running PM2 processes have loaded. Synthetic fixtures establish transition behavior with valid native candles and the pinned configuration only. The externally supplied malformed-candle path, full history-hydration lifecycle, downstream sizing/selection, fills, and secondary `pt2` consumption are not certified. Primary emitted stop/target geometry was checked; no profitability or calibrated-value conclusion follows.

The parent retains source/index/shared-doc delivery ownership. This review and its existing-finding evidence were delivered to the parent; no fix for the inherited refresh finding was made here.
