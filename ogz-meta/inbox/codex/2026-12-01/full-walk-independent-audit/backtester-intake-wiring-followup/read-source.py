from datetime import datetime, timezone
from pathlib import Path
import hashlib
import json
import sys
import fcntl

root = Path('/opt/ogzprime/OGZPMLV2')
lane = Path(__file__).resolve().parent
relative = Path(sys.argv[1])
assert not relative.is_absolute() and '..' not in relative.parts
assert not any(part in {'data', 'logs', 'profiles', 'backups', 'node_modules', 'inbox', 'sessions', 'ledger', 'archive'} for part in relative.parts)
data = (root / relative).read_bytes()
lines = data.decode().splitlines()
ranges = [list(map(int, value.split(':'))) for value in sys.argv[2:]] or [[1, len(lines)]]
for start, end in ranges:
    assert 1 <= start <= end <= len(lines)
record = {'path': str(relative), 'sha256': hashlib.sha256(data).hexdigest(), 'lines': len(lines), 'ranges': ranges,
          'read_utc': datetime.now(timezone.utc).isoformat()}
ledger = lane / 'SOURCE-READS.json'
with (lane / 'source-read.lock').open('w') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    records = json.loads(ledger.read_text()) if ledger.exists() else []
    records.append(record)
    ledger.write_text(json.dumps(records, indent=2) + '\n')
print(json.dumps(record))
for start, end in ranges:
    for number in range(start, end + 1):
        print(f'{number}: {lines[number - 1]}')
