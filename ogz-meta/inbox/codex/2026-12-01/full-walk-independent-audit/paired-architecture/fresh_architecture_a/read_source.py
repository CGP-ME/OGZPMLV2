#!/usr/bin/env python3
"""Read-only source display with an append-only record of exact displayed spans."""
from pathlib import Path
import datetime
import hashlib
import json
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent
for arg in sys.argv[1:]:
    fields = arg.split(':')
    path = fields[0]
    source = ROOT / path
    raw = source.read_bytes()
    lines = raw.decode('utf-8').splitlines()
    start = int(fields[1]) if len(fields) > 1 else 1
    end = min(int(fields[2]), len(lines)) if len(fields) > 2 else len(lines)
    record = {'path': path, 'sha256': hashlib.sha256(raw).hexdigest(),
              'bytes': len(raw), 'total_lines': len(lines),
              'read_start': start, 'read_end': end,
              'at': datetime.datetime.now(datetime.timezone.utc).isoformat()}
    with (OUT / 'source-read-events.jsonl').open('a') as manifest:
        manifest.write(json.dumps(record) + '\n')
    print(json.dumps(record))
    for n in range(start, end + 1):
        print(f'{n:5}: {lines[n-1]}')
