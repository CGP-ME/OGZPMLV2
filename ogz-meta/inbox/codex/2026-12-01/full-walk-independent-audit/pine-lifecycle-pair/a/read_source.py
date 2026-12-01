from pathlib import Path
import datetime
import hashlib
import json
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent
path = ROOT / sys.argv[1]
data = path.read_bytes()
lines = data.decode().splitlines()
start = int(sys.argv[2]) if len(sys.argv) > 2 else 1
end = min(int(sys.argv[3]), len(lines)) if len(sys.argv) > 3 else len(lines)
record = {'path': str(path.relative_to(ROOT)), 'lines': len(lines), 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'start': start, 'end': end, 'utc': datetime.datetime.now(datetime.timezone.utc).isoformat()}
print(json.dumps(record))
for n in range(start, end + 1):
    print(f'{n:05d} {lines[n-1]}')
with (OUT / 'SOURCE-READS.jsonl').open('a') as handle:
    handle.write(json.dumps(record) + '\n')
