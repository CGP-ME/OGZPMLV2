# Independent Astra review — orderly PM2 shutdown

December 14, 2026. Reviewer: `astra_restart_review`, Astra Max. Mercury was not
called; this uses Trey's standing clean-Astra exception while Mercury is unavailable.

The reviewer completed alignment before release. Parent checked current governing
hashes and actual conversation tool-output coverage, including doctrine/rulings,
the masters/digest, Mercury rules/guide/config, registers and the exported memory
index with all 50 linked files. The mandatory catalog and a changelog heading had
exposed the earlier OS-maintenance attribution. That exposure was disclosed; the
reviewer did not read the incident report, implementation receipts, fixtures,
changelog body or other review answers. This was an independent source investigation,
not a claim of perfect blinding.

The one question was how the proposed stop configuration can fail or cost money
when a deliberately stopped app and an online app are present across an orderly
service restart. Candidate tree `a76a6660fc24c501eb41a271ee286e1af674f2a4`, base
`f6e0b8bd9bd599f409919c1d6b3594f73aa3525b`; candidate SHA-256
`f87297a80ee6072389d0277262e0044d5014d765debaf9566fe868dc410ecf80`.

**Outcome: no_break_found within the orderly-restart behavior, conditional on
successful snapshot persistence/readback.** The reviewer traced the installed
systemd semantics and PM2 7.0.3 implementation:

- Clearing `ExecStop` and using mixed termination signals the daemon first.
- `Daemon.js:325-363` calls `dumpProcessList` before child deletion.
- `God/ActionMethods.js:127-198` keeps `pm2_env.status` in the snapshot and removes
  `instances`/`pm_id`, so restored entries reach the intended `prepare` branch.
- `API/Startup.js:572-627` reads the snapshot; `God.js:109-135` registers stopped
  entries without executing them and executes eligible online entries.
- `God.js:419-513` retains existing app-crash recovery. Current bot supervisor
  recovery is advisory, rather than authority to restart the deliberately stopped bot.

The reviewer checked the original CLI-kill path, group-wide initial signaling and
save-after-stop ordering as relevant alternatives. None replaces the candidate's
save-before-delete ordering. No production service restart or test was performed
by the reviewer; loaded host configuration was still the original unit then.

## Material limit retained

Stock PM2 can catch a dump write failure, keep/restore an older dump or backup and
continue shutting down. A later resurrect can therefore restore stale states.
Evidence: `God/ActionMethods.js:157-183`, `Daemon.js:344` and
`API/Startup.js:572-590`. An unwritable dump is a reachable external failure, but
the review did not find that condition on this host. The correction neither adds
that behavior nor repairs PM2's general persistence implementation. The parent
accepted the bounded source conclusion together with actual before/after behavior
receipts and preserves this limit rather than claiming unconditional protection.

Abrupt power loss/SIGKILL, external start commands and the separate maintenance
selector were not certified by this review. No source changes were requested.
