"""Read runtime receipts for the explicitly authorized activation; no trading imports."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
PACKET = Path(__file__).resolve().parent.parent
PRIVATE = PACKET / 'private'
PRIVATE.mkdir(exist_ok=True)
PRIVATE.chmod(0o700)
LABEL = sys.argv[1]
assert LABEL in ('before', 'after', 'observed', 'final')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write(path, value):
    path.write_text(json.dumps(value, indent=2) + '\n')
    path.chmod(0o600)


def prefix_hash(path, length):
    result = hashlib.sha256()
    with path.open('rb') as stream:
        while length:
            part = stream.read(min(length, 1024 * 1024))
            assert part, 'File shortened during capture'
            result.update(part)
            length -= len(part)
    return result.hexdigest()


internals = json.loads((ROOT / 'config/internals.json').read_text())
settings = json.loads((ROOT / 'config/settings.json').read_text())
launch = {**internals['deployment']['pm2']['launchEnvironment'],
          'PM2_HOME': internals['services']['supervisor']['pm2Home']}
roles = {'ogz-prime-v2': ('bot', 'run-empire-v2.js'),
         'ogz-websocket': ('websocket', 'ogzprime-ssl-server.js'),
         'ogz-stripe': ('checkout', 'public/stripe-checkout.js'),
         'ogz-supervisor': ('supervisor', 'scripts/supervisor-daemon.js')}
processes = []
offsets = {}
for process in json.loads(subprocess.check_output(['pm2', 'jlist'], cwd=ROOT, env=launch)):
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
    assert Path(meta['pm_exec_path']) == ROOT / script and Path(meta['pm_cwd']) == ROOT
    processes.append({'name': process['name'], 'pid': process['pid'], 'status': meta['status'],
                      'startedAt': meta['pm_uptime'], 'restartCount': meta['restart_time'],
                      'canonicalEnvironmentMatches': True, 'canonicalEnvironment': expected,
                      'alternateOverrideKeys': alternate})
    offsets[process['name']] = {}
    for kind in ('pm_out_log_path', 'pm_err_log_path'):
        path = Path(meta[kind])
        st = path.stat()
        offsets[process['name']][kind] = {'path': str(path), 'inode': st.st_ino, 'size': st.st_size}
assert len(processes) == 4
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'
assert settings['launchProfiles']['paper']['mode'] == 'paper'
assert settings['launchProfiles']['paper']['confirmLive'] is False

prior_packet = ROOT / 'ogz-meta/inbox/codex/2026-12-04/dashboard-delivery-pressure/activation'
source = [{'path': row['path'], 'sha256': digest((ROOT / row['path']).read_bytes())}
          for row in json.loads((prior_packet / 'private/final-source.json').read_text())]
write(PRIVATE / f'{LABEL}-source.json', source)
write(PRIVATE / f'{LABEL}-log-offsets.json', offsets)
state_bytes = (ROOT / 'data/state-paper.json').read_bytes()
state = json.loads(state_bytes)
transition_bytes = (ROOT / 'data/session-router/transition-state.json').read_bytes()
transition = json.loads(transition_bytes)
(PRIVATE / f'{LABEL}-state.json').write_bytes(state_bytes)
(PRIVATE / f'{LABEL}-transition.json').write_bytes(transition_bytes)
assert all(trade['executionMode'] == 'paper' for _, trade in state['activeTrades'])
banks = []
for path in sorted((ROOT / 'data').glob('unified-patterns.paper.*.json')):
    data = path.read_bytes()
    banks.append({'path': str(path.relative_to(ROOT)), 'size': len(data), 'sha256': digest(data)})
    if LABEL == 'before':
        (PRIVATE / ('before-' + path.name)).write_bytes(data)

summary = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
           'processes': processes, 'sourceCount': len(source),
           'sourceManifestSha256': digest((PRIVATE / f'{LABEL}-source.json').read_bytes()),
           'configFiles': {name: digest((ROOT / name).read_bytes()) for name in
                           ('config/settings.json', 'config/internals.json')},
           'positions': [{'symbol': trade['symbol'], 'direction': trade['direction'],
                          'executionMode': trade['executionMode'],
                          'remainingQuantity': trade.get('remainingOrderQuantity')}
                         for _, trade in state['activeTrades']],
           'closedPositions': len(state['closedTrades']), 'pauseReason': state.get('pauseReason'),
           'symbolHaltCount': len(state['symbolEntryHalts']),
           'transition': {key: transition.get(key) for key in
                          ('state', 'freezeNewEntries', 'activeSession')}, 'banks': banks}
if LABEL == 'before':
    journal = []
    for path in sorted((ROOT / 'data/journal').rglob('*')):
        if path.is_file():
            length = path.stat().st_size
            journal.append({'path': str(path.relative_to(ROOT)), 'size': length,
                            'sha256': prefix_hash(path, length)})
    write(PRIVATE / 'before-journal.json', journal)
    write(PRIVATE / 'before-dotenv.json', {'sha256': digest((ROOT / '.env').read_bytes())})
    summary['journalFilesCaptured'] = len(journal)
else:
    before = json.loads((PRIVATE / 'before-state.json').read_text())
    current = dict(state['activeTrades'])
    closed = {str(row['tradeId']): row for row in state['closedTrades']}
    immutable = ('id', 'symbol', 'direction', 'entryTime', 'entryPrice', 'entryOrderQuantity',
                 'entryOrderQuantityUnit', 'executionMode', 'frozenExitPolicy')
    positions = []
    for key, old in before['activeTrades']:
        now = current.get(key)
        positions.append({'symbol': old['symbol'], 'stillOpen': now is not None,
                          'closedRecordPresent': str(old['id']) in closed,
                          'changedImmutableFields': [field for field in immutable
                                                     if now and now.get(field) != old.get(field)]})
    journal = json.loads((PRIVATE / 'before-journal.json').read_text())
    missing, changed = [], []
    for row in journal:
        path = ROOT / row['path']
        identity = digest(row['path'].encode())
        if not path.exists():
            missing.append(identity)
        elif path.stat().st_size < row['size'] or prefix_hash(path, row['size']) != row['sha256']:
            changed.append({'pathSha256': identity, 'filename': path.name})
    initial_source = json.loads((PRIVATE / 'before-source.json').read_text())
    summary['preservation'] = {
        'positions': positions,
        'priorClosedRowsEqual': state['closedTrades'][:len(before['closedTrades'])] == before['closedTrades'],
        'journalFilesBefore': len(journal), 'missingJournalPaths': missing,
        'changedJournalPrefixes': changed,
        'sourceUnchanged': source == initial_source,
        'dotenvUnchanged': digest((ROOT / '.env').read_bytes()) ==
                           json.loads((PRIVATE / 'before-dotenv.json').read_text())['sha256']}
write(PACKET / f'{LABEL}-boundary.json', summary)
print(json.dumps({key: summary[key] for key in
                  ('capturedAt', 'head', 'sourceCount', 'positions', 'closedPositions',
                   'pauseReason', 'symbolHaltCount', 'transition')}))
if 'preservation' in summary:
    print(json.dumps(summary['preservation']))
