# Paper activation of the SmartMoneySweep clock repair

December 8, 2026 Pacific. Delivered production commit:
`6edd04c556a08755ddd3c86e26b618f9e7ad5b43`, confirmed on
`origin/codex/archive-legacy-env` before activation. This is bounded live evidence
for the clock repair, not closure of Stop 3 or whole-bot acceptance.

## Activation and preservation

Under Trey's explicit standing restart approval, only `ogz-prime-v2` was restarted
through `ecosystem.config.js --update-env`, using the canonical launch environment
from `config/internals.json`. The [command receipt](restart.json) records
10:54:47–10:54:49 Pacific (18:54:47–18:54:49 UTC). All four services remained online.
The bot PID changed from 1790770 to 1909156 and its restart count from zero to one.
The supervisor, WebSocket and checkout service PIDs/restart counts did not change.

The [source preflight](source-preflight.json) qualifies 854 working source hashes
against the prior validated activation. Only the two delivered production files
and documented AGENTS/changelog changes differed. Ten inherited working bodies
were preserved; this is not represented as a clean checkout or an exact clean
commit runtime. The production hashes equal the independently reviewed source.

[Before](before-boundary.json), [after](after-boundary.json),
[observed](observed-boundary.json) and [final](final-boundary.json) snapshots confirm
canonical launch environments and paper mode, unchanged config files and dotenv,
unchanged source through the final state capture at 10:58:01 Pacific / 18:58:01 UTC,
and all 1,890 prior closed-position rows preserved. The capture tool observed all
3,204 journal paths and their original prefixes intact. Journal bodies were not
copied for an independent later comparison; these are capture-tool observations.
Paper state was flat at capture boundaries, with no new closed positions.
No manual halt clearing, journal deletion, position rewrite or broker command was
performed by the verifier.

## Natural execution and dashboard joins

The [fixed log window](log-windows.json) ends at 10:58:38 Pacific / 18:58:38 UTC.
The verifier starts bot analysis at the new process's environment checkpoint,
excluding old-process tail lines in that same byte window.

The [runtime verification](runtime-verification.json) establishes:

- 26 natural analyses matched 26 persisted decision/autopsy records; none were
  unmatched. Their configuration fingerprint and settings/internals hashes match
  the loaded canonical configuration. The 26 exact saved rows were retained
  privately; their SHA256 is recorded in `persistedRowEvidence` for independent
  reconciliation without rereading the growing live journal.
- Eight natural SMS history receipts join to the same symbol, broker, timeframe
  and completed-candle cutoff in the corresponding analysis.
- Startup hydrated all seven native frames for five configured stock symbols
  (35 symbol/frame paths) and published eight native-history save receipts.
  Thirty intraday SMS history results were ready. Five daily SMS results remain
  explicitly unavailable because their current automatic required count is zero.
- The [authenticated dashboard observation](dashboard-observation.json) received
  two matching TSLA history receipts: 1m selected 1,950 of 1,951 qualifying rows;
  5m selected 390 of 391. [The join receipt](dashboard-join.json) compares their
  trace IDs and facts to the backend observations. The served report-panel bytes
  match the local file. This verifies transport and served code, not visual
  browser rendering.

Historical March/November correctness is established by the isolated timestamp
cases in the [parent packet](../README.md); a December live window cannot prove
that seasonal boundary by itself. No new directional fill or profitability
claim follows from these receipts.

## Remaining runtime conditions

The captured runtime reports `degraded`. NVDA and COIN cleared their prior native
feed halts through the bot's existing recovery logic. TSLA and RIOT still awaited
fresh native-feed evidence; MARA's recovery reported completed history not current.
The final state snapshot still had three symbol halts.

The [stderr scan](exception-scan.json) retained another Alpaca silence reconnect
(98,460 ms), gap-recovery notices, and two unavailable-feature/learning-skip groups.
It found no TypeError, ReferenceError, RangeError or SyntaxError in that fixed
stderr window. Ntfy 429 notices remain recorded and untouched per Trey's direction.
Two StateManager dashboard-close lines and two relay warnings about no trading
bot connections also occurred. Retained relay output includes disconnect and
re-authentication events, including later reconnects; not every close can be
assigned to the planned restart. These lines lack individual timestamps, so only
the captured byte offsets and window bound their timing.
These counts are not a universal error-free claim. See [feed ownership and the
next causal trace](../FEED-FOLLOWUP.md); a clock fix does not repair those owners.

The [independent activation-evidence review](REVIEW.md) checks the retained raw
records and the limits of these claims. Source review and isolated execution
review were completed before the production commit.

Separate launch lead: the GitHub push service reported 113 dependency alerts on
the default branch (one critical, 39 high, 63 moderate and ten low). Applicability
to this branch/runtime was not investigated by this clock repair. The report is
at [the repository dependency-alert page](https://github.com/CGP-ME/OGZPMLV2/security/dependabot).
