# Keep package-maintenance PM2 restarts under operator control

December 14, 2026. This is the second, separate part of Trey's automatic-restart
repair. The first part preserves current app state during orderly PM2 shutdown.

The incident's package log identifies an executed `systemctl restart` containing
`pm2-linuxuser.service` at December 13, 06:26 UTC. The APT post-invoke hook runs
needrestart, whose installed base configuration enables automatic service restart
selection in this context. A deliberate bot stop had not prevented this separate
host-maintenance authority from restarting the PM2 daemon.

The [needrestart configuration](../../../../../scripts/needrestart/ogzprime-pm2.conf)
sets the exact `pm2-linuxuser.service` match in `override_rc` to zero. The installed
`/usr/sbin/needrestart:1135-1184` selector keeps that service in its deferred list
instead of executing its restart. Other service candidates remain eligible.
This uses the package's existing configuration mechanism; it does not disable
package installation, remove restart reporting or change app crash recovery.

Updated libraries used by PM2 still require a later deliberate service restart
to take effect. That operational obligation remains visible; this is not a claim
that the running processes load newly installed libraries without restarting.

## Actual verification

[MAINTENANCE-BEHAVIOR.json](MAINTENANCE-BEHAVIOR.json) records the selection loop
read from the installed needrestart executable and evaluated with the current
public base configuration. The service list, invoking cgroup and refusal result
were declared synthetic inputs. No package operation or service restart occurred.

Before the change, `pm2-linuxuser.service`, `pm2-another-user.service` and
`redis-server.service` were selected. Afterward, only `pm2-linuxuser.service` was
deferred; the other two remained selected. The candidate SHA-256 is
`8daf14968febe491c8cfbc305d6ac94cbec35270e191b828d9daa2df7d25e8db`.

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/verify-maintenance.py --fixture ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/maintenance-input.json -- python3 ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/verify-maintenance.py
```

## Boundaries

The rule governs needrestart's normal service selection. An explicit root command,
a package script directly invoking systemctl, a host reboot, PM2 daemon failure or
other restart initiator is not disabled by this rule. The first repair separately
handles deliberate app stops during an orderly daemon restart. Hard power loss,
daemon SIGKILL and an unwritable saved list are not certified by these checks.

[Independent source review](MAINTENANCE-REVIEW.md) found no break in the installed
default selection path. [Installation evidence](MAINTENANCE-ACTIVATION.json)
confirms the root-owned 0644 file and matching hash at 20:38 UTC. Needrestart loads
it on its next invocation; no package operation or service restart was triggered.

[Operator-stop evidence](OPERATOR-STOP.json) records restoring Trey's deliberate
stop of `ogz-prime-v2`. Its normal shutdown reported exitCode 0 and no cleanup
failures. The other three app PIDs/start times stayed unchanged. Both native PM2
main and backup saved lists now contain a stopped bot and online peers. A second
native save was necessary because the first save backed up the older online list.
The two saved simulated paper positions retained their identities and quantities;
no broker flatten, journal deletion or new bot start occurred.
