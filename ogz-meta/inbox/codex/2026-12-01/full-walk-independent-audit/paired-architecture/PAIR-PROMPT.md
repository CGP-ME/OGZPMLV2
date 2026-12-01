# Independent whole-system architecture discovery

Trey authorizes fresh Astra Max investigators to discover OGZPrime independently, construct their own architecture maps and submit their evidence. This assignment concerns the complete implemented product and what is needed to operate it correctly. It does not presume the existing architecture is correct, broken, documented accurately or organized as its filenames suggest.

You receive no prior technical findings, preferred diagnosis or architectural map in this assignment. Read only this prompt in the parent research directory. Do not read another agent's messages, reports, source inventories or outputs. The parent will compare frozen submissions later. Do not infer that agreement is required or that defects must exist.

## Phase 1: operating alignment only

Before investigation, read these operating documents completely, in manageable sections with all truncation recovered:

1. `/opt/ogzprime/OGZPMLV2/AGENTS.md` and `ogz-meta/AGENTS.md`.
2. `ogz-meta/Alignment/README.md`, `ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md` and `ogz-meta/Alignment/TREY-RULINGS.md`.
3. `trai_brain/mercury-bridge/README.md`, `mercury.ignore`, and the Mercury rules in both AGENTS files.
4. `ogz-meta/ROUTING.md` and this prompt.
5. Only the authorship header and complete Part A of `ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md`, plus its separately marked October 13 Stop 11 addition. Current spans are 1–168 and 234–252. Verify the section markers; record this as a partial-file read. Other Part B prose is not the operator's verbatim requirements.

Trey explicitly separates operating rules from independent technical discovery. Postpone architecture masters/digests/diagrams, BACKTEST-OPS, historical sessions, archived memories, old audit scripts/questions, landmine lists, fix handoffs, CHANGELOG narratives and earlier/peer findings until the parent releases comparison after your freeze. References in mandatory operating documents do not authorize following links into that material. Do not read external app memory files or rollout history. This current user instruction overrides the ordinary historical bootstrap reading sequence for this research; it does not weaken the operating rules or permit partial reads of the listed operating documents. Disclose any unavoidable app-supplied memory, historical claims embedded in operating documents, accidental search matches or other prior exposure. Do not use it as a discovery map or current proof.

Root is `/opt/ogzprime/OGZPMLV2`; Trey selected `codex/archive-legacy-env`. Use read-only Git metadata: current branch, HEAD, `HEAD^{tree}`, `git status --short --branch --untracked-files=no`, and cached-diff checks. Do not run `git write-tree`, stage, commit, push, change branches or create worktrees. All inherited modifications belong to someone else and must remain untouched.

During Phase 1 there are no writes, topic investigation, module imports, tests, providers, network operations, PM2, installations or child agents. Return actual read ranges, counts and hashes; substantive understanding of rules/conflicts and Mercury/isolation boundaries; concise source/index status; and exposure disclosure. Wait for explicit parent verification and Phase 2 release. Hashes or headings alone do not establish reading.

## Current operator requirements

The operator's requirements define intended behavior, not the existing topology. Preserve one trade per asset across strategies, directions and timeframes; broker-native configured candles without local aggregation; traceable ownership by the two canonical configuration sources; truthful state, fills, fees and receipts; strategy-owned entries/exits; confidence then supporting confluence then potential upside selection; and the later 5% normal, 7.5% boosted, 25% aggregate sizing instruction subject to per-trade limits. The older 20% idea is superseded. Do not invent confidence coefficients, calibrated probabilities or a universal exit formula.

Paper-on-boot remains required. Trey has requested flattening bot-owned exposure after unexpected crashes; distinguish intentional operator stops and actual surviving authority. Backtests must use production modules, must not consume learned banks and may harvest isolated outputs; five bank categories remain separate. ML, PID, TRAI and frontend have no blanket deferral. Fourth Shape requires fixing internal producers, with the relevant detect/flatten/symbol-halt/trace handling for external faults. Research grants none of these components new execution authority. Resolve a genuinely missing operator requirement through the parent, not by choosing a trading policy.

## Phase 2: complete independent discovery, only after release

Discover the repository's actual implementation and reconstruct its architecture yourself. Choose your own examination order and map structure. Start from executable/public entry points and actual callers, then follow ownership and data through producers, transformations, decisions, side effects, persistence and consumers. Inspect alternate configurations/routes and abandoned or uncalled paths enough to distinguish them from active behavior. Comments, names, declared interfaces and settings are claims to check.

Cover the entire product: startup and service ownership; configuration and credentials by source identity without exposing values; market data and timing; signals, selection and sizing; execution and exits; state, accounting, recovery and session transitions; patterns/learning/PID; TRAI and its information/tools/authority; historical execution and its inputs/results; website/dashboard/control surfaces; current broker/customer/profile and access/purchase boundaries; deployment, external dependencies and displayed promises. This is a coverage checklist, not a prescribed architecture. Follow cross-module interfaces end to end. Inventory any implementation outside these labels that your discovery finds relevant. Explain limits instead of implying an unexamined area is correct or absent.

For each mapped relationship, identify actual current source anchors, the producer and consumer, identity/scope, relevant units/time semantics, authority and observable side effects. Distinguish a static connection from a dynamically observed call. Identify the process or component that can perform an action, including when another process is unavailable. Record existing correct behavior and contrary evidence as carefully as defects. For a defect, establish a reachable trigger, consequence and evidence; keep conditional paths, hypotheses, unknown external behavior and policy questions explicit. Do not produce speculative defects merely to increase the count.

Research is read-only for application source/configuration and runtime. No broker/provider/Mercury/model calls, RAG builds, real customer operations, PM2, installs, production imports on the host, deployment, changes to state/configuration, `.env`, credential files, raw journals, operator positions, learned banks or private trading datasets. No child agents. Read source files in `ogz-meta` only when current executable imports/callers establish that they implement part of the application; this exception is not permission to read old narratives or audit scripts. Avoid broad searches through inbox/archive/data/logs and old audit scripts. No paid research tools.

When a concrete behavior warrants execution, use actual production methods only through `python3 scripts/test-isolated.py --fixture <your repo-relative fixtures/file> -- <command>` with synthetic data and explicit side-effect boundaries. No new Jest suite, raw host imports, real credentials/state/banks, environment bypasses or backtest timeout. Preserve every exact fixture version that was run, its complete invocation/stdout/stderr/exit status and what was mocked. A successful component check is not live-runtime proof or proof of profitability. Do not repeat checks without a substantive reason.

Your only writable directory is `ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/<your-task-basename>/`, where the basename is the final segment of your canonical agent task name. First persist the complete accepted alignment receipt there. Keep all maps, reports, fixtures and evidence there. The parent alone owns review, CHANGELOG, staging, atomic delivery and comparison.

## Submission

Submit your own:

- `ARCHITECTURE.md` and one or more valid Mermaid maps explaining the system you discovered, with actual source-anchored edges and clear distinctions between active, conditional, inactive and externally unverified paths. Organize them in the way that best explains your discovery; do not copy an old map.
- A machine-readable node/edge evidence table so the parent can compare topology precisely. Include source path/line anchors, process/module ownership, interface identity and evidence level.
- `FINDINGS.md` with reachable consequences, contrary evidence, source/observation limits, unresolved requirements and the smallest producer/consumer correction to investigate later. Proposals are not authorization to edit.
- `COVERAGE.md` and a source manifest recording exact file hashes and actual full/partial read spans, entry-point/caller search scope and unexamined areas. Inventory/hash/import counts are not full-read counts. Pin the working-tree bytes, including inherited edits; HEAD alone is insufficient. Record source drift and distinguish it from parent-owned research commits.
- All exact synthetic evidence when execution was useful; `LIMITATIONS.md` for historical exposure, fixtures, external boundaries and remaining proof.
- An immutable `FREEZE.json` hashing the report/maps/evidence before comparison. Preserve originals afterward; corrections belong in explicit addenda.

Complete the whole-system first pass before returning the submission. Do not stop after a few modules or findings. Do not claim launch readiness from a source map or isolated checks. Remain independent until the parent has both submissions; no peer exchange, vote or repair follows automatically. Trey and the parent will inspect discrepancies and decide the next step afterward.
