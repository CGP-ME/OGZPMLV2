"""Independent review runner: pin source, run mandatory isolation, retain output."""
from pathlib import Path
import base64
import datetime
import hashlib
import importlib.util
import json
import os
import subprocess
import sys

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[6]
RECEIPTS = Path(__file__).resolve().parents[1]
PIN_PATH = Path(os.environ.get('REVIEW_SOURCE_PIN', str(RECEIPTS / 'review-source-pin.json'))).resolve()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def main():
    label, variant, probe = sys.argv[1:4]
    assert variant in {'base', 'candidate', 'working'}
    pin = json.loads(PIN_PATH.read_text())
    for name, expected in pin['paths'].items():
        assert digest((ROOT / name).read_bytes()) == expected['workingSha256'], 'SOURCE_DRIFT: ' + name
    target = pin['candidate'] if variant == 'candidate' else pin['base'] if variant == 'base' else None
    spec = importlib.util.spec_from_file_location('isolation_launcher', ROOT / 'scripts/test-isolated.py')
    launcher = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(launcher)
    tracked = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
    names = sorted(set(name for name in tracked if name and launcher.eligible(Path(name))) | set(launcher.BOOTSTRAP))
    manifest, overrides = {}, {}
    for name in names:
        current = (ROOT / name).read_bytes()
        desired = subprocess.check_output(['git', 'show', target + ':' + name], cwd=ROOT) if target else current
        manifest[name] = {'snapshotSha256': digest(current), 'targetSha256': digest(desired)}
        if current != desired:
            overrides[name] = base64.b64encode(desired).decode()
    execution_pin = {'base': pin['base'], 'candidate': pin['candidate'], 'variant': variant,
                     'targetTree': target, 'manifest': manifest, 'overrides': overrides}
    execution_path = RECEIPTS / 'fixtures/execution-pin.json'
    execution_path.write_text(json.dumps(execution_pin, indent=2) + '\n')
    (RECEIPTS / (label + '.source.json')).write_text(json.dumps(execution_pin, indent=2) + '\n')
    fixtures = ['execution-pin.json', 'restore-source.cjs', probe, *sys.argv[4:]]
    (RECEIPTS / 'fixtures' / (label + '-probe.cjs')).write_bytes((RECEIPTS / 'fixtures' / probe).read_bytes())
    command = ['python3', 'scripts/test-isolated.py']
    for fixture in fixtures:
        command += ['--fixture', str((RECEIPTS / 'fixtures' / fixture).relative_to(ROOT))]
    command += ['--', 'node', str((RECEIPTS / 'fixtures' / probe).relative_to(ROOT))]
    receipt = {'command': command, 'variant': variant, 'targetTree': target,
               'sourcePin': str(PIN_PATH.relative_to(ROOT)), 'sourcePinSha256': digest(PIN_PATH.read_bytes()),
               'startedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
               'restoredPaths': list(overrides), 'verifiedSourceFiles': len(manifest),
               'fixtureHashes': {name: digest((RECEIPTS / 'fixtures' / name).read_bytes()) for name in fixtures}}
    command_path = RECEIPTS / (label + '.command.json')
    log_path = RECEIPTS / (label + '.log')
    command_path.write_text(json.dumps(receipt, indent=2) + '\n')
    with log_path.open('w') as log:
        result = subprocess.run(command, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
    receipt.update({'exitCode': result.returncode, 'logSha256': digest(log_path.read_bytes()),
                    'completedAt': datetime.datetime.now(datetime.timezone.utc).isoformat()})
    command_path.write_text(json.dumps(receipt, indent=2) + '\n')
    print(json.dumps({'exitCode': result.returncode, 'variant': variant, 'log': str(log_path),
                      'verifiedSourceFiles': len(manifest), 'restoredPaths': list(overrides)}, indent=2))
    return result.returncode


if __name__ == '__main__':
    sys.exit(main())
