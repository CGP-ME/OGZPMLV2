#!/usr/bin/env python3
"""Capture only the mandatory isolated fixture; never import project code here."""
import base64
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = Path(__file__).resolve().parent
attempt_name = sys.argv[1]
assert attempt_name.replace('-', '').isalnum()
attempt = LANE / 'runs' / attempt_name
attempt.mkdir(parents=True, exist_ok=False)
fixture = LANE / 'fixtures' / 'admission.cjs'
inputs = LANE / 'fixtures' / 'inputs.json'
dependencies = json.loads((LANE / 'FIXTURE-DEPENDENCIES.json').read_text())
candidate = json.loads((LANE / 'CANDIDATE-01-SOURCE.json').read_text())
sha = lambda raw: hashlib.sha256(raw).hexdigest()
sources = {item['path']: sha((ROOT / item['path']).read_bytes()) for item in candidate['sources']}
for item in candidate['sources']:
    assert sources[item['path']] == item['sha256']
for item in dependencies['unchangedDependencies']:
    assert sha((ROOT / item['path']).read_bytes()) == item['sha256']
command = ['python3', 'scripts/test-isolated.py', '--fixture', str(fixture.relative_to(ROOT)),
           '--fixture', str(inputs.relative_to(ROOT)), '--', 'node', str(fixture.relative_to(ROOT))]
receipt = {'startedAtUtc': datetime.now(timezone.utc).isoformat(), 'cwd': str(ROOT),
           'argv': command, 'timeout': None, 'sourcesBefore': sources,
           'fixtureSha256': sha(fixture.read_bytes()), 'inputsSha256': sha(inputs.read_bytes()),
           'captureSha256': sha(Path(__file__).read_bytes()),
           'dependenciesSha256': sha((LANE / 'FIXTURE-DEPENDENCIES.json').read_bytes()),
           'meaning': 'Actual isolated production functions on saved genuine rows and labelled synthetic metadata; no native worker campaign.'}
(attempt / 'command.json').write_text(json.dumps(receipt, indent=2) + '\n')
(attempt / 'admission.cjs').write_bytes(fixture.read_bytes())
(attempt / 'capture-run.py').write_bytes(Path(__file__).read_bytes())
result = subprocess.run(command, cwd=ROOT, capture_output=True)
(attempt / 'stdout.log').write_bytes(result.stdout)
(attempt / 'stderr.log').write_bytes(result.stderr)
receipt.update({'finishedAtUtc': datetime.now(timezone.utc).isoformat(),
                'launcherAndFixtureExitStatus': result.returncode,
                'sourcesAfter': {name: sha((ROOT / name).read_bytes()) for name in sources},
                'stdoutSha256': sha(result.stdout), 'stderrSha256': sha(result.stderr),
                'stdoutBytes': len(result.stdout), 'stderrBytes': len(result.stderr)})
(attempt / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
exports = []
errors = []
for line in result.stdout.decode(errors='replace').splitlines():
    if line.startswith('ARTIFACT '):
        try:
            item = json.loads(line[9:])
            relative = Path(item['name'])
            assert not relative.is_absolute() and '..' not in relative.parts
            raw = base64.b64decode(item['base64'])
            assert sha(raw) == item['sha256']
            target = attempt / 'artifacts' / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(raw)
            exports.append({'path': str(relative), 'sha256': item['sha256'], 'bytes': len(raw)})
        except Exception as error:
            errors.append(str(error))
    elif line.startswith(('CASE_RESULT ', 'FIXTURE_RESULT ')):
        print(line)
(attempt / 'EXPORTS.json').write_text(json.dumps({'artifacts': exports, 'errors': errors}, indent=2) + '\n')
print(json.dumps({'attempt': str(attempt), 'exitStatus': result.returncode,
                  'stdoutBytes': len(result.stdout), 'stderrBytes': len(result.stderr),
                  'artifacts': len(exports), 'exportErrors': errors,
                  'sourceDrift': [name for name in sources if sources[name] != receipt['sourcesAfter'][name]]}, indent=2))
if result.returncode or errors:
    print(result.stderr.decode(errors='replace'))
sys.exit(result.returncode if result.returncode else (1 if errors else 0))
