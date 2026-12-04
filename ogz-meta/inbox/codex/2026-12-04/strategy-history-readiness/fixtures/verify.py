#!/usr/bin/env python3
"""Run the finite hydration probe on a pinned source tree inside isolation."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import runpy
import subprocess
import tarfile

parser = argparse.ArgumentParser()
parser.add_argument('phase', choices=['before', 'after'])
parser.add_argument('--label', required=True, help='Unique retained output name')
args = parser.parse_args()
root = Path(__file__).resolve().parents[6]
assert (root / 'scripts/test-isolated.py').is_file()
base = Path(__file__).resolve().parent.parent
fixture = (base / 'fixtures/hydration.cjs').relative_to(root)
pin = json.loads((base / 'candidate.json').read_text())
ref = pin['base' if args.phase == 'before' else 'tree']
eligible = runpy.run_path(str(root / 'scripts/test-isolated.py'))['eligible']
paths = [name for name in subprocess.check_output(
    ['git', 'ls-tree', '-r', '--name-only', ref], cwd=root, text=True).splitlines()
    if eligible(Path(name))]
archive = subprocess.check_output(['git', 'archive', '--format=tar', ref, '--', *paths], cwd=root)
files = {}
with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
    for member in tar.getmembers():
        if member.isfile():
            files[member.name] = tar.extractfile(member).read().decode()
hashes = {name: hashlib.sha256(content.encode()).hexdigest() for name, content in files.items()}
payload = json.dumps({'ref': ref, 'files': files, 'hashes': hashes}).encode()
log = base / 'private' / (args.label + '.log')
result_path = base / (args.label + '.json')
assert not log.exists() and not result_path.exists(), 'Use a new label; preserve earlier evidence.'
log.parent.mkdir(exist_ok=True)
command = ['python3', 'scripts/test-isolated.py', '--fixture', str(fixture), '--',
           'node', str(fixture), '--source-pin']
if args.phase == 'after':
    command.append('--after')
with log.open('wb') as output:
    result = subprocess.run(command, cwd=root, input=payload, stdout=output, stderr=subprocess.STDOUT)
assert result.returncode == 0, f'Exit {result.returncode}; inspect {log}'
marker = 'HYDRATION_EVIDENCE_JSON '
lines = log.read_text().splitlines()
evidence = json.loads(next(line[len(marker):] for line in lines if line.startswith(marker)))
assert evidence['pinnedSource']['manifest'] == hashes
evidence['custody'] = {
    'command': command, 'exitCode': result.returncode,
    'stdoutSha256': hashlib.sha256(log.read_bytes()).hexdigest(),
    'fixtureSha256': hashlib.sha256((root / fixture).read_bytes()).hexdigest(),
    'launcherSha256': hashlib.sha256((root / 'scripts/test-isolated.py').read_bytes()).hexdigest(),
}
result_path.write_text(json.dumps(evidence, indent=2) + '\n')
print(json.dumps({'phase': args.phase, 'ref': ref, 'verifiedSourceFiles': len(hashes),
                  'observations': len(evidence['observations']), 'receipt': str(result_path)}))
