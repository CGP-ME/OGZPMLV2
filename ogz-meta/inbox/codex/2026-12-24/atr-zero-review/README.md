# Independent ATR entry-minimum review — December 24, 2026

**Question:** How does the ATR entry-minimum evaluation fail or cost money in production?

**Disposition:** The baseline has a reproduced zero-measurement bypass. The pinned candidate corrects that bounded behavior, including the actual reporting consumers exercised here. No actionable candidate defect was found in this review. This is independent isolated execution, not evidence of production activation, a broker fill, an incurred loss, profitability, or whole Stop 3 completion.

The reviewer did not read the ATR author's fixtures, before/after receipts, or conclusions. The starting context was the neutral question, exact base/tree/file identity, accepted repository alignment and the existing original S11 requirement. The reviewer authored the fixture independently. Earlier work on UPM pruning is unrelated and is explicitly excluded from the tested candidate.

## Source and instruction identity

- Base commit: `8efaffb1b1c72ee1d9488009ef463824c46e5ecb`.
- Candidate tree: `658e8989e6a36f53f2ab1387aa1e56f954d0137b`.
- The candidate differs from that base only in `core/StrategyOrchestrator.js`: 6 insertions and 9 deletions.
- Baseline Orchestrator SHA256: `23a3b3c89b0670a848ce775a2900a9a2413a458a173ed01926e172df50b4ccec`.
- Candidate Orchestrator SHA256: `3fa33987d5017879b1a5dc73e2e4d47be6345769ded528b0a5a809060a45caf7`.
- Both runs use the pinned, unchanged UPM SHA256 `9c8578cbea0f0951b00cfbf045e75b486703e484620f8f88d4ecf8b79c3b990d`. The separate pruning candidate was staged in the shared checkout, but its bytes were replaced only inside the disposable test namespace before imports.
- [Source manifest](source-manifest.json) records principal producer/consumer/config/launcher hashes. The baseline and candidate result members in the [raw evidence archive](raw-evidence.tar.gz) record hashes from inside the executing sandbox before fixture configuration changes. The pinned source fixture contains compressed public source bytes, not state or learned banks.

Parent had accepted the full alignment checkpoint before task work. This review refreshed governing and rolling deltas: root AGENTS, full doctrine, Alignment README/master/Fable doctrine/rulings and Mercury README retain the accepted counts and hashes. No tracked governing/bootstrap/Mercury instruction changes occurred since the accepted source. The complete current rolling delta concerns the completed observation-only candle display, its catalog and item 7 disposition. The provisional-values register is unchanged. No new instruction, policy decision, or missing required document was introduced by that delta. Existing historical/missing-document limits from the accepted checkpoint remain.

The controlling boundaries remain one logical change per delivery, producer-level correction, no hidden defaults or new trading policy, broker-native frames, customer controls before calibration, independent execution, and separate source/runtime/customer claims. Parent owns delivery and activation. Mercury is unavailable; this is Trey's authorized independent Astra exception, with no provider request.

## Reproduced trigger, consequence and correction

`IndicatorEngine._updateATR` computes true range and Wilder smoothing at `core/indicators/IndicatorEngine.js:615-644`; the DTO preserves zero at lines 437-438. The customer control `indicators.engine.atrPeriod` accepts an integer minimum of 1 (`foundation/ConfigLoader.js:2995-3010`). With that valid setting, a flat latest native candle whose OHLC equals the preceding close produces an actual ATR of zero even while the prior price history still supports a current EMA alignment vote. No strategy method or indicator calculation is stubbed.

The fixture supplies 300 small, matching synthetic 15m candles, computes actual indicator snapshots, invokes the registered `EMASMACrossover` strategy through `StrategyOrchestrator.evaluate`, and feeds its result into production `TradingLoop` consumer methods. The long and mirrored short cases each reach an actual EMA signal. At the unchanged positive global minimum of 0.4%, the baseline emits BUY/SELL with confidence 92 and a skipped `atr_zero` gate. The candidate instead emits HOLD, no winner/exit contract, and a retained rejected candidate stating `ATR 0.000% below 0.4%`.

The baseline trigger can therefore authorize an entry candidate despite an operator-selected positive ATR minimum. That exposes a later otherwise-qualified order to a market condition that the selected minimum was meant to exclude. This review establishes that candidate/decision consequence, not a completed order or a monetary loss. Downstream risk gates could still block an order.

The candidate performs the comparison at `core/StrategyOrchestrator.js:2441-2454`, records the rejection at lines 2455-2473, and preserves threshold provenance and passing evidence at lines 2475-2482. Existing timeframe/strategy/global precedence remains at lines 555-599. A failed candidate leaves the existing selection path at lines 2756-2801 with a truthful HOLD and reasons.

## Executed cases and observations

Both source versions ran the same 23 cases. Baseline characterization: **35 checks, zero unexpected failures, exit 0**. Candidate: **46 checks, zero failures, exit 0**. Baseline success means the assertions correctly observed the defect and controls; it does not mean the baseline behavior is acceptable.

| Case family | Actual observation |
| --- | --- |
| Ordinary configured period 14 | Actual ATR `0.15982920576710963`, percentage `0.5687872091356214`; both versions BUY at confidence 92 with a passing 0.4% gate. |
| Actual zero with period 1, long and short | Baseline BUY/SELL bypass; candidate HOLD and explicit zero-versus-positive-floor rejection. |
| Entirely flat history, current period 14 | Actual ATR zero; neither version produces an EMA entry candidate. This contradicts any claim that every zero ATR creates a trade. |
| Filter disabled | Actual zero still permits the EMA BUY on both versions; no ATR gate is attached. |
| Global minimum zero | Candidate evaluates the measured zero and passes it. |
| Strategy minimum zero / positive | Explicit zero overrides the positive global floor; positive strategy minimum rejects zero even with global zero. |
| Timeframe minimum zero / positive / null | Timeframe zero and positive values take precedence; explicit timeframe null retains the existing global fallback semantics. |
| Positive measurement below, equal to, immediately above/below minimum | Both versions preserve the strict less-than comparison, including exact equality passing. |
| Controlled tiny positive DTO | Both versions reject a percentage below the positive floor. |
| Controlled null, undefined, NaN, Infinity and negative DTO | Both versions retain the existing skip behavior and can still produce BUY; the candidate represents unavailable percentage as null. These cases deliberately inject the ATR/finite fallback-volatility fields at the DTO boundary and do not claim production IndicatorEngine emits them on this history. |
| Explicit zero price / null price | Explicit zero remains rejected; null continues using the actual latest historical close. |

The ordinary and genuine-zero cases use complete actual IndicatorEngine output, the same corresponding candle history, actual RegimeDetector output, actual EMA calculation and actual exit-contract/selection code. The period-one test value is a valid controlled configuration used to expose the mechanism; it was never applied to host settings and is not a calibration recommendation. Five unavailable/invalid contrasts and the tiny-positive contrast are explicitly labeled `controlled_indicator_DTO` in the result. Learned sizing remains disabled throughout.

Production reporting consumers were executed for every case:

- `TradingLoop._autopsyFilteredStrategies` / `_ledgerFilteredStrategy` preserve the ATR rejection and normalize it without an error (`core/TradingLoop.js:346-357,421-439`).
- `_broadcastDecision` creates actual `signal_analysis`, `bot_thinking`, and `strategy_stack` payloads retaining the rejection and zero measurement (`core/TradingLoop.js:2238-2377`). Only the WebSocket transport is an in-memory recording sink; payload production is unchanged.
- Actual `_directionGateStatus` and `_entryPositionEffect` identify the corrected HOLD and its hold position effect (`core/TradingLoop.js:706-734`). This is not execution of the complete asynchronous order path.

## Preserved limits and alternatives

The minimum is a configurable selection rule; this patch does not prove any particular value profitable. Zero minimum and filter-disabled contrasts remain permitted. The current host period is 14, so the period-one reproduction is a valid configured trigger rather than proof that the active host setting is presently hitting this event.

Missing ATR retains the pre-existing reported skip policy at `core/StrategyOrchestrator.js:2436-2439,2486-2495`. Nonfinite or negative input also remains skipped. The downstream finite-volatility alternative at lines 2865-2874 remains. The candidate makes the unknown percentage representation explicit; it does not repair or redefine that policy, invent a measured zero, add a throw, or establish that invalid producer values are impossible. The controlled DTO cases demonstrate that limit rather than asserting a current upstream incident. Further policy changes are outside this review.

The review does not cover every strategy, enabled learned sizing, L-01 feature matching, UPM cap pruning, old-bank acceptance, crash persistence, calibration, all malformed-number extremes, the complete TradingLoop entry/OrderExecutor path, real broker/network behavior, public browser rendering, or PM2 activation. The executable reporting proof ends at produced frames and autopsy normalization; actual customer visibility remains a separate root-owned observation. The original S12 VolumeProfile requirement and all other original Stop 3 custody limits remain separate.

## Reproduction and artifacts

Run from the repository root:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/atr-zero-review/fixtures/pinned-sources.cjs --fixture ogz-meta/inbox/codex/2026-12-24/atr-zero-review/fixtures/review.cjs -- node ogz-meta/inbox/codex/2026-12-24/atr-zero-review/fixtures/review.cjs baseline
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-24/atr-zero-review/fixtures/pinned-sources.cjs --fixture ogz-meta/inbox/codex/2026-12-24/atr-zero-review/fixtures/review.cjs -- node ogz-meta/inbox/codex/2026-12-24/atr-zero-review/fixtures/review.cjs candidate
```

The [verified raw evidence archive](raw-evidence.tar.gz) contains `baseline.log`, `baseline.json`, `candidate.log`, `candidate.json`, and the four corresponding `exploratory-*` members. The [compact artifact manifest](evidence-manifest.json) records each member's uncompressed size and SHA256, the archive SHA256, and successful byte-for-byte decompression verification. The [execution receipt](execution-receipt.json) remains directly readable with exact commands, exits and source hashes. Initial four-case exploratory observations led to the final 23-case fixture; they are not substituted for the final runs. All raw originals remain preserved on the VPS, outside the compact delivery set; none were deleted or staged by this reviewer.

**WHAT I DID:** Independently inspected the pinned source, refreshed instruction deltas, generated small synthetic native histories, executed exact baseline/candidate bytes and real producer/consumer methods through mandatory isolation, and wrote this bounded receipt.

**WHAT I DID NOT DO:** Read the ATR author's test/conclusion packet, edit production code or shared docs, stage/commit/push, change host settings, access banks/providers/PM2, calibrate a value, or broaden the audit.

**WHAT I ASSUMED:** The parent-supplied base and candidate tree identify the authorized review; their identities were verified. The valid period-one configuration demonstrates a reachable configured mechanism without implying that the current period-fourteen host has experienced it. The in-memory WebSocket sink observes payloads only.
