"""Read-only runtime boundary capture. No trading imports or process mutation."""
from pathlib import Path
import datetime, hashlib, json, os, subprocess, sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
PACKET = Path(__file__).resolve().parent.parent
PRIVATE = PACKET / 'private'
PRIVATE.mkdir(exist_ok=True)
PRIVATE.chmod(0o700)
label = sys.argv[1]
assert label in ('before', 'after', 'observed', 'final')
def sha(b): return hashlib.sha256(b).hexdigest()
def read(p): return json.loads(p.read_text())
def save(p, obj):
    p.write_text(json.dumps(obj, indent=2) + '\n')
    p.chmod(0o600)
def prefix_hash(path, size):
    h = hashlib.sha256()
    with path.open('rb') as f:
        while size:
            data = f.read(min(size, 1024 * 1024))
            assert data, 'File shortened during prefix capture'
            h.update(data)
            size -= len(data)
    return h.hexdigest()

os.chdir(ROOT)
internals = read(ROOT / 'config/internals.json')
launch = {**internals['deployment']['pm2']['launchEnvironment'],
          'PM2_HOME': internals['services']['supervisor']['pm2Home']}
roles = {'ogz-prime-v2': ('bot', 'run-empire-v2.js'),
         'ogz-websocket': ('websocket', 'ogzprime-ssl-server.js'),
         'ogz-stripe': ('checkout', 'public/stripe-checkout.js'),
         'ogz-supervisor': ('supervisor', 'scripts/supervisor-daemon.js')}
processes, offsets = [], {}
for p in json.loads(subprocess.check_output(['pm2', 'jlist'], env=launch)):
    if p['name'] not in roles: continue
    meta = p['pm2_env']
    role, script = roles[p['name']]
    assert meta['status'] == 'online' and p['pid'] > 0
    actual = dict(v.split('=', 1) for v in Path(f'/proc/{p["pid"]}/environ').read_bytes().decode().split('\0') if '=' in v)
    expected = {**launch, 'NODE_ENV': internals['deployment']['pm2'][role]['nodeEnv']}
    if role == 'bot': expected['PROFILE'] = internals['deployment']['pm2']['bot']['launchProfile']
    mismatches = [k for k, v in expected.items() if actual.get(k) != str(v)]
    alternate = [k for k in actual if k in ('DOTENV_CONFIG_PATH', 'BACKTEST_DESCRIPTOR_PATH', 'BACKTEST_RUN_DESCRIPTOR', 'BACKTEST_RUN_DESCRIPTOR_PATH')]
    assert not mismatches and not alternate
    assert Path(meta['pm_exec_path']) == ROOT / script and Path(meta['pm_cwd']) == ROOT
    processes.append({'name': p['name'], 'pid': p['pid'], 'status': meta['status'],
        'startedAt': meta['pm_uptime'], 'restarts': meta['restart_time'], 'cwd': meta['pm_cwd'],
        'script': meta['pm_exec_path'], 'canonicalEnvironmentMatches': True,
        'canonicalEnvironment': expected, 'alternateOverrideKeys': alternate,
        'registeredEnvironmentKeys': sorted(meta.get('env', {}).keys())})
    offsets[p['name']] = {}
    for kind in ('pm_out_log_path', 'pm_err_log_path'):
        path = Path(meta[kind]); st = path.stat()
        offsets[p['name']][kind] = {'path': str(path), 'inode': st.st_ino, 'size': st.st_size}
assert len(processes) == 4
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'

source_manifest = read(ROOT / 'ogz-meta/inbox/codex/2026-12-03/rsi-modularity/native-after/fixtures/source-manifest.json')
source = []
for row in source_manifest['verify']:
    current = sha((ROOT / row['path']).read_bytes())
    source.append({**row, 'currentSha256': current})
source_drift = [v['path'] for v in source if v['sha256'] != v['currentSha256']]
assert set(source_drift).issubset({'CHANGELOG.md', 'run-empire-v2.js', 'config/internals.json', 'core/indicators/IndicatorEngine.js', 'core/CandleProcessor.js'}), source_drift
exercised = read(ROOT / 'ogz-meta/inbox/codex/2026-12-04/strategy-history-readiness/after.json')['sourceHashes']
exercised.update(read(PACKET.parent / 'after.json')['source'])
for row in source:
    if row['path'] in ('run-empire-v2.js', 'config/internals.json', 'config/settings.json', 'core/indicators/IndicatorEngine.js', 'core/CandleProcessor.js', 'core/StateManager.js'):
        assert row['currentSha256'] == exercised[row['path']], row['path']
state = read(ROOT / 'data/state-paper.json')
transition = read(ROOT / 'data/session-router/transition-state.json')
save(PRIVATE / f'{label}-state.json', state)
save(PRIVATE / f'{label}-transition.json', transition)
save(PRIVATE / f'{label}-log-offsets.json', offsets)
save(PRIVATE / f'{label}-source.json', source)
assert all(t['executionMode'] == 'paper' for _, t in state['activeTrades'])
positions = [{k: t.get(k) for k in ('id', 'symbol', 'direction', 'entryPrice', 'entryTime',
             'entryOrderQuantity', 'entryOrderQuantityUnit', 'remainingOrderQuantity', 'executionMode')}
             for _, t in state['activeTrades']]
result = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(),
    'processes': processes, 'sourceHashesChecked': len(source), 'sourceDifferences': source_drift,
    'configurationFiles': {p: sha((ROOT / p).read_bytes()) for p in ('config/settings.json', 'config/internals.json')},
    'dotenv': {'path': str(ROOT / '.env'), 'mode': oct((ROOT / '.env').stat().st_mode & 0o777),
        'mtimeNs': (ROOT / '.env').stat().st_mtime_ns},
    'positions': positions, 'closedTrades': len(state['closedTrades']),
    'symbolHaltCount': len(state['symbolEntryHalts']), 'pauseReason': state['pauseReason'],
    'transition': {k: transition.get(k) for k in ('state', 'freezeNewEntries', 'activeSession')}}
if label == 'before':
    journal = []
    for path in sorted((ROOT / 'data/journal').rglob('*')):
        if not path.is_file(): continue
        size = path.stat().st_size
        journal.append({'path': str(path.relative_to(ROOT)), 'size': size,
                        'sha256': prefix_hash(path, size)})
    save(PRIVATE / 'before-journal.json', journal)
    save(PRIVATE / 'before-dotenv-identity.json', {'sha256': sha((ROOT / '.env').read_bytes())})
    result['journalFilesCaptured'] = len(journal)
    result['journalBytesCaptured'] = sum(v['size'] for v in journal)
else:
    before = read(PRIVATE / 'before-state.json')
    current_positions = dict(state['activeTrades'])
    closed = {str(t['tradeId']): t for t in state['closedTrades']}
    checks = []
    immutable = ('id', 'symbol', 'direction', 'entryTime', 'entryPrice', 'entryOrderQuantity',
                 'entryOrderQuantityUnit', 'executionMode', 'frozenExitPolicy')
    for key, t in before['activeTrades']:
        now = current_positions.get(key)
        checks.append({'symbol': t['symbol'], 'id': t['id'], 'stillOpen': now is not None,
            'closedRecordPresent': str(t['id']) in closed,
            'changedImmutableFields': [k for k in immutable if now and now.get(k) != t.get(k)]})
    journal = read(PRIVATE / 'before-journal.json')
    missing, changed, preserved = [], [], 0
    for row in journal:
        path = ROOT / row['path']
        opaque_path = sha(row['path'].encode())
        if not path.exists(): missing.append(opaque_path)
        elif path.stat().st_size < row['size'] or prefix_hash(path, row['size']) != row['sha256']:
            changed.append({'pathSha256': opaque_path, 'filename': path.name, 'suffix': path.suffix})
        else: preserved += 1
    result['preservation'] = {'positions': checks,
        'completePriorClosedRowsPreserved': state['closedTrades'][:len(before['closedTrades'])] == before['closedTrades'],
        'closedRowsBefore': len(before['closedTrades']), 'closedRowsAfter': len(state['closedTrades']),
        'journalFilesBefore': len(journal), 'preservedJournalPrefixes': preserved,
        'missingJournalPaths': missing, 'changedJournalPrefixes': changed,
        'symbolHaltsUnchanged': state['symbolEntryHalts'] == before['symbolEntryHalts'],
        'dotenvUnchanged': sha((ROOT / '.env').read_bytes()) == read(PRIVATE / 'before-dotenv-identity.json')['sha256']}
save(PACKET / f'{label}-boundary.json', result)
print(json.dumps({'capturedAt': result['capturedAt'], 'head': result['head'], 'processes': [{'name': p['name'], 'pid': p['pid'], 'status': p['status'], 'canonicalEnvironmentMatches': p['canonicalEnvironmentMatches']} for p in processes], 'sourceHashesChecked': len(source), 'sourceDifferences': source_drift, 'positions': len(positions), 'closedTrades': result['closedTrades'], 'pauseReason': result['pauseReason'], 'transition': result['transition']}))
