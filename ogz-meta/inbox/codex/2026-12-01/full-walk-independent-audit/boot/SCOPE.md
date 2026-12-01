# Boot, configuration, operations and process ownership: discovery scope

Independent research authorized by parent after full alignment on 2026-12-01. Current source is the starting point. Prior technical narratives and peer reports remain unread until freeze. No production edits or runtime operations.

Coverage obligations:

1. Package, shell, direct runner, PM2, Docker, deploy, CI, debugger and retained launch routes.
2. Canonical settings/internals producers, profiles, environment and secret provenance, validation, normalization, redaction, process cache and reload consumers.
3. Service topology and role-specific dependencies: bot, relay/server, checkout, supervisor, inference/broker interfaces.
4. Singleton acquisition, identity, stale owner, concurrent start, release and reclaim behavior.
5. Boot ordering and readiness: config, state, identity, data, broker, session, strategy, listeners, periodic work, operator visibility.
6. Paper-on-boot, explicit live transition, account/profile boundaries and multi-instance boundaries.
7. Intentional stop, failure, restart, process death, recovery, bot-owned exposure and flattening ownership.
8. Deployment/build/dependency contract, packaging, retained alternatives/orphans, backup/restore ownership and operator receipts.
9. Correct behavior, reachable defects, counterevidence, root-cause remedy proposals and unresolved policy/runtime boundaries.

Initial candidate inventory is in `initial-candidate-inventory.json`; it is a filename-discovery inventory, not a claim that every candidate was read or is active. Actual source text ranges and exact worktree-versus-HEAD identities are recorded in `source-reads.jsonl` as research proceeds. Full frozen report will distinguish examined and unexamined paths.

Additional technical exposure during initial filename census: a broad `git ls-files` name glob matched historical report paths and emitted truncated filename-only output. No matched report content was read. Subsequent discovery excludes historical/doc paths before output.
