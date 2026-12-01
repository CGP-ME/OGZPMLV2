from pathlib import Path
from datetime import datetime, timezone
import base64
import hashlib
import json
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = Path(__file__).resolve().parent
stage, attempt_name = sys.argv[1:]
assert stage in ('baseline', 'candidate')
assert attempt_name.replace('-', '').isalnum()
attempt = LANE / 'runs' / attempt_name
attempt.mkdir(parents=True, exist_ok=False)
fixture = LANE / 'fixtures' / 'observe-v1.cjs'
source_pack = LANE / 'fixtures' / ('source-' + stage + '-v1.json')
input_pack = LANE / 'fixtures' / 'inputs-v1.json'
files = [fixture, source_pack, input_pack]
sha = lambda raw: hashlib.sha256(raw).hexdigest()
pins = lambda: {name: sha((ROOT / name).read_bytes()) for name in (
    'tools/weekend-campaign-gauntlet.js', 'tools/data-parity-check.js',
    'tools/campaign-integrity.js', 'tools/matrix-sweep.js', 'tools/strategy-lab.js',
    'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs')}
argv = ['python3', 'scripts/test-isolated.py']
for file in files:
    argv += ['--fixture', str(file.relative_to(ROOT))]
argv += ['--', 'node', str(fixture.relative_to(ROOT)), stage,
         str(source_pack.relative_to(ROOT)), str(input_pack.relative_to(ROOT))]
receipt = {'startedUtc': datetime.now(timezone.utc).isoformat(), 'argv': argv,
           'sourcesBefore': pins(), 'fixtures': {str(file.relative_to(LANE)): sha(file.read_bytes()) for file in files}}
(attempt / 'command.json').write_text(json.dumps(receipt, indent=2) + '\n')
for file in files + [Path(__file__)]:
    (attempt / file.name).write_bytes(file.read_bytes())
with (attempt / 'stdout.log').open('wb') as out, (attempt / 'stderr.log').open('wb') as err:
    result = subprocess.run(argv, cwd=ROOT, stdout=out, stderr=err)
receipt.update({'finishedUtc': datetime.now(timezone.utc).isoformat(), 'exitCode': result.returncode,
                'sourcesAfter': pins(), 'stdoutSha256': sha((attempt / 'stdout.log').read_bytes()),
                'stderrSha256': sha((attempt / 'stderr.log').read_bytes())})
(attempt / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
for line in (attempt / 'stdout.log').read_text().splitlines():
    if line.startswith('ARTIFACT '):
        item = json.loads(line[len('ARTIFACT '):])
        relative = Path(item['name'])
        assert not relative.is_absolute() and '..' not in relative.parts
        target = attempt / 'artifacts' / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(base64.b64decode(item['base64']))
    elif line.startswith('CONSUMER_RESULT '):
        print(line)
print(json.dumps({'attempt': str(attempt), 'exitCode': result.returncode,
                  'sourceDrift': [name for name in receipt['sourcesBefore'] if receipt['sourcesBefore'][name] != receipt['sourcesAfter'][name]],
                  'stdoutSha256': receipt['stdoutSha256'], 'stderrSha256': receipt['stderrSha256']}, indent=2))
if result.returncode:
    print((attempt / 'stderr.log').read_text())
sys.exit(result.returncode)
