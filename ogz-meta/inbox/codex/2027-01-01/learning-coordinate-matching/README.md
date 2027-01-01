# Existing Stop 3 L-01: learned feature-coordinate matching

Current investigation source: `2c4daab661ef74ac53be27507b1cb92898059354`, branch
`codex/archive-legacy-env`. This is the existing L-01 item in the
[original disposition](../../2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md),
not a new audit or a whole-learning rewrite. The prior L-08 reporting and L-03
save-status repairs retain their completed delivery and observed evidence.

## Current executable result

[The exact command](before-command.json) ran the current FeatureExtractor and
UnifiedPatternMemory through `scripts/test-isolated.py`. The [decoded result](before.json)
and complete stdout/stderr retain the inputs, source hashes and outputs.
Ten synthetic completed outcomes were recorded for one same-scope/schema vector.
Changing volatility from `0.20` to `0.85` and volume from `0.50` to `0.20`
produced similarity `0.9999999999999662`. An unchanged vector reports `1`, a
small RSI change reports `0.9971509971509972`, and different account/schema
controls supply no match. These are controlled indicator DTOs passed through
the actual extractor, not a claim that all their indicators were generated
from the synthetic candles. No private bank, live incident or losing fill was examined.

The authoritative path is `FeatureExtractor.labels/extract` ->
`UnifiedPatternMemory.getConfidence/_findDTWMatch` or `findSimilarPatterns` ->
the existing consumers. The coordinates describe different measurements, not
successive times. Both fuzzy lookup owners normalize each vector again and
apply Dynamic Time Warping across its positions. The
[arithmetic explanation](owner-arithmetic.json) reproduces the executed score
and exposes the actual alignment: trend with volatility, volatility with
Bollinger position, Bollinger position with volume, and volume with price action.
This arithmetic record explains the owner run; it is not a second execution.

## Approved contract and correction

Trey approved comparing each labeled coordinate with the same coordinate using
the existing absolute-difference calculation and unchanged numeric scale and
thresholds: "yes fourth shape", followed by "we always want rhe absolute truth".
This supersedes the earlier pending meaning decision for this bounded L-01
correction. [The pinned candidate](candidate-source.json) replaces both owner
lookups with the same coordinate-preserving comparison, removes their whole-vector
rescaling and cross-coordinate warping, and removes the now-unused internal
`dtwWindow=20`. It updates the existing source-tag consumer and customer label.
The legacy threshold/minimum-trades keys and persisted `dtwMatches` counter are
retained for configuration and snapshot compatibility; they no longer name the
executed algorithm. No stored record, signature, scope or outcome is migrated.

With the existing divisor, [the same executed fixture](after-command.json) now scores
`0.941358024691358`; both public lookup paths agree. It still qualifies at the current
`0.8` sizing threshold. A corrected comparison is not a calibrated threshold,
a guaranteed different size, or a probability of success. Exact quantized keys,
scope/schema ownership, saved outcomes, thresholds, selected strategy/direction,
sizing enablement and retention/persistence policies are not independently
authorized for redesign by this item.

The [consumer baseline](consumer/README.md) and [independent baseline](independent/REVIEW.md)
execute the actual gather-to-selection order. The normal observation write
creates an exact current record before sizing; in the tested changed-key cases
it has zero completed outcomes and does not receive the direct-query boost.
Direct enablement contrasts are not proof of a naturally oversized order or
loss. Candidate reviews retain this contrary result and the unchanged-history
control. Mercury is retired for this workflow; no provider, reindex or restoration
action is part of this assignment.

## Scope and remaining limits

Before activation, no live process, position, journal or learned-bank mutation.
The sole canonical config edit removes the retired window; settings.json is
byte-identical. All production-module probes use the isolation launcher with synthetic state.
No new calibration value, learning enablement, branch change, provider revival,
or implied Stop 3 closure. L-03 crash/durability, L-06 recipe provenance,
L-07 restored input, the optional L-09/L-10 contracts and all original eight-item
policy/customer/natural-event limits remain in the existing disposition.
Source delivery, activation and actual browser observation are recorded separately
as they complete; the isolated results alone do not establish those stages.

## Candidate execution and independent review

[Consumer delivery](consumer/candidate/DELIVERY.md) executes real candle-derived features, the registered orchestrator, the eight-coordinate sibling and local source-tag consumers. Its threshold change is a direct isolated settings-file change followed by actual ConfigLoader reload; it is not a customer Save/API test. Seventeen explicit pins and 58 loaded source hashes match.

[Independent Astra review](independent/candidate/REVIEW.md) returns no material reproduced candidate failure after 25 actual-method contrasts with 59 matching loaded source files. Its independently chosen shifted-coordinate pair scores 0.9629629629629631 and a closer record wins. The two incomplete output-collection attempts remain retained; the completed attempt changes output draining only. The coordinator read both full reports, checked every indexed member hash and rechecked all ten current source pins in [this reconciliation](coordinator-review-check.json). Current isolated evidence supports this bounded correction, not a natural fill or calibrated threshold. Runtime activation/browser observation remains the next separate stage.

## January 1 observed delivery checkpoint

Source `204b2956` is pushed and activated through all four canonical paper launches at 19:16 UTC. [Actual runtime/customer evidence](runtime/README.md) supersedes the preceding delivery/activation-pending checkpoint: the editable 0.62 feature-similarity label is visible, six fresh natural reports join the current card across a page refresh, 679 source hashes agree, and the saved paper short plus all 2,495 prior completed records are preserved. Three screenshots were visually inspected. Failed helper attempts, log-continuity limits and the separate existing TRAI authentication failure remain recorded.

The natural exact counter advances by 11, while the non-exact counter remains 1076 and no learned-pattern match frame appears. A **natural successful non-exact match remains unobserved**; isolated arithmetic is not relabeled as that event. No live values, sizing enablement, customer Save, broker fill or profitability proof is added. The [original eight-item handoff](runtime/STOP3-HANDOFF.md) preserves every remaining requirement and limit. Stop 3 stays open.
