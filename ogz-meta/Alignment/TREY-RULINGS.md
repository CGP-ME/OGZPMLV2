# Trey Rulings — 2026-08-29

Ruling authority: Trey

Historical rulings are recorded verbatim. Later corrections are explicitly identified, with superseded wording preserved below.

1. One net position per symbol — one trade per ticker at any time. Cross-frame conflicts resolve through the existing signal ranking; every declined frame writes a named refusal to the trace.
2. BROKER-NATIVE TIMEFRAMES (later Trey instruction; wording reconciled 2026-11-29). Receive and display the seven configured frames: 1m, 5m, 15m, 30m, 1h, 4h and 1d. Every frame comes from the broker; none are constructed or aggregated locally. Kraken pushes the configured native frames. Alpaca streams 1m and supplies larger native frames through REST. TimeframeEngine stays retired from the live path. This is a paraphrase of Trey's later MTF instruction, not a new verbatim quote.
3. Account-level loss protection = TTP venue guards only. The six dead env caps are deleted, not rebuilt. Venue-guard translation through the bot must be proven (Part C audit + boot probe).
4. Last price = the newest bar the broker sends, any frame; strategies only ever see the ruled frame architecture.
5. ogz-meta/ledger is ruled contaminated as a class; per-file verdicts by Trey in progress; no deletion in this mission set.
6. AuthFailureGuard demoted: no automation kills the bot, ever. Breach = broker-session quarantine + flatten + scream. Manual kill is the only stop.
7. ACCOUNTABILITY PACKET (historical; superseded by the 2026-10-03 recording override below). Every mission delivers one packet directory — ogz-meta/inbox/<agent>/<date>/<mission-slug>/ — as one commit, by the agent that did the work, into its own named directory, never another agent's. Contents: MISSION.md (tasking verbatim, dispatcher, ruling authority), WORK.md (commits produced, files touched), EVIDENCE.md (probes with commands + output, run IDs, tape hashes, named absences — what was NOT proven), REVIEW.md (adversarial panel as applied, attacks, adjudications, verdict), INHERITED.md (violations found in touched files, unfixed). A mission without its packet is not done. "Pushed" is not "delivered." Code commits and packet cross-reference by SHA.
7a. TAPES IN THE PACKET (historical; superseded by the 2026-10-03 recording override below). EVIDENCE includes the raw adversarial tapes (ledger JSONL lines for the mission's runs + raw provider outputs), committed inside the packet — passed through redactSensitiveText before commit, with BOTH hashes recorded per file: original-on-box and redacted-as-committed. A tape that cannot be redacted safely is a named absence with its original hash — never a silent omission.
8. VERDICT-SEAT FLOOR. The applied model is always stamped as fact. Verdict-bearing frames may be Fable or, via documented transition, Opus — never Sonnet, Haiku, or any lesser model. A verdict frame from below the floor is stamped identity_conflict and capped UNVERIFIED, run continues. Auxiliary/telemetry frames may be any model; recorded, no authority.
9. PROTECTED-PATH ALARM — UNCONDITIONAL. Every push touching .env*, ecosystem.config.js, .claude/**, ogz-meta/Alignment/**, or config/trading.config.json fires max-priority ntfy naming author, SHA, files, and commit subject. No trailer logic, no exemptions, no approval concept, no blocking, no reverting — detection only. An alarm the operator stops reading is deleted, not tolerated.
Ruling 10: adversarial seats are individually selectable; an unavailable seat is a named absence with a capped verdict, never a dead run.

Also recorded verbatim:

protected-path screamer's TREY-APPROVED trailer design ruled out (detection value below noise floor); superseded by ruling 9.

## 2026-09-01

12. AUTHORITY IS MONOTONIC DOWNWARD UNDER UNCERTAINTY. Adding an absence, ambiguity, identity collision, evidence failure, or unresolved disagreement may lower a panel's authority or leave it unchanged. It can never raise it.

Property-test requirement: fuzz seat arrays with random absences/collisions/evidence failures; assert ceiling never rises versus base array.

13. NO ARTIFACT OUTRANKS ITS RECEIPT. No verdict, summary, packet, or ledger line may claim a stronger conclusion than the strongest mechanically supported panel state recorded in the same receipt.

Property-test requirement: for every emitted artifact, assert claimed verdict <= receipt's recorded panel state.

## 2026-09-20

14. MANAGED DIRECTION POLICY IS BIDIRECTIONAL. The canonical `paper` and `production` launch profiles use `pipeline.directionFilter: "both"`. Historical `long_only` records, ambient `.env` values, and previously loaded process metadata do not override this ruling. Committed source and loaded PM2 state remain separate: this ruling changes the source configuration but does not authorize or claim a runtime restart.

## 2026-10-03 — Recording override

Trey explicitly granted the override: "override granted please change it", approving replacement of mandatory accountability packets with detailed changelog entries and supporting receipts linked when needed.

15. CHANGELOG AS THE PRIMARY RECORD. This supersedes Rulings 7 and 7a for future work. Each logical change gets one detailed `CHANGELOG.md` entry in its atomic commit, covering the problem, what changed, actual verification, review findings and their resolution, remaining limitations, and whether runtime was activated. Git history identifies the associated commit. Do not duplicate that narrative across MISSION.md, WORK.md, EVIDENCE.md, REVIEW.md, INHERITED.md or separate session forms; none is required for completion.

Supporting raw receipts remain available and are linked from the entry when needed to substantiate results or investigate failures. Mandatory packet assembly, bulk tape commits and dual-hash inventories are retired. Preserve existing packets and original receipts; this ruling authorizes no historical deletion and does not permit publishing secrets or raw private evidence. Supporting artifacts remain routed to the agent inbox. Actual verification, honest review reporting, atomic delivery, and runtime-activation permissions remain in force.

## 2026-11-29 — Superseded timeframe wording

The following original Ruling 2 wording is historical only. Trey's later instruction to receive and display broker-native frames without local aggregation supersedes it; the current instruction is recorded in Ruling 2 above and agrees with the DATA section of `TREY-DOCTRINE-FABLE-LANE.md`.

> Base timeframe = 1m. The base is received from the broker, never manufactured. All higher frames derive from it via TimeframeEngine per the MTF wire spec; Kraken native frames serve as validation.
