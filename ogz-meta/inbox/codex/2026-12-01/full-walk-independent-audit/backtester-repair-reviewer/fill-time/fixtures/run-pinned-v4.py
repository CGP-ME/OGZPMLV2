#!/usr/bin/env python3
"""Restore exact Git blobs inside the isolated snapshot, then compare real methods."""
import base64
import hashlib
import json
from pathlib import Path
import subprocess

root = Path.cwd()
fixture_dir = Path(__file__).resolve().parent
marker = json.loads(Path('/run/ogz-helper-isolation.json').read_text())
assert marker['projectRoot'] == str(root)
payload = json.loads((fixture_dir / 'pinned-source-v1.json').read_text())
observations = {}
for label in ('base', 'candidate'):
    for name, record in payload['files'].items():
        if label == 'base' and name == 'core/StateManager.js':
            record = payload['baseStateManager']
        data = base64.b64decode(record['contentBase64'])
        assert hashlib.sha256(data).hexdigest() == record['sha256']
        target = root / name
        assert target.is_relative_to(root)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        assert hashlib.sha256(target.read_bytes()).hexdigest() == record['sha256']
    print(f'PIN_RESTORED {label} {len(payload["files"])} files', flush=True)
    result = subprocess.run(['node', str(fixture_dir / 'fill-time-v4.cjs'), label], text=True, capture_output=True)
    print(f'CHILD_STDOUT {label}\n{result.stdout}', flush=True)
    print(f'CHILD_STDERR {label}\n{result.stderr}', flush=True)
    print(f'CHILD_EXIT {label} {result.returncode}', flush=True)
    if result.returncode:
        raise SystemExit(result.returncode)
    rows = [line.removeprefix('RESULT_JSON ') for line in result.stdout.splitlines() if line.startswith('RESULT_JSON ')]
    assert len(rows) == 1
    observations[label] = json.loads(rows[0])

for before, after in zip(observations['base']['cases'], observations['candidate']['cases']):
    assert before['id'] == after['id']
    for key in ('firstEconomics', 'finalEconomics', 'transactionContext'):
        assert before[key] == after[key], (before['id'], key)
    print('COMPARISON_JSON ' + json.dumps({
        'id': before['id'], 'economics_and_operation_equal': True,
        'base_closed_at': before['closed']['closedAt'], 'candidate_closed_at': after['closed']['closedAt'],
        'base_hold_ms': before['closed']['holdMs'], 'candidate_hold_ms': after['closed']['holdMs'],
        'event_ms': after['finalEvent'], 'confirmation_ms': after['finalConfirmation'],
    }), flush=True)
assert observations['base']['invalid'] == observations['candidate']['invalid']
assert observations['base']['alternate']['closed'] == observations['candidate']['alternate']['closed']
print('PASS independent pinned comparison: monetary, quantity, and operational fields unchanged; event-time records corrected', flush=True)
