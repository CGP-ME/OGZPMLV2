#!/usr/bin/env python3
"""Capture one approved isolated observation; preparation does not execute this file."""
import datetime
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = Path(__file__).resolve().parent
REL = LANE.relative_to(ROOT)


def identity(path):
    raw = path.read_bytes()
    return {'path': str(path.relative_to(ROOT)), 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)}


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


run = LANE / 'runs' / sys.argv[1]
run.mkdir(parents=True, exist_ok=False)
names = ['observe-01.cjs', 'pinned-page.html', 'inputs.json', 'identities.json']
argv = ['python3', 'scripts/test-isolated.py']
for name in names:
    argv += ['--fixture', str(REL / 'fixtures' / name)]
argv += ['--', 'node', str(REL / 'fixtures/observe-01.cjs')]
declared = json.loads((LANE / 'fixtures/identities.json').read_text())
before = [identity(LANE / 'fixtures' / name) for name in names]
launcher = identity(ROOT / 'scripts/test-isolated.py')
invocation = {
    'startedUtc': now(), 'cwd': str(ROOT), 'argv': argv, 'timeout': None,
    'sourcePin': declared['sourcePin'], 'executedPage': declared['pageSha256'],
    'sourceOwnership': declared['executionOwnership'],
    'fixturesBefore': before, 'launcher': launcher, 'capture': identity(Path(__file__).resolve()),
}
(run / 'INVOCATION.json').write_text(json.dumps(invocation, indent=2) + '\n')
if launcher['sha256'] != declared['launcherSha256']:
    status = {'finishedUtc': now(), 'launched': False, 'launcherExit': None, 'failure': 'Isolation launcher identity drift; no child started.'}
    (run / 'STATUS.json').write_text(json.dumps(status, indent=2) + '\n')
    print(json.dumps(status, indent=2))
    sys.exit(1)

completed = subprocess.run(argv, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
(run / 'stdout.log').write_bytes(completed.stdout)
(run / 'stderr.log').write_bytes(completed.stderr)
status = {
    'finishedUtc': now(), 'launched': True, 'launcherExit': completed.returncode,
    'stdout': identity(run / 'stdout.log'), 'stderr': identity(run / 'stderr.log'),
    'fixturesAfter': [identity(LANE / 'fixtures' / name) for name in names],
    'fixturePlannedChildExit': None, 'caseCount': None, 'completedCheckCount': None,
    'captureError': None,
}
begin, end = b'NATIVE_TIME_DISPLAY_BEGIN\n', b'\nNATIVE_TIME_DISPLAY_END'
try:
    payload = completed.stdout.split(begin, 1)[1].split(end, 1)[0]
    observed = json.loads(payload)
    (run / 'OBSERVATIONS.json').write_bytes(payload + b'\n')
    status.update({'fixturePlannedChildExit': observed['plannedChildExit'],
                   'caseCount': len(observed['cases']), 'completedCheckCount': len(observed['checks']),
                   'fixtureFailure': observed['failure']})
except (IndexError, KeyError, ValueError) as error:
    status['captureError'] = {'name': type(error).__name__, 'message': str(error)}
status['fixturesUnchanged'] = before == status['fixturesAfter']
(run / 'STATUS.json').write_text(json.dumps(status, indent=2) + '\n')
print(json.dumps({'run': str(run.relative_to(ROOT)), **status}, indent=2))
sys.exit(completed.returncode if completed.returncode else (1 if status['captureError'] else 0))
