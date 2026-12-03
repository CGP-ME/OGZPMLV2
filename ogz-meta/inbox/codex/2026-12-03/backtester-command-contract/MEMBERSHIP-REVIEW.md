Independent Astra review, 2026-12-03. **CLEAN for the supplied name-membership change: no blocking regression found.** One existing admission limitation remains: a real strategy name can be accepted while the selected profile disables that strategy. The concrete MarketRegime case below must not be described as a successful strategy backtest.

Question: “How can the backtester CLI's admission of `--solo` strategy selections fail or cost Trey money in production?”

Examined identity: base commit `d72f1d19f7c0170bdff33f6659913dd7962bfb9c`, with only `tools/parallel-backtest.js` replaced by the supplied candidate, SHA-256 `5a5562b31402da052699515575ecdae0f2b65f17be90231fa6e26cc3b8cd965b` (36,993 bytes, 883 lines). The base version of that file hashes to `e31bbeb07fafd6465a88b0f940bcb6f267c2c28d4829c65d5dd8d57285c8c81b`. Consumer/config references below are from the base commit, not inherited working-tree edits. The isolated probe verified 853 source hashes before imports and restored 20 inherited modified source files only inside its disposable snapshot.

Alignment remained accepted; tracked governing sources were unchanged from the previously verified alignment. Prior exposure: I independently reviewed the earlier CLI contract and identified its empty-list issue. I also authored the separate NoWick correction. I did not inspect this membership author's findings, conclusion, or receipts before investigating. I reused only my own earlier spawn-interception approach.

The examined path and consequences:

| Evidence | Result |
| --- | --- |
| Candidate `tools/parallel-backtest.js:179-185,680-706` | Selection tokens are split on commas, trimmed, and lowercased. Empty selections and any unknown member return an explicit `cli_input` error before preparing results or scheduling workers. A mixed valid/unknown list is rejected as a whole. |
| Candidate `tools/parallel-backtest.js:697-700`; base `foundation/ConfigLoader.js:4472-4475`; `config/settings.json:1712-3077` | Membership comes from canonical exit-contract names, excluding `default`. This is a copied own-key list, so prototype names are not admitted. I checked all 16 names against actual built-in registrations; there is no current name-set mismatch. |
| Candidate `tools/parallel-backtest.js:187-198,749-757,846-855,358-381`; base `tools/backtest-worker-env.js:82-158` | Supported `--solo=...` and `--strategy ...` forms carry the selected names into every sweep configuration's typed `strategies.soloFilter`, then into the validated worker descriptor. The actual worker-spawn request occurs after admission. |
| Base `foundation/ConfigLoader.js:730-743`; `core/StrategyOrchestrator.js:843-850,1507-1512,1517-2175` | The descriptor consumer validates the array's shape; the orchestrator normalizes names and registers the corresponding built-ins. Duplicate selection tokens do not create duplicate strategy registrations. Without the candidate's membership check, a nonempty unknown name can pass descriptor shape validation but match no registered strategy, wasting a run and potentially misleading comparisons. |

**Verified existing limitation, not introduced by this diff:** with valid TSLA data, `--real --solo=MarketRegime --profile=current-eval --fee-profile=ttp_real` passes CLI admission and produces `registeredStrategies: ["MarketRegime"]`, but `activeStrategies: []`. `current-eval` selects `backtest-all` (`config/settings.json:1017-1019`), whose `enableMarketRegime` is false (`config/settings.json:524`). The consumer explicitly removes disabled built-ins (`core/StrategyOrchestrator.js:2183-2221`). The name is real, so accepting it is consistent with this membership check; it is not evidence that the requested strategy will evaluate. Such a run can consume compute without testing an active strategy and can distort interpretation of zero-trade results. I did not override the policy toggle or expand this correction into profile policy. This limitation remains open outside the supplied change.

The independent isolated probe ran 27 finite CLI cases. It used the actual CLI main, descriptor writer and resolver, and actual StrategyOrchestrator constructor. It intercepted the actual `child_process.spawn` request before creating a worker, then read the resolved configuration and constructed the consumer. Results:

- Each of the 16 canonical names was admitted and registered exactly once. Fifteen were active under `current-eval`; MarketRegime was registered but disabled as described above.
- A mixed-case, whitespace-padded list containing duplicate RSI tokens registered exactly RSI and NoWickImbalance. The supported `--strategy` alias selected the same pair.
- Unknown names, valid/unknown mixtures, an unknown alias value, `default`, `VolumeProfile`, `__proto__`, `constructor`, and a separator-only selection were rejected with exit 1 and no captured worker request. The unsupported spaced `--solo RSI` spelling also rejected before a request.

The wrapper exited 0 in 16.62 seconds. Accepted CLI processes intentionally exited 73 at the capture boundary; this is evidence of a valid run request and actual consumer registration, **not** a completed backtest, fill, or profit result. No worker process, broker call, provider call, or runtime activation occurred. Only the first worker request per accepted CLI invocation was captured; the common mapping over all configurations was also inspected in source. Profile activation across every profile, future registry/exit-contract changes, direct descriptor callers, and strategy performance are outside this bounded review.

Supporting receipts are under `membership-independent/`: `execution.json` records the exact `scripts/test-isolated.py` command and fixture hashes; `fixtures/capture.cjs` contains the actual-request interception; `fixtures/review.py` restores/verifies the private pinned source and drives the cases. Full raw outputs and copied source remain private. SHA-256 identities:

| Artifact | SHA-256 |
| --- | --- |
| `membership-independent/execution.json` | `81e252ad1acb00bae391c0bb570003bdd9af0240d3b55ffb906dbb52e837cabb` |
| `membership-independent/fixtures/capture.cjs` | `ffb6094068a36804a9a81263f6b475fa7b5cfc6bf6421fc206695512d4705733` |
| `membership-independent/fixtures/review.py` | `1169ab2b7d73a2ab220dda002b8cf4ba3a9a95019e9731c2e1de029769725f54` |
| Private `membership-independent/fixtures/pinned-source.json` | `f382218c99188ed1ee7f2cd72bd6cdea0a96a0ca4761f09dfd35a74f8a6b9b7c` |
| Private `membership-independent/stdout.log` | `eccab7f3ee8deb6f583e62e09bd00c8d70e9d42a4c39c4fc1802e15a378741d0` |
| Private `membership-independent/stderr.log` | `667c6f2d060652bf0c94e905e481dd4d6d050e0dea407f1babe28fb1f121624e` |

No production file, index, commit, branch, PM2 process, or operator state was changed by this review.
