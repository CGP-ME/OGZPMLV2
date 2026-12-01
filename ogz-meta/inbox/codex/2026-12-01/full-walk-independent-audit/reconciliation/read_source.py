"""Read explicit source ranges and retain an audit coverage ledger; no app imports."""
import hashlib
import json
import pathlib
import sys
from datetime import datetime, timezone

ROOT = pathlib.Path('/opt/ogzprime/OGZPMLV2')
OUT = pathlib.Path(__file__).resolve().parent

for specification in sys.argv[1:]:
    name, _, interval = specification.partition(':')
    path = ROOT / name
    if path.suffix == '.env' or path.name.startswith('.env') or name.startswith(('data/', 'logs/', 'state/', 'node_modules/')):
        raise SystemExit('Forbidden operator-data path: ' + name)
    raw = path.read_bytes()
    lines = raw.decode().splitlines()
    start, stop = (1, len(lines)) if not interval else map(int, interval.split('-'))
    stop = min(stop, len(lines))
    digest = hashlib.sha256(raw).hexdigest()
    print(f'FILE {name} LINES {len(lines)} SHA256 {digest} RANGE {start}-{stop}')
    for number in range(start, stop + 1):
        print(f'{number:5}: {lines[number - 1]}')
    record = {'path': name, 'sha256': digest, 'lines': len(lines), 'range': [start, stop], 'read_at': datetime.now(timezone.utc).isoformat()}
    with (OUT / 'READS.jsonl').open('a') as handle:
        handle.write(json.dumps(record) + '\n')
