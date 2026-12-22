# Independent selected-budget review — 2026-12-22

**Verdict: clean for the scoped candidate change.** No candidate-introduced blocker was reproduced in selected-budget planning, whole-share minima, or known simulated market slippage. This does not establish a universal executed-notional cap for LIMIT orders or real broker fills.

The independently inspected candidate is Git tree `407ef2504f5a63d991c6297d3607582600668bb8`, compared with base `c652b6e95458336dffddf9153fc762eeb2b70efa`. Its only production differences are 17 changed lines in `core/OrderExecutor.js` and the slippage upper-domain check in `foundation/ConfigLoader.js`. The author's test outputs and conclusions were not read before choosing or executing this review's evidence.

The completed evidence comprises **37 distinct cases per source: 31 actual executor cases, two planner-only live-route contrasts, and four configuration-domain cases**. The 31 executor cases use actual ConfigLoader, ExitContractManager, PolicyBuilder, OrderExecutor, FeeModel, and StateManager code. LIMIT cases additionally use actual OrderRouter resolution, Alpaca's pure limit-price rule, simulated order persistence, and reconciliation. An observation wrapper records the real entry-plan return without changing it. The journal callback is synthetic; the stored state and ledger-sizing fields are real consumers.

`fixtures/verify-results.py` checked 240 conditions against the saved observations and exited zero with `clean_scoped_review` and no failed conditions. These are evidence consistency and behavior checks, not a claim that 240 independent trading scenarios were run. See `verified-results.json`, `combined-observations.json`, `base-matrix-v2.json`, `candidate-matrix-v2.json`, and the two `*-paper.json` receipts.

| Case and synthetic inputs | Base observation | Candidate observation |
| --- | --- | --- |
| Selected $50, $100 stock, minimum two shares, BUY | Two shares; executed/stored $200.10 | Refused before position or callback: `stock_share_range_impossible:min=2:max=0` |
| Same selected $50 budget, SELL_SHORT | Two shares; executed/stored $199.90 | Same pre-state refusal |
| Selected $200, $100 stock, minimum two shares, 0.05% slippage, BUY | Executed $200.10 | Refused because only one share fits the selected budget |
| Same $200 boundary, SELL_SHORT | Two shares at $99.95, $199.90 | Same quantity and executed dollars; planned dollars now agree |
| Selected $500, $100 market BUY, 0.05% slippage | Five shares, executed/stored $500.25 | Four shares at $100.05, planned/executed/stored $400.20 |
| Selected $550, ordinary market BUY / SELL_SHORT | Five shares, executed $500.25 / $499.75 | Same fills; planned dollars agree with executed dollars |
| Selected $500, zero slippage | Five shares, $500 | Five shares, $500 |
| Selected $50, stock range disabled, fractional BUY / SELL_SHORT | $50.025 / $49.975 executed | $50 / $50.00000000000001 executed; binary floating-point residue is below a cent |
| $400 binding absolute or position maximum, $100 market BUY | Four shares; $400.20 executed | Three shares; $300.15 executed |
| Downward sizing multiplier selects $100, minimum two $100 shares | Minimum promotes fill to $200.10 | Refused before position or callback |
| Isolated paper-mode $500 market BUY / SELL_SHORT | $500.25 / $499.75 | $400.20 / $499.75, with successful state mutation and matching ledger-sizing fields |
| Crypto $500 market BUY / SELL_SHORT | $500.25 / $499.75 | $499.99999999999994 for both directions |
| LIMIT at $100, selected $50, two-share minimum | Two shares, $200 executed | Refused before order/position submission |
| LIMIT at $100, selected $500, mark exactly $100, either direction | Five shares, $500 | Same; configured 50% market slippage is not applied to LIMIT planning/fills |
| Slippage `1` or `1.01` | ConfigLoader accepts | ConfigLoader rejects `FEE_SLIPPAGE out of range` |

Other contrasts covered a three-share ceiling, $350 stock-notional ceiling, zero-share minimum with an insufficient budget, positive sizing multiplier, high but valid 50% slippage in both directions, a `0.999` validation boundary, negative slippage rejection, and whole-share live planner behavior. The live contrasts call the actual planner only and do not submit broker or webhook orders. These checks test cap integration; they do not calibrate trading values or review unrelated configuration changes.

The relevant candidate source chain is `core/OrderExecutor.js:3515-3550` for the selected base amount, `2782-2847` for post-multiplier/cap planning, `2662-2663` for the selected-dollar share ceiling, `3616-3637` for impossible-minimum refusal, `4050-4108` for simulated execution, `3081-3099` for executed-plan custody, and `4372-4425` / `4649-4703` for position admission. `foundation/ConfigLoader.js:1938` rejects slippage outside `[0, 1)`. Line references identify the pinned candidate, not later shared-tree edits.

**LIMIT qualification, reproduced identically in base and candidate.** A five-share short LIMIT planned at $100 has $500 planned notional. A currently marketable $110 mark, or a later native candle opening at $110, legitimately improves its fill to $110. Both sources then store five shares and $550 executed notional in StateManager, `inPosition`, ledger `finalSizeUsd`, and the journal callback. The later-candle case first records `broker_order_pending`, then completes successfully on reconciliation. The BUY contrasts fill at $90/$450 or later $99/$495. This is the unchanged behavior at `core/OrderExecutor.js:342-363`, followed by actual-fill accounting at `395-418`. The observed short uses a $2,500 absolute/position maximum and $10,000 synthetic account, so these cases demonstrate planned-versus-executed notional divergence, not an affordability failure or a breached hard cap. Better-price execution is not mislabeled as a failed fill. Do not describe this candidate as enforcing an unconditional post-fill dollar cap.

All production-code executions used `python3 scripts/test-isolated.py`; no network, operator environment, home, production state, journals, learned banks, or credentials were mounted. Synthetic paper configuration uses obvious dummy credential strings entirely inside isolation; no real credentials were inspected. Parameters were changed only in the disposable snapshot and their fingerprints are recorded per case. The full bot runner, strategy selection, natural paper runtime, customer browser, actual production TradeJournal writer, PM2, real broker fills, and webhook fills were not exercised. Fees were observed as separate entry fees; this review concerns selected notional, not an all-in notional-plus-fee budget. Ordinary whole-share rounding can leave unused budget or refuse an infeasible share minimum; neither outcome establishes profitability calibration.

Source identity was checked independently: all 856 supplied manifest hashes matched their named Git objects, and every override decoded to its declared hash. A later shared-tree edit to `core/StrategyOrchestrator.js` made the original partial-override launcher stop before imports. The review then generated a full 856-file restoration payload for each source from those Git objects, using the same namespace-checked source-variant runner. Every completed run verified all 856 files before importing production modules. This excludes inherited and concurrent dirty source from the candidate.

| Source | Base SHA-256 | Candidate SHA-256 |
| --- | --- | --- |
| `core/OrderExecutor.js` | `2577e870376e94c6d2c5b0962f36a64649204d026de2e26c8ad2e37c65a3688f` | `bede11ab91107b918cfea903fb43cf194626c321f054752ed0b376d868c4b02e` |
| `foundation/ConfigLoader.js` | `eb848528625b23d87d2aa661d6421f8be05607abee6bf44dd97d8c6432159e0e` | `27b2b939fa4bfe3331db147589c8a34f2e488e08ad55066f19e9abe7fcd00057` |
| `core/StateManager.js` | `56669e573ea552b05bb807f5d8e38fae80fa772a1c7f9a57078e138e266f1c51` | Same |
| `config/settings.json` before synthetic inputs | `c9fd2126c7dedb499341e3ede0519b077c5d3c454c942d0ca1a3ba24657a648e` | Same |

The generated restoration payload SHA-256 is `f555f3559cfe53ed0d59ec9c72d0fcf0839e0add5a0ba1abf96a2d81af3be1bf`; the final synthetic fixture is `48f92bb01670bdbada751c0c880e4cc05acea0a68cde1b0b8337c33e1850f26f`. The 46 MB generated payload was removed after verifying its hash; it is reproducible with `fixtures/prepare-sources.py`. The generator and receipts remain, avoiding a duplicate source archive.

Reproduce from the repository root:

```bash
python3 ogz-meta/inbox/codex/2026-12-22/stock-budget-independent/fixtures/prepare-sources.py
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-22/stock-budget-delivery/fixtures/source-variant.py \
  --fixture ogz-meta/inbox/codex/2026-12-22/stock-budget-independent/fixtures/exact-source-variants.json \
  --fixture ogz-meta/inbox/codex/2026-12-22/stock-budget-independent/fixtures/budget-review.cjs \
  -- python3 ogz-meta/inbox/codex/2026-12-22/stock-budget-delivery/fixtures/source-variant.py \
  ogz-meta/inbox/codex/2026-12-22/stock-budget-independent/fixtures/exact-source-variants.json \
  candidate node ogz-meta/inbox/codex/2026-12-22/stock-budget-independent/fixtures/budget-review.cjs
```

Use `base` instead of `candidate` for the comparison. Append one fixture case name to run just that case. Exact commands and output logs are preserved in the JSON receipts.

The retained development logs include fixture-only startup refusals: missing typed descriptor, unsupported `tradier/stocks` descriptor pairing, incomplete manually assembled contract/ledger inputs, and missing synthetic paper credentials. Those were corrected by using the actual contract producer, supplying valid synthetic ledger/descriptor inputs, replacing the unsupported route with explicit planner-only contrasts, and supplying dummy paper credentials inside isolation. They are not product findings. The two original paper configuration failures in each `*-matrix-v2` receipt are explicitly superseded by successful isolated reruns in `*-paper.json`; the remaining 35 cases were not needlessly repeated. The combined receipt contains the 37 completed dispositions per source.

**WHAT I DID:** independently inspected the exact source trees; authored synthetic fixtures; executed producer/consumer paths in isolated snapshots; checked recorded quantities, dollars, state, and ledger fields; preserved the unchanged LIMIT qualification.

**WHAT I DID NOT DO:** read the author's tests or conclusions before investigation; edit production or shared docs; mutate Git/index; call paid models or external brokers; activate/restart runtime; claim natural paper or customer-visible verification.

**WHAT I ASSUMED:** the supplied selected strategy decision and synthetic marks are valid inputs to this bounded executor behavior. All non-default test values are fixture parameters, not recommendations or calibration results. The review remains scoped to this candidate tree.

Full stdout/stderr and development attempts are retained in [execution-evidence.zip](execution-evidence.zip), identified by [execution-evidence-manifest.json](execution-evidence-manifest.json). Generated source-copy payloads are excluded.

In a fresh clone, the original temporary review tree may be absent. Pass the delivered repair commit to `fixtures/prepare-sources.py`; it restores only the two repaired files from that ref, all others from the recorded base, and verifies the retained hashes. To run the saved-output verifier, first extract the evidence archive into this packet directory: `python3 -m zipfile -e execution-evidence.zip .` from this directory. Extraction restores synthetic reports only; it does not load trading modules.
