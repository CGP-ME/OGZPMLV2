import datetime, hashlib, json, subprocess, sys
from pathlib import Path
root=Path.cwd(); packet=Path(__file__).resolve().parent
stage=sys.argv[1]; assert stage in ('baseline','candidate')
run=packet/('run-'+stage+'-guarded');run.mkdir(exist_ok=False)
files=[packet/'fixtures'/x for x in ('observe-guarded.cjs','browser.cjs','baseline.html')]
argv=['python3','scripts/test-isolated.py']
for f in files: argv += ['--fixture',str(f.relative_to(root))]
argv += ['--','node',str(files[0].relative_to(root)),stage]
(run/'command.json').write_text(json.dumps(argv,indent=2)+'\n')
started=datetime.datetime.now(datetime.timezone.utc).isoformat()
with (run/'stdout.log').open('wb') as out,(run/'stderr.log').open('wb') as err:
 result=subprocess.run(argv,cwd=root,stdout=out,stderr=err)
receipt={'startedUtc':started,'endedUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'exitCode':result.returncode,'timeout':None,
 'fixtures':{str(f.relative_to(packet)):hashlib.sha256(f.read_bytes()).hexdigest() for f in files},
 'stdoutSha256':hashlib.sha256((run/'stdout.log').read_bytes()).hexdigest(),'stderrSha256':hashlib.sha256((run/'stderr.log').read_bytes()).hexdigest()}
(run/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt));sys.exit(result.returncode)
