# Diagnostic receipt — investigator B

All commands ran from `/opt/ogzprime/OGZPMLV2` through the required disposable-source isolation launcher. No successful diagnostic was rerun for counts. The status values below preserve the actual original tool completion statuses; this receipt does not invent a fresh execution. Raw logs contain the complete captured combined stdout/stderr. Pretty-printed result JSON is a faithful extraction of the single marker record in each successful log, not a separate test.

## strategy-boundaries

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/fixtures/strategy-boundaries.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/fixtures/strategy-boundaries.cjs > ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/strategy-boundaries-run.log 2>&1
```

Exit status: **0**. Fixture SHA-256: `7387a1f0434d41668ab81bb17d561eef0271615f5c6f65b3c1b2ffe6bf084bc2`.

Saved output: `strategy-boundaries-run.log`; SHA-256 `9b9a20f97850623284c8872f15a5a847b46a8d32ed66c9bfccb95ce650283b07`.

recorded original tool exit status; not rerun.

## execution-boundaries-attempt-1

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/fixtures/execution-boundaries.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/fixtures/execution-boundaries.cjs > ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/execution-boundaries-run.log 2>&1
```

Exit status: **1**. Fixture SHA-256: `6b526d9c2143c286afc27d01d4503c54fbef6d1f801503c1f4ab3e3e424b5d93`.

Saved output: `execution-boundaries-attempt-1.log`; SHA-256 `2d46a7ae18b31a97b32b9dab6e9036a2ed3e2a33843fc931ae078c180d0fbef7`.

recorded original tool exit status; log preserved under attempt-1 name before correction; original fixture bytes not retained.

## execution-boundaries

```bash
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/fixtures/execution-boundaries.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/fixtures/execution-boundaries.cjs > ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/strategy-lifecycle-pair/b/execution-boundaries-run.log 2>&1
```

Exit status: **0**. Fixture SHA-256: `7ce6c3aac6310e813dd4b56e8e93e2466a5ee1f066aaf25260c79e75793c6fca`.

Saved output: `execution-boundaries-run.log`; SHA-256 `82a9f2144cae6bf3f32ba3396fbccfa29dde62d5808ed0e8c57614b8a4e1cd11`.

recorded original tool exit status; not rerun.

## Fixture boundaries and actual results

`strategy-boundaries.cjs` loads canonical paper configuration with dotenv disabled and synthetic credentials/tokens assigned inside isolation. It instantiates actual SMS, BreakAndRetest and StrategyOrchestrator methods; no runner, adapter or network client is constructed. It observes SMS profile-call reachability for 250 synthetic candles on 1m/5m/15m, actual session methods versus local IANA NY clock, a seeded existing break followed by one retest, direct registered MarketRegime evaluation and an injected neutral-pattern ordering case. It also captures the full registered/enabled inventory and effective sizing fields. The saved output reports each input, result and limit.

`execution-boundaries.cjs` uses the same isolated synthetic configuration. It seeds an OR and FVG, calls the real ORB level generator, stubs only its update signal return, limits arbitration to that registered strategy and supplies a synthetic MTF snapshot through actual ingest/capture methods. It captures the final decision and the real broker-submit method behind ownership/router/persistence/reconciliation stubs. No broker call or fill occurs.

The same fixture calls actual ECM regime invalidation with canonical-shaped and consumer-expected fields. It invokes actual StateManager.applyFill on synthetic in-memory state with real quantity/revision/PnL logic, while stubbing locks, atomic state persistence and ledger append. The synthetic entry fee is pre-debited in the initial realized result; the fixture does not claim to have executed the entry lifecycle. Two unequal exit fills demonstrate final-row versus whole-trade totals. The real pattern-outcome method is called twice with a captured writer; no learned-bank implementation is opened by that capture.

Importing StateManager creates a fresh configured synthetic state inside the isolated filesystem, as the log states. This is not a host state read or write. The launcher excludes operator environment, credentials, host runtime paths and network. The fixture synthetic tokens are not real secrets.

The first execution attempt failed with a TypeError in _getMtfConfluenceForEvaluation because the fixture had omitted extras.mtf. The corrected fixture supplied a real synthetic MTF snapshot. That omission is a diagnostic-fixture mistake, not a production finding. Its original fixture bytes were not retained; only the pre-correction SHA-256 and full failed log survive. No reconstructed source is presented as the original failed fixture.

The neutral-pattern case did not establish a reachable current producer: raw doji confidence is below the candidate threshold, and no current high-confidence neutral producer was found. MarketRegime is disabled in the canonical profile. These limits are retained in the report.

No natural signal-to-close lifecycle, historical replay, profitability result, broker execution, crash recovery, real account balance, journal contents, bank contents or browser display was verified. The tests confirm the named boundaries only.
