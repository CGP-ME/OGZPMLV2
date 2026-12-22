# Selected entry budget and simulated market fills

Date: 2026-12-22 UTC. Scope authorized by Trey: reconcile the inherited Stop 3 changes with executable evidence and deliver each logical repair separately.

The stock-share minimum could enlarge an entry beyond the amount already selected by sizing. Separately, simulated market-order quantities were calculated at the unadjusted quote even though execution applies the configured slippage. This candidate corrects those producers before order dispatch. It does not change the configured minimum, sizing percentages, confidence calculation, fees or aggregate-exposure policy.

## Source identity

- Base: `c652b6e95458336dffddf9153fc762eeb2b70efa`.
- Reviewed candidate tree: `407ef2504f5a63d991c6297d3607582600668bb8`.
- Only production files: `core/OrderExecutor.js`, `foundation/ConfigLoader.js`.
- The candidate is a selected subset of inherited working changes. It excludes the inherited equity-basis/aggregate-exposure changes and other unrelated configuration edits.
- `review-source-pin.json`, `source-hashes.json.gz` and `source.patch` identify the exact source. The isolated runner verifies 856 source files before importing production modules. Private source-copy payloads are regenerated from Git and are not published evidence.

## Behavior

`_buildEntryPlan` supplies the selected dollar budget to `_applyStockShareRange`. The share minimum must fit that budget as well as the existing share, risk and absolute limits. An incompatible minimum uses the existing explicit `stock_share_range_impossible` refusal; it creates no position or entry journal record.

For a simulated market order, planning uses the same configured directional slippage as the fill producer. Broker market orders and LIMIT planning retain their existing pricing semantics. Slippage must be finite and in `[0,1)`, consistent with the existing customer setting descriptor; the full configuration validator now enforces that same domain.

## Executed evidence

Synthetic $1,000 accounts use the actual configuration loader, executor, exit-contract producer, StateManager, entry journal bridge and disk save/reload. The selected entry budget is $17 at the existing confidence multiplier. Both directions were exercised.

| Case | Base | Candidate |
| --- | --- | --- |
| Two-share minimum at a $10 quote | Opens two shares: $20.01 long / $19.99 short | Explicit incompatible-share-range refusal; no entry or journal |
| Affordable $5 quote | Opens three shares: $15.0075 long / $14.9925 short | Same quantity, economics, strategy identity, persistence and journal |
| Two shares exactly $17 before slippage, long | Opens $17.0085 | Refuses the minimum because two filled shares exceed the selected budget |
| Same boundary, short | Opens $16.9915 | Same valid fill |

Every accepted position's amount, price and owner match its entry journal and survive save/reload. The full configuration validator was exercised with slippage `-0.1`, `0`, `0.0005`, `0.9`, `1` and `1.01`: the candidate accepts only values in the declared domain. No numeric setting was changed by the repair.

The final delivered fixture was rerun on both pinned source variants after adding the journal fee to its printed projection. All six cases and six configuration-domain checks completed on each source. Full outputs, command receipts and earlier bounded runs are retained in [execution-evidence.zip](execution-evidence.zip), with hashes in [execution-evidence-manifest.json](execution-evidence-manifest.json). The independent review uses its own inputs and assertions.

## Reproduction

Regenerate private source restorations from the pinned Git objects:

```sh
python3 ogz-meta/inbox/codex/2026-12-22/stock-budget-delivery/fixtures/prepare-source.py
python3 ogz-meta/inbox/codex/2026-12-22/stock-budget-delivery/fixtures/run-check.py base
python3 ogz-meta/inbox/codex/2026-12-22/stock-budget-delivery/fixtures/run-check.py candidate
```

On a fresh clone, pass the delivered repair commit to `prepare-source.py` if the temporary candidate tree is unavailable. It reads only the two repaired paths from that ref and verifies their retained hashes; the rest come from the recorded base. All trading-module execution uses `scripts/test-isolated.py`. No live credentials, runtime state, external service or broker order is available to the probe.

## Review, delivery and limits

The completed [independent Astra review](../stock-budget-independent/README.md) found no candidate-introduced blocker in the scoped behavior. It independently ran 37 cases per source: 31 actual executor paths, two planner-only live-route contrasts and four configuration-domain cases, including both directions, stock/crypto, paper/backtest, LIMIT and market, ordinary sizing and conflicting limits. Its real state/ledger checks use a synthetic journal callback; this packet separately exercises the actual entry journal. The independently reproduced short LIMIT notional qualification is retained below. Mercury is unpaid and was not called; Treys explicit independent-Astra exception governs this review. Source delivery and observed runtime behavior remain separate. A qualified current-working-tree run also completed all six execution cases and six slippage-domain checks; its inherited zero-fee/aggregate-cap configuration is not represented as the exact candidate.

This evidence establishes planning, simulated execution and persistence under isolated inputs. It does not establish a natural stock trade, real broker fills or whole-bot acceptance. A LIMIT order retains a fixed quantity; an improved short fill can produce a higher executed notional than its limit-price plan. That existing behavior is not silently relabeled as a guaranteed post-fill dollar cap. Aggregate exposure and sizing-basis reconciliation remain separate work.
