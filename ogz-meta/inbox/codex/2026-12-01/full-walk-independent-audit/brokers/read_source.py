"""Read source text and retain range/hash metadata; never import app modules."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

root = Path('/opt/ogzprime/OGZPMLV2')
out = Path(__file__).resolve().parent
code_only = '--code' in sys.argv[1:]
for spec in [value for value in sys.argv[1:] if value != '--code']:
    parts = spec.rsplit(':', 2)
    if len(parts) == 3 and parts[1].isdigit() and parts[2].isdigit():
        name, start, end = parts[0], int(parts[1]), int(parts[2])
    else:
        name, start, end = spec, 1, None
    path = root / name
    data = path.read_bytes()
    lines = data.decode().splitlines()
    end = min(end or len(lines), len(lines))
    digest = hashlib.sha256(data).hexdigest()
    baseline = subprocess.run(['git', 'show', 'HEAD:' + name], cwd=root, capture_output=True)
    row = {'utc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'path': name,
           'fileLines': len(lines), 'start': start, 'end': end, 'sha256': digest,
           'headSha256': hashlib.sha256(baseline.stdout).hexdigest() if baseline.returncode == 0 else None,
           'dirtyVsHEAD': data != baseline.stdout if baseline.returncode == 0 else None}
    row['commentBlankSuppressed'] = code_only
    print(f'FILE {name} LINES {start}-{end}/{len(lines)} SHA256 {digest}')
    shown = []
    in_comment = False
    for n in range(start, end + 1):
        stripped = lines[n - 1].strip()
        if code_only:
            if in_comment:
                if '*/' in stripped:
                    in_comment = False
                    if stripped.split('*/', 1)[1].strip():
                        print(f'{n}: {lines[n - 1]}')
                        shown.append(n)
                continue
            if not stripped or stripped.startswith('//'):
                continue
            if stripped.startswith('/*'):
                if '*/' not in stripped:
                    in_comment = True
                    continue
                if not stripped.split('*/', 1)[1].strip():
                    continue
        print(f'{n}: {lines[n - 1]}')
        shown.append(n)
    row['displayedLines'] = shown
    with (out / 'READ-RANGES.jsonl').open('a') as handle:
        handle.write(json.dumps(row) + '\n')
