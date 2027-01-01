# Independent registered TPO history diagnosis — 2027-01-01

**Conclusion:** sufficient existing history can supply the observations needed for TPO readiness, but the current registered OGZTPO path does not consume that history on its first call. A fresh symbol/timeframe instance given 250 existing 15-minute candles retains only the newest candle and reports `TPO warming up (1/30 candles)`. This is a reproduced isolated history-consumption gap, not proof that REST failed or that a live trade was missed.

Current source: HEAD `8596d32ad922cbadd78f0629e6c15c1fe4f5a21c`, production change `37d56d41ed04f75071d525a95ef8e418fab68143`, branch `codex/archive-legacy-env`. Baseline: that change's parent `5144317f310c4d6c482b0d0b5ca2bd25c2ded0b4`. Exact current/baseline hashes, loaded JavaScript hashes and equality checks are in `SOURCE-AND-COMPARISON.json`; production source was rechecked after execution and tracked status remained clean.

| Actual registered OGZTPO call | Supplied candles | Owned samples | Ready | Current explanation |
|---|---:|---:|---|---|
| Fresh instance, complete existing history | 250 | 1 | false | TPO warming up (1/30 candles) |
| Repeat identical latest bar | 250 | 1 | false | TPO warming up (1/30 candles) |
| Advance to one later bar | 251 | 2 | false | TPO warming up (2/30 candles) |
| Sequential prefixes, first accepted observation | 30 | 1 | false | TPO warming up (1/30 candles) |
| Sequential prefixes, first readiness | 59 | 30 | true | No valid TPO crossover on this candle |
| Sequential prefixes, same last candle as first case | 250 | 200 | true | No valid TPO crossover on this candle |

The sequential case makes 250 calls to the same real registered closure. Its outer minimum-history condition skips the first 29 prefixes, so it performs 221 oscillator updates and retains 200 samples under the existing `maxHistory=200`. Other unchanged values are `normLength=25`, warmup padding `5`, outer minimum `30`, and `confluence=false`. The internal comparison oscillator has zero samples in the cold case, one at first readiness, and 192 at the sequential endpoint; those are separate arrays, not the integration's 30-sample readiness count. The fixture changes no strategy settings.

**Owner and caller:** `core/TradingLoop.js:1031-1043` captures the timeframe's history, and `:1403-1419` supplies it with symbol/timeframe to the orchestrator. `core/StrategyOrchestrator.js:883-902` creates a fresh integration per symbol/timeframe. Its registered OGZTPO closure at `:1872-1893` checks the full history length, selects only its last candle, and calls `update` with that single candle. `core/OgzTpoIntegration.js:158-166` starts with empty arrays; `:243-268` adds/replaces just that candle and checks the owned array against 30. `:444-454` reports readiness from the computed result. Repeated timestamps correctly do not manufacture additional samples.

The separate `TradingLoop` TPO calculation at `:2148-2153` also receives only the latest candle. Although its result is passed in extras, the registered strategy uses its own integration, not `extras.tpoResult`. This caller distinction is source inspection only; this probe executed the actual registered closure and its real constructor/integration, not the full TradingLoop or broker path.

**Provenance:** the same probe executed exact pre-37d56d41 `StrategyOrchestrator.js` and `OgzTpoIntegration.js` source bytes, compiled in memory under their original filenames. The actual TPO math, comparison oscillator, CandleHelper, ConfigLoader and canonical settings/internals bytes are identical across that baseline and current source. All six observed state/count/value projections match exactly; inputs and resolved configuration also match. The baseline returns `null` where current code returns the explanation. Therefore this warmup behavior predates the explanation repair; the repair exposes it. This is not a historical deployment replay.

For a continuously evaluated 15-minute scope, 30 distinct observations starting from one imply 29 additional bars, nominally 7 hours 15 minutes. This timing is an inference from the measured count and interval, not a measured wall-clock runtime. Readiness does not promise an entry; the sequential endpoint correctly had no crossover in this synthetic series.

Both final commands exited 0:

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/tpo-history-warmup/review/fixtures/source.json --fixture ogz-meta/inbox/codex/2027-01-01/tpo-history-warmup/review/fixtures/registered-tpo.cjs -- node ogz-meta/inbox/codex/2027-01-01/tpo-history-warmup/review/fixtures/registered-tpo.cjs current
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2027-01-01/tpo-history-warmup/review/fixtures/source.json --fixture ogz-meta/inbox/codex/2027-01-01/tpo-history-warmup/review/fixtures/registered-tpo.cjs -- node ogz-meta/inbox/codex/2027-01-01/tpo-history-warmup/review/fixtures/registered-tpo.cjs baseline
```

Stdout/stderr were redirected to `current-run3.stdout/.stderr` and `baseline-run3.stdout/.stderr`; parsed complete receipts are `current-receipt.json` and `baseline-receipt.json`. First attempts failed before strategy execution because the fixture omitted a synthetic dashboard credential; second attempts imported a named export as a constructor. All four failure outputs are retained. The corrected final fixture uses a synthetic dashboard token and the actual named export. A host JSON inspection also initially addressed nonexistent `settings.pipeline`; the subsequent canonical and resolved-config reads corrected that inspection error. No production defect is inferred from these setup errors.

**Boundaries:** synthetic prices and timestamps; current real production methods, isolated filesystem/process/network, synthetic credentials, no provider requests. Parent separately owns actual REST hydration and retained runtime evidence. No production/configuration/runtime/bank/Git changes, trades, repair design, broad strategy audit or deployment proof. No parent conclusions were read before this independent conclusion. The current Carry an agreed repair section was refreshed before work; completed alignment remained accepted.
