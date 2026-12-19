"""Capture exact source identity and full isolated diagnostic output."""
from pathlib import Path
import base64
import datetime
import hashlib
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[6]
RECEIPTS = Path(__file__).resolve().parents[1]
BASELINE = json.loads((RECEIPTS / 'fixtures/baseline-pin.json').read_text())


def digest(data):
    return hashlib.sha256(data).hexdigest()


def main():
    label = sys.argv[1]
    variant = sys.argv[2] if len(sys.argv) > 2 else 'baseline'
    assert variant in {'baseline', 'working', 'candidate'}
    target_tree = sys.argv[3] if len(sys.argv) > 3 else None
    probe = sys.argv[4] if len(sys.argv) > 4 else 'investigate.cjs'
    assert variant != 'candidate' or target_tree
    if variant != 'baseline':
        review = json.loads((RECEIPTS / 'review-source-pin.json').read_text())
        assert variant != 'candidate' or target_tree == review['candidate']
        for name, expected in review['workingHashes'].items():
            assert digest((ROOT / name).read_bytes()) == expected, 'SOURCE_DRIFT: ' + name
    manifest = {}
    overrides = {}
    for name, identity in BASELINE['manifest'].items():
        current = (ROOT / name).read_bytes()
        if variant == 'baseline':
            desired = (base64.b64decode(BASELINE['inheritedSourceBytes'][name])
                       if name in BASELINE['inheritedSourceBytes']
                       else subprocess.check_output(['git', 'show', BASELINE['head'] + ':' + name], cwd=ROOT))
            assert digest(desired) == identity['baselineSha256']
        elif variant == 'candidate':
            desired = subprocess.check_output(['git', 'show', target_tree + ':' + name], cwd=ROOT)
        else:
            desired = current
        manifest[name] = {'snapshotSha256': digest(current), 'targetSha256': digest(desired)}
        if current != desired:
            overrides[name] = base64.b64encode(desired).decode()
    pin = {'head': BASELINE['head'], 'variant': variant, 'targetTree': target_tree,
           'manifest': manifest, 'overrides': overrides}
    (RECEIPTS / 'fixtures/execution-pin.json').write_text(json.dumps(pin, indent=2) + '\n')
    command = ['python3', 'scripts/test-isolated.py']
    fixture_names = ['execution-pin.json', 'restore-source.cjs', probe]
    for name in fixture_names:
        command += ['--fixture', str((RECEIPTS / 'fixtures' / name).relative_to(ROOT))]
    command += ['--', 'node', str((RECEIPTS / 'fixtures' / probe).relative_to(ROOT))]
    receipt = {'command': command, 'variant': variant, 'targetTree': target_tree,
               'startedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
               'restoredPaths': list(overrides),
               'fixtureHashes': {name: digest((RECEIPTS / 'fixtures' / name).read_bytes()) for name in fixture_names}}
    command_path = RECEIPTS / (label + '.command.json')
    log_path = RECEIPTS / (label + '.log')
    (RECEIPTS / (label + '.source.json')).write_text(json.dumps(pin, indent=2) + '\n')
    command_path.write_text(json.dumps(receipt, indent=2) + '\n')
    with log_path.open('w') as log:
        result = subprocess.run(command, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
    receipt.update({'exitCode': result.returncode, 'logSha256': digest(log_path.read_bytes()),
                    'completedAt': datetime.datetime.now(datetime.timezone.utc).isoformat()})
    command_path.write_text(json.dumps(receipt, indent=2) + '\n')
    print(json.dumps({'exitCode': result.returncode, 'log': str(log_path), 'variant': variant,
                      'restoredPaths': list(overrides)}, indent=2))


if __name__ == '__main__':
    main()
