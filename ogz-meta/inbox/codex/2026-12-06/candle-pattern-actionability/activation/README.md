# Paper activation of CandlePattern selection repair

Source repair `fdfe7dcf8a1fb92187db310ec678c0b35bc64bba` was independently reviewed, committed and confirmed at the remote branch before activation. Trey's existing permission to restart the bot as needed covers this activation.

Only `ogz-prime-v2` was restarted through `ecosystem.config.js --update-env`, at 11:04:36–11:04:37 Pacific on December 6 (19:04 UTC). The launch environment came from the canonical configuration. The other three services stayed online without a restart. Configuration values, saved positions, journal files and banks were not manually edited.

The fixed post-startup log window ends at 11:05:33 Pacific; the final process/state preservation capture is 11:07:26 Pacific. `SUMMARY.json` links and hashes the retained artifact chain.

| Evidence | Observation |
| --- | --- |
| Process and environment | Bot PID changed and restart count increased exactly once. All four services are online with their canonical launch environments. |
| Source | All 854 inventoried source paths match across the activation. The only production change since the prior activation is this reviewed StrategyOrchestrator correction. Inherited dirty source remains separately identified, not retroactively approved. |
| Mode and configuration | Paper; live and backtest false. Startup, persisted decisions and relay agree with both canonical JSON hashes and the effective configuration fingerprint. |
| State | Saved BTC long keeps identity, quantity, entry terms and frozen exit policy. All 1,764 prior completed-position rows are unchanged. No symbol halt, pause reason or session entry freeze. |
| Native data | Seven frames each deliver the configured 250 historical bars, ready with no recovery pending. The new-process window contains 44 native ingress events per frame. This does not establish unique contiguous historical coverage. |
| Natural decisions | Two complete analyses, 1m and 5m, join to persisted paper decision receipts. No incomplete analysis in that fixed window. |
| Selection boundary | No CandlePattern candidate occurred in the captured natural decisions. The failure and corrected selection are established by the separately reviewed isolated production-method receipts; this activation does not claim a naturally repeated competition or a fill. |
| Dashboard diagnostics | One StateManager dashboard-closure stderr message occurs between preflight and first capture, without a timestamp/PID on that line. New startup logs show dashboard connections restored. No further stderr bytes on any service through the final capture, and no observed no-data reconnect, heartbeat-timeout or trace-backpressure warning in the fixed window. Browser rendering was not inspected. |
| Recording preservation | All 2,953 inventoried journal paths remain. Three mutable replay JSON prefixes changed; their original bodies were not copied, so field-level preservation of those files is not asserted. All prior outcome-bearing records in both primary pattern banks and their backups compare equal. Existing retention rotated four outcome-free crypto primary records and fourteen backup records. |

The operator-facing mechanism requirement remains separate from parameter profitability. Learned direction inferred from pooled win rate and incompatible feature representations remain open. No forced trade, paid provider call, bank migration or configuration tuning was performed.

GitHub's push response reported 112 dependency alerts on the repository's default branch (one critical, 38 high, 63 moderate, ten low). These were not investigated in this selection repair and are not evidence of a regression from it.

The capture and verifier under `fixtures/` read runtime files and logs; they do not import trading modules. Raw logs, saved state, learned banks and source snapshots remain private. This evidence establishes this source activation and the bounded paper observation window, not whole-bot acceptance.
