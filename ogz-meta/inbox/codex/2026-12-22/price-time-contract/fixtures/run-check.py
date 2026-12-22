from pathlib import Path
import subprocess,json,sys,hashlib,datetime
b=Path(__file__).resolve().parents[1];root=Path.cwd();case,variant,label=sys.argv[1:4]
files={'price-time':['price-time.cjs'],'native-time':['native-time.cjs','price-time.cjs'],
       'replay':['replay.py','market.json','replay-plan.json']}[case]
cmd=['python3','scripts/test-isolated.py']
for f in files:cmd+=['--fixture',str((b/'fixtures'/f).relative_to(root))]
run=['python3' if case=='replay' else 'node',str((b/'fixtures'/files[0]).relative_to(root)),variant]
if variant!='working':
 driver=str((b/'fixtures/source-variant.py').relative_to(root));payload=str((b/'private/fixtures/source-variants.json').relative_to(root))
 cmd+=['--fixture',driver,'--fixture',payload,'--','python3',driver,payload,variant]+run
else:cmd+=['--']+run
log=b/'private'/(label+'.log');started=datetime.datetime.now(datetime.timezone.utc).isoformat()
with log.open('w') as out:r=subprocess.run(cmd,stdout=out,stderr=subprocess.STDOUT)
lines=log.read_text().splitlines();prefix={'price-time':'PRICE_TIME_RESULT ','native-time':'NATIVE_TIME_RESULT ','replay':'REPLAY_TIME_RESULT '}[case]
results=[json.loads(l[len(prefix):]) for l in lines if l.startswith(prefix)]
receipt={'command':cmd,'exitCode':r.returncode,'startedAt':started,'finishedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
         'fixtures':{f:hashlib.sha256((b/'fixtures'/f).read_bytes()).hexdigest() for f in files},'logSha256':hashlib.sha256(log.read_bytes()).hexdigest()}
(b/(label+'-command.json')).write_text(json.dumps(receipt,indent=2)+'\n')
if results:
 (b/(label+'.json')).write_text(json.dumps(results[-1],indent=2)+'\n')
 result=results[-1]
 print(json.dumps({'label':label,'exitCode':r.returncode,'records':len(result.get('records',[])),
   'coverage':result.get('result',{}).get('report',{}).get('dataCoverage'),
   'accounting':result.get('result',{}).get('accounting')},indent=2))
else:print('\n'.join(lines[-24:]))
raise SystemExit(r.returncode)
