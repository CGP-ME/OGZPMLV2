#!/usr/bin/env python3
"""Three actual Matrix CLI cases; unchanged trading methods; mandatory isolation."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import traceback

ROOT = Path.cwd()
FIXTURES = Path(__file__).resolve().parent
WORK = Path('/tmp/matrix-fee-comparison')
PIN = '88721f1778770cf1972ed76efa9d507826727f7c'
HISTORY_SHA = 'bf6d6e304cfdfee9b9122ae049997075a16c57ceaf0ccc1f32704489659a1ed4'
FOOTER = b'\nOGZ_CONFIGURED_NATIVE_CAPTURE '


def sha(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def save(name, value):
    (WORK / name).write_text(json.dumps(value, indent=2) + '\n')


def position(fd):
    # The host wrapper supplies regular files, inherited unchanged by bwrap.
    return os.lseek(fd, 0, os.SEEK_CUR)


receipt = {'sourceCommit': PIN, 'childArgv': ['node', 'run-empire-v2.js'],
           'childStarted': False, 'childExit': None, 'fixtureError': None,
           'archiveError': None, 'stdoutStart': position(1), 'stderrStart': position(2)}
exit_code = 1
try:
    guard = subprocess.run(['node', '-e', "require('./test/helpers/require-isolation.cjs')()"],
                           cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if guard.returncode:
        os.write(2, guard.stdout + guard.stderr)
        raise RuntimeError('Existing isolation guard refused the fixture')
    WORK.mkdir()
    (WORK / 'isolation-guard.stdout').write_bytes(guard.stdout)
    (WORK / 'isolation-guard.stderr').write_bytes(guard.stderr)

    # Exact delivered Git sources, only inside the mandatory disposable snapshot.
    replacement = json.loads((FIXTURES / 'candidate-files.json').read_text())
    if replacement['tree'] != '5c261f1a6717c6183f851b70a347e7b2f69da9dc':
        raise ValueError('Delivered source tree mismatch')
    for name, content in replacement['files'].items():
        target = ROOT / name
        if Path(name).is_absolute() or '..' in Path(name).parts or target.is_symlink():
            raise ValueError('Unexpected delivered source path')
        target.write_text(content)

    pack = json.loads((FIXTURES / 'source-manifest.json').read_text())
    if pack['sourceCommit'] != PIN:
        raise ValueError('Source carrier does not match the released commit')
    for item in pack['verify']:
        if sha(ROOT / item['path']) != item['sha256']:
            raise ValueError('Working source mismatch: ' + item['path'])
    save('source-verification.json', {'sourceCommit': PIN, 'restored': list(replacement['files']), 'sourceTree': replacement['tree'],
                                    'verified': pack['verify'],
                                    'inheritedChangedPaths': pack['inheritedChangedPaths']})

    manifest_path = FIXTURES / 'history-manifest.json'
    if sha(manifest_path) != HISTORY_SHA:
        raise ValueError('Historical manifest identity changed')
    history = json.loads(manifest_path.read_text())
    symbols = ['TSLA', 'NVDA', 'COIN', 'MARA', 'RIOT']
    frames = ['1m', '5m', '15m', '30m', '1h', '4h', '1d']
    if history['sourceCommit'] != PIN or history['symbols'] != symbols or history['timeframes'] != frames:
        raise ValueError('Historical manifest configuration mismatch')
    if [(s['symbol'], s['timeframe']) for s in history['streams']] != [(s, f) for s in symbols for f in frames]:
        raise ValueError('Historical manifest is not the exact ordered 35-stream bundle')
    streams = []
    for item in history['streams']:
        path = ROOT / item['fixturePath']
        if path.parent != ROOT / 'ogz-meta/inbox/codex/2026-12-02/backtester-working-lifecycle/fixtures/history' or path.is_symlink():
            raise ValueError('Unexpected history fixture path')
        if path.stat().st_size != item['bytes'] or sha(path) != item['sha256']:
            raise ValueError('Historical file identity changed: ' + item['fixturePath'])
        streams.append({'candleFile': str(path), **{k: item[k] for k in
                        ('symbol', 'timeframe', 'provider', 'feed', 'adjustment')}})
    save('input-verification.json', {'manifestSha256': HISTORY_SHA,
         'totalCandlesDeclared': history['totalCandles'], 'coverageBasis': history['coverageBasis'],
         'streams': [{k: v for k, v in s.items() if k != 'originalPath'} for s in history['streams']]})

    # Restrict only the sweep's case list inside the disposable snapshot. The
    # one threshold equals the canonical backtest-all baseline; no strategy
    # method, trade return or generated result is substituted.
    settings = json.loads((ROOT / 'config/settings.json').read_text())
    internals_path = ROOT / 'config/internals.json'
    internals = json.loads(internals_path.read_text())
    threshold = settings['launchProfiles']['backtest-all']['confidence']['minTradeConfidence']
    old_grid = internals['tooling']['matrixSweep']['grid']['conf']
    if threshold not in old_grid['confidence']:
        raise ValueError('Canonical threshold is absent from the existing grid')
    grid = {'stopLoss': None, 'tierPresets': None, 'confidence': [threshold],
            'strategyParams': {}, 'globalParams': {}}
    internals['tooling']['matrixSweep']['grid']['conf'] = grid
    save('sweep-case-selection.json', {'path': 'tooling.matrixSweep.grid.conf',
         'before': old_grid, 'after': grid,
         'meaning': 'Restrict case enumeration only; all three cases use this same list'})
    internals_path.write_text(json.dumps(internals, indent=2) + '\n')
    save('executed-config-identities.json', {str(p.relative_to(ROOT)): sha(p)
         for p in [ROOT / 'config/settings.json', internals_path]})
    (ROOT / '.env').write_text('ALPACA_API_KEY=synthetic-offline-not-a-key\n'
                              'ALPACA_API_SECRET=synthetic-offline-not-a-secret\n'
                              'KRAKEN_API_KEY=synthetic-offline-not-a-key\n'
                              'KRAKEN_API_SECRET=c3ludGhldGlj\n'
                              'WEBSOCKET_AUTH_TOKEN=synthetic-offline-not-a-token\n'
                              'INCEPTION_API_KEY=synthetic-offline-not-a-key\n')
    dataset = {'schemaVersion': 1,
               'identity': {'broker': 'alpaca', 'assetClass': 'stocks', 'tradingPair': 'TSLA',
                            'symbols': symbols, 'candleTimeframe': '15m'},
               'data': {'streams': streams}, 'overrides': {}}
    save('dataset.json', dataset)
    cases = []
    receipt.update(stdoutStart=position(1), stderrStart=position(2), childStarted=True)
    exit_code = 0
    for label, fee in [('zero-1', 'zero'), ('zero-2', 'zero'), ('commissions', 'ttp_real')]:
        argv = ['node', 'tools/matrix-sweep.js', '--dataset-descriptor', str(WORK / 'dataset.json'),
                '--solo', 'CandlePattern', '--phase', 'conf', '--profile', 'current-eval',
                '--fee-profile', fee, '--output-dir', str(WORK / label)]
        child = subprocess.run(argv, cwd=ROOT, env=dict(os.environ))
        cases.append({'label': label, 'feeProfile': fee, 'argv': argv, 'exitCode': child.returncode})
        save('cases.json', cases)
        if child.returncode != 0:
            exit_code = child.returncode if child.returncode >= 0 else 128 - child.returncode
            break
    receipt['childArgv'] = [c['argv'] for c in cases]
    receipt['childExit'] = exit_code

except Exception as error:
    receipt['fixtureError'] = str(error)
    if WORK.exists():
        (WORK / 'fixture-error.txt').write_text(traceback.format_exc())
finally:
    receipt.update(stdoutEnd=position(1), stderrEnd=position(2))
    receipt['archiveStart'] = position(1)
    try:
        if WORK.exists():
            save('fixture-receipt.json', receipt)
        # Only generated sandbox output. Never archive history or the inert dotenv.
        roots = [(WORK, 'run'), (ROOT / 'logs', 'workspace/logs'),
                 (ROOT / 'data', 'workspace/data'),
                 (ROOT / 'trai_brain/trai_journal.jsonl', 'workspace/trai_brain/trai_journal.jsonl')]
        with tarfile.open(fileobj=sys.stdout.buffer, mode='w|gz') as archive:
            for path, arcname in roots:
                if path.exists():
                    archive.add(path, arcname=arcname, recursive=True)
        sys.stdout.buffer.flush()
    except Exception as error:
        receipt['archiveError'] = str(error)
        if exit_code == 0:
            exit_code = 1
    receipt['archiveEnd'] = position(1)
    receipt['fixtureExit'] = exit_code
    os.write(2, FOOTER + json.dumps(receipt, separators=(',', ':')).encode() + b'\n')
sys.exit(exit_code)
