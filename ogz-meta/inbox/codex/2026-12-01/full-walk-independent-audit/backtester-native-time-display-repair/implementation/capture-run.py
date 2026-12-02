#!/usr/bin/env python3
"""Capture one isolated complete-page native date-display diagnostic; full output, no timeout."""
import datetime
import hashlib
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path('/opt/ogzprime/OGZPMLV2')
LANE = pathlib.Path(__file__).resolve().parent
REL = LANE.relative_to(ROOT)
RUN = LANE / 'runs' / sys.argv[1]
RUN.mkdir(parents=True, exist_ok=False)

def identity(path):
    raw = path.read_bytes()
    return {'path': str(path.relative_to(ROOT)), 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)}

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

fixtures = ['date-display-01.cjs', 'browser-harness.cjs', 'identities.json',
            'page-baseline.json', 'inputs.json']
argv = ['python3', 'scripts/test-isolated.py']
for name in fixtures:
    argv.extend(['--fixture', str(REL / 'fixtures' / name)])
argv.extend(['--', 'node', str(REL / 'fixtures' / 'date-display-01.cjs')])
source_before = identity(ROOT / 'public/command-center.html')
invocation = {
    'startedUtc': now(), 'cwd': str(ROOT), 'argv': argv, 'timeout': None,
    'sourceBefore': source_before, 'launcher': identity(ROOT / 'scripts/test-isolated.py'),
    'captureWrapper': identity(pathlib.Path(__file__).resolve()),
    'fixtures': [identity(LANE / 'fixtures' / name) for name in fixtures],
    'fixturePreservation': 'Committed baseline JSON carrier and pinned current page from the source snapshot; no per-run source copies.',
}
(RUN / 'INVOCATION.json').write_text(json.dumps(invocation, indent=2) + '\n')
completed = subprocess.run(argv, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
(RUN / 'stdout.log').write_bytes(completed.stdout)
(RUN / 'stderr.log').write_bytes(completed.stderr)
status = {
    'finishedUtc': now(), 'launcherExit': completed.returncode,
    'sourceAfter': identity(ROOT / 'public/command-center.html'),
    'stdout': identity(RUN / 'stdout.log'), 'stderr': identity(RUN / 'stderr.log'),
    'actualChildExit': None, 'observationCount': None, 'completedCheckCount': None,
}
begin, end = b'NATIVE_DATE_DISPLAY_BEGIN\n', b'\nNATIVE_DATE_DISPLAY_END'
if begin in completed.stdout and end in completed.stdout:
    payload = completed.stdout.split(begin, 1)[1].split(end, 1)[0]
    observed = json.loads(payload)
    (RUN / 'OBSERVATIONS.json').write_bytes(payload + b'\n')
    status.update({
        'actualChildExit': observed['actualChildExit'],
        'observationCount': len(observed['observations']),
        'completedCheckCount': len(observed['checks']),
        'failure': observed['failure'],
    })
status['sourceUnchangedDuringRun'] = status['sourceAfter'] == source_before
(RUN / 'STATUS.json').write_text(json.dumps(status, indent=2) + '\n')
print(json.dumps({'run': str(RUN.relative_to(ROOT)), **status}, indent=2))
sys.exit(completed.returncode)
