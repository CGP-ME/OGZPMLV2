from pathlib import Path
import datetime
import hashlib
import json
import os
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent
env = dict(os.environ, GIT_OPTIONAL_LOCKS='0')
def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, env=env).decode().strip()
def identity(name):
    path = ROOT / name
    data = path.read_bytes()
    return {'path': name, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
dirty = git('diff', '--name-only').splitlines()
record = {'utc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'branch': git('branch', '--show-current'), 'head': git('rev-parse', 'HEAD'), 'headTree': git('rev-parse', 'HEAD^{tree}'), 'index': identity(git('rev-parse', '--git-path', 'index')), 'stagedPaths': git('diff', '--cached', '--name-only').splitlines(), 'dirty': [identity(name) for name in dirty]}
reads = OUT / 'SOURCE-READS.jsonl'
if reads.exists():
    names = sorted({json.loads(line)['path'] for line in reads.read_text().splitlines()})
    record['readSourceCurrent'] = [identity(name) for name in names]
(OUT / sys.argv[1]).write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({'saved': sys.argv[1], 'branch': record['branch'], 'head': record['head'], 'dirty': len(dirty), 'staged': len(record['stagedPaths'])}))
