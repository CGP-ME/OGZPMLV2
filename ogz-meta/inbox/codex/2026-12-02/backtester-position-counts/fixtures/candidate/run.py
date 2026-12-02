#!/usr/bin/env python3
"""One configured native replay; run only through the reviewed capture wrapper."""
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
WORK = Path('/tmp/working-lifecycle-two-sessions')
PIN = 'ca0ac40a8cde9abee98c8627c9a627412376e18a'
HISTORY_SHA = '6111a33c3cd455e3906cd808902a897bb795c194633a426800c614d7e6711e64'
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

    # Explicitly exercise reviewed Git sources only inside the existing namespace.
    replacement = json.loads((FIXTURES / 'candidate-files.json').read_text())
    if replacement['tree'] != 'd1fc5926d01fd1c57afd04d514f92c9771903d3e':
        raise ValueError('Candidate source tree mismatch')
    for name, content in replacement['files'].items():
        target = ROOT / name
        if Path(name).is_absolute() or '..' in Path(name).parts or target.is_symlink():
            raise ValueError('Unexpected candidate source path')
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

    with (WORK / 'position-counts.stdout').open('w') as out, (WORK / 'position-counts.stderr').open('w') as err:
        probe = subprocess.run(['node', str(FIXTURES.parent / 'position-counts.cjs'), 'after'], stdout=out, stderr=err)
    if probe.returncode:
        raise RuntimeError('Candidate Recorder/consumer verification failed')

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

    descriptor = {'schemaVersion': 1, 'launchProfile': 'backtest-all', 'tuningProfile': None,
                  'feeProfile': 'zero',
                  'identity': {'broker': 'alpaca', 'assetClass': 'stocks', 'tradingPair': 'TSLA',
                               'symbols': symbols, 'candleTimeframe': '15m'},
                  'data': {'streams': streams}, 'overrides': {},
                  'report': {'tag': 'working-lifecycle-two-sessions-02', 'outputDir': str(WORK / 'reports')},
                  'state': {'stateFile': str(WORK / 'state/state.json'),
                            'dataDir': str(WORK / 'state'), 'freshStart': True},
                  'services': {'dashboard': False, 'notifications': False,
                               'sentry': False, 'webhookOrders': False}}
    save('run-descriptor.json', descriptor)
    inert_env = Path('/tmp/configured-native-inert.env')
    inert_env.write_text('ALPACA_API_KEY=synthetic-offline-not-a-key\n'
                         'ALPACA_API_SECRET=synthetic-offline-not-a-secret\n'
                         'INCEPTION_API_KEY=synthetic-offline-not-a-key\n')
    env = dict(os.environ, DOTENV_CONFIG_PATH=str(inert_env),
               BACKTEST_RUN_DESCRIPTOR_PATH=str(WORK / 'run-descriptor.json'))
    receipt.update(stdoutStart=position(1), stderrStart=position(2), childStarted=True)
    child = subprocess.run(receipt['childArgv'], cwd=ROOT, env=env)
    receipt['childExit'] = child.returncode
    exit_code = child.returncode if child.returncode >= 0 else 128 - child.returncode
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
