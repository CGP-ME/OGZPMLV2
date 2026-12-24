"""One authorized paper-bot activation after the reviewed source is pushed."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
before = json.loads((packet / 'runtime-before.json').read_text())
initial = json.loads((packet / 'runtime-preflight.json').read_text())
sources = json.loads((private / 'before-source.json').read_text())
initial_sources = json.loads((private / 'preflight-source.json').read_text())
expected = {
    'public/js/panels/configuration-settings.js': '11ac23938315a81693ab16b7eb2723f73d153c266a46d170d98d9b6d656983d6',
    'core/StateManager.js': '40a2f7b7464b3793fb368353ba3aeb69820abf6a33f0cca3302b866f7812db23',
    'public/js/panels/size-preview.js': '17f5fab7b1053b0eca68d7dcc658abde0789f90aaef56a9950a68018f2ac3701',
}
assert not (packet / 'activation-command.json').exists(), 'Activation already recorded'
changed = {name: value for name, value in sources.items() if initial_sources[name] != value}
assert changed == expected, 'Unexpected source change since task preflight'
for name, value in sources.items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == value, name
assert initial['configHashes'] == before['configHashes']
assert initial['credentialFileSha256'] == before['credentialFileSha256']
head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
remote = subprocess.check_output(['git', 'ls-remote', 'origin', 'refs/heads/codex/archive-legacy-env'], cwd=root, text=True).split()[0]
assert head == remote == before['head']
assert not subprocess.check_output(['git', 'status', '--porcelain', '--untracked-files=no'], cwd=root, text=True).strip()
internals = json.loads((root / 'config/internals.json').read_text())
settings = json.loads((root / 'config/settings.json').read_text())
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'
assert settings['launchProfiles']['paper']['mode'] == 'paper'
assert settings['launchProfiles']['paper']['confirmLive'] is False
launch = {**internals['deployment']['pm2']['launchEnvironment'],
          'PM2_HOME': internals['services']['supervisor']['pm2Home']}
assert Path(launch['PM2_HOME'], 'rpc.sock').exists()
state = (root / 'data/state-paper.json').read_bytes()
assert all(trade['executionMode'] == 'paper' for _, trade in json.loads(state)['activeTrades'])
argv = ['pm2', 'restart', 'ecosystem.config.js', '--only', 'ogz-prime-v2', '--update-env']
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
result = subprocess.run(argv, cwd=root, env=launch, text=True, capture_output=True, timeout=45)
output = private / 'activation-command.log'
output.write_text(result.stdout + result.stderr)
output.chmod(0o600)
receipt = {
    'argv': argv, 'startedAt': started,
    'completedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'sourceCommit': head, 'remoteCommit': remote, 'exitCode': result.returncode,
    'stateBeforeSha256': hashlib.sha256(state).hexdigest(),
    'sourceManifestSha256': hashlib.sha256((private / 'before-source.json').read_bytes()).hexdigest(),
    'stdoutAndStderrSha256': hashlib.sha256(output.read_bytes()).hexdigest(),
    'authorizedSourceChanges': changed,
    'authorization': 'Trey standing approval for necessary reviewed paper restart and environment reload, followed by actual verification',
}
(packet / 'activation-command.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
raise SystemExit(result.returncode)
