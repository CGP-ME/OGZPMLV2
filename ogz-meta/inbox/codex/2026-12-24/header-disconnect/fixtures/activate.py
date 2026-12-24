"""Activate the reviewed relay, then exercise its actual bot-close path in paper."""
from pathlib import Path
import datetime, hashlib, json, subprocess, sys
root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
phase = sys.argv[1]
assert phase in ('relay', 'bot')
name = 'ogz-websocket' if phase == 'relay' else 'ogz-prime-v2'
receipt_path = packet / f'activation-{phase}.json'
assert not receipt_path.exists(), 'This activation is already recorded'
initial = json.loads((packet / 'runtime-preflight.json').read_text())
before = json.loads((packet / 'runtime-before.json').read_text())
sources = json.loads((private / 'before-source.json').read_text())
assert sources == json.loads((private / 'preflight-source.json').read_text())
for path, digest in sources.items():
    assert hashlib.sha256((root / path).read_bytes()).hexdigest() == digest, path
assert before['configHashes'] == initial['configHashes']
assert before['credentialFileSha256'] == initial['credentialFileSha256']
for path, digest in before['configHashes'].items():
    assert hashlib.sha256((root / path).read_bytes()).hexdigest() == digest
assert hashlib.sha256((root / '.env').read_bytes()).hexdigest() == before['credentialFileSha256']
head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
remote = subprocess.check_output(['git', 'ls-remote', 'origin', 'refs/heads/codex/archive-legacy-env'], cwd=root, text=True).split()[0]
assert head == remote == before['head']
assert not subprocess.check_output(['git', 'status', '--porcelain', '--untracked-files=no'], cwd=root, text=True).strip()
internals = json.loads((root / 'config/internals.json').read_text())
settings = json.loads((root / 'config/settings.json').read_text())
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'
assert settings['launchProfiles']['paper']['mode'] == 'paper'
assert settings['launchProfiles']['paper']['confirmLive'] is False
launch = {**internals['deployment']['pm2']['launchEnvironment'], 'PM2_HOME': internals['services']['supervisor']['pm2Home']}
assert Path(launch['PM2_HOME'], 'rpc.sock').exists()
state = (root / 'data/state-paper.json').read_bytes()
assert all(trade['executionMode'] == 'paper' for _, trade in json.loads(state)['activeTrades'])
if phase == 'bot':
    relay = json.loads((packet / 'activation-relay.json').read_text())
    assert relay['exitCode'] == 0 and relay['sourceCommit'] == head
    ready = json.loads((private / 'browser-ready.json').read_text())
    assert ready['servedHeaderSha256'] == hashlib.sha256((root / 'public/js/panels/header-strip.js').read_bytes()).hexdigest()
    age = datetime.datetime.now(datetime.timezone.utc).timestamp() - datetime.datetime.fromisoformat(ready['readyAt'].replace('Z','+00:00')).timestamp()
    assert 0 <= age <= 110, 'Browser observation must still be pending'
argv = ['pm2', 'restart', 'ecosystem.config.js', '--only', name, '--update-env']
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
result = subprocess.run(argv, cwd=root, env=launch, text=True, capture_output=True, timeout=45)
output = private / f'activation-{phase}.log'
output.write_text(result.stdout + result.stderr); output.chmod(0o600)
receipt = {'argv': argv, 'startedAt': started, 'completedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'sourceCommit': head, 'remoteCommit': remote, 'exitCode': result.returncode,
           'stateBeforeSha256': hashlib.sha256(state).hexdigest(),
           'sourceManifestSha256': hashlib.sha256((private / 'before-source.json').read_bytes()).hexdigest(),
           'stdoutAndStderrSha256': hashlib.sha256(output.read_bytes()).hexdigest(),
           'purpose': 'Load reviewed server notification' if phase == 'relay' else 'Observe actual bot disconnect/reconnect while public dashboard remains connected',
           'authorization': 'Trey standing necessary paper-restart approval and explicit disconnect-repair actual-browser verification approval'}
receipt_path.write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
raise SystemExit(result.returncode)
