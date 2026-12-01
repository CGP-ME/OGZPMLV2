"""Read source text and record exact spans; never import application code."""
from pathlib import Path
import sys, json, hashlib, subprocess, datetime

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = ROOT / 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/boot'
name = sys.argv[1]
p = ROOT / name
raw = p.read_bytes()
lines = raw.decode().splitlines()
start = int(sys.argv[2]) if len(sys.argv) > 2 else 1
end = min(int(sys.argv[3]), len(lines)) if len(sys.argv) > 3 else len(lines)
head = subprocess.run(['git', 'show', 'HEAD:' + name], cwd=ROOT, capture_output=True).stdout
record = {
    'path': name, 'total_lines': len(lines), 'start': start, 'end': end,
    'sha256': hashlib.sha256(raw).hexdigest(),
    'head_sha256': hashlib.sha256(head).hexdigest(), 'differs_from_HEAD': raw != head,
    'read_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
}
with (OUT / 'source-reads.jsonl').open('a') as f:
    f.write(json.dumps(record) + '\n')
print(json.dumps(record))
for n in range(start, end + 1):
    print(f'{n:5}\t{lines[n - 1]}')
