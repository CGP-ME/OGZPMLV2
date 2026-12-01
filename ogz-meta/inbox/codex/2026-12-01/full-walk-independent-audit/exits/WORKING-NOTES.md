# Stop 6 pre-probe working notes — superseded by REPORT.md

Only the parent-released exits directory is writable. Production/configuration/source remain read-only. No peer report, prior technical report, or CHANGELOG finding narrative has been read. See ALIGNMENT-RECEIPT.md for accepted full governance reads and unavoidable historical exposure, including archived regime-filter-spec.

Additional incidental exposure: a broad source search included `tools/run-audit-revised-part2.js:99`, an old audit question asking whether kill-switch file/HTTP/signal paths exist. No answer or finding was opened. This prevents a claim of perfect blindness on that question.

Source baseline and every viewed range are recorded in SOURCE-BASELINE.json and SOURCE-READS.jsonl. A logged range means output was requested; truncation must be accounted for before calling it read. The source-only Python viewer imports no trading modules. Broad `rg` results are search inventories, not full file reads. Two large searches at approximately 02:45 UTC were truncated (exit-policy terms across config; then ConfigLoader/strategy contract terms). No full-read claim rests on those searches. A mistaken read of nonexistent `core/TtpSessionCutoff.js` returned FileNotFoundError after the preceding StateManager and SessionRouter ranges printed completely; the correct name is TtpCutoffEnforcer.js. This was a read failure, not an executable probe attempt.

Parent confirmed the observed index mutation was parent-owned research delivery with no production/configuration byte changes. Audit source identity is pinned by per-file hash independently of HEAD.

## Scope inventory under investigation

- Strategy producers: all configured contract families; signal-specific hints; frozen policy and provenance; channel/TSM/RSI invalidation.
- Arbitration: stop, max hold, invalidation, channel exit, managed trailing, target, contract partial, BE scale-out and tiers; real-time exit-only monitor versus candle loop; pending reservations.
- Execution: mode/route/account identity; broker order persisted before submission; accepted versus confirmed fills; cancellation and retry; webhook alternate lane; partial remainders.
- Recovery: session force-close, TTP cutoff, stale-data quarantine, persisted live positions across boot modes, pending orders, orphan positions; orderly and fatal shutdown do not themselves flatten.
- Manual/display: modern scoped stop revision receipts, legacy close-half/close-all commands, kill-switch flag reachability, journals, closed-trade metrics and proof consumers.

## Candidate observations needing complete evidence/probes

1. Executor derives simulation/broker dispatch from current context while exit plan retains persisted trade executionMode. Need complete recovery/boot reachability before classification.
2. Partial feature cancellation differs depending on whether a partial fill was observed before terminal cancellation: release returns feature to idle retaining filledQuantity; planner fractions current remainder, while a first-seen terminal partial leaves feature partial and unselectable. Confirm with actual StateManager and planner methods.
3. closedTrades record stores final fill PnL, while realizedPnL accumulates each fill net of exit fee. Dashboard win/loss counts consume final-fill pnl. Confirm using two-leg and fee-sensitive fills.
4. regime_change invalidation reads entryIndicators.regime and indicators.regime, while entry carries regimeAtEntry separately and IndicatorSnapshotDTO lacks regime. Verify exact active context path.
5. atrMultiple TP normalization sets takeProfitPercent null and TakeProfitChecker returns no target for null. No active current strategy is yet shown to select this mode; classify supported-but-dormant unless reachable caller establishes more.
6. Frozen policy still consults some live internal thresholds; partial remainderTrail appears evidence-only. Avoid calling a live policy defect without update reachability.
7. Legacy operator sends command.action close_half/close_all, while bot dispatcher uses command field and server relay may never forward those commands. Verify rendered controls and server whole dispatch before a finding.
8. KillSwitch CLI writes a flag but source census so far finds no active bot reader; distinguish dormant unused facility from an active exit mechanism.
9. Webhook lane explicitly reports execution truth unavailable; need avoid mistakenly calling its generic broker position check authoritative for the webhook account.

Rejected early suspicion: TradeJournalBridge normalization omits an explicit partial flag, but TradeJournal derives partial/full closure from confirmed closed notional, allocates entry fees and keeps the remaining trade open. Absence of the flag alone is not a defect.

No behavior probe had been executed when the candidate list above was written. No source/configuration repair was authored.

Completion update: EVIDENCE.md now records two successful isolated fixture versions and one preserved failed setup version, with all output and exit status. REPORT.md is the first-pass analysis; its findings and classifications supersede the preliminary candidates. In particular, the simulated-fill/live-trade DTO probe does not prove a canonical mode-switch boot failure: SessionRouter rejects incompatible restoration before the runner starts. ATR period loss was also rejected on source evidence. The accepted ATR target mode remains a dormant contract gap, not a current active strategy claim. Base settings and tuning profiles were distinguished, including trey-spec BE scale-out overrides. READ-COVERAGE-NOTES.md records all known truncations, recoveries, read errors and incidental historical filename/question exposure. No peer findings were read before freeze.
