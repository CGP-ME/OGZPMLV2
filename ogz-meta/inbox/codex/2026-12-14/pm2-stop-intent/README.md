# Preserve operator stop intent across an orderly PM2 service restart

December 14, 2026. Authorized by Trey after the unattended restart investigation.
This repair changes the host's PM2 service shutdown configuration. It does not
change the trading bot, its supervisor, its journals or its crash-recovery policy.

## Cause and repair

The generated systemd unit runs `pm2 kill` as its stop command. Installed PM2
7.0.3's `lib/API.js:629-652` deletes its managed process list before stopping the
daemon. Its normal daemon shutdown handler can therefore no longer save the
current per-app stopped/running states. The existing `pm2 resurrect` start command
then reads the older saved list.

The installed [six-line systemd drop-in](../../../../../scripts/systemd/pm2-linuxuser.service.d/10-preserve-stop-intent.conf)
clears that stop command and uses `KillMode=mixed`, `KillSignal=SIGTERM`.
Systemd signals the main PM2 daemon first. Installed `lib/Daemon.js:325-363`
saves the current process list before stopping children. `lib/God.js:109-135`
registers a restored stopped app without launching it. The existing 90-second
systemd stop timeout and final process-group cleanup remain in effect. The
[systemd kill documentation](https://www.freedesktop.org/software/systemd/man/latest/systemd.kill.html)
describes the main-process-first behavior of `mixed`.

This fixes the shutdown producer rather than adding a bot wrapper, a second
supervisor or a late restart veto. The separate [package-maintenance restart
decision](MAINTENANCE.md) is a distinct change and has its own receipt.

## What actually ran

[BEHAVIOR.json](BEHAVIOR.json) records installed PM2 managing disposable quiet
apps in the mandatory isolation launcher. No real PM2 home, credentials, bot,
saved trading state or journals were mounted.

| Scenario | Observed result |
| --- | --- |
| Save two running apps, stop one, use the existing CLI kill path, resurrect | Both apps launch: original failure reproduced. |
| Same starting state, use daemon SIGTERM, resurrect | The stopped app remains stopped with PID 0; the running peer returns. |
| Kill only the disposable running peer | PM2 restarts it; the deliberately stopped app stays stopped. |
| Stop all disposable apps, shut down gracefully, resurrect | Both remain stopped with PID 0. |

[UNIT-VERIFICATION.json](UNIT-VERIFICATION.json) records the installed systemd
parser accepting a representative disposable unit with the exact drop-in bytes.
It also retains three rejected setup attempts; none changed production or relaxed
isolation. The permitted JSON fixture carries the exact configuration and hash.

Reproduce only through isolation:

```sh
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/pm2-stop-intent.cjs -- node ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/pm2-stop-intent.cjs
python3 scripts/test-isolated.py --fixture ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/verify-unit.py --fixture ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/unit-input.json -- python3 ogz-meta/inbox/codex/2026-12-14/pm2-stop-intent/fixtures/verify-unit.py
```

## Source identity and limits

[SOURCE-IDENTITY.json](SOURCE-IDENTITY.json) identifies the installed unit, PM2
source, candidate, isolation launcher and nine preserved inherited technical
files. The source review candidate is tree
`a76a6660fc24c501eb41a271ee286e1af674f2a4`, based on
`f6e0b8bd9bd599f409919c1d6b3594f73aa3525b`.

The behavior proof covers orderly daemon shutdown with a writable saved-list
location. It does not prove power-loss durability, recovery after SIGKILL of the
PM2 daemon, disk/write failure, an empty/deleted process list, cluster mode or an
actual host reboot. Installed PM2's existing save-error handling remains outside
this correction. An explicit operator stop should still be followed by `pm2 save`
when its state must survive an abrupt host failure.

[Independent Astra review](REVIEW.md) found no break within that stated contract.
[Host installation](ACTIVATION.json) at 20:34 UTC confirms the matching installed
hash, `KillMode=mixed`, SIGTERM and an empty ExecStop command array read directly
from systemd's D-Bus property. The daemon and all four app PIDs/start times were
unchanged. Two receipt-format attempts failed because systemctl omitted the empty
array; their correction is retained in the receipt. The installation itself ran
once. Systemd configuration was reloaded; no production service restart was run.
