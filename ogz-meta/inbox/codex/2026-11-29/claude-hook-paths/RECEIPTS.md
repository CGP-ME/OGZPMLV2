# Claude hook path repair — 2026-11-29

Only `.claude/settings.json` changes executable behavior: all eight existing hook bindings use Claude's project-root placeholder and exec-form arguments. Events, matchers, handler names and enforcement code are unchanged. The original relative commands are retained in [before.json](before.json); the delivered commands are in [after.json](after.json). Both files pin the observed source hashes.

The before observation ran against settings at `14287e3184f616ee4bcd9a70bcc938101f22bac7`. The after observation ran with the proposed settings edit; every other observed source hash matched. The installed Claude Code reports version `2.1.332`. The change follows the official [script-path and exec-form contract](https://code.claude.com/docs/en/hooks#reference-scripts-by-path).

| Actual observation | Before, repo root | Before, `ogz-meta/Alignment` | After, both directories |
| --- | --- | --- | --- |
| Bridge entry point | Reached handlers | Node exited 1 with `MODULE_NOT_FOUND` | Reached the same handlers |
| Pipeline hook | Protected edit blocked, exit 2 | Script not found, exit 127 | Protected edit blocked, exit 2 |
| Ignore and self-edit policy | Violations blocked | Handlers never reached | Violations blocked |
| Forced-read and recording | Read prerequisite and ledgers worked | No read/edit ledger entries | Same prerequisite; both sessions recorded at project root |
| Warden finish decision | Unchanged source allowed; changed source without proof blocked | Warden never reached | Same allow/block decisions; missing identity also blocked |

Verification invoked the configured commands, supplied synthetic hook payloads, inspected their complete stdout/stderr and read the resulting disposable session ledgers. Warden used a temporary Git repository inside the isolated source snapshot, containing one copied source file; the fixture altered that copy only to exercise the missing-proof decision. No trading module was imported or executed.

Commands used before and after the settings edit:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-29/claude-hook-paths/fixtures/observe-hooks.py -- python3 ogz-meta/inbox/codex/2026-11-29/claude-hook-paths/fixtures/observe-hooks.py --phase before
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-11-29/claude-hook-paths/fixtures/observe-hooks.py -- python3 ogz-meta/inbox/codex/2026-11-29/claude-hook-paths/fixtures/observe-hooks.py --phase after
```

Each invocation exited 0 after confirming its stated observation: the original nested-directory failure, then restored behavior. Full stdout is in the corresponding JSON receipt; launcher stderr is in `before-stderr.log` and `after-stderr.log`. Replaying `before` requires the pre-change settings; it is deliberately not a success expectation for the repaired settings.

Review: the author checked the complete settings diff, compared every event/matcher/handler and all remaining settings fields, inspected the observed allow/block decisions and ledger destinations, and verified unchanged enforcement-source hashes. This is developer-tooling verification, not an independent panel verdict or a trading-path review.

Limits: the fixture expands the documented project-root placeholder and invokes the actual commands directly. It does not run a Claude model turn or prove a particular open client has reloaded settings. No user/session trust approval, paid provider call, host Claude ledger, bot source, trading config, PM2 process, journal, position or learned bank was changed. Existing handler semantics, unrelated hook failure classes and the financial-halt recovery work are not certified by this path repair.
