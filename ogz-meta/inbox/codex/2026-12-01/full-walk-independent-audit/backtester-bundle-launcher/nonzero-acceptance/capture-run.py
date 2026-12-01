#!/usr/bin/env python3
"""Capture sandbox execution; project modules never execute on the host."""
import base64
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = Path(__file__).resolve().parent
BASE = '5da3ecd139df610e742ac90569fdc143f16a1ea6'
AUTHORIZED = {'tools/matrix-sweep.js', 'tools/campaign-integrity.js', 'tools/strategy-lab.js', 'tools/backtest-worker-env.js'}
stage, attempt_name, fixture_name, *extra_fixture_names = sys.argv[1:]
assert stage in {'baseline', 'candidate'}
assert attempt_name.replace('-', '').isalnum()
fixture = LANE / 'fixtures' / fixture_name
attempt = LANE / 'runs' / attempt_name
attempt.mkdir(parents=True, exist_ok=False)
changed = subprocess.check_output(['git', 'diff', '--name-only', '--diff-filter=M', BASE], cwd=ROOT, text=True).splitlines()
restore = set(changed) - AUTHORIZED
restore = {name for name in restore if Path(name).suffix in {'.js', '.cjs', '.mjs', '.json', '.py'}}
restore.update({'config/settings.json', 'config/internals.json', 'ogz-meta/specs/decision-ledger-schema.json'})
files = []
for name in sorted(restore):
    raw = subprocess.check_output(['git', 'show', BASE + ':' + name], cwd=ROOT)
    files.append({'path': name, 'sha256': hashlib.sha256(raw).hexdigest(), 'base64': base64.b64encode(raw).decode()})
restoration = LANE / 'fixtures' / ('restoration-' + attempt_name + '.json')
restoration.write_text(json.dumps({'base': BASE, 'files': files}, indent=2) + '\n')
command = ['python3', 'scripts/test-isolated.py', '--fixture', str(fixture.relative_to(ROOT)),
           '--fixture', str(restoration.relative_to(ROOT))]
extra_fixtures = [LANE / 'fixtures' / name for name in extra_fixture_names]
for extra in extra_fixtures:
    command.extend(['--fixture', str(extra.relative_to(ROOT))])
command.extend(['--', 'python3', str(fixture.relative_to(ROOT)), stage, str(restoration.relative_to(ROOT))])
pins = lambda: {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in sorted(AUTHORIZED | {'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs'})}
receipt = {'startedAt': datetime.now(timezone.utc).isoformat(), 'cwd': str(ROOT), 'argv': command, 'timeout': None, 'base': BASE,
           'sourcesBefore': pins(), 'fixtureSha256': hashlib.sha256(fixture.read_bytes()).hexdigest(),
           'restorationSha256': hashlib.sha256(restoration.read_bytes()).hexdigest(), 'restoredPaths': [item['path'] for item in files]}
(attempt / fixture.name).write_bytes(fixture.read_bytes())
(attempt / 'capture-run.py').write_bytes(Path(__file__).read_bytes())
for name in receipt['sourcesBefore']:
    target = attempt / 'source' / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes((ROOT / name).read_bytes())
for extra in extra_fixtures:
    (attempt / extra.name).write_bytes(extra.read_bytes())
receipt['extraFixtureHashes'] = {str(extra.relative_to(ROOT)): hashlib.sha256(extra.read_bytes()).hexdigest() for extra in extra_fixtures}
(attempt / restoration.name).write_bytes(restoration.read_bytes())
(attempt / 'command.json').write_text(json.dumps(receipt, indent=2) + '\n')
result = subprocess.run(command, cwd=ROOT, capture_output=True)
(attempt / 'stdout.log').write_bytes(result.stdout)
(attempt / 'stderr.log').write_bytes(result.stderr)
receipt.update({'finishedAt': datetime.now(timezone.utc).isoformat(), 'exitStatus': result.returncode, 'sourcesAfter': pins(),
                'stdoutSha256': hashlib.sha256(result.stdout).hexdigest(), 'stderrSha256': hashlib.sha256(result.stderr).hexdigest()})
(attempt / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
case_results = []
export_errors = []
for line in result.stdout.decode(errors='replace').splitlines():
    if line.startswith('ARTIFACT '):
        try:
            artifact = json.loads(line[9:])
        except json.JSONDecodeError as error:
            export_errors.append(str(error))
            continue
        relative = Path(artifact['name'])
        assert not relative.is_absolute() and '..' not in relative.parts
        target = attempt / 'artifacts' / relative; target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(base64.b64decode(artifact['base64']))
    if line.startswith(('CASE_RESULT ', 'FIXTURE_RESULT ')):
        case_results.append(line); print(line)
(attempt / 'export-errors.json').write_text(json.dumps(export_errors, indent=2) + '\n')
print(json.dumps({'attempt': str(attempt), 'exitStatus': result.returncode, 'stdoutBytes': len(result.stdout), 'stderrBytes': len(result.stderr),
                  'sourceDrift': [name for name in receipt['sourcesBefore'] if receipt['sourcesBefore'][name] != receipt['sourcesAfter'][name]]}, indent=2))
if result.returncode: print(result.stderr.decode(errors='replace'))
sys.exit(result.returncode)
