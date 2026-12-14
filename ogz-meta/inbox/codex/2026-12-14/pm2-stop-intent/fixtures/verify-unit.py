import json
import pathlib
import subprocess
import tempfile

marker = pathlib.Path('/run/ogz-helper-isolation.json')
assert marker.is_file(), 'Mandatory isolation marker absent'
payload = json.loads(pathlib.Path(__file__).with_name('unit-input.json').read_text())
with tempfile.TemporaryDirectory(prefix='pm2-unit-') as scratch:
    unit = pathlib.Path(scratch) / 'pm2-linuxuser.service'
    unit.write_text('[Unit]\nDescription=Disposable PM2 unit syntax check\n'
                    '[Service]\nType=forking\nUser=linuxuser\n'
                    'Environment=PM2_HOME=/tmp/disposable-pm2\n'
                    'PIDFile=/tmp/disposable-pm2/pm2.pid\n'
                    'Restart=on-failure\n'
                    'ExecStart=/usr/local/lib/node_modules/pm2/bin/pm2 resurrect\n'
                    'ExecStop=/usr/local/lib/node_modules/pm2/bin/pm2 kill\n')
    directory = pathlib.Path(str(unit) + '.d')
    directory.mkdir()
    (directory / '10-preserve-stop-intent.conf').write_text(payload['dropin'])
    result = subprocess.run(['systemd-analyze', '--man=no', 'verify', str(unit)],
                            capture_output=True, text=True, timeout=20)
    print(json.dumps({'exit_code': result.returncode, 'stdout': result.stdout,
                      'stderr': result.stderr,
                      'scope': 'Installed systemd parser, representative disposable unit plus exact proposed drop-in; no service started.'}, indent=2))
    assert result.returncode == 0, 'systemd unit verification failed'
