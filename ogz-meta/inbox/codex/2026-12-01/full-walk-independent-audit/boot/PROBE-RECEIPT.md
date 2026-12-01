# Isolated research demonstrations

No PM2 command, broker/provider request, real state, credential file or learned bank was used. Each application import was behind `scripts/test-isolated.py` and `test/helpers/require-isolation.cjs`, in a disposable source snapshot with different mount/network/PID namespaces and synthetic credentials/state. This is bounded behavioral evidence, not live acceptance.

Initial command:

```
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/boot/fixtures/boot-probes.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/boot/fixtures/boot-probes.cjs
```

Initial fixture SHA256 `0777b57c1e41f3ee6bb321c3a943688c4763638055ce61aa66a70ae0e23db3a9`. Full retained output: `probe-output.log`, SHA256 `4eaf3871ae61bd24db8ecec8b224fe94060aaccbe19a0761b5d1dd9432b2f7ba`. Overall exit 1 because the research fixture incorrectly called the receipt field `settingsRevision`; the actual API uses `settings`. This was a fixture error, not a production defect. It was corrected only in the inbox fixture. The three independent child scenarios completed with exit 0:

- Actual StateManager rewrote a synthetic persisted row with a retired `recoveryMode` field before an actual SingletonLock refused the simulated incumbent owner. The incumbent lock remained intact. This exercises the real methods in the runner's source order; it does not instantiate the entire runner.
- Actual supervisor factories, with all `child_process.execFile` calls intercepted, each requested a restart of the same stopped relay. The PM2-process factory skipped restart after a fresh synthetic `online` status; the SSL-health factory still requested a restart. An online bot received `HEALTHY` without any application readiness evidence. The private SSL factory was exported only in memory; its production body was unchanged. State-machine timing and live PM2 behavior were not exercised.
- A minimal synthetic tree containing only the current CI YAML matched its own `git reset --hard` prohibition text. This verifies that the first gate rejects the workflow itself.

Only the failed configuration scenario was rerun:

```
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/boot/fixtures/boot-probes.cjs -- node ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/boot/fixtures/boot-probes.cjs configuration
```

`probe-configuration-corrected.log` records exit 0. Observed: launch stays paper despite synthetic ambient LIVE_TRADING; ambient tuning and credential values do not override canonical settings/private dotenv; nested snapshot objects are frozen; a valid TRAI temperature save changes disk and cached snapshot; stale revision is rejected; supervisor/checkout role snapshots exclude broker credentials; RuntimeAuditSink redacts a bound synthetic credential. There are 1,397 declared editable fields in 21 top-level domains; their type/effect/source metadata is retained in `hot-setting-inventory.json`. Declared effect labels do not prove every individual consumer applies each field correctly.

No repeated passing scenario or broad test suite was run. No application implementation was changed. Host source identities are rechecked at report freeze.
