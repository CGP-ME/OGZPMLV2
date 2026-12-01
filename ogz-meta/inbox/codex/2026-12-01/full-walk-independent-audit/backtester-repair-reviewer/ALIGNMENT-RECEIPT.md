# Backtester repair reviewer — alignment refresh receipt

Completed: 2026-12-01T09:29:22.615416+00:00. Agent: `/root/walk_decisions_independent`. Status: **ALIGNMENT COMPLETE; AWAITING PARENT VERIFICATION AND ONE PINNED-SOURCE QUESTION**.

This is a separate bounded repair-review assignment. No candidate question, implementation, test evidence or reviewer conclusion has been read. The paired prompt supplies operating and evidence-independence boundaries; its full-topic phase does not expand the parent’s narrower forthcoming single-question review.

## Authority and write boundary

The parent’s direct assignment authorizes recording this alignment receipt and manifest now, only in this directory. That explicit instruction overrides the reusable dispatch/PAIR-PROMPT phase-1 no-write sentence and its default output directory for these two alignment artifacts only. No application/configuration/index/runtime changes, providers, brokers, commits, pushes or child agents are authorized. Parent verification must precede any technical review.

## Git identity

- Repository: `/opt/ogzprime/OGZPMLV2`.
- Branch: `codex/archive-legacy-env`.
- HEAD: `dd4e7cce8b54994d565a3383f8d7184e19148912`.
- HEAD tree: `f66b7d23cab98fe1e9e2ee7d33426738518c1c96`.
- Cached diff: empty. No index mutation or git write-tree was performed.
- Tracked modified paths: 20. Untracked filenames were suppressed; no complete untracked inventory is claimed.

```text
CHANGELOG.md
config/internals.json
config/settings.json
core/ExitContractManager.js
core/OrderExecutor.js
core/StateManager.js
core/StrategyOrchestrator.js
core/TradingLoop.js
core/dto/DecisionLedgerSchema.js
foundation/ConfigLoader.js
modules/DonchianBreakout.js
modules/EMATrendRetest.js
modules/PropSafeEMAPullback.js
modules/RSI2MeanReversion.js
modules/TimeSeriesMomentum.js
ogzprime-ssl-server.js
test/mercury-astra-challenger.test.js
test/session-router-fail-safe.test.js
test/trade-replay-capture-contract.test.js
trai_brain/mercury-bridge/react-loop.js
```

## Current required operating coverage

Unchanged documents below retain their prior verified complete reads. Hash identity is a refresh check, not a claim that hashing itself constitutes reading. Current dispatch and paired prompt were read completely; only the designated user-authored spans of the walk spec were reread. No output was truncated.

| Document | Coverage | Current lines | SHA-256 |
|---|---|---:|---|
| [AGENTS.md](/opt/ogzprime/OGZPMLV2/AGENTS.md) | prior full: 1–233; unchanged | 233 | `6d3590a7b52bf1b0ed7437996cfb7a9139510fbd09fccddf1f0ee31910bad88e` |
| [ogz-meta/AGENTS.md](/opt/ogzprime/OGZPMLV2/ogz-meta/AGENTS.md) | prior full: 1–180; 181–360; 361–529; unchanged | 529 | `e7dac898f4ec950c871dda9d1912bc9fde51588e909b3f351bf80183da32d6cf` |
| [ogz-meta/Alignment/README.md](/opt/ogzprime/OGZPMLV2/ogz-meta/Alignment/README.md) | prior full: 1–175; unchanged | 175 | `191391b82c7c5711cef7a2e443c64fc4e54b13258b4a7c736af2f82126cb7d15` |
| [ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md](/opt/ogzprime/OGZPMLV2/ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md) | prior full: 1–81; unchanged | 81 | `8ad701fffe6dfe0efab2d0dddfcb8680290e7531ac67366b63481c8aa27cb209` |
| [ogz-meta/Alignment/TREY-RULINGS.md](/opt/ogzprime/OGZPMLV2/ogz-meta/Alignment/TREY-RULINGS.md) | prior full: 1–49; unchanged | 49 | `f460c5fbb0c8db96c9a76e87fdd78e4db613f05a139ab71a5201124e9773b4f2` |
| [trai_brain/mercury-bridge/README.md](/opt/ogzprime/OGZPMLV2/trai_brain/mercury-bridge/README.md) | prior full: 1–155; 156–287; unchanged | 287 | `50086d914c99f82f513a8d0fe8fd1cc318604c3c6b401e670caca231d596809a` |
| [mercury.ignore](/opt/ogzprime/OGZPMLV2/mercury.ignore) | prior full: 1–53; unchanged | 53 | `97eaefcb94ed065dcedfdfbdf4686728cdc42253a0cfe96ca7086e2f8e300840` |
| [ogz-meta/ROUTING.md](/opt/ogzprime/OGZPMLV2/ogz-meta/ROUTING.md) | prior full: 1–24; unchanged | 24 | `dea7ba3fbef1791ed0de21bf7b6b28a1210b4b88f6911b9fa062837e74f08647` |
| [ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/ALIGNMENT-DISPATCH.md](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/ALIGNMENT-DISPATCH.md) | fresh 1–57 | 57 | `f9e19b4fa2fea84547ae963f8303faa5de7466981557cc1c0f6725a3500a4c02` |
| [ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/PAIR-PROMPT.md](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-backtester/PAIR-PROMPT.md) | fresh 1–49 | 49 | `c37c38135c8347602efa3e82436ad712e82d6b9a8b9f5afd2d57ec01bf331695` |
| [ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md) | fresh 1–168; 234–252 | 266 | `31b446954c1c80be0ec6d7338b54383aa49625b10e517afc0f45ecec8a1a54bf` |

Fresh reads total 293 lines: dispatch 1–57, PAIR-PROMPT 1–49, and walk-spec 1–168 plus 234–252. Eight other required operating files remain fully covered by prior complete reads with unchanged hashes. The current authorized coverage is 1,724 lines across ten complete operating documents and the 187-line user-requirement selection. The current walk-spec read is partial; Part B’s other interpretation was not reread.

## Applied rules and conflicts

- Technical discovery must use the eventual pinned current source and actual callers/producers/consumers. Earlier diagrams, technical narratives, prior findings and module names alone are not evidence of current correctness. Links in operating documents do not authorize crossing the evidence boundary.
- Fourth Shape: trace and repair internal invalid-state producers; do not prescribe added throws/defaults as substitutes. External faults require the appropriate detection, confirmed flattening, symbol halt and trace handling. No behavior or repair is selected during this alignment.
- Preserve one position per asset across directions, strategies and frames; broker-native configured candles; two canonical configuration owners; strategy-owned entry/exit policies; and truthful fills, fees, scope and records. Normal size is up to 5%, boosted up to 7.5%, aggregate 25%, subject to actual approved caps; unspecified policy remains a question.
- Backtest equivalence means the actual production implementation and explicitly bounded historical input/simulated external execution. Do not infer equivalence from runner names, green assertions or a narrow replay. Backtests must not consume learned banks; isolated harvesting and the five bank categories remain distinct.
- Any later authorized probe uses python3 scripts/test-isolated.py with explicit synthetic fixtures. No raw trading-module imports, real state/banks/credentials, new Jest suite, invented provider responses or backtest timeout. Preserve each fixture version, command, full output, exit status and limits.
- Mercury protocol remains one neutral production-risk behavior per sequential dispatch, current source identity and file:line evidence, 7,750 tokens, no invented iteration ceiling, complete-answer reading and failure diagnosis before paid retries. Neither a guide nor this alignment authorizes a Mercury/provider call.
- Independent evidence first; no diagnosis, preferred verdict, peer report or parent candidate observations supplied before the released question. Later panels exchange the same evidence and vote equally, with no final judge and explicit missing votes/dissent. The current review has not begun.
- Preserve all inherited work and the shared index. Parent owns scoped diff review, atomic commit/push and comparison. Runtime activation remains separate and requires explicit Trey authorization. No authority is inferred from historical commands.

## Exposure, missing items and chronology

This agent is not experimentally blind to the repository. It completed an earlier independent Stop3 source investigation and froze that report at 2026-12-01T02:29:13.823301Z. A later parent-required supplement read the three architecture diagrams and BACKTEST-OPS, plus six previously omitted archive members, after that freeze. Trey then corrected the method: those technical documents were not legitimate pre-investigation alignment prerequisites. The frozen original and timing are preserved; no report-impact reassessment occurred. Earlier architecture investigations are not evidence for this new review.

The earlier bootstrap also exposed Codex MEMORY.md90–104, including historical findings97–99; this was disclosed before the earlier release. No linked rollout was read. App-supplied memory and historical claims embedded in operating rules remain disclosed exposure, not proof of behavior. No new Codex memory, prior technical narrative, peer report, current CHANGELOG or candidate evidence was semantically read during this refresh.

All 25 earlier repository-document identities were compared: only the dispatch changed, and its new 57-line version was fully read. Historical documents in that identity inventory were hashed only, not reread or used as the review map. All 53 previously read archive-member hashes and the archive container match; no member content was reread or extracted. Four archive narratives remain unread. The missing live Claude index remains absent and is not required by the corrected operating-only prompt.

Unchanged required instructions: root/full AGENTS, Alignment README, Trey Doctrine/Rulings, Mercury usage/ignore and ROUTING. Mercury configuration identity also matches its earlier read; no provider availability was checked.

No source investigation, report comparison, test/probe, broker/provider operation, runtime operation or implementation work occurred. The only writes are this receipt and its alignment manifest in the directly assigned directory. Awaiting explicit parent verification and the single pinned-source review question.

[Machine-readable alignment manifest](/opt/ogzprime/OGZPMLV2/ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-repair-reviewer/ALIGNMENT-MANIFEST.json)
