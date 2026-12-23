from pathlib import Path
import subprocess
import sys

packet = Path(__file__).resolve().parents[1]
root = Path.cwd()
variant = sys.argv[1]
assert variant in ('base', 'candidate', 'replay')
fixture = str((packet / ('fixtures/replay.py' if variant == 'replay' else 'fixtures/check.cjs')).relative_to(root))
driver = str((packet / 'fixtures/source-variant.py').relative_to(root))
payload = str((packet / 'private/fixtures/source-variants.json').relative_to(root))
command = ['python3', 'scripts/test-isolated.py', '--fixture', fixture, '--fixture', driver,
           '--fixture', payload]
if variant == 'replay':
    previous = 'ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures/'
    for name in ('market.json', 'replay-plan.json'):
        command += ['--fixture', previous + name]
    command += ['--', 'python3', driver, payload, 'candidate', 'python3', fixture]
else:
    command += ['--', 'python3', driver, payload, variant, 'node', fixture, variant]
raise SystemExit(subprocess.call(command))
