"""Activate reviewed coordinate-matching repair in the canonical paper services under Trey's standing approval."""
from pathlib import Path
import datetime, hashlib, json, subprocess

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parent.parent / 'runtime'
private = packet / 'private'
receipt_path = packet / 'activation.json'
assert not receipt_path.exists(), 'This activation is already recorded'
before = json.loads((packet / 'runtime-before.json').read_text())
sources = json.loads((private / 'before-source.json').read_text())
previous = json.loads((root / 'ogz-meta/inbox/codex/2027-01-01/learning-save-status/runtime/source-manifest.json').read_text())
identity = json.loads((packet.parent / 'candidate-source.json').read_text())
changed = ['core/UnifiedPatternMemory.js', 'core/TRAIDecisionModule.js', 'foundation/ConfigLoader.js', 'config/internals.json']
expected = {name: identity['files'][name] for name in changed}
assert set(sources) == set(previous)
assert {name: value for name, value in sources.items() if previous[name] != value} == {name: value for name, value in expected.items() if name in sources}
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
assert (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(before['capturedAt'])).total_seconds() < 120
current = json.loads(subprocess.check_output(['pm2', 'jlist'], cwd=root, env=launch))
actual = [(row['name'], row['pid']) for row in current if row['name'] in {p['name'] for p in before['processes']}]
assert sorted(actual) == sorted((p['name'], p['pid']) for p in before['processes'])
state = (root / 'data/state-paper.json').read_bytes()
assert all(trade['executionMode'] == 'paper' for _, trade in json.loads(state)['activeTrades'])
argv = ['pm2', 'restart', 'ecosystem.config.js', '--only', 'ogz-supervisor,ogz-websocket,ogz-stripe,ogz-prime-v2', '--update-env']
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
attempt = {'argv': argv, 'startedAt': started, 'sourceCommit': head, 'remoteCommit': remote,
           'status': 'dispatched_or_incomplete', 'authorization': 'Trey standing necessary paper restart approval'}
receipt_path.write_text(json.dumps(attempt, indent=2) + '\n')
result = subprocess.run(argv, cwd=root, env=launch, text=True, capture_output=True, timeout=45)
output = private / 'activation.log'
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
    'purpose': 'Load reviewed coordinate matching in the paper bot and refresh all four canonical snapshots after removal of the obsolete DTW window; preserve every remaining setting and observe actual customer control and natural pattern frames',
    'authorization': 'Trey standing necessary paper restart and observed-verification approval',
}
receipt_path.write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
raise SystemExit(result.returncode)
