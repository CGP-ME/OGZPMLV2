"""Read explicit source spans and record their identity; imports no application code."""
import sys, json, hashlib, datetime
from pathlib import Path

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent
for arg in sys.argv[1:]:
    parts = arg.split(':')
    path = ROOT / parts[0]
    raw = path.read_bytes()
    lines = raw.decode('utf-8').splitlines()
    ranges = [(1, len(lines))] if len(parts) == 1 else [tuple(map(int, s.split('-'))) for s in parts[1].split(',')]
    ranges = [(a, min(b, len(lines))) for a, b in ranges if a <= len(lines)]
    receipt = {'path': parts[0], 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw), 'total_lines': len(lines), 'read_ranges': ranges, 'utc': datetime.datetime.now(datetime.timezone.utc).isoformat()}
    with (OUT / 'source-reads.jsonl').open('a') as f:
        f.write(json.dumps(receipt) + '\n')
    print(json.dumps(receipt))
    for start, end in ranges:
        for i in range(start, end + 1):
            print(f'{i}: {lines[i-1]}')
