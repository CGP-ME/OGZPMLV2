from pathlib import Path
import datetime
import hashlib
import json
import os
import subprocess
import sys

ROOT=Path('/opt/ogzprime/OGZPMLV2')
OUT=Path(__file__).resolve().parent
name=sys.argv[1]
fixtures=sys.argv[2:]
receipt=OUT/name
receipt.mkdir(exist_ok=False)
command=['python3','scripts/test-isolated.py']
for fixture in fixtures: command += ['--fixture',fixture]
command += ['--','node',fixtures[0]]
identity={p:{'sha256':hashlib.sha256((ROOT/p).read_bytes()).hexdigest(),'bytes':(ROOT/p).stat().st_size} for p in fixtures}
source={str(p.relative_to(ROOT)):{'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in sorted((ROOT/'pine-transpiler').rglob('*.js'))}
for p in ['core/IndicatorCalculator.js','core/CandleHelper.js','core/TraceSpine.js','foundation/ConfigLoader.js','scripts/test-isolated.py']:
 source[p]={'sha256':hashlib.sha256((ROOT/p).read_bytes()).hexdigest(),'bytes':(ROOT/p).stat().st_size}
meta={'command':command,'fixtureIdentity':identity,'sourceIdentity':source,'head':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,env=dict(os.environ,GIT_OPTIONAL_LOCKS='0')).decode().strip(),'startedUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'stubs':[],'timeout':None}
(receipt/'command.json').write_text(json.dumps(meta,indent=2)+'\n')
with (receipt/'stdout.log').open('wb') as stdout,(receipt/'stderr.log').open('wb') as stderr:
 result=subprocess.run(command,cwd=ROOT,stdout=stdout,stderr=stderr)
meta['exitStatus']=result.returncode
meta['endedUtc']=datetime.datetime.now(datetime.timezone.utc).isoformat()
meta['stdoutSha256']=hashlib.sha256((receipt/'stdout.log').read_bytes()).hexdigest()
meta['stderrSha256']=hashlib.sha256((receipt/'stderr.log').read_bytes()).hexdigest()
(receipt/'result.json').write_text(json.dumps(meta,indent=2)+'\n')
print(json.dumps({'receipt':str(receipt),'exitStatus':result.returncode,'stdoutBytes':(receipt/'stdout.log').stat().st_size,'stderrBytes':(receipt/'stderr.log').stat().st_size}))
