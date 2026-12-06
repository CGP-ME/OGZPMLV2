# CandlePattern entry-direction selection

Trey authorized source repairs for the three demonstrated learned-history defects. His product boundary is functioning, adjustable mechanisms and truthful evidence; profitability and optimum parameter choices are separate work. This packet addresses only non-entry patterns participating in entry selection.

## Reproduced behavior

The actual memory producer returns `hold` with confidence `0.5` after an observation without enough completed outcomes (`UnifiedPatternMemory.js:423`, `:1151`; `EnhancedPatternRecognition.js:437`). CandlePattern previously ranked all patterns before checking direction. It rejected `neutral` only after ranking and accepted `hold`. The global selector could therefore select CandlePattern HOLD over a lower-scoring directional candidate, then return HOLD to TradingLoop.

The named candle detector also produces neutral observations (`CandlePatternDetector.js:184`). Its normal path has a separate confidence admission threshold in `TradingLoop.js:1997`; the neutral-suppression probe tests the CandlePattern boundary with declared input, not an assertion that every neutral detector result reaches that boundary under the current configuration.

## Source correction

`core/StrategyOrchestrator.js:1637` now selects the entry-direction subset before ranking: buy/sell and the existing bullish/bearish aliases. It preserves the original input list for other consumers, the selected pattern object, confidence threshold, alias conversion and first-candidate tie order. No configuration, confidence formula, risk/exit rule, memory outcome, module, wrapper, throw or runtime state is changed.

## Actual behavior evidence

All four final isolated runs completed: working before/after and committed base/staged candidate. Each ran the same 20 observations. The delivery runs verified 44 loaded production/helper files and both canonical configuration files before imports. Working and delivery selection summaries agree, using an explicit 1e-12 tolerance for the decay calculation. Their complete raw receipts are not identical: inherited working CandlePattern exit contracts contain `invalidationConditions: []`, while the committed source contains `["pattern_invalidated"]`; creation times also differ. These differences predate this repair. Full logs and source overlays remain local; sanitized results and source hashes are retained here.

| Case | Before | After |
| --- | --- | --- |
| Actual memory: insufficient evidence, HOLD at 50% | CandlePattern wins with HOLD and an exit contract | No entry candidate; selector returns HOLD with no winner |
| Actual memory HOLD versus declared 45% sell competitor | HOLD wins; sell loses | Sell wins selection; 45% remains below the paper entry minimum |
| Actual completed history: 11 wins / 9 losses gives HOLD near 55%; declared buy competitor is 52% | HOLD wins | Buy wins selection; 52% exceeds the configured 50% paper entry minimum |
| Higher neutral versus declared valid buy | No entry | Buy wins |
| Higher HOLD versus valid buy/sell patterns | HOLD selected | Highest actionable pattern selected |
| Only neutral/HOLD, no directional input | No useful entry | No entry candidate |
| Directional ties, threshold boundary, aliases | Existing behavior | Preserved |
| Existing confidence setting changed to 0.85, then 0.65 | Same instance rejects, then accepts a 0.8 signal | Same verified behavior |

The competing strategy is explicitly synthetic. The production memory writer, checker, CandlePattern evaluator, selector, attribution and exit-contract consumer execute normally in disposable isolation. The 52% case establishes the confidence-threshold distinction; it does not execute TradingLoop order admission or prove a fill. There are no orders, fills, host credentials, real learned banks or host configuration writes in these probes. The hot-setting values demonstrate wiring, not recommended trading values.

Commands:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-06/candle-pattern-actionability/fixtures/behavior.cjs \
  -- node ogz-meta/inbox/codex/2026-12-06/candle-pattern-actionability/fixtures/behavior.cjs after
```

The fixture's optional final argument loads a frozen source overlay only inside isolation and checks its manifest before imports. This was used for exact delivery-source verification; the source copies are not part of the publication set.

## Review, delivery and limits

Base commit: `85ca4589234ad8a2b5cdaa51202c5db156acfe5b`. Code candidate tree: `aa172bfd591deb2c680c5136a6cf0037d0b004fd`. The sole production delta is the CandlePattern evaluator in StrategyOrchestrator. Ten inherited modified files were unchanged by verification and are excluded from delivery.

Independent Astra source and artifact review is clean under Trey's exception for unavailable Mercury; see `REVIEW.md`. The reviewer identified the full-receipt equality qualification and the original 45% competitor's entry-confidence limit. Documentation was corrected and the added completed-history case independently verified. No paid provider call was made. Source verification does not establish runtime activation. Activation remains separate and must retain configuration, positions, journals and source evidence.

Learned direction being inferred from pooled win rate, incompatible stored/query feature layouts, old-bank provenance and other recorded memory issues remain open. This repair does not establish calibrated confidence, profitability, a completed ML audit or whole-bot acceptance.

Supporting evidence: `RESULTS.json`, `source-manifest.json`, and `fixtures/behavior.cjs`.
