from pathlib import Path
import subprocess,sys,json,hashlib,gzip,base64,datetime
root=Path(__file__).resolve().parents[5]
packet=Path(__file__).resolve().parent
variant=sys.argv[1]
tag=sys.argv[2] if len(sys.argv)>2 else variant
fixtures=sorted((packet/'fixtures').glob('*.cjs'))+[packet/'fixtures/source.json',packet/'fixtures/source-pin.json']
author=root/'ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/fixtures'
fixtures += [author/'apply-sizing-candidate.cjs',author/'size-preview.candidate.js']
command=['python3','scripts/test-isolated.py']
for file in fixtures: command+=['--fixture',str(file.relative_to(root))]
command+=['--','node',str((packet/'fixtures/probe.cjs').relative_to(root)),variant]
start=datetime.datetime.now(datetime.timezone.utc).isoformat()
result=subprocess.run(command,cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
(packet/f'{tag}.log').write_bytes(result.stdout)
(packet/f'{tag}.command.json').write_text(json.dumps({'command':command,'startedAt':start,'finishedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'exitCode':result.returncode,'fixtures':{str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in fixtures}},indent=2)+'\n')
parts=[line.split(b' ',1)[1] for line in result.stdout.splitlines() if line.startswith(b'RESULTGZIP_PART ')]
if parts:
    data=json.loads(gzip.decompress(base64.b64decode(b''.join(parts))))
    (packet/f'{tag}.results.json').write_text(json.dumps(data,indent=2)+'\n')
    print(json.dumps({'variant':variant,'exitCode':result.returncode,'imports':len(data['imports']),'sourceHashes':data['sourceHashes'],'summary':data['result'].get('summary'),'error':data['result'].get('error')},indent=2))
else: print(result.stdout[-12000:].decode(errors='replace'))
sys.exit(result.returncode)
