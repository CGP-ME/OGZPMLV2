#!/usr/bin/env python3
"""Capture complete isolated fixture invocation and output; never import app code."""
import datetime
import hashlib
import json
from pathlib import Path
import subprocess
import sys

root = Path('/opt/ogzprime/OGZPMLV2')
own = Path(__file__).resolve().parent
fixture = (own / 'fixtures' / sys.argv[1]).resolve()
if fixture.parent != own / 'fixtures' or not fixture.is_file():
    raise SystemExit('fixture must exist in the assigned fixtures folder')
run_name = fixture.stem
out = own / 'receipts' / run_name
out.mkdir(parents=True, exist_ok=False)
relative = str(fixture.relative_to(root))
command = ['python3', 'scripts/test-isolated.py', '--fixture', relative, '--', 'node', relative]
record = {'argv': command, 'cwd': str(root), 'fixture_sha256': hashlib.sha256(fixture.read_bytes()).hexdigest(), 'started_at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'timeout': None}
(out / 'invocation.json').write_text(json.dumps(record, indent=2) + '\n')
with (out / 'stdout.txt').open('wb') as stdout, (out / 'stderr.txt').open('wb') as stderr:
    result = subprocess.run(command, cwd=root, stdout=stdout, stderr=stderr)
record.update({'exit_status': result.returncode, 'finished_at': datetime.datetime.now(datetime.timezone.utc).isoformat()})
record['outputs'] = {name: {'bytes': (out / name).stat().st_size, 'sha256': hashlib.sha256((out / name).read_bytes()).hexdigest()} for name in ['stdout.txt', 'stderr.txt']}
(out / 'invocation.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record, indent=2))
print('receipt_directory=' + str(out))
sys.exit(result.returncode)
