# OGZ Alignment Entry Point

This folder is the cold-start doorway for an AI agent entering OGZPMLV2.

It is not, by itself, the source of truth. The source of truth is live repo state verified in the current session. These docs tell you what to read, what to distrust, and how to become useful without inventing project state.

## Required repair workflow — Trey, December 24, 2026 (UTC)

Read [Carry an agreed repair through to observed completion](../AGENTS.md#carry-an-agreed-repair-through-to-observed-completion)
before work or delegation. Keep Trey's existing decisions and every original
requirement in the [current disposition](../inbox/codex/2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md).
The coordinator carries authorized work through reproduction, owner correction,
affected-family verification, independent review, atomic delivery and observation
on the actual running/customer surface. Technical choices within the agreement
belong to the executor. Changes to scope, intended behavior, requirements or the
deliverable require Trey's decision first; keep unaffected work moving. The linked
workflow uses the completed settings/sizing repair and its honest limits as the
example, not as blanket acceptance of the bot.

## Delivery instruction — reaffirmed by Trey, 2026-11-09

"when you get done with your work and its verified you push it periood"

Completed, verified work within Trey's authorized scope must be recorded in
`CHANGELOG.md`, committed as one logical change, and pushed immediately. Verify
the remote commit and report it. Do not leave completed work in a dirty tree or
ask again for permission to deliver it. Preserve unrelated edits; source review,
verification and separate runtime-activation requirements still apply. This
reaffirms the standing delivery instruction in `AGENTS.md` and
`ogz-meta/AGENTS.md`.

Trey selected `codex/archive-legacy-env` for the current recovery on 2026-11-09,
superseding the older `astra-era` branch reference. Verify the checkout before
delivery; do not switch branches or include unrelated work implicitly.

**Next branch checkpoint — reaffirmed by Trey, 2026-12-15:** Once Stop 3 is
closed with its verification and delivery complete, create and switch to the
user-named branch `astra-lastwalk` before parameter-calibration backtesting.
Until that checkpoint, continue on `codex/archive-legacy-env`. This is Trey's
explicit conditional branch instruction; preserve unrelated work and use no
worktree. The [Stop 3 inventory](../inbox/codex/2026-12-15/stop3-whole-review/README.md)
records the remaining closeout work.

## Plumbing before parameter tuning — Trey, 2026-12-09

For the remaining authorized walk work, build the selectable mechanism and use
explicitly labeled provisional configuration values where a new numeric control
needs a value. Verify its actual effect; choose profitable numbers later through
backtesting. This is not permission to replace existing trading settings, invent
missing market/broker data, hide an override, or claim a placeholder is calibrated.
Keep the configuration owner and its actual downstream effects in the receipts.
The [strategy entry scaffold](../inbox/codex/2026-12-09/strategy-entry-scaffolding/README.md)
records the first implementation of this instruction.

Trey requested a [running provisional-values register](../inbox/codex/2026-12-10/provisional-values-register/README.md)
on December 10. Read its maintenance instructions at startup and keep it current
within each relevant authorized change. Record the exact value, owner, downstream
effect, customer control and evidence still needed to replace it. A working mechanism
does not make its number calibrated. Keep provisional labels visible and preserve
the old value and supporting receipts when an owner-specific value is later chosen.

**Reaffirmed December 16:** The customer must be able to choose supported entry,
exit, confidence, confirmation and sizing/boost values through the intended control
surface. The walk establishes that the selected value reaches its actual owner,
changes the intended mechanism and is explained truthfully; it does not choose
profitable values. A hardcoded trading value, ineffective setting or missing
customer control is unfinished plumbing, not a calibration question. Keep those
gaps in the same values register. Existing operator/risk settings and broker facts
must not be silently replaced by generic numbers. When runtime verification was
requested, finish activation and observe the affected behavior under the existing
authorization; absence of an error or PM2 online status alone is not proof.

## Running observability catalog — Trey, 2026-12-08

Read the maintenance instructions in the [bot observability catalog](../inbox/codex/2026-12-08/bot-observability-catalog/README.md)
when starting work. Trey requested a running list of what the bot lets someone
know by observing it, including the paths we use to establish the truth during
the walk. The list is intended to support a future customer docsheet or website.

Keep that same catalog current within each relevant authorized task: what question
can be answered, which producer and consumer supply the answer, where it can be
inspected, what dated/source-scoped evidence proves it, and what remains unknown.
Add newly verified capabilities and correct or retire disproven claims without
erasing their evidence. Preserve the distinction between source inspection,
isolated/replay behavior, natural paper operation and actual customer-visible
delivery. Missing evidence is not a zero or a passing result. Existing evidence
does not automatically certify a newer build.

Do not turn this maintenance instruction into a separate whole-repo audit,
instrumentation project or public publication. The detailed changelog remains the
primary change record; the catalog links to supporting receipts rather than
duplicating raw logs, private account data or entire verification packets.

## Cold-Start Order

Mercury usage correction from Trey, 2026-11-10: retire the generic
`Mercury, break my fix.` prompt. Ask one specific, neutral question per dispatch,
provide observations without a diagnosis or desired verdict, and let Mercury
choose its evidence and conclusion. Read the complete answer before the next
question. The current usage guide is `trai_brain/mercury-bridge/README.md`;
this instruction supersedes historical broad-review wording in older records.

Trey's 2026-11-23 code-review framing is: "How does this fail or cost me money in
production?" State the one behavior under review and its source identity. Require
a reachable production trigger, consequence and evidence, while preserving
Mercury's independent conclusion and the one-question rule.

Trey's further 2026-11-10 correction: Mercury, Astra and Fable are independent
tool-enabled peers. When their conclusions differ, all bring their evidence and
vote equally after receiving the same evidence. There is no final judge.
Preserve dissent, incomplete reviews and exact model identity. Agreement with a
defect must stay a defect in the headline; `pass` cannot mean agreement. Existing
RAG exclusions for noncanonical documents and exchanged packets remain intact.

On 2026-11-11 Trey replaced the Fable seat with Opus because his subscription
cannot run Fable. The seat pins `claude-opus-5-5` through Claude Code, with the
same read-only tools and identity checks. `fable` remains its compatibility ID;
current provider receipts identify Opus, and historical receipts stay unchanged.

Before answering questions or touching files, walk this path:

0. Apply the Fourth Shape before any throw doctrine is used:
   - Enumerate every code path that could trigger the throw, with file:line for each producer.
   - Fix each producer so the invalid state cannot occur.
   - If the condition is impossible after producer fixes, do not add the throw.
   - If the condition originates outside the system, such as broker responses,
     network state, or exchange data, handle it as detect -> flatten -> halt
     symbol -> trace, not as a throw.
   - A throw guarding an internal invariant is an admission of an unfixed producer bug.

1. Run the live-state check:

```bash
pwd
git branch --show-current
git log --oneline -8
git status --short --branch
git stash list
```

2. Read `ogz-meta/Alignment/OGZ-MASTER-ALIGNMENT.md`.

This is the doctrine/cold-start behavior brief. It tells you how to avoid the project's known AI failure modes.

Read ogz-meta/Alignment/TREY-RULINGS.md — standing rulings; the doctrine file wins on conflict, the newest dated ruling wins between rulings.

3. Read the newest dated master alignment file.

As of this folder, that is `ogz-meta/Alignment/OGZ-MASTER-ALIGNMENT-2026-05-19.md`. Treat it as a dated state snapshot, not live truth.

4. Read the verified digest, not the stale digest.

Use `ogz-meta/Alignment/OGZ-DIGEST-2026-05-19-VERIFIED.md`. Do not use `OGZ-DIGEST-2026-05-19.md` as canonical unless you are doing archaeology and explicitly mark it unverified.

5. Read the newest session forms.

```bash
ls -t ogz-meta/sessions/ | head -5
```

Read those session docs newest-to-oldest until you can explain the current work queue, current branch posture, dirty tree, stashes, Mercury state, and what is blocked.

For daily alignment maintenance runs, also inventory session/report/form candidates across all of `ogz-meta/`, not only `ogz-meta/sessions/`:

```bash
rg --files ogz-meta | rg '(^|/)(SESSION-|session-|CODEX-WORKLOG-|session-form).*\.(json|md)$|(^|/)session-form\.js$'
```

Inspect those candidates newest-first by file mtime. Treat ledger handoffs and ledger session forms as leads only unless current session docs, alignment docs, live code, or explicit operator direction corroborate them.

6. Read the current multi-runtime gate posture.

```bash
node ogz-meta/gates/multi-runtime-gate-runner.js --list
cat ogz-meta/gates/runs/multi-runtime-latest.json
```

The retired TSLA anchor lane is not a current trading-path gate. Use current
focused receipts plus adversarial Mercury proof for hot-path work.

Maintenance caveat 2026-06-16: `multi-runtime-latest.json` once lagged a fresh
terminal PASS. The gate runner is expected to update that pointer after each
run. If it ever predates the current terminal PASS, treat that as a gate bug;
use the direct worker report path printed by the gate command as proof and open
the report summary (`ogz-meta/sessions/session-2026-06-16-catchup-handoff-and-gap-register.md:135-139`).

7. Read the active fix queue.

```bash
rg -n "^### Fix|Status:|BROKEN|HALF-FIXED|UNFIXED|FIXED" ogz-meta/ledger/OGZPMLV2-FIX-SPEC-BY-MODULE.md
```

8. Read the law and safety docs.

```bash
cat CLAUDE.md
cat ogz-meta/04_guardrails-and-rules.md
cat ogz-meta/05_landmines-and-gotchas.md
```

9. Verify Mercury's indexed paths before citing Mercury coverage.

```bash
cat trai_brain/mercury-bridge/config.js
```

Also inspect current Mercury run-ledger/compass/substrate notes when the task
depends on Mercury behavior or answer quality. The 2026-06-27 substrate handoff
records durable run-ledger support, rules-as-greps, Serena AST evidence tools,
and the constraint that RAG, traces, compasses, and rules are evidence surfaces,
not replacements for current file:line proof.

10. Only then read the live code for the module you are touching.

No doc, digest, session form, or chat transcript outranks the live file.

## Canonical Use

- `OGZ-MASTER-ALIGNMENT.md` = how a cold agent must behave.
- `OGZ-MASTER-ALIGNMENT-YYYY-MM-DD.md` = dated state snapshot.
- `OGZ-DIGEST-YYYY-MM-DD-VERIFIED.md` = verified transcript digest.
- `OGZ-DIGEST-YYYY-MM-DD.md` without `VERIFIED` = non-canonical starter material unless re-verified.
- `ogz-meta/sessions/` = current-state chain.
- `ogz-meta/gates/multi-runtime-gate-runner.js` + latest gate report from the current command = multi-runtime gate source.
- `ogz-meta/ledger/OGZPMLV2-FIX-SPEC-BY-MODULE.md` = fix queue source.

## Maintenance Automation

A VPS cron job runs `ogz-meta/automation/daily-alignment-maintenance.sh` daily at 09:17 UTC. It launches Codex non-interactively with `ogz-meta/automation/daily-alignment-maintenance-prompt.md` to scan new session reports/forms, durable Claude memory/rule sources, and this Alignment folder for cold-start drift.

Outputs live under `ogz-meta/cognition-history/alignment-maintenance/`. The job is doc-only: it uses append-only session reports/forms as evidence to keep pivotal mutable prompt/alignment docs relevant when evidence is current and target files are clean. It does not commit, push, touch production paths, restart services, run backtests, or force conflicted rule changes into canonical docs.

## Required Exit Check

Before reporting that you are "caught up," you must be able to state:

- Current branch and last pushed commit.
- Dirty tracked files and untracked file classes.
- Stashes and their labels.
- Current multi-runtime gate posture.
- Whether Mercury was recently reindexed or needs reindex.
- Active runtime blockers.
- Active pipeline/doc/cleanup work.
- The exact live files you opened for the task at hand.

If you cannot state those from commands run in this session, you are not aligned yet.
