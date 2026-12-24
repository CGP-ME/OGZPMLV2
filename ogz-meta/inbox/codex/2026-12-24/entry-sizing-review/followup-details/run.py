from pathlib import Path
import subprocess,json,hashlib,datetime,sys
packet=Path(__file__).resolve().parent
root=packet.parents[5]
variant=sys.argv[1]
fixtures=sorted((packet/'fixtures').glob('*'))
pin=json.loads((packet/'fixtures/source-pin.json').read_text())
fixtures.append(root/pin['candidatePath'])
command=['python3','scripts/test-isolated.py']
for file in fixtures: command += ['--fixture',str(file.relative_to(root))]
command += ['--','node',str((packet/'fixtures/review.cjs').relative_to(root)),variant]
started=datetime.datetime.now(datetime.timezone.utc).isoformat()
run=subprocess.run(command,cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
(packet/(variant+'.log')).write_bytes(run.stdout)
receipt={'command':command,'startedAt':started,'finishedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'exitCode':run.returncode,'fixtures':{str(file.relative_to(root)):hashlib.sha256(file.read_bytes()).hexdigest() for file in fixtures}}
(packet/(variant+'.command.json')).write_text(json.dumps(receipt,indent=2)+'\n')
line=next((line for line in run.stdout.splitlines() if line.startswith(b'REVIEW_RESULT ')),None)
if line:
    result=json.loads(line.split(b' ',1)[1]);(packet/(variant+'.results.json')).write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({key:result.get(key) for key in ['variant','sources','baselineFailure','summary','error']},indent=2))
else: print(run.stdout.decode())
sys.exit(run.returncode)
