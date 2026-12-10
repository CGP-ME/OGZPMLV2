# Valid flat candles retain their measured learning inputs

December 10, 2026. Authorized by Trey's instruction to investigate the five skipped
learning outcomes and repair their producer rather than patch those five records.
Branch: `codex/archive-legacy-env`. Base: `ffe5a78a07bc8e475d446848b7fc11d492fd1207`.

## Cause and correction

All five skips came from three distinct completed RIOT 15m candles with positive
volume and identical open/high/low/close prices. This is valid broker data. The
body/range measurement is undefined because its denominator is zero. Previously
`core/FeatureExtractor.js` discarded the entire nine-coordinate record when that
one measurement was unavailable. Entry therefore retained no usable features,
and the completed-position writer reported `reason=no_entry_features`.

The producer now retains the other eight measured coordinates when **only** that
body/range coordinate is unavailable on a valid flat candle. It identifies the
record as `partial`, names the absent `priceAction` coordinate, and includes
`priceAction: zero_candle_range` in its measurement definition. The definition gets
its own schema hash. It does not invent a zero/neutral value. Normal nine-coordinate
values, definition and hash remain unchanged. Existing exact and fuzzy memory
queries compare matching schemas and lengths, so the new cohort cannot borrow
the old cohort's success history.

OHLC must be finite, positive and internally consistent for the body/range
measurement; nonfinite feature results remain unavailable rather than being
clamped into a valid number. Missing indicators or malformed input still produce
an explicit unavailable record. No strategy rule, warmup setting, fee, sizing
value, exit policy, live bank, wrapper or new trading throw was added or changed.

## Producer-to-consumer investigation

| Stage | Actual path and conclusion |
| --- | --- |
| Native candle admission | `core/ContractValidator.js` permits equal high/low. A completed flat bar is not necessarily the first trade of a forming bar. |
| Nine measurements | `core/FeatureExtractor.js:108` derives RSI, trend, ATR, Bollinger position, relative volume, body/range, price change, MACD delta and direction context. Only the well-defined flat-candle omission is admitted by this change. |
| Analysis/entry | `core/TradingLoop.js:1995` shares the feature record with candle patterns and EnhancedPatternRecognition. The latter also supplies the generic Learning Pattern, so custody does not depend on CandlePattern being the winning strategy. |
| Position custody | `core/OrderExecutor.js:4143`, `:4426` and `core/StateManager.js:1383` preserve entry features/definition with the position. |
| Completed economics | `core/StateManager.js:3829` produces the completed-position result; long and short close paths invoke learning only when that result exists (`core/OrderExecutor.js:5082`, `:5714`). |
| Learning writer | `core/OrderExecutor.js:2094` retains the entry features and records the completed position's identity, direction, net economics and scope. No incomplete-close outcome is manufactured. |
| Matching/persistence | `core/UnifiedPatternMemory.js:571`, `:696`, `:952` retain schema/length separation and save the measurement definition with the records. The existing backtest policy disables decision reads. |

This census distinguishes a valid-but-undefined measurement from missing volume,
indicator warmup, malformed candles, legacy positions without entry features and
invalid completed-position metadata. Those are not silently reclassified as valid
by the repair. The unused nine-only `FeatureExtractor.computeSignature` helper has
no production caller found by the independent source review; bank signatures use
UnifiedPatternMemory's own schema-aware path.

## Actual verification

All production imports/replays ran through `scripts/test-isolated.py`; no Jest.
The actual working dependencies, including inherited edits, are identified in
the retained source manifests. This is not represented as replay of clean HEAD.

| Observation | Before | After |
| --- | ---: | ---: |
| Completed replay cases | 15 | 15 |
| Processed candles across cases | 12,304 | 12,304 |
| Completed positions | 246 | 246 |
| Bank/report learned outcomes | 241 | 246 |
| Completed-position `no_entry_features` skips | 5 | 0 |
| Unavailable-feature warnings | 1,199 | 15 |
| Matching pattern-health failure warnings | 5 | 0 |

[The comparison receipt](REPLAY-VERIFICATION.json) checks 46 entry/exit/economic
fields per completed trade and all frozen exit-policy values. Wall-clock policy
build time, its resulting hash and the disposable run fingerprint differ and are
explicitly excluded; both canonical file hashes remain compared. The only
executable source difference between the old and new replay manifests is
FeatureExtractor; CHANGELOG also differs as documentation. All cases complete,
their accounts reconcile and runner execution/input/window-end error counters
remain zero. Four losing outcomes and one winning short outcome are recovered;
none is relabeled as a win.

The [focused before record](before-02.json) and [after record](after-03.json) use
actual TradingLoop gathering, EnhancedPatternRecognition, OrderExecutor's completed
writer and UnifiedPatternMemory. An EMATrend-owned synthetic position retains the
generic learning pattern. Long and short completed rows retain the correct ID,
direction and net dollars; a missing completed-position result records nothing.
Twenty existing full-schema outcomes remain queryable and do not leak into the
partial cohort. Paper save/reload is deep-equal; a separate backtest-scope snapshot
contains the one harvested row and has decision reads disabled. Eight malformed
OHLC and four unavailable/nonfinite indicator cases remain unavailable. Compact
and full candle field names yield the same features and schema.

The 15 remaining warnings are five early measurements in each of the three
single-frame runs. [Actual IndicatorEngine diagnosis](WARMUP-DIAGNOSIS.json)
reproduces the only absent field, Bollinger position, on candles 15–19: entry
evaluation warmup is configured as 15, but Bollinger's period is 20. The field
becomes available at candle 20. The first filled trade is later; no completed
outcome is lost in these runs. This records a startup-readiness limitation, not
an approved change to entry timing or an assertion that every strategy is gated
until every learning feature is ready.

### Commands and retained raw inputs

Raw logs, cell reports, source manifests and the combined comparison input remain
under this packet's `private/` or untracked `fixtures/` paths. They are not pushed.
Their hashes are in the receipts. Original broker-data inputs remain in the
preceding `matrix-entry-variants/fixtures/` packet on this VPS.

```bash
# Focused after behavior (real modules, synthetic account, disposable filesystem)
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-10/flat-candle-learning/fixtures/behavior.cjs \
  -- node ogz-meta/inbox/codex/2026-12-10/flat-candle-learning/fixtures/behavior.cjs

# Same three CLI cases as the preceding delivery
python3 tools/backtest-matrix.py --plan backtester/entry-variants-example.json \
  --data ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/fixtures/market.json \
  --output ogz-meta/inbox/codex/2026-12-10/flat-candle-learning/private/cli-after \
  --workers 2

# Same twelve native-seven-frame cases
python3 tools/backtest-matrix.py \
  --gauntlet ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/fixtures/native-gauntlet.json \
  --output ogz-meta/inbox/codex/2026-12-10/flat-candle-learning/private/native-after \
  --workers 2
```

The before fixture substitutes only the base commit's FeatureExtractor inside the
disposable snapshot, using an explicitly supplied `FeatureExtractor-before.js`
fixture and `--before`. It never replaces host source. `fixtures/verify-replays.py`
reads the explicitly supplied local `fixtures/replay-evidence.json` under isolation.
`fixtures/warmup.cjs` also requires the original market input supplied with
`--fixture` because it is not tracked source.

Fixture corrections are retained, not counted as production fixes: the first
focused reader referenced a nonexistent stats API; a later assertion incorrectly
expected an empty matching cohort after recording its own observations. The first
comparison assumed success log lines survived existing replay log filtering, and
then compared nondeterministic policy build metadata; both assumptions were fixed
without changing production. The first warmup probe omitted its untracked data
fixture from the isolated snapshot. The final focused/comparison/warmup runs pass.

## Review, limits and activation

Independent Astra source review under Trey's Mercury exception used one neutral
production-risk question, pinned tree
`12ebe0481d8e88a9c12988d4f58aa04b2ca4149f`, and extractor SHA256
`8a547b317527309e7c9fe3eda4428e41b54f9ba8b002bedccd6660f9fd6c2022`.
See [review](review.md) for findings and independent artifact verification. No paid
Mercury call or RAG publication was performed.

The full replays reconcile bank/report **counts**; existing logging filters omit
per-trade success lines. They do not prove crash-safe exactly-once delivery. Record
identity and disk persistence are proven separately by the focused method fixture.
Ordinary Matrix runs harvest in isolated memory with backtest disk persistence
disabled; the fixture's explicit scope/persistence exercise is not a claim that
all replay banks were saved. Offline TRAI DNS/provider errors remain in both replay
logs (7,123 `EAI_AGAIN` occurrences each); no TRAI acceptance follows from these runs.

The runs are short windows with CandlePattern fills, not every strategy, a full
two-year gauntlet or profitability calibration. Partial-schema history begins as
its own cohort and may legitimately affect later learning through existing user
settings. Existing live bank contents are not rewritten, and historical missing
outcomes are not retroactively invented. Global bank retention/pruning and startup
readiness remain separate identified limitations. Stop 3 is still open.

Source delivery and paper runtime are separate. Source commit `7c840f39` was pushed
before the [authorized paper activation](activation/README.md). That packet records
the fresh source/configuration/state boundary, retained position, five natural
analyses and dashboard transport. No flat-candle position completes in its window;
the repaired learning behavior remains the bounded replay/method proof above.
