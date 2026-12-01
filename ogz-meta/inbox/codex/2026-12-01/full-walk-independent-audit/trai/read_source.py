"""Read source text and record exact source identity and retrieved coverage.

This does not import application modules or execute their contents.
"""
import datetime
import hashlib
import json
import pathlib
import sys

ROOT = pathlib.Path('/opt/ogzprime/OGZPMLV2')
OUT = pathlib.Path(__file__).resolve().parent
path = pathlib.Path(sys.argv[1])
resolved = (ROOT / path).resolve()
resolved.relative_to(ROOT)
raw = resolved.read_bytes()
lines = raw.decode('utf-8').splitlines()
start = int(sys.argv[2]) if len(sys.argv) > 2 else 1
end = min(int(sys.argv[3]), len(lines)) if len(sys.argv) > 3 else len(lines)
digest = hashlib.sha256(raw).hexdigest()
record = dict(path=str(path), sha256=digest, lines=len(lines), start=start, end=end,
              observed_at=datetime.datetime.now(datetime.timezone.utc).isoformat())
with (OUT / 'source-reads.jsonl').open('a') as handle:
    handle.write(json.dumps(record) + '\n')
print(json.dumps(record))
for number in range(start, end + 1):
    print(f'{number:5d} {lines[number - 1]}')
