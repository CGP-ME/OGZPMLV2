"""Read-only receipts for authorized activation; imports no trading modules."""
from pathlib import Path
import datetime, hashlib, json, subprocess, sys

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parent.parent
private = packet / 'private'
private.mkdir(exist_ok=True)
private.chmod(0o700)
label = sys.argv[1]
assert label in ('preflight', 'before', 'after', 'observed')

def digest(body):
    return hashlib.sha256(body).hexdigest()

def write(path, value):
    path.write_text(json.dumps(value, indent=2) + '\n')
    path.chmod(0o600)

internals = json.loads((root / 'config/internals.json').read_text())
settings = json.loads((root / 'config/settings.json').read_text())
launch = {**internals['deployment']['pm2']['launchEnvironment'],
          'PM2_HOME': internals['services']['supervisor']['pm2Home']}
assert Path(launch['PM2_HOME'], 'rpc.sock').exists(), 'No existing PM2 daemon'
roles = {'ogz-prime-v2': ('bot', 'run-empire-v2.js'),
         'ogz-websocket': ('websocket', 'ogzprime-ssl-server.js'),
         'ogz-stripe': ('checkout', 'public/stripe-checkout.js'),
         'ogz-supervisor': ('supervisor', 'scripts/supervisor-daemon.js')}
processes, offsets = [], {}
for process in json.loads(subprocess.check_output(['pm2', 'jlist'], cwd=root, env=launch)):
    if process['name'] not in roles:
        continue
    meta = process['pm2_env']
    role, script = roles[process['name']]
    assert meta['status'] == 'online' and process['pid'] > 0
    actual = dict(value.split('=', 1) for value in
                  Path(f'/proc/{process["pid"]}/environ').read_bytes().decode().split('\0')
                  if '=' in value)
    expected = {**launch, 'NODE_ENV': internals['deployment']['pm2'][role]['nodeEnv']}
    if role == 'bot':
        expected['PROFILE'] = internals['deployment']['pm2']['bot']['launchProfile']
    mismatches = [key for key, value in expected.items() if actual.get(key) != str(value)]
    alternate = [key for key in actual if key in
                 ('DOTENV_CONFIG_PATH', 'BACKTEST_DESCRIPTOR_PATH', 'BACKTEST_RUN_DESCRIPTOR',
                  'BACKTEST_RUN_DESCRIPTOR_PATH', 'EXECUTION_MODE', 'LIVE_TRADING')]
    assert not mismatches and not alternate, (process['name'], mismatches, alternate)
    assert Path(meta['pm_exec_path']) == root / script and Path(meta['pm_cwd']) == root
    processes.append({'name': process['name'], 'pid': process['pid'], 'status': meta['status'],
                      'startedAtMs': meta['pm_uptime'], 'restartCount': meta['restart_time'],
                      'canonicalLaunchEnvironmentMatches': True, 'alternateOverrideKeys': alternate})
    offsets[process['name']] = {}
    for key in ('pm_out_log_path', 'pm_err_log_path'):
        path = Path(meta[key]); stat = path.stat()
        offsets[process['name']][key] = {'path': str(path), 'inode': stat.st_ino, 'size': stat.st_size}
assert len(processes) == 4
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'
assert settings['launchProfiles']['paper']['mode'] == 'paper'
assert settings['launchProfiles']['paper']['confirmLive'] is False

prior = json.loads((root / 'ogz-meta/inbox/codex/2026-12-16/stop3-paper-verification/private/after-source-manifest.json').read_text())['sources']
source = {path: digest((root / path).read_bytes()) for path in prior}
write(private / f'{label}-source.json', source)
write(private / f'{label}-log-offsets.json', offsets)
state_bytes = (root / 'data/state-paper.json').read_bytes()
state = json.loads(state_bytes)
transition_bytes = (root / 'data/session-router/transition-state.json').read_bytes()
transition = json.loads(transition_bytes)
if label == 'before':
    for name, body in [('before-state.json', state_bytes), ('before-transition.json', transition_bytes)]:
        path = private / name
        assert not path.exists(), 'Do not overwrite preserved starting state'
        path.write_bytes(body); path.chmod(0o600)
if label == 'observed':
    path = private / 'observed-state.json'
    assert not path.exists(), 'Do not overwrite preserved observation state'
    path.write_bytes(state_bytes); path.chmod(0o600)
trades = dict(state['activeTrades'])
assert all(trade['executionMode'] == 'paper' for trade in trades.values())
write(private / f'{label}-positions.json', trades)
summary = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip(),
           'processes': processes, 'sourceCount': len(source),
           'sourceManifestSha256': digest((private / f'{label}-source.json').read_bytes()),
           'configHashes': {name: digest((root / name).read_bytes()) for name in
                           ('config/settings.json', 'config/internals.json')},
           'credentialFileSha256': digest((root / '.env').read_bytes()),
           'stateSha256': digest(state_bytes), 'transitionSha256': digest(transition_bytes),
           'positions': [{'symbol': trade['symbol'], 'direction': trade['direction'],
                          'executionMode': trade['executionMode'],
                          'remainingQuantity': trade.get('remainingOrderQuantity')}
                         for trade in trades.values()],
           'closedPositions': len(state['closedTrades']), 'pauseReason': state.get('pauseReason'),
           'symbolHaltCount': len(state['symbolEntryHalts']),
           'transition': {key: transition.get(key) for key in ('state', 'freezeNewEntries', 'activeSession')}}
write(packet / f'runtime-{label}.json', summary)
print(json.dumps(summary, indent=2))
