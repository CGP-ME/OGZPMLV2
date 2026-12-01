"""Preserve a probe's complete transport and extracted synthetic artifacts."""
from pathlib import Path
import base64
import hashlib
import json
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent
fixture = Path(sys.argv[1])
run = OUT / sys.argv[2]
run.mkdir(exist_ok=False)
command = ['python3','scripts/test-isolated.py','--fixture',str(fixture),'--','python3',str(fixture)]
receipt = dict(command=command, fixtureSha256=hashlib.sha256((ROOT/fixture).read_bytes()).hexdigest())
(run/'command.json').write_text(json.dumps(receipt,indent=2)+'\n')
with (run/'stdout').open('w') as stdout, (run/'stderr').open('w') as stderr:
    result = subprocess.run(command,cwd=ROOT,stdout=stdout,stderr=stderr)
receipt['exitCode']=result.returncode
(run/'command.json').write_text(json.dumps(receipt,indent=2)+'\n')
count=0
for line in (run/'stdout').read_text().splitlines():
    if not line.startswith('SYNTHETIC_ARTIFACT '):continue
    item=json.loads(line[len('SYNTHETIC_ARTIFACT '):])
    path=Path(item['path'])
    if path.is_absolute() or '..' in path.parts:raise ValueError('Invalid artifact path')
    raw=base64.b64decode(item['base64'])
    if hashlib.sha256(raw).hexdigest()!=item['sha256']:raise ValueError('Artifact hash mismatch')
    target=run/'artifacts'/path
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes(raw)
    count+=1
print(json.dumps(dict(run=str(run),exitCode=result.returncode,artifacts=count)))
