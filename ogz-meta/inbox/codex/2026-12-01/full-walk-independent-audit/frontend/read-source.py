from pathlib import Path
import sys, json, hashlib, subprocess, datetime, re

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent
for spec in sys.argv[1:]:
    parts = spec.rsplit(':', 2)
    if len(parts) == 3 and parts[1].isdigit() and parts[2].isdigit():
        name, first, last = parts[0], int(parts[1]), int(parts[2])
    else:
        name, first, last = spec, 1, None
    p = ROOT / name
    raw = p.read_bytes()
    lines = raw.decode().splitlines()
    last = len(lines) if last is None else min(last, len(lines))
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    old = subprocess.run(['git', 'show', f'{head}:{name}'], cwd=ROOT, capture_output=True)
    record = dict(path=name, first=first, last=last, lines=len(lines), sha256=hashlib.sha256(raw).hexdigest(), head=head, head_sha256=hashlib.sha256(old.stdout).hexdigest() if old.returncode == 0 else None, dirty=old.returncode != 0 or old.stdout != raw, at=datetime.datetime.now(datetime.timezone.utc).isoformat())
    with (OUT / 'READS.jsonl').open('a') as stream:
        stream.write(json.dumps(record) + '\n')
    print(json.dumps(record))
    for n in range(first, last + 1):
        line = lines[n - 1]
        line = re.sub(r'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+', '[REDACTED_JWT_LITERAL]', line)
        line = re.sub(r'((?:sk|rk)_(?:live|test)_)[A-Za-z0-9]+', r'\1[REDACTED]', line)
        line = re.sub(r'((?:WEBSOCKET_AUTH_TOKEN|API_SECRET|STRIPE_SECRET_KEY)\s*[:=]\s*)([\"\x27])[^\"\x27]+\2', r'\1[REDACTED_LITERAL]', line)
        print(f'{n:5d}\t{line}')
