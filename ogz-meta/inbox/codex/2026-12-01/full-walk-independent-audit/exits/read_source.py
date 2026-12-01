"""Read-only source viewer; writes only its own audit read-coverage ledger."""
import datetime
import hashlib
import json
import pathlib
import sys

ROOT = pathlib.Path('/opt/ogzprime/OGZPMLV2')
OUT = pathlib.Path(__file__).resolve().parent
for arg in sys.argv[1:]:
    parts = arg.rsplit(':', 2)
    path = parts[0]
    raw = (ROOT / path).read_bytes()
    lines = raw.decode().splitlines()
    start = int(parts[1]) if len(parts) > 1 else 1
    end = min(int(parts[2]), len(lines)) if len(parts) > 2 else len(lines)
    receipt = {'path': path, 'sha256': hashlib.sha256(raw).hexdigest(),
               'total_lines': len(lines), 'start': start, 'end': end,
               'read_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
               'kind': 'line-range-output; check tool output for truncation'}
    with (OUT / 'SOURCE-READS.jsonl').open('a') as log:
        log.write(json.dumps(receipt) + '\n')
    print(json.dumps(receipt))
    for i in range(start - 1, end):
        print(f'{i+1:5} {lines[i]}')
