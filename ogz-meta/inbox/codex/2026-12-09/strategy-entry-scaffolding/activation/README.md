# Paper activation of strategy-owned entry confirmation

Source commit `c898a22d1849e4fda5e735781712e3784868e6f3` was pushed and its remote
SHA confirmed before activation. Under Trey's standing restart authorization,
all four canonical services restarted through `ecosystem.config.js --update-env`
between 22:52:53 and 22:52:55 UTC on December 9, 2026. The fixed observation window
ends at 22:56:45 UTC. This is paper-runtime evidence, not live-money execution.

## Established by the observations

- All four processes are online with new PIDs and exactly one added restart each.
  Their actual process launch environments, executable paths and working directories
  match the canonical ecosystem inputs. No alternate execution/profile override
  keys listed by the collector are present.
- The bot's startup proof reports paper mode and live trading false. Its configuration
  fingerprint is `a6504e78d0419f992f59eebad8bc637618f5a2a403fd4d145cae5cad3cb0b11c`.
  An authenticated local dashboard settings response reports that same fingerprint;
  its settings/internals canonical hashes match the two files. All 144 new entry
  confirmation fields match the configured values. This captures the bot's resolved
  snapshot; it does not independently capture the other three roles' resolved hashes.
- Startup history hydration completed for all seven configured BTC-USD native
  frames, and native history persistence succeeded. The session remains crypto,
  `TARGET_ACTIVATED`, with entries unfrozen, no pause reason and no symbol halts.
  Transport completion is not a claim that every strategy has enough history.
- Five natural analyses join to their saved autopsies with matching configuration:
  one startup warmup and four post-hydration holds. All four strategy decisions report
  zero proposals. Fifteen additional exit-monitor autopsies report `no_exit_condition`.
  All 20 recorded autopsies were found in the actual persisted journal.
- The pre-existing BTC paper long remains open with its immutable entry/exit-policy
  fields unchanged. Its remaining quantity is 0.00458537039337637. All 1,976 prior
  closed-position rows remain identical; there was no new completed position.
- All 3,377 captured journal paths remain present. Of their saved prefixes, 3,376
  are unchanged; one replay JSON was rewritten during the observation window.
  The collector verifies that the changed path is a replay artifact and reports it
  explicitly. It does not claim a field-by-field comparison for that rewrite.
  All 854 qualified source-file bodies and `.env` remained unchanged through capture.

Journal-prefix preservation is supported by the collector's retained results,
not retained final copies of every journal. Learned-bank hashes changed during
startup; unchanged bank contents are not claimed. The final backup hashes match
the respective pre-restart active-bank hashes.

## Limits and observed warnings

No natural new strategy proposal occurred in this bounded window, so no new live
entry-confirmation receipt or owner-sized fill was demonstrated. The completed
replays and actual production-method observations in the [source packet](../README.md)
establish those mechanisms; this activation establishes that the source and controls
loaded and the paper path continued. No entry was forced to produce a receipt.

SmartMoneySweep reported `profile_history_incomplete` three times on the 1m path.
Its first post-hydration history receipt requires 1,950 candles, has 1,284 available
and 1,170 qualified, and selects zero. The same strategy's 5m receipt is ready with
390 selected. This is an explicit remaining history limitation, not a hidden fallback
or proof that all strategies are ready. The initial hydration also reports
`profile_count_unavailable` for the non-entry 1d strategy-history request.

The bot logged one dashboard WebSocket closure across the restart, followed by an
explicit StateManager dashboard connection. The authenticated observer received
state updates, market data, traces and four signal-analysis messages. The other
three service error windows are empty; no TypeError, ReferenceError, RangeError or
SyntaxError was found. These narrow checks do not mean there are no other defects.
The observer verifies local transport, not browser rendering or the public hostname.

This does not establish profitable values, a full multi-year gauntlet, all-strategy
signal generation or whole-bot acceptance. Stop 3's exact-score tie comparator and
upside comparison remain open. The ten inherited working-tree edits remain separate.

## Receipts and review

- [Runtime verification](runtime-verification.json) contains the reconciled counts,
  hashes, decision summaries, history limits and preservation results.
- [Dashboard observation](dashboard-observation.json) contains the authenticated
  settings result identity, message counts and explicit zero new confirmation receipts.
- [Restart receipt](restart.json) records the authorized command and delivered SHA.
- [Log-window manifest](log-windows.json) pins the retained private output bytes.
- [Evidence manifest](MANIFEST.md) identifies the exact retained boundaries and
  collectors. Raw account/state/journal/bank/log material remains private and local.

The aligned independent Astra source review preceded delivery. Its separate bounded
activation-evidence review found no material mismatch or unsupported claim. It read
all four collectors, actual private state/autopsy/log evidence and the published
documentation, verified all 16 manifest digests and eight log-window hashes, and
confirmed the 854-file inventory against the reviewed working build. The review did
not execute helpers, operate runtime or modify files. Reviewed runtime-result SHA-256:
`b18fae3fb8dbc2a0d1b406ee03736b790917981765405ff5c2ba2921c432abdc`.
No fresh Mercury call or full-panel vote is claimed.
