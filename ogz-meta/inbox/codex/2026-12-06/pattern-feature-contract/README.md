# Learned-pattern feature identity

The active pipeline had incompatible nine-number feature layouts with no stored definition distinguishing them. On committed base `70132342f696316874e1b9d3be94558d140703ef`, an isolated reproduction wrote 20 synthetic outcomes using the standalone extractor, then queried the same scope using the embedded checker extractor and TRAI's partly constant vector. Both queries returned `dtw_success` from that incompatible history: approximately 92% and 93% confidence. This is an observed production-method failure with synthetic inputs, not evidence that those particular trades occurred in the running bot.

## One measurement owner

`TradingLoop._gatherData` now obtains one record from the existing `core/FeatureExtractor.js`. The named candle detector's patterns, learned-pattern checker and TRAI receive that record's values and definition. The definition includes the existing ordered labels, a format version and the normalization settings that affect the measurements. Its SHA-256 identity travels through entry patterns, serialization, both long/short TRAI outcome paths and the completed-position writer. No normalization value or profitable threshold was selected by this repair.

`UnifiedPatternMemory` includes the definition identity in exact-match keys and requires it for fuzzy matches and compatible statistics. New records store the readable definition beside their numbers. The orchestrator's existing shadow receipt includes the identity used for its query. Backtests retain their existing harvest-only policy.

Old unclassified bank records are neither deleted nor relabeled. A pre-activation position can still record its outcome under its original unclassified identity. These records cannot answer a classified decision query. `getStats()` reports their count as `unclassifiedFeatures` and lists represented `featureSchemas`; this is a data/API receipt, not a claim that the browser renders new controls.

The duplicate embedded extractor, its unused MTF extraction method/export, TRAI's constant-filled extraction paths, the now-unused array-only extractor method and runner import are removed. The retired extractor's three settings and their hot-edit catalog entries are removed together. The remaining extractor normalization settings stay configurable. No wrapper, new module, new throw, fake feature, guessed legacy migration or global trading halt is introduced.

## Verification and boundaries

- `REPRODUCTION.json`: committed-base failure with all 854 isolated source identities checked before imports.
- `RESULTS.json`: exact candidate `6b45f34016bf4404c103b5311e0b75e2710bea52`, again checking all 854 source identities. The same behavioral assertions also completed against the inherited working source; that run records loaded-file hashes but does not claim a frozen 854-file pre-import manifest.
- The checks execute the real extractor, TradingLoop intake and observation methods, candle detector, memory checker/store, completed-position writer, TRAI confidence and outcome methods, and orchestrator. They cover incompatible/unclassified history, exact/fuzzy compatible matches, account/symbol/timeframe isolation, stored entry identity after a hot normalization change, unavailable flat-candle measurement, disk reload and backtest harvest-only reads.
- Fixture inputs are synthetic candles, supplied indicator values, scope identities and completed-position records. The TRAI handoff replaces only its asynchronous provider-facing boundary with an argument capture; its confidence and outcome methods are exercised separately. No broker order, fill, full replay, live provider, browser rendering or profitability result is claimed.
- The hot-setting case uses a supplied saved-entry object and the real completed-position writer. The disk roundtrip is UnifiedPatternMemory's bank. Actual `executeTrade`, StateManager position save/reload and the long/short TRAI exit branches were independently traced in source, not executed by these fixtures.
- The selector fixture removes competing strategies and establishes the tested CandlePattern handoff, not full strategy competition.
- Two preliminary fixture attempts failed: the fixture tried to hot-edit a boot-only backtest switch, then asserted selection despite its own ATR input being below the configured entry filter. The fixture now uses the real scope-switch method and an explicit synthetic ATR consistent with its supplied ATR percentage. Neither correction changed production policy. Raw attempts remain private.

The local delivery aid `candidate.patch` retains the source diff; `source-manifest.json` distinguishes candidate bytes from inherited working bytes. The existing ten-file dirty set remains outside this delivery. Necessary changes in settings, ConfigLoader and OrderExecutor are staged as deltas over HEAD, preserving inherited edit bodies.

## Remaining work

Independent Astra source and evidence reviews are complete under Trey's Mercury exception; see `REVIEW.md` for findings and qualifications. This packet accompanies the atomic source delivery. Runtime evidence belongs in a separate activation subdirectory; isolated success is not a live acceptance claim.

Pooled win-rate-to-direction inference is the next previously identified repair. Existing TRAI outcome duplication/attribution and the interpretation of the similarity metric remain separate questions; this change does not declare the entire learning system correct. Current features can now be distinguished reliably before addressing those mechanisms.

## Reproduction commands

All module execution uses `python3 scripts/test-isolated.py`. The retained fixtures accept an optional frozen source payload for exact historical identity. Source-copy payloads and raw runtime material remain local; they are not part of the publication set.

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-06/pattern-feature-contract/fixtures/behavior.cjs \
  -- node ogz-meta/inbox/codex/2026-12-06/pattern-feature-contract/fixtures/behavior.cjs
```

Run `fixtures/reproduce.cjs` only with the recorded base source overlay; its removed legacy APIs intentionally do not exist in the repaired source. The receipts are linked to the source identities, not just process exit codes.
