"""Display bounded source ranges and record actual requested read identity."""
from pathlib import Path
import datetime
import hashlib
import json
import sys

root = Path('/opt/ogzprime/OGZPMLV2')
out = Path(__file__).resolve().parent
name = sys.argv[1]
path = root / name
data = path.read_bytes()
lines = data.decode().splitlines()
first = int(sys.argv[2]) if len(sys.argv) > 2 else 1
last = min(int(sys.argv[3]), len(lines)) if len(sys.argv) > 3 else len(lines)
record = {
    'utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'path': name, 'line_count': len(lines), 'read_first': first,
    'read_last': last, 'sha256': hashlib.sha256(data).hexdigest(),
    'method': 'line-numbered source read; tool-output truncation checked separately'
}
with (out / 'source-read-manifest.jsonl').open('a') as log:
    log.write(json.dumps(record) + '\n')
print(json.dumps(record))
for n in range(first, last + 1):
    print(f'{n:05d} {lines[n-1]}')
