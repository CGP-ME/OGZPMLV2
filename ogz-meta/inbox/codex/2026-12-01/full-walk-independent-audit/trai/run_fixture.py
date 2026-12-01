#!/usr/bin/env python3
"""Run only the authorized isolation launcher; retain complete immutable run receipts."""
import datetime, hashlib, json, pathlib, subprocess, sys

root = pathlib.Path('/opt/ogzprime/OGZPMLV2')
out = root / 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/trai'
run_id, fixture, *command = sys.argv[1:]
fixture_path = root / fixture
if not fixture_path.resolve().is_relative_to((out / 'fixtures').resolve()):
    raise SystemExit('Fixture must be inside the authorized fixtures directory')
receipt = out / 'receipts' / run_id
receipt.mkdir(parents=True, exist_ok=False)
fixture_bytes = fixture_path.read_bytes()
(receipt / fixture_path.name).write_bytes(fixture_bytes)
argv = ['python3', 'scripts/test-isolated.py', '--fixture', fixture, '--', *command]
record = {'argv': argv, 'cwd': str(root), 'fixture_sha256': hashlib.sha256(fixture_bytes).hexdigest(),
          'started_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
          'timeout': None, 'note': 'Synthetic contracts, not full runtime proof. No provider or broker calls authorized.'}
(receipt / 'invocation.json').write_text(json.dumps(record, indent=2) + '\n')
result = subprocess.run(argv, cwd=root, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
(receipt / 'stdout.txt').write_bytes(result.stdout)
(receipt / 'stderr.txt').write_bytes(result.stderr)
record.update(exit_code=result.returncode, completed_at=datetime.datetime.now(datetime.timezone.utc).isoformat(),
              fixture_unchanged=fixture_path.read_bytes() == fixture_bytes,
              stdout_sha256=hashlib.sha256(result.stdout).hexdigest(), stderr_sha256=hashlib.sha256(result.stderr).hexdigest())
(receipt / 'invocation.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps(record, indent=2))
print(result.stdout.decode(errors='replace'))
print(result.stderr.decode(errors='replace'), file=sys.stderr)
sys.exit(result.returncode)
