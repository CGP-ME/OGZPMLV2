# Execution-mode ownership: before-repair observations

Date: 2026-11-30. Baseline HEAD: `69647b11207ce896b3ccf9f2a356c6a2323110ca`, branch `codex/archive-legacy-env`, with the same 20 inherited tracked modifications. This packet advances verification of the current broker repair while the startup-management policy remains unanswered. Research consolidation is deferred until after the repair, as Trey requested.

## What was executed

The [fixture](fixtures/observe-mode.cjs) invokes actual OrderExecutor, OrderRouter, StateManager, exit-policy and journal methods. Axios returns synthetic Alpaca order data; credentials and files exist only inside the required isolated helper. It submits one original synthetic native order, persists the context, reloads StateManager and constructs a new executor with paper flags. The original live-mode adapter remains deliberately available to exercise the component boundary.

This is not a full runner restart or an Alpaca startup claim. Alpaca's normal runner endpoint selection can stop this cross-account path. The separately researched Kraken startup route is described, with its prerequisites, in [RECOVERY.md](../walk-research/RECOVERY.md). This observation does not execute SessionRouter or verify that full route. The SELL is explicitly injected; strategy exit selection is not exercised. No independent broker position query is made: the fixture observes original-order filled quantity and the absence of any closing broker submission.

| Controlled case | Observed behavior |
| --- | --- |
| Original live entry fills before local accounting; executor resumes under paper flags | Original order read reconstructs a ten-share trade with executionMode=live. An explicitly injected SELL invokes ordinary executeTrade, which returns success for a simulated close. Local active positions become zero; the original entry remains filled at ten shares, with no closing broker submission. The closed record simultaneously says executionMode=live and simulated=true. |
| Original live order remains unfilled with durable cancelRequested | Reconciliation under paper flags calls the real adapter's cancellation method once against the mocked HTTP endpoint, then reads original-order evidence. No live account is contacted. |

The accepted observation runs each exit 0. That means the diagnostic completed, not that the unsafe behavior passed acceptance. [observations.json](observations.json) records exact returned values, call counts, fixture/log hashes, launcher commands and observed exit statuses, plus fourteen source identities; inherited code/config differences from HEAD remain explicit. [Filled-order log](filled-final.log) and [cancellation log](cancel-final.log) contain the final outputs after the review's evidence-label correction.

The first filled-order attempt reached the same observation, then exited 1 because the fixture called a nonexistent `bridge.stop()` cleanup method. That fixture-only call was removed before the selected reruns; no production code changed. The original output is retained in [filled-before.log](filled-before.log), with its failure and hash recorded. No initial clean exit is claimed.

## Independent diagnostic review

The fully aligned Astra recovery researcher reviewed the fixture, actual source and complete [earlier filled output](filled-observation.log), [earlier cancellation output](cancel-observation.log), and failed first output without running them. It confirmed the controlled executor/router defect and required two qualifications: the original entry's filled quantity is not an independent position balance, and the SELL is explicitly supplied rather than selected by strategy logic. The receipt now states both. The final fixture renames the misleading quantity field to `originalEntryFilledQuantityAfter` and explicitly emits `brokerPositionQueried:false` and `injectedExitDecision`; both cases were rerun successfully after this metadata-only correction. No execution logic was changed. Review scope is diagnostic accuracy, not production clearance or runtime acceptance.

## Reproduction

Run each command from the repository root. A later source version must be identified separately; these commands observe the current checkout, not automatically this pinned baseline.

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-30/execution-mode-ownership/fixtures/observe-mode.cjs -- node ogz-meta/inbox/codex/2026-11-30/execution-mode-ownership/fixtures/observe-mode.cjs
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-30/execution-mode-ownership/fixtures/observe-mode.cjs -- node ogz-meta/inbox/codex/2026-11-30/execution-mode-ownership/fixtures/observe-mode.cjs --cancel
```

## Repair and authority boundary

A real position must retain its original execution owner and cannot be closed by a simulated fill. Observing/accounting for original execution does not itself grant permission to submit or cancel real orders. Whether a paper boot should continue separately authorized real-position management or preserve that position for manual resumption remains Trey's policy choice. No choice, source repair, activation or completed-stop claim is made here.

No production source/configuration, process, real state, learned bank or broker account was changed. No Jest suite or paid model-provider call was used. Before/after repair acceptance and separate runtime activation remain outstanding.
