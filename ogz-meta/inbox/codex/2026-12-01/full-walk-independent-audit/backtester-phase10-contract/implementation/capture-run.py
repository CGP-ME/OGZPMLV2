#!/usr/bin/env python3
"""Capture the authorized isolation command without executing project code on the host."""
from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = Path(__file__).resolve().parent
FIXTURE = LANE / 'fixtures/native-outcomes.cjs'
stage, attempt_name = sys.argv[1:]
assert stage in {'baseline', 'candidate'}
assert attempt_name.replace('-', '').isalnum()
attempt = LANE / 'runs' / attempt_name
attempt.mkdir(parents=True, exist_ok=False)
source_paths = [
    'ogz-meta/pipeline-phase10-statemachine.js', 'core/BacktestRecorder.js',
    'core/PositionEffect.js', 'core/AtomicWrite.js', 'foundation/ConfigLoader.js',
    'run-empire-v2.js', 'scripts/test-isolated.py', 'test/helpers/require-isolation.cjs',
    str(FIXTURE.relative_to(ROOT)),
]


def pins():
    return {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in source_paths}


command = ['python3', 'scripts/test-isolated.py', '--fixture', str(FIXTURE.relative_to(ROOT)),
           '--', 'node', str(FIXTURE.relative_to(ROOT)), stage]
receipt = {
    'started_utc': datetime.now(timezone.utc).isoformat(),
    'cwd': str(ROOT), 'argv': command, 'stage': stage,
    'HEAD': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
    'branch': subprocess.check_output(['git', 'branch', '--show-current'], cwd=ROOT, text=True).strip(),
    'source_sha256_before': pins(), 'timeout': None,
}
(attempt / 'native-outcomes.cjs').write_bytes(FIXTURE.read_bytes())
(attempt / 'command.json').write_text(json.dumps(receipt, indent=2) + '\n')
result = subprocess.run(command, cwd=ROOT, capture_output=True)
(attempt / 'stdout.log').write_bytes(result.stdout)
(attempt / 'stderr.log').write_bytes(result.stderr)
receipt.update({
    'finished_utc': datetime.now(timezone.utc).isoformat(), 'exit_status': result.returncode,
    'source_sha256_after': pins(),
    'stdout_sha256': hashlib.sha256(result.stdout).hexdigest(),
    'stderr_sha256': hashlib.sha256(result.stderr).hexdigest(),
})
(attempt / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({'attempt': str(attempt), 'exit_status': result.returncode,
                  'stdout_bytes': len(result.stdout), 'stderr_bytes': len(result.stderr),
                  'source_drift': [name for name in source_paths if receipt['source_sha256_before'][name] != receipt['source_sha256_after'][name]]}, indent=2))
for line in result.stdout.decode(errors='replace').splitlines():
    if line.startswith('FIXTURE_RESULT '):
        print(line)
if result.stderr:
    print(result.stderr.decode(errors='replace'))
sys.exit(result.returncode)
