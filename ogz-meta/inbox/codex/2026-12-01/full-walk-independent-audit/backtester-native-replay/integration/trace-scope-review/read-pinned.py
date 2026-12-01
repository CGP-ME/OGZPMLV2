from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

LANE = Path(__file__).resolve().parent
TREES = {'8947b1cf1c716a6304471b78ea53f339d6e58023', '3f5b7a6f01a2deec5d5acfa782101f454c8b3a12'}
tree, name, first, last = sys.argv[1:]
first, last = int(first), int(last)
assert tree in TREES
assert not Path(name).is_absolute() and '..' not in Path(name).parts
assert not name.startswith('ogz-meta/')
raw = subprocess.check_output(['git', 'show', f'{tree}:{name}'])
lines = raw.decode().splitlines()
assert 1 <= first <= last <= len(lines)
out = LANE / 'source' / tree[:8] / name
out.parent.mkdir(parents=True, exist_ok=True)
if out.exists():
    assert out.read_bytes() == raw
else:
    out.write_bytes(raw)
receipt = {'utc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'tree': tree,
           'path': name, 'sha256': hashlib.sha256(raw).hexdigest(), 'lines': len(lines),
           'bytes': len(raw), 'range': [first, last]}
with (LANE / 'SOURCE-READS.jsonl').open('a') as stream:
    stream.write(json.dumps(receipt) + '\n')
print(json.dumps(receipt))
for n in range(first, last + 1):
    print(f'{n}: {lines[n - 1]}')
