# Stop 3 selection-receipt paper activation

Trey explicitly approved restarting only `ogz-prime-v2` through `ecosystem.config.js --update-env` to load pushed selection-receipt repair `9d07c4bd1cb5a0899031361d7f17da3d9b129309`. This record covers that activation and the subsequent natural paper observation. Display times below are America/Los_Angeles; the packet directory and machine receipts retain UTC dates too.

## Source and activation

The [fresh preflight](preflight.json) confirmed the local and remote commit on `codex/archive-legacy-env`, all four online processes, their canonical launch environments, the two canonical config hashes and the 58-file working-source manifest. The working source includes the previously inventoried inherited edits; this is not a claim that the shared checkout equals the committed source. The exact working hashes of StrategyOrchestrator and TradingLoop are in that manifest. No unexplained drift was present. The index was empty and all 20 inherited tracked modifications were preserved.

The bot was flat immediately before restart, with 1,231 closed records, the existing COIN symbol halt, no global pause, and crypto/TARGET_ACTIVATED with entries unfrozen. This fresh state supersedes the earlier approval question's one-position preflight; no position was manually closed or removed.

The [authorized command](activation-command.json) completed at **9:54:39 p.m. Pacific on November 28**, exit 0. It used only the canonical launch environment read from `config/internals.json`, including its PM2 home. The bot PID changed from 3509128 to 3605671 and its restart count increased from 16 to 17. Supervisor, websocket and stripe retained their PIDs and restart counts. No other restart or production edit was performed.

## Observed runtime and preserved state

The [startup receipt](startup-receipt.json) and [fixed hourly-close window](hourly-close-receipt.json) pin log byte ranges, hashes, source identity and decision records. The final window ends at **10:00:17 p.m. Pacific**. All four processes were online with canonical launch environment keys; the bot remained paper, with no alternate dotenv path. Both canonical configs and all 58 manifested source files matched preflight.

The new startup and all 11 fresh decision records share configuration fingerprint `99fe2ac60d6cdebe891843b5c4899528ec036bc1c7cbe08333df29c6b27e94f4`. The dashboard socket reconnected and the native-feed watchdog started. Boot hydration reported 60 candles for each of seven BTC frames, with no unavailable or recovery-pending frames. The window contains 1,330 native receive events across those seven frames; these include forming-candle updates, not 1,330 newly completed candles. This is server-side evidence, not a new browser-rendering inspection.

The entire pre-restart 1,231-record closed-trade collection and symbol-halt records match the saved post-restart snapshot. The prior decision-file prefix is byte-identical. The separately checked candle-history file is also byte-identical. Router state remains crypto/TARGET_ACTIVATED, entries unfrozen and no global pause. The active-position count legitimately changes from zero to one when the natural entry below occurs. No state, journal or halt was cleared by this work. Private state and raw log captures remain local.

## Natural selection through saved position and journal

At **10:00:00 p.m. Pacific**, BTC-USD's 1h evaluation selected EMASMACrossover for a simulated short. The [correlated entry receipt](paper-entry-receipt.json) identifies the exact autopsy row, saved paper position and journal ENTRY by line/byte hashes and common trace ID `candle_1795932000252_z0q5ah`.

| Recorded step | Value |
| --- | --- |
| Original strategy confidence | 0.8 |
| Regime multiplier | 0.85, producing 0.68 |
| Volume-profile multiplier | 0.95, producing 0.646 |
| Final selection score and public confidence | 0.646 |
| Selected candidate | EMASMACrossover; `rejected: false`, `rejectReason: null` |
| Final action | SELL_SHORT, paper/simulated |
| Persisted entry price | 59,495.4374 |
| Entry quantity | 0.0011741042593500517 BTC |

The arithmetic reproduces the recorded score. Strategy, symbol, timeframe, trace, direction and paper execution semantics agree through the decision, saved position and journal. The complete competing-strategy arrays are identical across all three. The saved position and journal agree on the simulated entry price, 59,495.4374; the decision's market price is 59,525.2. The existing short-side simulated slippage calculation at `core/OrderExecutor.js:3575-3578` explains that difference. Exactly one persisted position in the captured state and one journal ENTRY match this order. This is evidence for that entry, not a universal duplicate-trade guarantee. The raw account-scoped journal path is retained only in the private locator.

There was **one candidate and no rejected competing candidate** in this live window. It exercises selected-candidate recording and persistence through a fresh entry. It does not independently exercise the repaired threshold, lower-score or equal-score rejection branches. Their actual isolated producer/consumer observations remain in the [source-repair receipt](../../2026-11-28/stop3-selection-reasons/behavior-receipt.json); natural live rejection coverage remains open. No signal or order was injected to manufacture evidence.

## Warnings and limits

The complete stderr interval contains two lines:

- A StateManager dashboard socket-close message in the shutdown/start interval. The line has no PID, so it cannot be attributed conclusively to the old or new process. Later connection and decision activity are captured.
- `SmartMoneySweep` reported only 14 of 35 regular-session bars and used its existing unfiltered-lookback fallback. `modules/SmartMoneySweep.js:339-355` contains that behavior; the file matches both the pre-repair and current committed source. The warning was already recorded in the earlier Mercury prompt benchmark changelog entry. It has no candle trace ID, so exact triggering-candle attribution is unproven. This fallback is an unresolved Stop 3 investigation, not a behavior accepted as correct by this receipt repair.

One read-only inline evidence collector initially had a Python syntax error and did not execute. The corrected file-based collector read existing snapshots and journal rows without importing production modules. No Jest or new trading-module probe was added or run for activation.

The prior independent source/behavior review remains separate from this activation's [independent evidence review](astra-review.md). No Mercury completion, full-panel agreement, external broker fill, full strategy-policy correctness, sizing correctness or full Stop 3 closeout is claimed. Higher-timeframe-confluence/upside tie-breaking remains a separate policy repair; the present source repair preserves selection behavior while reporting it accurately.

Delivery contains only this detailed activation record, curated machine receipts, the independent evidence review and the owned CHANGELOG entry. Raw captures, account scope and unrelated shared work are excluded.
