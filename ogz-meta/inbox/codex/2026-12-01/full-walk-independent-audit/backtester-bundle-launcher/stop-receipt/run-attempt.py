"""Host orchestration only: production imports/execution stay in test-isolated.py."""
import base64
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path.cwd()
LANE = Path(__file__).resolve().parent
name, fixture_name, *fixture_args = sys.argv[1:]
attempt = LANE / 'runs' / name
attempt.mkdir(parents=True, exist_ok=False)
(attempt / 'inputs').mkdir()
(attempt / 'artifacts').mkdir()
fixture_dir = LANE / 'fixtures'
fixtures = sorted(p for p in fixture_dir.iterdir() if p.is_file())
pins = {}
for item in fixtures:
    raw = item.read_bytes()
    (attempt / 'inputs' / item.name).write_bytes(raw)
    pins[str(item.relative_to(ROOT))] = hashlib.sha256(raw).hexdigest()
source_paths = ['tools/matrix-sweep.js', 'tools/campaign-integrity.js', 'tools/strategy-lab.js',
                'tools/backtest-worker-env.js', 'scripts/test-isolated.py']
source_before = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in source_paths}
(attempt / 'matrix-sweep.js').write_bytes((ROOT / source_paths[0]).read_bytes())
argv = ['python3', 'scripts/test-isolated.py']
for fixture in fixtures:
    argv.extend(['--fixture', str(fixture.relative_to(ROOT))])
argv.extend(['--', 'python3', str((fixture_dir / fixture_name).relative_to(ROOT)),
             *fixture_args, str((fixture_dir / 'restoration.json').relative_to(ROOT))])
receipt = {'name': name, 'argv': argv, 'fixtureHashes': pins, 'sourceBefore': source_before,
           'timeout': None, 'status': 'running'}
(attempt / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
with (attempt / 'stdout.log').open('wb') as stdout, (attempt / 'stderr.log').open('wb') as stderr:
    child = subprocess.run(argv, cwd=ROOT, stdout=stdout, stderr=stderr)
errors = []
with (attempt / 'stdout.log').open() as output:
    for line in output:
        if not line.startswith('ARTIFACT '):
            continue
        try:
            artifact = json.loads(line[len('ARTIFACT '):])
            relative = Path(artifact['name'])
            assert not relative.is_absolute() and '..' not in relative.parts
            target = attempt / 'artifacts' / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(base64.b64decode(artifact['base64'], validate=True))
        except Exception as error:
            errors.append(str(error))
source_after = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in source_paths}
receipt.update({'status': 'complete', 'exitStatus': child.returncode, 'sourceAfter': source_after,
                'sourceDrift': [p for p in source_paths if source_before[p] != source_after[p]],
                'exportErrors': errors})
for kind in ['stdout', 'stderr']:
    raw = (attempt / (kind + '.log')).read_bytes()
    receipt[kind] = {'path': kind + '.log', 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)}
(attempt / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({'name': name, 'exitStatus': child.returncode, 'sourceDrift': receipt['sourceDrift'],
                  'exportErrors': errors, 'receipt': str(attempt / 'receipt.json')}))
for item in ['acceptance.json', 'stop-input-receipt.json', 'controls-summary.json']:
    target = attempt / 'artifacts' / item
    if target.exists():
        print(item + ' ' + target.read_text())
sys.exit(child.returncode if child.returncode else int(bool(errors or receipt['sourceDrift'])))
