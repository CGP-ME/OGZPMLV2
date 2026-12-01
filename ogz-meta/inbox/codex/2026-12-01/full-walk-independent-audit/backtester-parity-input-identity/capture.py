import datetime
import hashlib
import json
from pathlib import Path
import subprocess
import sys

root = Path.cwd()
packet = Path(__file__).resolve().parent
stage = sys.argv[1]
assert stage in ('baseline', 'candidate')
run = packet / ('run-' + stage)
run.mkdir(exist_ok=False)
fixture = str((packet / 'fixtures/observe-parity.cjs').relative_to(root))
snapshot = str((packet / 'fixtures/source-snapshot.json').relative_to(root))
argv = ['python3', 'scripts/test-isolated.py', '--fixture', fixture,
        '--fixture', snapshot, '--', 'node', fixture, stage]
started = datetime.datetime.now(datetime.timezone.utc).isoformat()
(run / 'command.json').write_text(json.dumps(argv, indent=2) + '\n')
with (run / 'stdout.log').open('wb') as out, (run / 'stderr.log').open('wb') as err:
    result = subprocess.run(argv, cwd=root, stdout=out, stderr=err)
receipt = {'startedUtc': started, 'endedUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'exitCode': result.returncode, 'timeout': None,
           'fixtureSha256': hashlib.sha256((root / fixture).read_bytes()).hexdigest(),
           'snapshotSha256': hashlib.sha256((root / snapshot).read_bytes()).hexdigest(),
           'stdoutSha256': hashlib.sha256((run / 'stdout.log').read_bytes()).hexdigest(),
           'stderrSha256': hashlib.sha256((run / 'stderr.log').read_bytes()).hexdigest()}
(run / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt))
sys.exit(result.returncode)
