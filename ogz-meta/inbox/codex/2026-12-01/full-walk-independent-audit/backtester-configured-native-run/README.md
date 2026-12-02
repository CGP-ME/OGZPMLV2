# Configured native historical replay

## Current boundary — December 2, 2026

The historical input acquisition and its independent inspection are complete. The single isolated native replay released at **2026-12-02 03:19:59 UTC** was deliberately stopped at Trey's instruction. [STOP-REQUEST.json](attempt-01/STOP-REQUEST.json) records SIGTERM and the later SIGKILL of only the identified sandbox child. [capture-receipt.json](attempt-01/capture-receipt.json) records launcher exit **137**, child exit **-9**, elapsed **1149.8823223114014 seconds**, and no reported fixture/archive/extraction error. The capture exported the existing evidence; this is not a completed replay. No final processing, accounting, flatness, profitability or whole-backtester acceptance is claimed. Full logs and generated records remain local in `attempt-01/`. All further execution and research are paused pending Poke's findings and a plan agreed with Trey.

The source is committed `3f830060c1e779613f58fa6b1dc612b1b1be4049`, with the existing `backtest-all` profile, $10,000 starting balance, `ttp_real` stock fees, fifteen enabled strategies and no trading overrides. All five configured stocks receive all seven configured native frames. The existing five entry frames and configured evaluation order remain unchanged. Source restoration occurs only inside the disposable test snapshot, preserving all nineteen inherited source modifications in the shared checkout. No live trading, PM2 action, learned-bank activation or paid model call was performed. The later [working-code comparison](../backtester-native-occupancy-trace/WORKING-DIFF-ADDENDUM.md) shows that relevant same-asset safeguards already exist in those uncommitted files and were absent from the tested commit. This was therefore not acceptance of the saved intended working build. Authorship, approval, dependencies and behavior verification of the existing edits remain unresolved.

## Acquired data and provenance

The existing downloader acquired 35 Alpaca/IEX/raw streams in 299 historical-data requests, without retry or source substitution. All 35 commands exited successfully. The requested UTC window is January 1, 2025 through January 1, 2026, admitting only bars complete within that window. The 635,348 retained candles occupy 103,997,757 bytes.

| Symbol | 1m | 5m | 15m | 30m | 1h | 4h | 1d |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| TSLA | 96,652 | 20,227 | 7,046 | 3,658 | 1,957 | 646 | 249 |
| NVDA | 101,223 | 21,573 | 7,703 | 4,009 | 2,074 | 637 | 249 |
| COIN | 72,708 | 19,253 | 6,658 | 3,408 | 1,845 | 605 | 249 |
| MARA | 98,509 | 22,065 | 7,593 | 3,879 | 2,007 | 630 | 249 |
| RIOT | 93,477 | 20,817 | 7,142 | 3,626 | 1,890 | 586 | 249 |

[Acquisition release](ACQUISITION-RELEASE.json) records the exact commands and credential-file provenance; it contains no credential values. [Acquisition status](ACQUISITION-STATUS.json), the [parent data assessment](PARENT-DATA-ASSESSMENT.md), [parent checks](PARENT-DATA-CHECKS.json), and the [independent data review](../backtester-configured-data-review/RESULTS.md) retain the actual evidence and its limits. The [history manifest](fixtures/HISTORY-MANIFEST.json) identifies every exact file. Original provider extracts and normalized histories remain private, with byte-identical replay fixtures retained locally; neither raw dataset is included in this Git delivery.

All supplied daily rows agree under the downloader's next-New-York-midnight completion and the runner's fixed 24-hour interval. Exactly five December 31 daily rows were excluded because they complete after the requested UTC endpoint; intraday December 31 rows remain. This actual dataset supplies no demonstrated daily-boundary blocker. Pagination exhaustion and `coverageUnknown:true` do not establish complete exchange history, consolidated-market coverage or the cause of every missing interval.

## Execution and review evidence

The [execution proposal](../backtester-configured-acceptance-execution-prep/EXECUTION-PROPOSAL.md) and [source identities](../backtester-configured-acceptance-execution-prep/SOURCE-IDENTITIES.json) identify the existing owners. The [frozen preparation](fixtures/PREPARATION.md) launches one ordinary `node run-empire-v2.js` through the mandatory isolated helper, using 38 explicitly supplied fixtures. The [execution release](RUN-RELEASE.json) pins those inputs. The scripts preserve original child logs, child outcomes and generated artifacts, including failure outcomes; they introduce no timeout, forced signal, trading-method replacement or result substitution. The later operator-directed stop was performed externally and is explicitly recorded above; it is not a natural-completion result.

The parent verified all 19 restoration bodies against committed Git source, all 45 source pins, every historical file hash and all preparation-freeze members. [Independent Astra readiness review](../backtester-configured-native-run-review/SCRIPT-READINESS.md) found no material blocking source/capture gap. Its final [freeze](../backtester-configured-native-run-review/SCRIPT-FREEZE.json) was completed just after release; the independently reported verdict was already available and accurately recorded in `RUN-RELEASE.json`. This uses Trey's clean-Astra exception while Mercury is unavailable; it is not a Mercury run or a panel vote.

The independent [result reconciliation checklist](../backtester-configured-result-review/SOURCE-CHECKLIST.md) was prepared, but final output reconciliation and the final delivery review were interrupted and remain incomplete. It covers actual admission and processing, quantities, partial/final identity, entry-fee allocation, each exit fee, raw/net dollars, balance chain, JSON/CSV agreement and completion. Final export status comes from the footer-derived capture receipt; the archived fixture receipt is written before export finishes.

## Outstanding acceptance

- The replay is interrupted and not accepted. Preserve its outputs; do not resume or automatically repeat it. The next agreed plan must settle the intended source and bounded lifecycle/accounting proof. This record does not require a full-year rerun before useful verification.
- Backtest mode deliberately skips `StateManager.save()`. Terminal evidence must use the runner's remaining-position and close-outcome checks together with the exported execution/ledger evidence. An absent state file proves neither flatness nor failure.
- TRAI remains configured in passive mode with inert credentials inside network isolation. Its offline errors are retained; no provider-backed advice or online service acceptance is established.
- The configured 250-bar retained history is shorter than SmartMoneySweep's normally spaced 1,950-bar 1m and 390-bar 5m requirements. Downloading more history does not repair that separate strategy-input limit. Actual strategy maturity and unexercised paths need output evidence.
- The complete backtester, graphical browser workflow, broker/live parity and broader walk remain open. No runtime activation is included.

This packet records one acquisition, its replay preparation and its interrupted execution. Supporting source, data and review receipts remain inspectable; frozen proposals/releases retain their original status as historical snapshots. The current closeout supersedes earlier running/preparation status without changing those frozen records. [Source-only feature findings](../backtester-native-feature-trace/SOURCE-CONCLUSION.md) and the [partial occupancy observation receipt](../backtester-native-occupancy-trace/observations/OBSERVATION-RECEIPT.json) retain their stated verification limits. Research preservation is not comprehensive independent verification or trading acceptance.
