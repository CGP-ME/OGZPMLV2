"""Host supervisor: only launches isolation and stores complete proof output."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

here = Path(__file__).resolve().parent
repo = here.parents[6]
variant = sys.argv[1]
assert variant in ('base', 'candidate')
run = here / 'runs' / (variant + '-v2')
run.mkdir(parents=True, exist_ok=False)
fixtures = [here / 'fixtures/restore-and-probe-v2.py', here / 'fixtures/actual-outcome-chain.cjs']
command = ['python3', 'scripts/test-isolated.py']
for fixture in fixtures:
    command += ['--fixture', str(fixture.relative_to(repo))]
command += ['--', 'python3', str(fixtures[0].relative_to(repo))]
payload = (here / (variant + '-payload.json')).read_bytes()
(run / 'input.json').write_bytes(payload)
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
result = subprocess.run(command, cwd=repo, input=payload, capture_output=True)
(run / 'stdout').write_bytes(result.stdout)
(run / 'stderr').write_bytes(result.stderr)
receipt = {'variant': variant, 'command': command, 'startedUtc': started,
           'finishedUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'exitCode': result.returncode, 'stdinSha256': hashlib.sha256(payload).hexdigest(),
           'fixtureHashes': {str(f.relative_to(repo)): hashlib.sha256(f.read_bytes()).hexdigest() for f in fixtures},
           'stdoutBytes': len(result.stdout), 'stderrBytes': len(result.stderr)}
(run / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
for line in result.stdout.decode().splitlines():
    if line.startswith('ZERO_DURATION_RESULT '):
        (run / 'result.json').write_text(json.dumps(json.loads(line.removeprefix('ZERO_DURATION_RESULT ')), indent=2) + '\n')
print(json.dumps(receipt, indent=2))
print(result.stderr.decode())
raise SystemExit(result.returncode)
