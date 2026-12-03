import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

root = Path.cwd()
fixture_dir = Path(__file__).resolve().parent
phase = sys.argv[1]
assert phase in ('before', 'candidate')
assert Path('/run/ogz-helper-isolation.json').is_file()
pin = json.loads((fixture_dir / 'membership-source-pin.json').read_text())
for name, source in pin['restore'].items():
    if phase == 'candidate' and name in pin['owned']:
        continue
    destination = root / name
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(source['text'])
    assert hashlib.sha256(destination.read_bytes()).hexdigest() == source['sha256']
data_target = root / 'tuning/alpaca-tsla-15m-2y.json'
data_target.parent.mkdir(parents=True, exist_ok=True)
shutil.copyfile(fixture_dir / data_target.name, data_target)
cases = json.loads((fixture_dir / 'membership-cases.json').read_text())
output_roots = [root / 'backtest-results', fixture_dir / 'matrix-output']
module_identities = {}
results = []
for case in cases:
    for directory in output_roots:
        if directory.exists():
            shutil.rmtree(directory)
    command = ['node', '--require', str(fixture_dir / 'observe-membership-worker.cjs'), case['tool'], *case['args']]
    run = subprocess.run(command, cwd=root, text=True, capture_output=True)
    artifacts = sorted(str(file.relative_to(root)) for directory in output_roots if directory.exists()
                       for file in directory.rglob('*') if file.is_file())
    requests = [json.loads(line.split('CLI_WORKER_REQUEST ', 1)[1])
                for line in run.stdout.splitlines() if 'CLI_WORKER_REQUEST ' in line]
    observations = [json.loads(line.split('CLI_EXIT_OBSERVATION ', 1)[1])
                    for line in run.stdout.splitlines() if 'CLI_EXIT_OBSERVATION ' in line]
    for entry in json.loads((fixture_dir / 'observed-modules.json').read_text()):
        prior = module_identities.setdefault(entry['path'], entry['sha256'])
        assert prior == entry['sha256'], entry['path']
    result = {**case, 'phase': phase, 'command': command, 'exitCode': run.returncode,
              'stdout': run.stdout, 'stderr': run.stderr, 'requests': requests,
              'observations': observations, 'artifacts': artifacts}
    results.append(result)
    print('CASE_RESULT ' + json.dumps(result), flush=True)
print('SOURCE_IDENTITY ' + json.dumps({
    'base': pin['base'], 'phase': phase, 'modules': module_identities,
    'configFiles': {name: hashlib.sha256((root / name).read_bytes()).hexdigest()
                    for name in ['config/settings.json', 'config/internals.json']},
    'toolFiles': {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in pin['owned']},
    'dataSha256': hashlib.sha256(data_target.read_bytes()).hexdigest(),
    'restoredBasePaths': [name for name in pin['restore'] if phase == 'before' or name not in pin['owned']],
}), flush=True)
print('CASE_COUNT ' + str(len(results)), flush=True)
