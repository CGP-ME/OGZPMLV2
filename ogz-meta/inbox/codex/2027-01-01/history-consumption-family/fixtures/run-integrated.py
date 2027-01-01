"""Run the frozen family scenarios in disposable isolation; preserve each attempt."""
from pathlib import Path
import datetime, hashlib, json, subprocess, sys

packet = Path(__file__).resolve().parent.parent
output = packet / 'integrated'
label = sys.argv[1]
variant = sys.argv[2] if len(sys.argv) > 2 else ''
assert not (output / (label + '.command.json')).exists()
fixture = str((packet / 'fixtures/integrated-history.cjs').relative_to(Path.cwd()))
argv = ['python3', 'scripts/test-isolated.py', '--fixture', fixture, '--', 'node', fixture]
if variant:
    argv.append(variant)
sha = lambda body: hashlib.sha256(body).hexdigest()
receipt = {'argv': argv, 'startedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(),
           'fixtureSha256': sha(Path(fixture).read_bytes())}
with (output / (label + '.stdout')).open('w') as stdout, (output / (label + '.stderr')).open('w') as stderr:
    result = subprocess.run(argv, stdout=stdout, stderr=stderr)
receipt['exitCode'] = result.returncode
receipt['completedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
for stream in ('stdout', 'stderr'):
    receipt[stream + 'Sha256'] = sha((output / (label + '.' + stream)).read_bytes())
if result.returncode == 0:
    line = next(line for line in (output / (label + '.stdout')).read_text().splitlines()
                if line.startswith('HISTORY_CONSUMPTION_RESULT '))
    data = json.loads(line.partition(' ')[2])
    (output / (label + '.json')).write_text(json.dumps(data, indent=2) + '\n')
    receipt['cases'] = len(data['cases'])
    receipt['loadedProductionFiles'] = len(data['dependencyHashes'])
(output / (label + '.command.json')).write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt))
if result.returncode:
    print((output / (label + '.stderr')).read_text()[-5000:])
raise SystemExit(result.returncode)
