"""Activate only reviewed, delivered TPO cleanup across canonical roles under Trey's standing approval."""
from pathlib import Path
import datetime, hashlib, json, subprocess

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
receipt_path = packet / 'activation-all.json'
assert not receipt_path.exists(), 'This activation is already recorded'
before = json.loads((packet / 'runtime-before.json').read_text())
sources = json.loads((private / 'before-source.json').read_text())
previous = json.loads((root / 'ogz-meta/inbox/codex/2026-12-24/measurement-learning-activation/source-manifest.json').read_text())
expected = {
    'config/settings.json': 'c17e76cd9688589df057f7fc9338986254eb1bdfee80bbdd2fd91c006c64dc86',
    'core/OgzTpoIntegration.js': 'dabb9afcf466916ad88fdcd98de44adc7e41c99174a9387c39ba22635947f93a',
    'foundation/ConfigLoader.js': '5cc02f58b4e4d7491302d4083a672efee4c79e208e6e466775fea8edfc8fe054',
    'test/ogz-tpo-integration.test.js': '34c51410c47da647e60e4798bccfb8bd882c1089a80967ae08b772b682d0d7b2',
    'test/strategy-orchestrator-pipeline-toggles.test.js': '1b29c8151ecc41113f9d5b248e129cf8584e8fa4592c96057dbe96884cb22f0e',
}
assert set(sources) == set(previous)
assert {name: value for name, value in sources.items() if previous[name] != value} == expected
for name, value in sources.items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == value, name
for name, value in before['configHashes'].items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == value, name
assert hashlib.sha256((root / '.env').read_bytes()).hexdigest() == before['credentialFileSha256']
head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
remote = subprocess.check_output(['git', 'ls-remote', 'origin', 'refs/heads/codex/archive-legacy-env'], cwd=root, text=True).split()[0]
assert head == remote == before['head']
assert not subprocess.check_output(['git', 'status', '--porcelain', '--untracked-files=no'], cwd=root, text=True).strip()
for name, digest in expected.items():
    assert hashlib.sha256(subprocess.check_output(['git', 'show', f'HEAD:{name}'], cwd=root)).hexdigest() == digest
internals = json.loads((root / 'config/internals.json').read_text())
settings = json.loads((root / 'config/settings.json').read_text())
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'
assert settings['launchProfiles']['paper']['mode'] == 'paper'
assert settings['launchProfiles']['paper']['confirmLive'] is False
launch = {**internals['deployment']['pm2']['launchEnvironment'], 'PM2_HOME': internals['services']['supervisor']['pm2Home']}
assert Path(launch['PM2_HOME'], 'rpc.sock').exists()
state = (root / 'data/state-paper.json').read_bytes()
assert all(trade['executionMode'] == 'paper' for _, trade in json.loads(state)['activeTrades'])
argv = ['pm2', 'restart', 'ecosystem.config.js', '--only', 'ogz-supervisor,ogz-websocket,ogz-stripe,ogz-prime-v2', '--update-env']
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
result = subprocess.run(argv, cwd=root, env=launch, text=True, capture_output=True, timeout=45)
output = private / 'activation-all.log'
output.write_text(result.stdout + result.stderr)
output.chmod(0o600)
receipt = {
    'argv': argv, 'startedAt': started,
    'completedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'sourceCommit': head, 'remoteCommit': remote, 'exitCode': result.returncode,
    'reviewedSourceHashes': expected,
    'stateBeforeSha256': hashlib.sha256(state).hexdigest(),
    'sourceManifestSha256': hashlib.sha256((private / 'before-source.json').read_bytes()).hexdigest(),
    'stdoutAndStderrSha256': hashlib.sha256(output.read_bytes()).hexdigest(),
    'purpose': 'Load reviewed TPO cleanup and refresh shared canonical configuration snapshots; verify actual customer settings',
    'authorization': 'Trey standing necessary paper restart and observed-verification approval',
}
receipt_path.write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
raise SystemExit(result.returncode)
