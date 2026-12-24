# AGENTS.md - OGZPrime Codex Boot Rules

This file is the first-stop bootstrap for Codex-style agents working in this repo.
It is intentionally short. The full operating doctrine is `ogz-meta/AGENTS.md`.
Live code and live git state are ground truth. Do not trust memory, stale specs,
or prior agent summaries without checking the current files.

## Active Workspace

- Repo root: `/opt/ogzprime/OGZPMLV2`
- Full agent doctrine: `ogz-meta/AGENTS.md`
- Exported Claude memory, if present: `ogz-meta/claudememories.zip`
- Current doctrine source: `ogz-meta/Alignment/`
- Start with: `ogz-meta/Alignment/README.md`
- Then read: `ogz-meta/Alignment/OGZ-MASTER-ALIGNMENT.md`
- Then read the newest dated master alignment, verified digest, active session
  docs, active fix plan, Mercury config, and the relevant live
  code before making claims.

Do not use `/opt/ogzprime/OGZPMLV2_GATES/AGENTS.md` as current guidance. That is
a sibling directory, not this active git repo, and its fallback/null-return advice
does not match current doctrine.

## Operating Rules

- Verify before claiming. Cite file:line evidence for code behavior.
- Read and follow `ogz-meta/AGENTS.md` section "Carry an agreed repair through
  to observed completion" at startup and before delegation. It records Trey's
  scope/decision boundary, original-requirement custody, executable Fourth Shape
  repair, independent review, separate delivery and actual customer/runtime proof,
  using the completed December 24 sizing repair as the concrete example. The
  coordinator owns agent alignment, evidence challenges and keeping authorized
  work moving; do not send Trey routine decisions he has already made.
- Maintain Trey's running observability catalog as the bot walk progresses:
  `ogz-meta/inbox/codex/2026-12-08/bot-observability-catalog/README.md`.
  Read its maintenance instructions at startup. When an authorized task establishes,
  changes or disproves an observable capability, update its operator question,
  producer/consumer path, inspection surface, dated evidence and remaining limits.
  Distinguish source, isolated/replay, paper-runtime and customer-visible proof.
  This catalogs what a customer can know from observing the bot; it does not
  authorize new instrumentation, a fresh whole-repo audit or website publication.
- Maintain Trey's running provisional-values register:
  `ogz-meta/inbox/codex/2026-12-10/provisional-values-register/README.md`.
  Read its maintenance instructions at startup. During authorized work, record each
  provisional control's exact value, configuration owner, effects, customer surface
  and outstanding calibration evidence. Keep mechanism verification separate from
  calibrated trading values; update this same register when values are replaced.
- Trey reaffirmed on 2026-12-16: finish customer-configurable plumbing before
  profitability calibration. Trace setting -> actual strategy/consumer -> receipt;
  document hardcoded or unconnected controls as unfinished plumbing. Use labeled
  provisional values for authorized new controls, preserve existing settings, and
  record exact numbers in the same register. A push or isolated check does not
  finish requested runtime verification; retain the activation/observed-behavior
  gap explicitly and complete it under the existing runtime authorization.
- One logical change, one atomic commit, then push that commit. Keep the
  producer/consumer edits required for that single change together; separate
  independent changes in dependency order. Splitting by filename does not prove
  atomicity, and a batch of unrelated fixes is not one change.
- No worktrees, period. Work on the main branch only unless Trey explicitly
  names a different ref. Do not create or keep split construction worktrees; if
  a temporary isolation path already exists, salvage evidence under
  `ogz-meta/inbox/codex/<date>/`, collapse approved work onto the named branch,
  and remove the branch/worktree before starting the next lane.
- Show the diff before committing.
- No `git reset --hard`, no force pushes, no destructive deletes without operator
  approval.
- Do not use `sed` for edits or scrubs.
- Prefer root-cause fixes over bandaids, even when the hard path is slower.
- Do not silently substitute plausible defaults for missing trading-critical data.
- Do not swallow execution-path errors with warn/log-only catches.
- The Fourth Shape governs throws. Before adding any throw, enumerate every code
  path that could trigger it with file:line producer evidence, then fix each
  producer so the invalid state cannot occur. If the condition is impossible
  after producer fixes, the throw is unnecessary and should not be added. If the
  condition originates outside the system, such as broker responses, network
  state, or exchange data, treat it as detect -> flatten -> halt symbol -> trace,
  not as a throw. A throw guarding an internal invariant is an admission of an
  unfixed producer bug; fix the bug.
- Remove emojis from touched production code/log lines, but do not bundle broad
  cosmetic sweeps with runtime fixes.
- Preserve unrelated dirty work. Assume unrecognized changes belong to the
  operator or another agent.
- Treat committed/pushed code and running PM2 state as separate. Do not claim
  the bot process picked up a commit until restart, env, state, and log evidence
  prove it; never restart PM2 without explicit Trey approval. Source:
  `ogz-meta/sessions/session-2026-05-27-active-handoff-runtime-audit.md:5`.
- External static reviewers such as REMIO are read-only leads. Verify every
  finding against the VPS tree before implementation. Source:
  `ogz-meta/sessions/session-2026-05-27-active-handoff-runtime-audit.md:14`.
- Do not stage loose ledger/intake/proposal/backup piles, public backup files,
  or proof-track-record artifacts unless Trey explicitly tasks that cleanup.
  Source: `ogz-meta/sessions/session-2026-05-27-active-handoff-runtime-audit.md:17`.
- Public proof/track-record data must not mislabel execution semantics. If
  generated proof JSON disagrees with raw journals on partial/full close truth,
  hold or revert the generated output and fix the writer/fixture before
  publishing. Source:
  `ogz-meta/sessions/session-2026-06-24-clean-tree-and-exit-audit-handoff.md:83-106,263-285`.
- Public proof publication must also reject account-label/start-balance mismatch,
  impossible drawdown scale, malformed partial flags, and duplicate exit
  timestamps instead of guessing presentation order. Source:
  `ogz-meta/sessions/session-2026-07-07-proof-honesty-and-marketing-lanes.md:9-17,37-44`.
- Public dashboard HTML must never carry `WEBSOCKET_AUTH_TOKEN` or any long-lived
  dashboard WebSocket secret. Dashboard HTML must be no-store on the public
  hostname, missing token config must fail closed, and dashboard-token containment
  requires `npm run scan:secrets`, `npm run test:dashboard-token`, focused tests,
  and Mercury. Source:
  `ogz-meta/sessions/session-2026-06-06-dashboard-ws-token-containment.md`.
- Structural enforcement boxes for Claude, Mercury, and harness policy must fail
  closed, not warn. Forced-read, ignore, task-contract, Warden, and Mercury
  framing gates exist because agents hallucinate or bypass soft rules when not
  boxed. Before applying any policy or hook change that loosens those boxes,
  flag the loophole even if Trey authorized the change. Sources:
  `ogz-meta/sessions/session-2026-06-09-mercury-contracts-and-claude-bridge-RECONSTRUCTED.md:83-89`,
  `ogz-meta/sessions/session-2026-06-10-claude-warden-and-trade-path-hardening-RECONSTRUCTED.md:26-53,177-182`.
- Completed work must not remain local-only. Trey's 2026-09-24 instruction gives
  standing approval to stage, commit, and push completed work within the scope
  he authorized; do not ask again just to deliver that completed change.
  Production changes require actual behavior verification and a clean Mercury
  adversarial review before their atomic commit and push. Completed
  non-production work also gets reviewed, committed atomically, and pushed;
  prose-only rules/docs do not require Mercury. Show the scoped diff first and
  report both the commit and confirmed remote SHA afterward.
  This supersedes the older per-commit approval requirement, not scope or
  evidence requirements. It does not authorize shipping broken or UNVERIFIED
  production work, unrelated dirty files, secrets, or raw private evidence;
  nor does it authorize deployment, history rewrites, or branch changes.
  Explicit local-only/no-push instructions still override this standing rule.
  Source: Trey, 2026-09-24: completed production work gets Mercury-reviewed and
  pushed; non-production work gets pushed too; "stop leaving shit on locval";
  "and the shape is one cahange one atomic comit".
- SessionRouter finalization commits and focused tests do not authorize runtime
  activation. Keep `SESSION_ROUTER_ENABLED=false` until a controlled paper
  rehearsal proves transition-store status, broker REST snapshots, pattern
  handoff target, OHLC fence behavior, trace events, active scope, and
  dashboard/live-report scope, with explicit PM2 env-change approval. Source:
  `ogz-meta/sessions/session-2026-05-31-sessionrouter-finalization-gap-reconciliation.md:161-186`.

## Helper verification isolation

- Tests and native probes must run through `python3 scripts/test-isolated.py -- <command>`.
  `npm test -- <Jest arguments>` and the module smoke/pattern/regression scripts
  already use that launcher. Raw Jest is rejected before test imports.
- The launcher uses a disposable source snapshot, separate filesystem/process/
  network namespaces, no operator environment or credentials, and read-only
  dependencies. Real state, journals, learned banks, PM2 sockets and home are
  not mounted. Missing isolation support stops the helper, never the bot.
- For an untracked probe, put it beneath a `fixtures/` directory and pass its
  repo-relative filename with `--fixture <file>` before `--`. Only explicitly
  supplied fixture files are added beyond the source snapshot. Do not copy
  real state, credentials or learned banks into fixtures.
- Never import trading modules with raw `node`, raw Jest, or an ad hoc shell
  probe on the host. Do not override Jest's isolation setup or add a bypass.
  Explicitly authorized runtime operations and the read-only public dashboard
  token HTTP check are separate from offline helper verification.
- This protects commands inside the sandbox, including child processes. It
  does not revoke operator access or prevent someone with host permissions
  from deliberately bypassing the launcher. Do not claim otherwise.

## Trading-Path Gates

Trey's 2026-11-10 panel instruction supersedes historical judge/challenger roles:
each selected model independently investigates with tools, without other models'
answers in its first request. If outcomes differ, all present their evidence,
receive the same evidence exchange, and cast one equal vote each. No final judge.
Keep the code outcome, tally, agreement, dissent and review completeness separate.
Never use `pass` to mean agreement with a defect. Ties and absent selected votes
remain explicit unresolved/incomplete results. Preserve canonical RAG exclusions.

For changes on the trading/backtest execution path:

- Run Mercury as an independent evidence-based review before commit.
- Ask one specific, neutral question about one behavior per dispatch. A generic
  request to review a whole repair or work summary is not one focused question.
- Trey's 2026-11-23 review framing is: "How does this fail or cost me money in
  production?" Identify the one behavior and source version as context. Require
  a reachable production trigger, consequence and evidence; do not prescribe a
  diagnosis or require a defect to exist.
- Do not supply a diagnosis, preferred fix, expected answer or desired verdict.
  State observations and source identity; let Mercury choose the evidence path,
  examine relevant alternatives, and reach its own conclusion. Require current
  file:line evidence and named gaps. Read the complete answer before proceeding.
- Use `--max-tokens=7750`. Mercury has no default iteration ceiling; use
  `--max-iterations=N` only when Trey explicitly sets a limit for that run.
- For an atomic pre-commit review amid unrelated dirty work, stage only the
  authorized change, capture `candidate=$(git write-tree)`, and pass
  `--review-ref="$candidate" --review-base=HEAD` to Mercury. Record the resolved
  tree IDs and source manifest in the receipt. `--change-path` alone captures
  WORKTREE; it does not isolate the staged candidate. If the Mercury harness
  itself has inherited dirty edits, qualify the exact implementation used too.
  Pinning a source tree identifies the evidence; it does not broaden the question.
  Usage and verification: `ogz-meta/inbox/codex/2026-09-29/mercury-source-identity/`.
- Trey's 2026-11-10 correction retires the generic `Mercury, break my fix.`
  prompt and supersedes the older broad-review wording. Keep relevant producer
  and consumer evidence available without dumping the entire work summary into
  one request or steering Mercury toward the implementer's conclusion.
  See `trai_brain/mercury-bridge/README.md` for usage and a neutral example.
- After an approved push, do not claim Mercury has fresh repo context until
  `node trai_brain/mercury-bridge/indexer.js` succeeds for the pushed code.
  Source: `ogz-meta/sessions/session-2026-06-16-catchup-handoff-and-gap-register.md:141-151`.
- Mercury now has durable run-ledger, compass, rules-as-greps, and Serena AST
  evidence tools. Treat those as routing/evidence surfaces only; current
  file:line proof still wins. Do not add hidden targets or conclusions. Source:
  `ogz-meta/sessions/session-2026-06-27-mercury-deepsearch-substrate.md:16-50,111-121,123-160`.
- `ogz-meta/gates/runs/multi-runtime-latest.json` is expected to update after
  each multi-runtime gate run. If it ever predates the current terminal PASS,
  treat that as a gate bug; use the direct worker report path printed by the
  gate command as proof and open that report summary. Historical stale-pointer incident source:
  `ogz-meta/sessions/session-2026-06-16-catchup-handoff-and-gap-register.md:135-139`.
- The retired TSLA anchor lane is not a current gate and must not be invoked as
  a commit or trading-path requirement.

## Pipeline Discipline

Use the Claudito pipeline when a fix is being authored through the fix queue.
If the pipeline lacks a capability needed to safely process a fix, halt the fix
work, build the pipeline capability, get operator sign-off, then resume.

Do not bypass Mercury, manifest tracking, or commit staging discipline because
a change appears obvious.

## Subagent Alignment

Trey's 2026-11-26 instruction applies to every delegated writer, reader and
reviewer: complete alignment with no corners cut before assigned work begins.
Start with an alignment-only assignment and follow the parent verification
requirements in `ogz-meta/AGENTS.md` under "Subagent Alignment". Inherited
context, a document list, selected excerpts or truncated reads do not establish
completion. The parent owns this check; Trey does not have to remind it.
Every subagent must also read the full current Mercury usage guide at
`trai_brain/mercury-bridge/README.md` and the current Mercury rules before task
work, including agents assigned only to read or review.

## Cold-Start Checklist

1. Check `pwd`, `git branch --show-current`, `git status --short --branch`, and
   recent commits.
2. Read `ogz-meta/AGENTS.md` for the full agent doctrine.
3. If `ogz-meta/claudememories.zip` exists, inspect
   `claudememories/MEMORY.md` inside it and read linked memory files before
   relying on memory-derived rules.
4. Read `ogz-meta/Alignment/README.md`.
5. Read `ogz-meta/Alignment/OGZ-MASTER-ALIGNMENT.md`.
6. Read the newest dated alignment master and verified digest.
7. Read the newest 2-3 session docs or current worklog if the session docs lag.
8. Read the active fix plan or dispatch prompt.
9. Inspect the exact live files touched by the requested task.
10. State any stale, conflicting, or missing context before acting.

## Current Bias

This repo values correctness, auditability, and recoverability over speed.
When a failure can affect trading, backtests, pattern memory, broker state,
or operator trust, fail loudly and preserve evidence.

## OUTPUT ROUTING

Routing law source: `ogz-meta/ROUTING.md`.

Record each logical change in one detailed `CHANGELOG.md` entry: problem, changes, actual verification, review findings and resolution, remaining limitations, and runtime activation status. This is the primary session/mission record under Trey's 2026-10-03 override of Rulings 7 and 7a. Separate accountability packets and duplicate session forms are not required. Link supporting receipts when needed; keep them under `ogz-meta/inbox/<agent>/<YYYY-MM-DD>/`. Preserve existing packets and history. Other output outside assigned mission files still belongs in the inbox.

Inbox to evidence promotion requires a `MANIFEST.md` with source, date, and why kept. `ogz-meta/specs/` is canonical-only and human-promoted. Superseded docs move to `ogz-meta/archive/`, never deleted.
