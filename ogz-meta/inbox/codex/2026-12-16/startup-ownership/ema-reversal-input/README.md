# EMA reversal input ownership — author receipt

2026-12-16. Author: `startup_ownership_repair`, under the parent's exclusive three-file lease. Source correction and isolated author proof are complete. Independent review, atomic candidate construction, shared worklog/catalog updates, commit and push remain parent-owned. No runtime activation occurred.

The existing `ema_cross_reversal` comparison had no usable EMA9 from its actual generic indicator producer. The active generic engine config is `[20, 50, 200]`, while `EMASMACrossoverSignal` independently calculates its strategy EMA9/20 pair. The selected strategy's measured pair was present in `signalData.maValues` but omitted from the winning exit contract and its frozen policy. Changing the global EMA periods would also substitute the generic engine's different seed/history behavior for the strategy's calculation.

Historical corrections are retained. Commit `a6c4283be77bc401391c0089cdb34616067b6224` (2026-08-09) repaired long/short comparison direction. Commit `18e3fc16191c36b3c2f867b563e34abfee0f17b5` (2026-11-07) preserved null evidence, followed by `8558f12ab9f2af27dc3003548d1c12310a30561e`, which put that null handling in `finiteOrNull`. The new defect is the unimplemented strategy-input handoff. Source history does not show those previous fixes being reversed.

## Exact change

- `modules/EMASMACrossoverSignal.js:29`: declares the existing strategy pair and seed/history definition in one frozen descriptor; the existing first pair uses its unchanged 9/20 values. The actual strategy output at line 404 attaches its already-calculated entry measurements, history length and event time. The existing calculation body is promoted unchanged to the class's `calculateEMA` method at line 453 and used by both strategy and exit consumer.
- `core/StrategyOrchestrator.js:2825`: the parent integrated the six-line handoff from this inbox. Only the selected EMA strategy's readings/definition and winning timeframe are copied into its exit contract. This agent did not edit the shared production file.
- `core/ExitContractManager.js:1090` and `core/PolicyBuilder.js:238`: carry the strategy input into the normalized, hashed frozen contract. Policy normalization detaches the nested object from the original signal. The existing policy DTO, Executor and StateManager already preserve this contract.
- `core/ExitContractManager.js:496`: evaluates current EMA9/20 from the trade's current timeframe history with the same strategy-owned calculator and its frozen definition. The original long/short inequalities are unchanged. Legacy missing inputs, incompatible definitions, absent entry measurements, mismatched timeframes and unusable current history are explicitly unevaluated, logged and sent to the existing `EXIT_POLICY_ALARM` channel. Other exit owners remain active; no historical readings are invented and no new throw, threshold, global engine change or alternate formula is introduced.

Actual persistence consumers were exercised at `core/OrderExecutor.js:4332` and `:4608`, then through StateManager reload. The existing `core/TradingLoop.js:1092` selects the saved trade's timeframe context; both normal and exit-only callers already use that history. No TradingLoop or Executor production edit belongs to this EMA change.

The exact owned source delta is [owned-change.patch](owned-change.patch). Whole-file identities and the baseline construction are in [source-manifest.json](source-manifest.json) and [fixtures/source-pin.json](fixtures/source-pin.json.gz). The baseline uses the three captured pre-edit owner files and the same current shared Orchestrator with only the exact six-line EMA handoff removed. Parent ORB/entry work remains common to both versions.

## Actual isolated result

The corrected command exited **0**, with **19/19 completed cases** in [result.json](result.json.gz). The complete [probe.log](probe.log.gz) was read: all 556 runtime lines plus the structured result on line 557. The result records 62 loaded local source hashes in addition to the explicitly asserted pins. No production source changed between the first attempt and the completed run.

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/ema-reversal-input/fixtures/ema-reversal-input.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-16/startup-ownership/ema-reversal-input/fixtures/source-pin.json \
  -- node ogz-meta/inbox/codex/2026-12-16/startup-ownership/ema-reversal-input/fixtures/ema-reversal-input.cjs
```

The fixture uses real strategy evaluation and the existing MTF ingestion/snapshot owners, real policy building, real Executor entry completion, real StateManager persistence/reload, and real exit coordination. Only the strategy registration filter is narrowed to EMA inside the disposable process. No signal result or measured strategy MA is stubbed. The synthetic fills have a fixed two-share quantity and no broker operation.

| Observation | Before | After |
| --- | --- | --- |
| Long selected at candle 223 | Actual EMA9 `159.981036337152`, EMA20 `156.25234140516687`; generic EMA9 null | Exactly the same signal, MA values and confidence; values saved in frozen contract |
| Short selected at candle 223 | Actual EMA9 `240.01896366284805`, EMA20 `243.74765859483315`; generic EMA9 null | Exactly the same signal, MA values and confidence; values saved in frozen contract |
| Long current pair after same-timeframe history | Generic EMA9 null; coordinated result holds | Strategy EMA9 `165.67875892958983` < EMA20 `165.75108978972233`; coordinated invalidation exit |
| Short current pair after same-timeframe history | Generic EMA9 null; coordinated result holds | Strategy EMA9 `234.24668033795024` > EMA20 `234.1183561445935`; coordinated invalidation exit |

Both comparison points use a 250-minute hold and approximately +0.1% price return, below the unchanged configured take-profit and maximum hold limits. The fixture checks entry-alignment holds in both directions, equal current EMAs holding, frozen-policy persistence and hash integrity, independence from a disposable generic-engine period change to `[50, 200]`, and exact selection of the saved 5m history despite unrelated global inputs. It also checks eight explicit unavailable cases and confirms the original stop loss still exits a legacy trade. This is an input-ownership proof, not a full candle-by-candle strategy-performance backtest.

The first run exited **1 before any completed case** because the fixture omitted `extras.mtf`, which the actual TradingLoop supplies using `captureDecisionMtf`. Its exact [failed fixture](first-fixture-failure-ema-reversal-input.cjs), [source manifest](first-fixture-failure-source-manifest.json), [full log](first-fixture-failure-probe.log.gz) and [partial result](first-fixture-failure.json) are retained. The corrected fixture ingests candles and captures MTF state through the existing actual owners. That failure was not a production-code defect or a passing behavior result.

## Limits and delivery boundary

These are isolated synthetic mechanics, not paper-runtime, broker-fill, customer-display or profitability proof. Whole working dependency bytes include inherited StateManager, ConfigLoader/settings and parent entry/ORB work. The two-share completion bypasses sizing deliberately; no claim is made about inherited sizing. The fixture does not submit a venue order, run the complete live TradingLoop, validate stock session admission, or demonstrate an actual dashboard alarm. Trace subscription and returned evidence are verified; customer presentation remains unverified.

Old positions have no invented entry measurements or definition. Their EMA invalidation remains explicitly unavailable until a separately authorized evidence-based recovery can establish those historical inputs; other existing exits remain active. State, journals, PM2, operator holds, settings, shared docs/index and git history were not mutated by this lane. No paid Mercury dispatch was made. Parent must obtain the authorized independent review on the exact candidate and perform atomic delivery. Delivery is separate from runtime activation.

Delivery packaging: complete expanded logs/results and JSON source pins are retained locally and delivered as lossless gzip files. [Archive identities](delivery-archives.json) preserve original and compressed SHA256. Historical source manifests refer to the original bytes. Decompress a JSON source pin to its original `.json` filename before passing the recorded `--fixture` argument; the launcher does not accept `.gz` fixtures. Source overlays operate only inside its disposable namespace.
