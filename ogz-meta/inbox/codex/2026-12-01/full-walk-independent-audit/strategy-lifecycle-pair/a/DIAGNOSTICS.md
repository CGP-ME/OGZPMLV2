# Isolated diagnostic receipt — investigator A

The final invocation completed with exit status **0**, witnessed by exec session 32220. It observed two configuration/inventory entries and seven bounded method probes. Exit 0 means this diagnostic ran to completion; it is not whole-strategy acceptance or evidence that the reported defects are repaired.

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/a/fixtures/lifecycle-boundaries.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/a/fixtures/lifecycle-boundaries.cjs > ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/a/diagnostic-boundaries-07.log 2>&1
```

Fixture SHA-256: `563361b987de7bc89f43cb860fdb6630480b4196456fae4d494e5be493cc954f`. Complete combined stdout/stderr SHA-256: `5661fac0a4830ca54312f7ad46cb031ab73611458eb4f23adffae3fdb4a05b8b`. The exact machine-readable receipt is `DIAGNOSTIC-RECEIPT.json`; all inputs and substitutions are in `fixtures/lifecycle-boundaries.cjs`; no production-source copies or real private records were included.

The required launcher constructed a disposable source snapshot with host environment, credentials, runtime/state and network excluded. Five synthetic credential strings were supplied inside the helper only so the real configuration validator could load source configuration with `loadDotenv:false`. No real credentials were read. No broker, provider or paid-model request occurred. The browser consumer ran in a VM without a DOM mount, not an actual browser session.

| Final output entry | Observed status | Boundary |
|---|---|---|
| `resolved_source_configuration` | observed | Actual methods and controls are disclosed in the complete output and fixture. |
| `registered_inventory` | observed | Actual methods and controls are disclosed in the complete output and fixture. |
| `regime_producer_consumer` | observed | direct registered evaluator; does not enable disabled strategy in runtime |
| `ema_snapshot_and_exit_invalidation` | observed | Actual methods and controls are disclosed in the complete output and fixture. |
| `break_retest_duplicate_candle` | observed | Actual methods and controls are disclosed in the complete output and fixture. |
| `break_retest_flag_includes_current` | observed | Actual methods and controls are disclosed in the complete output and fixture. |
| `sms_fixed_length_freshness` | observed | isolates freshness identity; does not prove natural sweep scoring |
| `selection_tie_and_intent_boundary` | observed | proves arbitration and intent propagation; does not prove natural signal generation or broker execution |
| `leaderboard_partial_duplicate_events` | observed | actual browser consumer in a VM with synthetic frames; no browser connection or real trade data |

The tie probe overrides candidate evaluators, including a synthetic evaluator bearing the disabled MarketRegime name; this does not enable that strategy in the running bot. ORB uses the actual registered wrapper and actual arbitrator with only its scoped module update/consume methods supplied synthetic results. The SMS probe holds VP/session/scoring/exit-level helpers fixed to isolate rolling-window event identity. BreakRetest probes inject a prior setup; the duplicate test stubs key-level/no-trade-zone updates, while the flag test does not stub its actual battle-zone method. Positive controls accompany the EMA/regime missing-input probes. The output does not establish natural setup frequency, a complete open-to-close trade, broker execution or profitability.

## Retained attempt history

| Attempt | Result retained | Identity/receipt limit |
|---|---|---|
| 01 | Configuration rejected missing synthetic required credential values. | Complete log retained; original fixture bytes/hash and exit-status receipt are not retained. |
| 02 | Incorrect Orchestrator export assumption. | Complete log retained; original fixture bytes/hash and exit-status receipt are not retained. |
| 03 | Incorrect RegimeDetector export assumption after earlier probes ran. | Complete log retained; original fixture bytes/hash and exit-status receipt are not retained. |
| 04 | First bounded method outputs observed. | Complete log retained; original process exit status was not recovered. Original fixture bytes/hash are unavailable. |
| 05 | Added arbitration probe lacked required MTF input; exit 2 observed. | Complete log retained; original fixture bytes/hash are unavailable. |
| 06 | Added arbitration and ORB boundaries succeeded; exit 0 observed in session 24846. | Complete log retained; original fixture bytes/hash are unavailable. |
| 07 | Added actual leaderboard consumer; all final entries observed; exit 0 in session 32220. | Exact final invocation, current fixture hash and complete output hash recorded above and in JSON receipt. |

The fixture was overwritten as it was corrected or expanded; historical fixture bytes cannot be reconstructed honestly. Logs 01-06 remain intact, but must not be paired with the final fixture hash. All useful conclusions are covered by the final exact invocation and its disclosed boundaries. The earlier attempts remain troubleshooting evidence, not independent accepted tests. No new Jest suite or broad replay was added.
