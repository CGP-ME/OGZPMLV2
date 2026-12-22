# Price observation time: admission, recovery and replay

Date: 2026-12-22 UTC. Authorized by Trey's instruction to complete the identified price-timestamp repair. Stop 3 remains open.

The previous writer accepted future-dated symbol prices. Its monotonic ordering then refused a current correction, so account valuation and subsequent entry sizing consumed the future mark. Simulated execution independently refused that same observation for the marked symbol. This packet executes that disagreement on the base and candidate and verifies the repair through its real accounting/execution consumers.

## Source identity and preservation

- Branch: `codex/archive-legacy-env`.
- Base: `aa860f4988f8dcd9367f07ca153193268e5ab5f6`.
- Revised review candidate: `6dcf3f4ec1f002a6cf8f51ef5ff744bb063371fd`. Initial candidate `cf94a803b1289431868cdd97b000dd1d1c618bbb` is retained separately and was not delivered.
- The production delta is confined to `core/StateManager.js`, `run-empire-v2.js` and `core/BacktestRunner.js`. [source.patch](source.patch) contains only this task's changes.
- [baseline.json](baseline.json) preserves identities of eleven inherited dirty files and the two additional source paths. Inherited StateManager edits are excluded from the staged repair. Configuration, fees, strategy rules and calibration values are unchanged.
- Exact-source executions verify 856 snapshot files before importing production modules. Their generated source restorations remain private. The qualified working-tree executions retain the inherited zero-fee setting; their amounts are not substituted for exact-base/candidate numbers.

## Repair and ownership

| Producer | Observation clock | Effect |
| --- | --- | --- |
| Native OHLC callback | Local receipt time captured once | A future/unavailable price observation is rejected before candle analysis and passed to the existing native-feed symbol recovery owner. |
| Boot REST hydration | Request start time | Only a completed candle at or before the request can supply the symbol mark. |
| REST liveness recovery | Request start time | The same completed-candle contract is retained. |
| BacktestRunner | Current replay batch time | Historical availability is judged against the replay event, independently of the host wall clock. |
| StateManager load | Restore time | Saved marks pass the same writer admission; future marks and marks without a valid observation timestamp are excluded with receipts. Positions remain intact. |
| Fresh state initialization | New empty price and timestamp maps | Old run timestamps cannot reject the first prices of a new historical run. |

The existing `updateLastPrice` API remains boolean. Normal older revisions may still enter candle history, but cannot rewind the current symbol mark. No timestamp is clamped, rewritten or substituted. No wrapper, new tuning value, throw, strategy rule or separate halt mechanism was added.

The live error path reuses `_quarantineCandleDataSymbol` and its `native_feed_unavailable` ownership. It records the fault, closes the entry route, settles the symbol queue, attempts a legitimate exit, and retains any unclosed position with an explicit reason. A current price plus completed history and broker reconciliation releases this existing halt through `_resolveCandleDataHalt`. An obsolete callback epoch cannot start recovery work against a new session. Invalid native time also clears that frame's native-health watermark immediately; REST does not repopulate it. Only a subsequent valid native event may restore that evidence.

## Executed evidence

All production-module probes use `python3 scripts/test-isolated.py`. No host trading-module import, Jest addition, external order or paid model call was used.

| Exact-source contrast | Base | Candidate |
| --- | --- | --- |
| Long held at 100, valid current mark 101 | Equity 20,000.25; next MSFT order 33 shares | Same |
| Long, future mark 500 then current correction 101 | Future accepted; correction refused; equity 20,399.25; next order 34 shares | Future refused; valuation unavailable until current correction; corrected equity 20,000.25; next order 33 shares |
| Short, valid mark 101 | Equity 19,998.25; next order 33 shares | Same |
| Short, future mark 50 then current correction 101 | Future accepted; correction refused; equity 20,049.25 | Future refused; correction accepted; equity 19,998.25 |
| Reload previously saved future mark | Invalid mark restored; correction refused | Invalid mark excluded; correction accepted |
| Reset then feed an earlier replay | Old timestamp survives and first mark is refused | Timestamp map resets and first historical mark is accepted |

`exact-base-command.json` and `exact-candidate-v2-command.json` in the evidence archive retain the exact final-source commands. These are synthetic account/clock inputs executing actual StateManager and OrderExecutor code, not claims of a real broker incident.

The native callback probe executes actual extracted runner methods plus StateManager, SessionRouter, the TradingLoop operation queue and paper OrderExecutor. Both directions are exercised with and without a current exit price. Invalid observations reach neither the candle consumer nor entry analysis. With a current price the position closes; without one it remains explicitly unclosed. After valid input and reconciliation, every scenario closes/reconciles and releases the halt. An ordinary older revision reaches its candle consumer without rewinding the mark or halting the symbol. Broker replies, the candle-consumer boundary and native-health observation are synthetic; this is not complete runner-ingress certification.

The completed replay uses the production runner via the existing matrix tool: 256 historical RIOT 15m candles, 256 accepted, zero rejected, 40 completed positions, flat at completion. Base and candidate match on all 25 compared trade fields and full account reconciliation. [replay-comparison.json](replay-comparison.json) identifies those fields. This is bounded mechanism verification, not a full two-year gauntlet or profitability claim.

Two probe defects were corrected without production changes: the first native probe looked for trace fields at the envelope root instead of using the actual operation result; the first replay assertion used `coverage` instead of the report's `dataCoverage` key. Their failed outputs are retained in the compressed evidence rather than misclassified as bot failures.

## Reproduce the bounded checks

Complete results and full isolated logs are retained in [execution-evidence.zip](execution-evidence.zip), with individual hashes in [execution-evidence-manifest.json](execution-evidence-manifest.json). This archive contains synthetic execution evidence, not operator state, credentials or source-copy payloads. Failed fixture attempts remain included.

From the repository root, regenerate the private exact-source fixture, then use fresh labels for another run:

```sh
python3 ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures/prepare-source.py
python3 ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures/run-check.py price-time before rerun-base
python3 ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures/run-check.py price-time candidate rerun-candidate
python3 ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures/run-check.py native-time candidate rerun-native
python3 ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures/run-check.py replay candidate rerun-replay
```

If the local review tree is unavailable in a fresh clone, pass the delivered repair commit as the sole argument to `prepare-source.py`. It uses that ref only for the three repaired files and the recorded base for the rest, verifying all 856 recorded source hashes. The subsequent command still runs solely through mandatory helper isolation. These recipes do not activate PM2 or contact a broker.

## Review and activation

The independent reviewer reproduced a real gap in the first candidate: after a warm stream encountered the new timestamp fault, its pre-fault native-health watermark remained valid. The existing watchdog could therefore clear the native halt using REST history without any post-fault native observation. The reviewer then executed the actual paper OrderExecutor against that first candidate: it opened three TSLA shares after premature recovery, then flattened on the next identical invalid update, recording $1.809 net loss ($0.75 entry fee, $0.75 exit fee and $0.309 modeled slippage). That is a synthetic isolated consequence, not a running-bot incident. The revision invalidates that frame's canonical native-health evidence at fault admission; it does not add another recovery gate or change normal silence thresholds. The completed [independent review](../price-time-review/REVIEW.md) verifies the correction on exact v2 and qualified working source, plus ordinary native input, long/short flattening, completed-at-request REST pricing and replay/reset clocks. Its disposition is no remaining reproduced blocker within the executed timestamp lifecycle. Mercury is unpaid and was not called; Trey's explicit independent-Astra exception is the review authority. The reviewer disclosed prior exposure to the earlier timestamp finding and did not read author fixtures/results before independently executing the candidate.

Source repair `a15e470b68b1514d0a3f8fa92c00bdd422258074` is pushed and activated in paper. Only `ogz-prime-v2` restarted through the canonical ecosystem environment. The [runtime report](RUNTIME.md) records 1,155 accepted native observations across seven frames, seven older REST marks that did not rewind the native price, eight reconciled account snapshots, 1,155 consistent account-bearing price payloads, and preserved saved-position/closed-record/halt custody. All four services remained online with unchanged configuration/credential identities and no extra restart during observation. No future timestamp was injected into the running bot; fault/recovery proof remains isolated. The separate diagnostic snapshot/regime attachment observation is explicitly retained in that report.

## Inspection surfaces and limits

- `LAST_PRICE_INFLUENCE`: symbol, mark value, event time, `observedAtMs`, candle end, and whether the mark changed.
- `LAST_PRICE_REJECTED`: observation/event clock and rejection reason.
- `LAST_PRICE_RESTORE_REJECTED`: which saved marks were excluded at load.
- Existing native-feed alarm/halt/recovered receipts: affected symbol, reconciliation and any unfinished exit.
- `equityIntegrity`, account state and execution plans: whether a usable account valuation exists and the value actually used for sizing.

This repairs future-observation admission and lifecycle. It does not certify host clock synchronization, all valuation staleness policy, real broker fault behavior, all native candle ingestion, every strategy, real browser rendering, or whole-bot acceptance. No profitability numbers were chosen. The previously observed `unmapped:session_close` label remains a separate recorded issue; this repair does not alter exit reasons. The reviewer also retained existing limits: old positive saved marks can remain valuation-eligible, a pending flatten can report operator action in traces while stored halt flags remain false, and a forming-only REST response can report readiness without a usable mark. Those observations are not declared repaired or silently discarded; see the review for executed boundaries.
