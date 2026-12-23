"""Execute Trey's authorized paper activation of the reviewed current batch."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
before = json.loads((packet / 'runtime-before.json').read_text())
sources = json.loads((private / 'before-source.json').read_text())
assert not (packet / 'activation-command.json').exists(), 'An activation is already recorded'
for name, expected in sources.items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == expected, name
head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
remote = subprocess.check_output(['git', 'ls-remote', '--heads', 'origin', 'codex/archive-legacy-env'],
                                 cwd=root, text=True).split()[0]
assert head == remote == before['head']
assert not subprocess.check_output(['git', 'diff', '--cached', '--name-only'], cwd=root, text=True).strip()
internals = json.loads((root / 'config/internals.json').read_text())
settings = json.loads((root / 'config/settings.json').read_text())
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'
assert settings['launchProfiles']['paper']['mode'] == 'paper'
assert settings['launchProfiles']['paper']['confirmLive'] is False
env = {**internals['deployment']['pm2']['launchEnvironment'],
       'PM2_HOME': internals['services']['supervisor']['pm2Home']}
assert Path(env['PM2_HOME'], 'rpc.sock').exists()
state = (root / 'data/state-paper.json').read_bytes()
for _, trade in json.loads(state)['activeTrades']:
    assert trade['executionMode'] == 'paper'
saved = private / 'activation-start-state.json'
saved.write_bytes(state)
saved.chmod(0o600)
argv = ['pm2', 'restart', 'ecosystem.config.js', '--update-env']
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
result = subprocess.run(argv, cwd=root, env=env, text=True, capture_output=True, timeout=90)
output = private / 'activation-command.log'
output.write_text(result.stdout + result.stderr)
output.chmod(0o600)
receipt = {'argv': argv, 'startedAt': started,
           'completedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'sourceCommit': head, 'remoteCommit': remote, 'exitCode': result.returncode,
           'stateBeforeSha256': hashlib.sha256(state).hexdigest(),
           'stdoutAndStderrSha256': hashlib.sha256(output.read_bytes()).hexdigest(),
           'sourceManifestSha256': hashlib.sha256((private / 'before-source.json').read_bytes()).hexdigest(),
           'authorization': 'Trey standing authorization for necessary reviewed paper restarts and environment reloads in this repair list'}
(packet / 'activation-command.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
raise SystemExit(result.returncode)
