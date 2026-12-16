# BreakRetest chronology repair — author handoff, December 16, 2026

The candidate repairs candle event accounting in `modules/BreakAndRetest.js`.
The actual public methods pass 86/86 isolated assertions in both directions,
using unchanged fixture and configuration bytes between the before and after
runs. Independent review, shared records and git delivery belong to the parent;
none is claimed complete by this author receipt. There was no runtime activation.

The final patch is [verified.patch](verified.patch), identified by
[verified-source.json](verified-source.json). The earlier `candidate.patch` and
`candidate-source.json` preserve the initial candidate before the neutral-result
metadata correction; that initial candidate was not executed as the after run.

## What changed and why

- `_update` consumes each completed candle timestamp once per retained module
  instance. Repeated calls, switching `observe`/`update` on the same event, and
  older events cannot increment the setup, inflate confidence or replay an entry.
  The event cursor survives setup reset. Current source: lines 89–96.
- Break detection and later retest detection are separate branches. A breakout
  cannot create its own later retest. The existing `maxRetestWait` boundary is
  checked before admitting that later retest; its configured value is unchanged.
  Current source: lines 123–135.
- `_detectRetest` initializes an empty battle list; `_update` is its single
  append owner. Each retest/confirmation event therefore contributes once.
  Current source: lines 140–160, 350–357 and 364–371.
- `_readBattleZone` establishes the preceding range before extending the stored
  range with the current candle. Long and short flag comparisons use the former;
  structural stops still include the current candle's wick. Current source:
  lines 396–406, 418–424 and 480–486.
- Neutral output is constructed from the completed transition, so reported
  battle count and waiting count match state. Current source: line 170.

No threshold, confidence multiplier, configuration owner, entry/exit direction,
stop-buffer value or reward-risk value was changed. The changed confidence seen
in the fixture is the consequence of correcting its counted candles/wicks.
No production throw, fallback, new module, shared orchestrator edit or Jest test
was added.

## Real producer and consumer boundary

The caller evidence was inspected before the patch, at the source identities in
[before-source-history.json](before-source-history.json):

- `CandleProcessor._prepareCandle`, lines 435–447, requires valid millisecond
  `t`/`etime`; the native producer supplies them at lines 1121–1142.
- `run-empire-v2.js`, lines 970–1015, identifies a completed candle and captures
  its decision input before scheduling analysis. It separates the prior closed
  Kraken candle from the next forming event and captures an Alpaca closed payload
  after ingestion.
- `TradingLoop.captureDecisionInput`, lines 1030–1060, clones frame history;
  `_analyze`, lines 1285–1289 and 1380–1396, passes that history to the orchestrator.
- `StrategyOrchestrator._getSymbolStrategyModule`, lines 847–866, retains a
  separate module by strategy, symbol and timeframe. Its BreakRetest registration,
  lines 1650–1694, sends the latest history candle through `observe` when disabled
  and `update` when enabled, then consumes the resulting direction/confidence
  and structural geometry.
- `CandleHelper.t`, line 64, is the existing accessor for timestamp/time/t.

Parent work is concurrently changing shared entry-intent paths. These caller
line references describe the captured source, not an assertion that their line
numbers cannot move. This agent changed only BreakAndRetest and this packet.

## Actual before and after evidence

Both executions were granted and serialized by the parent. They ran through
`scripts/test-isolated.py`, without a timeout, output cutoff, host trading state,
credentials, broker connection or retained source snapshot. The fixture constructs
the actual module and calls its actual public methods; it does not stub strategy
methods or seed private setup state. Session levels and ATR arise from the
synthetic valid OHLC history.

Exact commands, exit codes, times and full-output hashes are in
[before-run.json](before-run.json) and [after-run.json](after-run.json).
[before.log](before.log) and [after.log](after.log) retain complete stdout/stderr.
The reproducible fixture is [chronology.cjs](fixtures/chronology.cjs).

| Behavior | Before | After |
| --- | --- | --- |
| First breakout | Also becomes the retest; stores the same event twice | Break only; no battle yet |
| Repeated identical breakout | Can produce buy/sell with three counted candles and three counted wicks | Neutral; counters, state and event log unchanged |
| Next candle moves away without returning | Can enter despite no later retest | No retest and no entry |
| Valid breakout, retest, defense, confirmation | Reports five battle candles/four wicks; confidence about 0.69 | Three distinct battle candles/two wicks; confidence 0.58 |
| Flag-only branch | Isolated branch stays neutral because current extreme defeats comparison | Both long and short break the preceding range and enter |
| Current-config flag sequence | Entry is attributed to the duplicated breakout wicks | Entry has zero defending/rejection wicks and uses the flag alternative |
| Confirmation wick | Included in old stored range, but isolated flag cannot enter | Still included in the actual emitted stop geometry |
| Inside preceding range, then later break | Isolated flag remains unreachable | First candle neutral; later range break enters |
| Disabled observation and same-event enable | Re-evaluation adds candles and can resurrect an entry from the same event | State advances once; only a later eligible event can enter |
| Invalidation and repeated invalidating candle | Repeated candle can start another setup | Invalidates once; repeated event leaves state unchanged |
| Retest delay | Original same-bar retest masks the intended waiting phase | At 20 later bars retest is allowed; at 21 it expires before retest |
| Battle expiry | Duplicate calls can exhaust the candle limit | Duplicate calls do not age it; 15 distinct battle candles remain valid, 16 expires |
| Timestamp aliases | Repeated timestamp/time events advance state | Both aliases retain single-event behavior |

The fixture runs flag scenarios with the actual current settings. It separately
uses fixture-local `minimumDefendingWicks=999` to isolate the flag branch and its
geometry/range checks. That diagnostic override is recorded per case, is not a
production setting, and is not evidence of calibrated values.

The before run intentionally exits zero only after confirming the expected
defects. It failed 62 of the 86 desired behavior assertions; those are correlated
checks of the stated causes, not 62 independent bugs. The after run passed all
86. A separate comparison of the retained actual result rows found 122 stale
neutral metadata rows among 228 before, and zero mismatches among all 232 after
neutral rows. No additional trading-module execution was needed for that result
comparison. Full comparisons are in [verification-summary.json](verification-summary.json).

## Original, committed, working and recorded activated source

Before this repair, working BreakAndRetest equaled HEAD exactly: git blob
`eecf9046d03300fb9933c0718ca3b493e33c9684`, SHA-256
`7fdc3f2144be8ae34de5cad9e640a0222486f52118a613221912eca23fdf7fb0`.
All eight file versions in the followed git history retain the chronology
expressions at issue. The original introduction, `37509dc3` on February 23,
already calls break and retest in one update, initializes `[candle]` and pushes
again, then compares the close with the current-inclusive flag range.

The relevant historical claims have narrower scopes:

- `df993299` repaired structural exit geometry and emitted overrides.
- `d8096a0d` moved runtime configuration into construction; `3549ac25` reverted
  that change; `44a3fd32` reintroduced the same module blob. The reverted blob
  matches the July geometry version. Neither side contains a chronology repair.
- `c54a769c` added disabled observation continuity.
- `b29605cf` connected canonical current-value providers and editable controls.
- `5d5a6cfb` moved exit geometry values to their exit-contract owner. It is the
  last file change before this repair and is still the pre-repair HEAD blob.
- CHANGELOG's October 18 joined lifecycle record explicitly used unchanged
  evaluators with synthetic inputs. It did not certify setup chronology.
- The December 12 strategy-research entry and retained report explicitly call
  S01/S02 findings research, with no production repair. The December 15 Stop 3
  packet still lists chronology as remaining work.

For this module, the evidence establishes an original, previously unrepaired
behavior; it does not establish that a completed chronology fix was reversed.
The source-history receipt records exact commit/blob/hash identities and the
relevant lines from every version.

The December 15 paper-activation custody record at `541b7f95` records the same
pre-repair module SHA-256. Its source manifest was unchanged across that restart.
That dated observation held at `RECOVERY_REQUIRED` before normal market-feed
operation. I did not inspect current process memory, restart PM2 or claim the
new candidate is loaded. The current repair is working-source only.

## Source identity and limits for parent review

Final module git blob: `ce90b6fcb9db07c3af9ae0ac9318a3a00b7015d6`.

Final module SHA-256:
`5d6016ff69572dcc0bf9b0f4f60ed3304ce3aceea35361bcc66d8567238832cf`.

Final patch SHA-256:
`7755df6bb3a5d383be1eceac5a508c1239ee78356a55374d9e0fd73dd57d94bc`.

The fixture, CandleHelper and full settings file hashes match across the runs.
`git diff --check -- modules/BreakAndRetest.js` passes. The production diff is
31 insertions and 22 deletions in one file.

Limits remain explicit:

- These are synthetic source-module checks, not natural paper/replay frequency,
  profitability, broker-fill, full-runner or browser acceptance. Current-config
  signals still must meet the existing orchestrator floors and competition.
- The module consumes the caller's completed, ordered candle contract. It does
  not replay corrections to an already consumed candle or persist setup/cursor
  state across a process restart. The production callers establish timestamp
  validity; no new malformed-market-data policy was invented here.
- This does not change strategy consumption after a signal loses competition,
  key-level policy, zero/missing ATR handling, secondary-target semantics, or
  other strategy/native-window work. Those remain separate scoped topics.
- Current waiting/expiry boundary assertions establish the corrected sequence;
  they do not claim a naturally observed late-retest incident in the old code,
  whose immediate retest already prevented the intended waiting phase.
- No paid review, independent author review, PM2/state/settings mutation,
  worktree, production copy, staging, commit or push occurred in this lane.
  Parent must pin and independently review the final source before delivery.

For catalog maintenance, this packet supports the operator question “Did this
BreakRetest setup use distinct later candles, and which range did its flag close
cross?” Its proof level is source plus isolated behavior. It supplies no new
calibration value and no paper/customer-visible claim.

## Parent delivery checkpoint

The independent [pinned-source review](../break-retest-independent-review/README.md) found no introduced chronology defect in its examined boundaries and passed its own actual-method sequences. Its separate existing key-level refresh finding remains open for a distinct producer repair. The exact module bytes above are included in the atomic delivery with the CHANGELOG/catalog update; no runtime activation or whole-stop closure is claimed.
