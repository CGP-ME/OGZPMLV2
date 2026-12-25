# Preserve explanations before candidate selection

Original Stop 3 item 7 remains the governing requirement. This packet corrects a reproduced loss of available explanations at the orchestrator boundary. It does not add a trading rule, select numbers, enable strategies, or certify every strategy's internal no-signal explanation.

## Reproduction and authoritative correction

At baseline `7a2476ac15c12293a32b07de2d3ee6130b2d8bf0`, the real EMA strategy returns an 80% buy proposal. With the existing minimum set to 99% **only inside isolation**, its registration returns null. The real orchestrator reports “No signals detected”; the real TradingLoop publishes a 0%/hold row with no rejection reason. Equivalent before/after executions cover the six registrations with that early threshold return: EMASMACrossover, MADynamicSR, LiquiditySweep, BreakRetest, CandlePattern and SmartMoneySweep.

MADynamicSR's real neutral return also supplies `trend_slope_flat`; the registration previously discarded it. A genuinely empty CandlePattern evaluation separately establishes the contrast: there is no measured score or supplied explanation to claim.

The authoritative registration/collection boundary now records those results as `nonCandidateResults`. Threshold rejections retain proposed direction, measured fractional score (displayed as a percentage), threshold explanation and `strategy_confidence_threshold`. Existing neutral reasons survive; genuinely absent scores and reasons remain null. These reporting records have no executable top-level direction and remain outside the candidate list. The existing candidate selection, threshold comparisons, order instructions, confidence adjustments, sizing and exits remain unchanged.

TradingLoop carries the record into the decision autopsy, both dashboard payloads and the winning entry's existing decision ledger. Both the current heatbar and the older served strategy HUD use the existing fractional score contract. The heatbar displays REJECTED with the measured score, or NO CANDIDATE without inventing 0%; a missing producer reason is explicitly identified as “Strategy did not supply a reason.” Existing candidate-filter and unavailable-data states remain distinct. No new error swallowing, wrapper, fallback, throw or persistent runtime store was added.

## Executed proof and practical limits

[behavior-comparison.json](behavior-comparison.json) records 19 paired cases, each with complete actual-method execution before and after. Actual ConfigLoader, indicator engine, strategy modules, orchestrator, TradingLoop capture/analyze, paper executor/router, StateManager save/reload and TradeJournalBridge run under the required disposable isolation launcher. Market inputs, credentials, time and transport are synthetic. There are no fabricated strategy/selection outputs.

- Each of the six affected confidence-threshold paths has an ordinary accepted-entry contrast and a rejected-entry contrast.
- Long/short contrasts preserve their original decisions. MADynamicSR's named flat-slope return remains HOLD and reaches the customer payload.
- In mixed EMA/CandlePattern competition, EMA still wins while CandlePattern's 75%-versus-79% rejection survives into saved position and journal decision ledgers.
- Genuine no-candidate/no-reason and missing higher-timeframe confirmation cases remain distinct.
- All 19 paired executions have no fixture-reported exception. Entire compared evaluation, saved-position, journal and pending/order sections agree after excluding the explicitly changed explanation fields and generated identifiers. The exclusions are recorded; this is not byte-equality of randomly generated IDs.
- The fixture observes actual module returns by invoking the original method once and returning its unchanged value. This is diagnostic measurement only, not a production wrapper.

The fixtures do not establish runner/session ingress, real venue fills, profitability, the full historical gauntlet or every owner’s reason for declining a setup. Unknown producer reasons remain visible gaps in original item 7; they are not reclassified as complete.

## Source and reproduction

[SOURCE.json](SOURCE.json) pins baseline commit and staged candidate tree plus the four source hashes. All nineteen final candidate runs execute the revised orchestrator/loop bytes. The legacy frontend consumer was added afterward; its behavior requires separate frontend and actual-browser proof. Every execution records loaded source identities. Review must qualify the final four-file tree. The [first-candidate packet](attempt-01-percent-reporting/README.md) retains the rejected reporting-unit attempt and its complete evidence: consumer tracing caught 0..100 diagnostic values beside existing 0..1 strategy scores. The authoritative producer was corrected; no first-candidate bot activation or commit occurred.

Every case has its historical `*.command.json` with exact command, start, exit and log hash. Complete execution JSON/logs and fixture bytes are retained in [execution-evidence.tar.xz](execution-evidence.tar.xz), with 120 byte-verified members in [EXECUTION-MANIFEST.json](EXECUTION-MANIFEST.json). The 9,219,289 original bytes compress to 1,055,916 bytes. Local originals remain; only the compact archive and named reusable fixtures are delivered. To recompute cross-run comparison on a new checkout, extract the archive beneath a temporary evidence directory, then run its `fixtures/compare-receipts.py`; never copy archived source over production paths. To reproduce the earlier behavior now, supply the recorded baseline source fixture explicitly; it restores **only the four named files inside the disposable snapshot after the isolation guard**, never the shared checkout:

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-25/strategy-nonfiring-reasons/fixtures/loop-probe.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-25/strategy-nonfiring-reasons/fixtures/baseline-sources.json \
  -- node ogz-meta/inbox/codex/2026-12-25/strategy-nonfiring-reasons/fixtures/loop-probe.cjs \
  EMASMACrossover rise 100000 threshold-high before
```

Use `candidate` instead of `before` to execute current candidate source. The comparison can be recomputed without importing application code:

```bash
python3 ogz-meta/inbox/codex/2026-12-25/strategy-nonfiring-reasons/fixtures/compare-receipts.py
```

## Review, delivery and runtime

The [independent Astra verdict](../nonfiring-review/delivery/VERDICT.md) finds no unresolved material failure in its bounded execution of tree `3befeec41cdb6831bcea317112d29f33732f8f4b`, under Trey's existing Mercury exception. It executes nine baseline/final contrasts, both complete heatbar handlers and the exact existing core callback into the complete legacy consumer; all 48 loaded source hashes match. All nine compared entry-result objects agree outside the declared reporting additions. Its independently reproduced first-candidate unit failure, synthetic seams and failed fixture attempts remain recorded. Actual owner Save plus the real EMA producer at 0.005 now retains the fraction and exact 0.5% reason; existing whole-percent badges round it to 1%. The root read the full verdict and execution limits. The first request supplied behavior and source identity without author results or a desired verdict; later unit/legacy evidence was exchanged, so perfect blinding is not claimed. No Mercury provider call was made.

The initial read-only public-browser capture in [runtime/browser-before.json](runtime/browser-before.json) observes the previous running bot publishing unexplained 0% rows. It loads the working frontend, not an overridden source; the old payload has no new status fields. Candidate backend activation and after-browser proof are still pending. Runtime observations remain separate from isolated execution and delivery. The authorization is the existing necessary paper restart/verification instruction, not an inferred live deployment approval.

The original eight-item disposition remains at [BATCH-DISPOSITION.md](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md). Separate volume admission and MADynamicSR intended-control meaning remain outside this change. No requirement is dropped or newly deferred.

**December 25 activation follow-through:** the source repair is pushed as `7f203581` and loaded in the paper bot. [Actual runtime and public-browser evidence](runtime/README.md) supersedes the activation-pending statements above: fourteen owner/status/reason joins, preserved saved BTC custody and 2,328 completed records, unchanged canonical settings and all four services online. The screenshot found clipped status labels; that has a separate scoped CSS correction, actual multi-width before/after measurements and independent review. The legacy page's missing target container and producer-level missing reasons remain explicit original-item-7 limits.
