#!/usr/bin/env python3
"""Capture one mandatory-isolation diagnostic without altering production source."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = ROOT / 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-csv-money-contract'
RUN = LANE / 'behavior/runs/current-01'
RUN.mkdir(parents=True, exist_ok=False)
fixtures = [LANE / 'fixtures/page-money-current.cjs', LANE / 'fixtures/native-control.json']
sha = lambda data: hashlib.sha256(data).hexdigest()
command = ['python3', 'scripts/test-isolated.py']
for fixture in fixtures:
    command.extend(['--fixture', str(fixture.relative_to(ROOT))])
command.extend(['--', 'node', str(fixtures[0].relative_to(ROOT))])
receipt = {
    'startedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'cwd': str(ROOT), 'argv': command, 'timeoutConfigured': False,
    'sourceBefore': {'path': 'public/command-center.html', 'sha256': sha((ROOT / 'public/command-center.html').read_bytes())},
    'launcherSha256': sha((ROOT / 'scripts/test-isolated.py').read_bytes()),
    'fixtures': [{'path': str(p.relative_to(ROOT)), 'bytes': p.stat().st_size, 'sha256': sha(p.read_bytes())} for p in fixtures],
}
(RUN / 'COMMAND.json').write_text(json.dumps(receipt, indent=2) + '\n')
child = subprocess.run(command, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
(RUN / 'stdout.log').write_bytes(child.stdout)
(RUN / 'stderr.log').write_bytes(child.stderr)
receipt['finishedAtUtc'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
receipt['launcherExit'] = child.returncode
receipt['sourceAfterSha256'] = sha((ROOT / 'public/command-center.html').read_bytes())
receipt['sourceUnchanged'] = receipt['sourceAfterSha256'] == receipt['sourceBefore']['sha256']
try:
    text = child.stdout.decode()
    payload = text.split('CSV_MONEY_DIAGNOSTIC_BEGIN\n', 1)[1].split('\nCSV_MONEY_DIAGNOSTIC_END', 1)[0]
    observations = json.loads(payload)
    (RUN / 'OBSERVATIONS.json').write_text(json.dumps(observations, indent=2) + '\n')
    receipt['actualChildExit'] = observations['actualChildExit']
    receipt['caseCount'] = len(observations['observations'])
    receipt['predictionCheckCount'] = len(observations['checks'])
    receipt['failure'] = observations['failure']
except Exception as error:
    receipt['captureError'] = repr(error)
(RUN / 'STATUS.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
