# Candle-analysis skip timeframe repair

The paper activation recorded trace `candle_1796626020612_zafiap` with a 1m
analysis, strategy decision and saved autopsy, but a 15m `DECISION_SKIP`.
The scope correction belongs at the four skip-event producers in
`core/TradingLoop.js`: each now supplies its existing `analysisTimeframe`.
`TraceSpine` had filled an omitted timeframe from the mutable ambient context.
Trading decisions, confidence, risk checks and execution inputs are unchanged.

## Source and evidence

- Base: `f83e6e53cf09ad9e59b84951126c8440d03f25e2`.
- Reviewed candidate tree: `51b25d647fee6aeb1dc981a9b37d8d83c75c06e6`.
- TradingLoop SHA256 after repair:
  `a7a52e52b400301aefec5c57c4cc70f36b4d71f63cfc6abb9e11ba2140d7c1bb`.
- `RESULTS.json` records the isolated working-tree before/after and exact staged
  candidate results, loaded-module identities, log hashes and limitations.
- Each run verified 854 source identities before and after execution. The
  candidate run restored the ten inherited dirty bodies to their staged versions
  inside the disposable sandbox; the host's inherited edits were preserved.

The 84 cases cover two symbols/venues, all seven native frames through 1d,
missing price, warmup, direction rejection, HOLD, low confidence, and an entry
handoff control. HOLD cases deliberately change the ambient frame after analysis
captures its own frame. Each run observes the actual analysis/trace/persisted
autopsy methods: 322 trace events, including 70 skip events and 14 captured entry
handoffs. Incorrect frame labels change from 60 before to zero after and zero in
the staged candidate. Decision bodies, skip reasons, orchestrator input scopes
and handoffs compare equal. Orders are intercepted at the execution boundary;
there are no actual fills in these probes.

The fixture uses synthetic strategies and candles. All three runs record the
same 56 `FEATURE_VECTOR_UNAVAILABLE` warnings from those limited synthetic
inputs. This fixture proves scope ownership, not feature availability, strategy
correctness, browser rendering, broker execution or profitability. The separate
error-only autopsy emissions and exit-only trace paths were not changed or
claimed as covered. No Jest tests were added.

## Reproduction

Run fixtures only through the mandatory isolation launcher. The retained
`base-identity.json`, `after-identity.json` and `candidate-identity.json` identify
their respective snapshots. A changed source snapshot intentionally fails the
identity check; do not alter the live checkout to reproduce historical results.

Example for a source snapshot matching `after-identity.json`:

```sh
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-07/decision-trace-scope/fixtures/after-identity.json \
  --fixture ogz-meta/inbox/codex/2026-12-07/decision-trace-scope/fixtures/trace.cjs \
  -- node ogz-meta/inbox/codex/2026-12-07/decision-trace-scope/fixtures/trace.cjs \
  ogz-meta/inbox/codex/2026-12-07/decision-trace-scope/fixtures/after-identity.json after
```

The local candidate fixture additionally uses `candidate-files.json`, generated
from the pinned tree only for the paths that differ from the disposable source
snapshot. That source-body copy and raw logs stay private/local. The committed
identity manifests and behavior fixture retain the review boundary without
publishing copied source piles or runtime state.

## Review and activation

Independent Astra source and artifact reviews completed under Trey's explicit
Mercury exception with no introduced blocker for this bounded repair. The source
conclusion was frozen before disclosure of author results; `REVIEW.md` records
the independent comparisons and the corrected runtime-checker admission issue.
Source repair `c44336c5` was pushed, then activated under Trey's existing approval.
The independently checked natural paper receipt now identifies 1m at analysis,
strategy, skip and persisted autopsy. See `activation/README.md` for the process,
source/configuration, preservation and diagnostic boundaries. This repair does
not close Stop 3 or configure learning sizing boosts.
