"""Retain command, exact fixture bytes, output hashes and bounded helper results."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

base = Path(__file__).parent
name, *args = sys.argv[1:]
split = args.index('--')
fixtures = [Path(f) for f in args[:split]]
cmd = ['python3', 'scripts/test-isolated.py']
for fixture in fixtures:
    cmd += ['--fixture', str(fixture)]
cmd += ['--'] + args[split + 1:]
outdir = base / name
outdir.mkdir(exist_ok=False)
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
copies = outdir / 'fixtures'
copies.mkdir()
for index, fixture in enumerate(fixtures):
    (copies / f'{index}-{fixture.name}').write_bytes(fixture.read_bytes())
with (outdir / 'stdout.log').open('w') as out, (outdir / 'stderr.log').open('w') as err:
    result = subprocess.run(cmd, stdout=out, stderr=err, timeout=180)
receipt = {
    'command': cmd, 'startedAt': started,
    'finishedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'exitCode': result.returncode,
    'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(),
    'fixtures': {str(f): hashlib.sha256(f.read_bytes()).hexdigest() for f in fixtures},
    'outputs': {f: hashlib.sha256((outdir / f).read_bytes()).hexdigest()
                for f in ['stdout.log', 'stderr.log']},
}
(outdir / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({'receipt': str(outdir / 'receipt.json'), 'exitCode': result.returncode}))
if result.returncode:
    print((outdir / 'stderr.log').read_text()[-5000:])
    print((outdir / 'stdout.log').read_text()[-1000:])
else:
    for line in (outdir / 'stdout.log').read_text().splitlines():
        if line.startswith('NATIVE_VOLUME_RESULT '):
            data = json.loads(line.split(' ', 1)[1])
            (outdir / 'results.json').write_text(json.dumps(data, indent=2) + '\n')
            print(json.dumps([{'name': row['name'], 'shape': row['shape'],
                               'handled': row['before']['handled'], 'halt': row['before']['halt'],
                               'positions': row['before']['remaining'],
                               'recovery': row['recovery']['status'] if row['recovery'] else None}
                              for row in data['records']]))
sys.exit(result.returncode)
