# Saved broker-order equity ownership repair

Trey authorized reproducing and clearing the demonstrated defects on 2026-12-04. This logical change repairs entry receipt and decision-ledger equity ownership. The separate position-capacity defect and remaining inherited-file reconciliation remain open.

## Source and change

Base: `9c607a2e26a1380e62910ed2781959a66f06bd2e` on `codex/archive-legacy-env`.
Reviewed production tree: `476ff9734bbfe37f0a11e2a24c068d867c174177`.
Candidate OrderExecutor SHA-256: `f84d60ede68e8c730983dbc5d3c1a5dc70f5ea75c04d98aa00a9a7faa25e3797`.

The inherited consumer expected `context.currentEquity`, a field that older order producers never saved. A confirmed long or short broker fill then failed in receipt formatting before local position accounting. The entry plan already captured the required equity: no new value or migration is necessary.

Both entry branches now read `entryPlan.currentEquity` for the printed percentage and decision-ledger sizing attribution. Available capital remains separately recorded as `accountBalance`; the ledger also records `accountEquity`. The sizing explanation distinguishes the inputs from the final result after limits and quantity rounding. No entry sizing policy, configured value, exit behavior or broker submission changes in this commit.

The redundant top-level equity fields were removed from the two inherited dispatch producers and completion destructuring in the shared working file. Those fields never existed in HEAD, so removing them preserves the committed context contract rather than adding migration code. All other inherited production edits remain outside this commit. The old working source and exact patch are preserved locally under `private/`.

## Actual verification

Both commands completed through `scripts/test-isolated.py`. They import the actual production executor, StateManager, contract builder and policy builder in disposable namespaces. Synthetic broker replies exercise genuine submission, saved-order creation, reconciliation and local fill accounting. Executor, StateManager, contract and policy methods are actual. The pre-order admission collaborator explicitly allows the synthetic request, and the broker router supplies offline replies; this is not an EvalRuleEngine or broker-transport acceptance test.

- The shared-dependency comparison ran 24 saved-order cases across committed, defective inherited, candidate and repaired working consumers, for BUY and SELL_SHORT. The two intended pre-repair reproductions failed before accounting with `Cannot read properties of undefined (reading 'toFixed')`. All 22 compatible cases recorded exactly the confirmed quantity and settled the order.
- A second run restored every inherited modified JavaScript/JSON file to its base version inside the sandbox, then loaded the exact candidate executor. All six candidate cases completed: older saved orders, newly produced candidate orders, and orders created while another asset occupied capital, in both directions. This verifies the commit candidate independently of uncommitted dependencies.
- Repeated reconciliation did not add another position or duplicate fill quantity. Stored decision-ledger percentages used the actual equity snapshot captured before submission, while available capital remained separate.
- The committed configuration includes a stock fee that the inherited working configuration removes. The candidate-only run retained that fee. An initial fixture assumption of exactly $10,000 after a seeded entry was corrected to use the actual pre-submission equity and available-capital snapshots. No production configuration was changed to satisfy the fixture.

Results: [RESULTS.json](RESULTS.json). Reproduction: [verify.cjs](fixtures/verify.cjs). Pinned source versions and dependency hashes: [sources.json](fixtures/sources.json).

```bash
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-04/saved-order-equity-repair/fixtures/verify.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-04/saved-order-equity-repair/fixtures/sources.json \
  -- node ogz-meta/inbox/codex/2026-12-04/saved-order-equity-repair/fixtures/verify.cjs

# Exact candidate dependencies, without inherited production edits:
python3 scripts/test-isolated.py \
  --fixture ogz-meta/inbox/codex/2026-12-04/saved-order-equity-repair/fixtures/verify.cjs \
  --fixture ogz-meta/inbox/codex/2026-12-04/saved-order-equity-repair/fixtures/sources.json \
  -- node ogz-meta/inbox/codex/2026-12-04/saved-order-equity-repair/fixtures/verify.cjs --candidate-tree
```

The source-hash preflight is intentionally tied to the recorded working snapshot. Later source changes require an explicit refreshed receipt, not removing the identity checks.

## Limits

This proves saved-order compatibility and actual local fill/ledger recording. It does not establish a real OS restart, live broker interaction, journal transport delivery, paper activation, full replay, profitability or multiyear acceptance. No PM2 process, real account, position or journal was altered. Notifications were disabled in the fixture. Independent Astra review uses Trey's Mercury exception; Mercury was not called.
