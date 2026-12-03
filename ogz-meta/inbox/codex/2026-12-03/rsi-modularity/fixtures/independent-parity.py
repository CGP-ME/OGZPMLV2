#!/usr/bin/env python3
"""Independent finite RSI comparison; trading imports run only in isolation."""
import hashlib
import io
import json
from pathlib import Path
import runpy
import subprocess
import sys
import tarfile

ROOT = Path('/opt/ogzprime/OGZPMLV2')
HERE = Path('ogz-meta/inbox/codex/2026-12-03/rsi-modularity')
SELF = HERE / 'fixtures/independent-parity.py'
PROBE = HERE / 'fixtures/independent-parity.cjs'
REFS = {
    'base': '4f3e5dc86808aa6bd6618758a46d5b5882f94282',
    'candidate': '58077c20c75d74059480e487b46b224315673182',
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def manifest_digest(rows):
    return digest(json.dumps(rows, sort_keys=True, separators=(',', ':')).encode())


def inside():
    assert Path('/run/ogz-helper-isolation.json').is_file()
    assert Path.cwd() == ROOT
    rows = {}
    with tarfile.open(fileobj=io.BytesIO(sys.stdin.buffer.read()), mode='r:') as archive:
        for member in archive.getmembers():
            if member.isdir():
                continue
            path = Path(member.name)
            assert member.isfile() and not path.is_absolute() and '..' not in path.parts
            data = archive.extractfile(member).read()
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
            rows[str(path)] = digest(data)
    # The current index includes the new module; the base must not contain it.
    module = Path('modules/RSIStrategy.js')
    if str(module) not in rows and module.exists():
        module.unlink()  # Disposable namespace only, before any trading import.
    assert all(digest(Path(name).read_bytes()) == sha for name, sha in rows.items())
    print('PIN ' + json.dumps({'files': len(rows), 'manifestSha256': manifest_digest(rows)}), flush=True)
    result = subprocess.run(['node', str(PROBE)], input=json.dumps(rows), text=True)
    return result.returncode


def outside():
    # Loading the launcher's definitions reads no trading module and runs no probe.
    eligible = runpy.run_path(str(ROOT / 'scripts/test-isolated.py'))['eligible']
    out = ROOT / HERE / 'review-receipts'
    out.mkdir(exist_ok=True)
    results = {}
    for label, ref in REFS.items():
        paths = subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', ref], cwd=ROOT, text=True).splitlines()
        paths = [p for p in paths if eligible(Path(p))]
        archive = subprocess.check_output(['git', 'archive', '--format=tar', ref, '--', *paths], cwd=ROOT)
        with tarfile.open(fileobj=io.BytesIO(archive), mode='r:') as tf:
            hashes = {m.name: digest(tf.extractfile(m).read()) for m in tf.getmembers() if m.isfile()}
        cmd = ['python3', 'scripts/test-isolated.py', '--fixture', str(SELF), '--fixture', str(PROBE), '--', 'python3', str(SELF), '--inside']
        if '--collect-only' in sys.argv:
            stdout = (out / (label + '.stdout')).read_bytes()
            stderr = (out / (label + '.stderr')).read_bytes()
        else:
            child = subprocess.run(cmd, cwd=ROOT, input=archive, capture_output=True)
            stdout, stderr = child.stdout, child.stderr
            (out / (label + '.stdout')).write_bytes(stdout)
            (out / (label + '.stderr')).write_bytes(stderr)
            print(label, 'exit', child.returncode, 'stdout', len(stdout), 'stderr', len(stderr), flush=True)
            assert child.returncode == 0, f'{label}: inspect retained stdout/stderr'
        lines = stdout.decode().splitlines()
        pin = json.loads(next(line[4:] for line in lines if line.startswith('PIN ')))
        assert pin == {'files': len(hashes), 'manifestSha256': manifest_digest(hashes)}
        result = json.loads(next(line[len('REVIEW_RESULT '):] for line in lines if line.startswith('REVIEW_RESULT ')))
        results[label] = {'ref': ref, 'pin': pin, 'result': result,
                          'stdoutSha256': digest(stdout), 'stderrSha256': digest(stderr)}
    comparisons = json.loads(json.dumps({label: item['result']['cases'] for label, item in results.items()}))
    volatile = []
    for base_case, candidate_case in zip(comparisons['base'], comparisons['candidate']):
        if base_case['exitContract'] is not None:
            before = base_case['exitContract'].pop('createdAt')
            after = candidate_case['exitContract'].pop('createdAt')
            assert isinstance(before, int) and isinstance(after, int)
            volatile.append({'case': base_case['name'], 'path': 'exitContract.createdAt', 'base': before, 'candidate': after})
    assert comparisons['base'] == comparisons['candidate']
    receipt = {'question': 'RSI production and strategy selection before/after',
               'source': results, 'equalCaseOutputsExceptCreatedAt': True,
               'declaredVolatileMetadata': volatile,
               'fixtureSha256': {str(p): digest((ROOT / p).read_bytes()) for p in [SELF, PROBE]},
               'isolationLauncherSha256': digest((ROOT / 'scripts/test-isolated.py').read_bytes()),
               'limits': 'Synthetic candle/MTF inputs; actual solo RSI selector and exit-contract construction. No broker, fills, TradingLoop execution, live state, full replay or performance claim. Only declared disposable settings changes.'}
    (out / 'parity.json').write_text(json.dumps(receipt, indent=2) + '\n')
    print(json.dumps({'equalCaseOutputsExceptCreatedAt': True, 'cases': len(results['candidate']['result']['cases']),
                      'receipt': str(HERE / 'review-receipts/parity.json')}))
    return 0


if __name__ == '__main__':
    sys.exit(inside() if '--inside' in sys.argv else outside())
