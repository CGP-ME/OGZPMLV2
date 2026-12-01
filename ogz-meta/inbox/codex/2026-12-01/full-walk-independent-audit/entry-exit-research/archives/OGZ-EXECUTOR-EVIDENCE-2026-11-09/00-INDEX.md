# OGZ system review — durable index

Status: SHAREABLE FINDINGS-TO-DATE WRITTEN; underlying review remains IN PROGRESS, no full-system completion claimed. Start with OGZ-EXECUTOR-HANDOFF-2026-11-09.md (H01–H30; all nine systems and16 builtin strategies). Executor runtime transcript is attributed separately in evidence/EXECUTOR-UPDATE-2026-11-09.md.
Owner: parent Hermes. Workers must not edit this index.

## Authorization and source identity

User approved the checkpoint-first plan and launch: one bounded pilot, parent verification before scaling, at most two readers concurrently after success, Astra with configured low reasoning. Entire nine-system review remains the task; user does not need to approve each section. No bot implementation authorized.

Preflight 2026-11-09T13:50:19Z: host ogzprime-prod-001; project /opt/ogzprime/OGZPMLV2; branch codex/archive-legacy-env; HEAD fcb1667b04dc148e31ebf53c0d2cea214988cfb5. Tracked unstaged changes present; no staged diff. Read actual working files, not HEAD alone. Delegation config parsed under /home/linuxuser/.hermes: reasoning_effort=low, model/provider unset (inherit parent Astra). No configuration changes made. No live subagents at preflight.

## Coverage by required system

| System | Current coverage | Remaining before section acceptance |
|---|---|---|
| 1. Trading pipeline | 01A/B/C feed/store/queue/MTF/adapters accepted;01D normal backtest clock wiring mismatch traced | Final integrated ownership/provenance explanation; no runtime replay performed |
| 2. Entry | 02A/02B saved and parent-sampled;02C transport/post-open continuation saved. Synchronous booking is ack/HTTP-based, not confirmed fill | Async reconciliation and observer helpers; selected configuration/quantity invariants and full summary |
| 3. Exit | 03A/03B decision+execution/accounting checkpoints accepted with source sampling | Actual reconciliation helpers, downstream outcome consumers, integrated report |
| 4. Strategies | 16 builtin census/behavioral map;04A–E and07A/B complete CandlePattern producer/learning connections; reset/custom caller census | Secondary indicator provenance, config propagation and final synthesis qualifications |
| 5. Records/outgoing data | 05B/C/D journal/recorder/logger/proof/trace/notifications; offline ledger readers and ordinary performance/telemetry wiring traced | Frontend actual display; broker-fill repair versus journal stale-open cleanup |
| 6. TrAI | 06A/B saved+parent-sampled;07B broad caller qualification | Original operator-history ingestion, complete Mercury trace-memory/refresh/policy boundaries; final synthesis |
| 7. ML/pattern learning | 07A three notes accepted;07B detector/caller closure and conditional double-write qualification | Complete backtest learning policy/secondary inputs; integrated explanation, no learned-quality certification |
| 8. Frontend | 08A four notes completed; parent08A-09A sampled; operator-stop enforcement and replay producer additionally closed | ChartPanel/full panel/legacy coverage, config effects and deployed routing/render verification |
| 9. SessionRouter | 09A three notes completed; parent08A-09A sampled; lifecycle/scope/flatness/recovery and actual runner consumers traced | TransitionStore locks/recovery, broker helper/drain/transport/shutdown closure |

## Durable evidence and navigation

- WORKER-RULES.md: scope, checkpoint format and failure discipline.
- HANDOFF.md: precise resume state and acceptance criteria.
- evidence/RECOVERED-FINDINGS.md: retained current findings and explicitly unverified historical leads.
- checkpoints/: immutable, bounded worker findings; each checkpoint must contain actual behavioral evidence.
- verification/: parent checks of source anchors and completion, not worker self-certification.
- snapshots/: sealed local backups after verified milestones; not an off-host backup.

All review artifacts stay outside the bot repository and outside the auto-pruned scratch directory. Never overwrite a completed checkpoint to hide a correction: add a new correction/checkpoint and link it. Local durable storage is not a guarantee against host loss; deliver milestone archives to the user as an additional copy.

## Acceptance

A worker's completion badge is insufficient. Parent must open the checkpoint, verify its source anchors and explanations, retain explicit unknowns, and update this index. Pilot success means useful verified bounded findings saved, not a finished pipeline section. Only after pilot success may parent run at most two readers concurrently. Approval failures or missing-response failures block that worker; no blind retry fan-out.
