# Strategy-owned entry-confirmation Matrix integration

Date: 2026-12-10. Branch: `codex/archive-legacy-env`.
Base: `23ad2778f468d31b64f3e3f670afacb68c5e125f`.

Trey authorized completing the missing Matrix controls and proving that they work.
The existing production replay/MTF/gauntlet and December 9 exit variants remain in
place. The nine `entryConfirmation` controls added later by `c898a22d` previously
flowed from current configuration into replay, but had no dedicated experiment
selection. That integration gap is the scope of this change.

## What changed

`tools/backtest-matrix.py` now accepts `mode: strategy_entries` with named variants.
Each selects one existing strategy owner and explicit changes to its own
`strategies.<name>.entryConfirmation` policy. All nine controls are supported; the
production ConfigLoader validates the exact resolved policy before execution. A
profile that shadows the requested policy, disabled strategy, or disabled decision
recorder is reported instead of silently substituted or enabled.

The existing production runner receives a disposable configuration copy. No live
settings, exit contracts, account state, positions or learned stores are changed.
There is no additional trading implementation, wrapper, fallback or internal throw.
Score bonuses still reach existing confidence sizing/exit consumers; the documented
multiplier precedes caps and quantity rounding.

The result records requested/resolved values, actual accepted **and rejected**
proposals, confirmation inputs/counts, eligibility, size/score effects, and matching
filled-trade ownership. The production decision JSONL and coverage/hash are kept.
A proposal is not a fill; no-trade results remain explicit. Every declared variant
gets every gauntlet window/ticker, without shortlisting or retuning.

Commands, controls, examples and limits are in the
[backtester guide](../../../../../backtester/README.md#entry-confirmation-experiments),
[single-file example](../../../../../backtester/entry-variants-example.json) and
[native gauntlet template](../../../../../backtester/entry-gauntlet-example.json).

## Actual verification

All trading workers ran through `scripts/test-isolated.py`, using production
`run-empire-v2.js`, StrategyOrchestrator, TradingLoop, OrderExecutor, exit modules and
StateManager. The outer Matrix CLI supplied historical native candles and disposable
settings. No Jest, broker order, PM2 restart, paid-model request or live configuration
edit was performed.

### Planner and preservation

[Planner receipt](planner-verification.json): the prior planner rejects the new mode;
the revised planner admits all nine controls for all 16 existing owners. The fixture
compares full settings before/after: only the selected owner's policy and the explicit
isolated replay launch profile differ. Other owners and exit policies remain equal.
Sixteen invalid plans are rejected, existing numeric/exit/competition forms retain
admission, and the two-year template schedules all 18 cases for its three variants.
This does not claim every strategy generated trades.

The first two planner-fixture attempts failed because the helper snapshot excludes
the guide's JSON examples and then because the competition example is a gauntlet
envelope. The fixture now explicitly supplies those files and uses its `experiment`.
Those were fixture-input corrections; no production workaround was added.

### Single-frame CLI replay

```bash
python3 tools/backtest-matrix.py \
  --plan backtester/entry-variants-example.json \
  --data ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/fixtures/market.json \
  --output ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/private/cli-run-01 \
  --workers 2
```

The 256 supplied native RIOT 15m rows run completely in each case:

| Variant | Confirmation-eligible / observed proposals | Completed positions | Observed effect |
|---|---:|---:|---|
| Current owner policy | 80 / 80 | 33 | Long and short fills, reconciled account |
| `baseSizeMultiplier: 1.25` | 80 / 80 | 33 | Same first entry changes from 8 to 10 shares |
| `minimumConfirmations: 1` | 0 / 80 | 0 | Missing higher-frame evidence recorded; every proposal rejected by confirmation |

The no-trade case preserves its full 256-decision timeline and reports
`no_trade_policy_evidence`. It is not represented as profitable or filled-policy
proof. Default zero fees resolve without a fee flag; existing simulation slippage
remains explicit. No new fee assumption was introduced.

### Native multi-frame gauntlet

```bash
python3 tools/backtest-matrix.py \
  --gauntlet ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/fixtures/native-gauntlet.json \
  --output ogz-meta/inbox/codex/2026-12-10/matrix-entry-variants/private/native-gauntlet-01 \
  --workers 2
```

Twelve cases completed across MARA and RIOT with all seven native frames. Earlier,
baseline and later windows are May 20, 21 and 22, 2025 respectively, one UTC day each;
60 preceding bars per frame populate indicators. The second variant selects 1h/4h
trend checks, requires one confirmation, adds 0.02 score per confirmation and uses
`1.1 + count × 0.1` sizing. All nine selected values remain visible in the resolved
policy. These are fixture experiments, not recommended or activated values.

| Ticker / window | Current-policy completed positions | Confirmation variant completed positions | Eligible / observed proposals for confirmation variant |
|---|---:|---:|---:|
| MARA baseline | 22 | 17 | 97 / 185 |
| MARA earlier | 8 | 6 | 108 / 174 |
| MARA later | 24 | 18 | 130 / 223 |
| RIOT baseline | 18 | 13 | 122 / 167 |
| RIOT earlier | 10 | 7 | 110 / 192 |
| RIOT later | 23 | 14 | 132 / 224 |

The six cases for each variant retain one frozen policy hash. Every case completes
and reconciles; both accepted and rejected confirmations occur. Available SMA
comparisons, counts, score/multiplier arithmetic and closed-candle availability were
independently recalculated from the retained receipt inputs, including short direction.
The complete set is **15 replays, 12,304 processed candles, 246 completed positions**.
Repeated data across variants is included in that processed-candle count.

[Replay verification](replay-verification.json) independently recomputes each fill's
gross/fees/net, position quantities/final-close counts, and account movement. It checks
policy/strategy/exit ownership, configuration and decision hashes, and complete
decision coverage. Every execution account is flat afterward. Window-end records
truthfully describe positions closed by the production end-of-window path and
included in trade totals; they are not remaining open positions. The first verifier
attempt incorrectly assumed that descriptive array must be empty; its corrected
check reads actual open-position count and close status.

### Boundaries and retained warnings

- These short runs verify experiment wiring and effects. They are not the two-year
  baseline plus earlier/later two-year holdouts, nor profitability/calibration proof.
  `twoYearWindows` is false in the executed gauntlet; the template is validated only.
- Replay uses the source/configuration bodies in `fixtures/sources.json`, including
  inherited working-tree consumers. It is not falsely labeled clean committed HEAD.
  All ten inherited tracked bodies match `custody-before.json` before our changelog
  addition; delivery preserves that addition separately from inherited changelog work.
- Current configuration readers report no warnings for the selected experiments,
  and runner execution/input/window-end counters are zero. Raw logs nevertheless
  contain offline TRAI DNS/provider failures and unavailable-feature messages.
  Matching-string counts are 90 `feature_input_unavailable` lines across the three
  single-frame runs and 2,308 across the twelve native runs; these include separate
  feature/pattern messages, not counts of unique failures. No TRAI/feature-layer or
  whole-bot acceptance is inferred, and those warnings were not disabled or hidden.
  Five completed replay trades also have `PATTERN OUTCOME` skips with
  `reason=no_entry_features` and corresponding pattern-health warnings (two in the
  single-frame runs, three in native runs). Fill/account reconciliation succeeds,
  but complete outcome-learning delivery is not established. Preserve this as a
  separate open learning-path observation; the Matrix change does not repair it.
- Planner admission covers all 16 owner names; actual filled replay evidence here
  is CandlePattern. Runtime-disabled strategies stay disabled. No new live paper
  entry, browser Save interaction or runtime activation is claimed by this CLI task.

## Independent review and evidence custody

Aligned Astra reviewer `/root/astra_selector_review` independently investigated one
neutral behavior question, with source pinned before seeing author results. No
Mercury request was made under Trey's existing clean-Astra exception. Its initial
finding was the accepted-only receipt omission in the superseded candidate. The
current candidate includes rejected proposals; reviewer traced later filter removals
to verify no duplicate counting in those production paths. The revised source review
reports no actionable defect for the assigned behavior. Separate artifact review is
recorded in [review.md](review.md).

`review-source.json` retains old/new candidate identities. The revised tool SHA256 is
`e764f07c8712f94510589ede3811718e1635932e4bc10329afd64ab92ea53b2c`;
the reviewed source-only candidate is `c937197f96703f92556658d3770a5eb7d55aa7d2`.
The final atomic commit also contains necessary documentation/examples/receipts.

`cli-run-01-artifacts.json` and `native-gauntlet-01-artifacts.json` inventory complete
raw logs, decision timelines and result bodies retained locally under `private/`.
Raw result bodies and the 7 MB verifier input `fixtures/replay-receipts.json` are not
published. Published summaries contain isolated synthetic-account evidence, hashes
and limits; no real account/credential/journal/bank bodies are staged. The supplied
fixture scripts require the named explicit fixture files through the isolation
launcher. The locally retained `fixtures/matrix-before.py` is the prior planner
source for reproduction, obtainable from `23ad2778:tools/backtest-matrix.py`.
The verifier also uses local copies of the three existing guide examples and the
retained market/result bodies; these duplicate/raw bodies are excluded from delivery.

The observability catalog and provisional-value register now link this integration.
No provisional value was replaced. Delivery is one logical change, one atomic commit
and push. The CLI loads the delivered source on its next invocation; this task needs
no bot restart. Stop 3 and its potential-upside comparison remain open.
