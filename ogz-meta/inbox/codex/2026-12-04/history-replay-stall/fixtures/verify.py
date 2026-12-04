"""Reproduce a finite isolated observation without replacing retained receipts."""
from pathlib import Path
import argparse, hashlib, json, subprocess

parser = argparse.ArgumentParser()
parser.add_argument('kind', choices=('parity', 'profile'))
parser.add_argument('--label', required=True)
args = parser.parse_args()
assert args.label and all(c.isalnum() or c in '-_' for c in args.label)
packet = Path(__file__).resolve().parent.parent
root = Path(__file__).resolve().parents[6]
private = packet / 'private'
private.mkdir(exist_ok=True)
payload = None
if args.kind == 'parity':
    identity = json.loads((packet / 'candidate.json').read_text())
    data = {}
    for side in ('base', 'candidate'):
        source = subprocess.check_output(['git', 'show', identity[side] + ':core/indicators/IndicatorEngine.js'], cwd=root).decode()
        data[side] = {'ref': identity[side], 'source': source,
            'sha256': hashlib.sha256(source.encode()).hexdigest()}
    payload = json.dumps(data)
fixture = str((packet / 'fixtures' / (args.kind + '.cjs')).relative_to(root))
log_path = private / (args.label + '.log')
with log_path.open('x') as log:
    result = subprocess.run(['python3', 'scripts/test-isolated.py', '--fixture', fixture,
        '--', 'node', fixture], cwd=root, input=payload, text=True, stdout=log, stderr=subprocess.STDOUT)
print(json.dumps({'returnCode': result.returncode, 'logPath': str(log_path),
    'sha256': hashlib.sha256(log_path.read_bytes()).hexdigest()}))
raise SystemExit(result.returncode)
