from pathlib import Path
import datetime, hashlib, json, os, subprocess

root=Path('/opt/ogzprime/OGZPMLV2')
out=Path(__file__).resolve().parent
paths=subprocess.check_output(['git','ls-files','-z'],cwd=root,env=dict(os.environ,GIT_OPTIONAL_LOCKS='0')).decode().split('\0')
allowed={'core','modules','tools','scripts','public','server','brokers','foundation','config','pine-transpiler','pinescript','api','src','backtest'}
suffixes={'.js','.cjs','.mjs','.py','.html','.ts','.json','.pine'}
selected=[]
for name in paths:
 p=Path(name)
 if not name or p.suffix not in suffixes: continue
 if len(p.parts)>1 and p.parts[0] not in allowed: continue
 if any(x in name.lower() for x in ('backup','archive','run-audit','node_modules','credential','secret','.env')): continue
 if (root/name).is_file(): selected.append(name)
queries={
 'pine-references':r'PineRuntime|PineStrategyBridge|PineTALib|PineParity|pine[-_]?transpil|pine-import|pinescript|pineScript|\.pine\b',
 'registration-feedback':r'registerStrategy\(|updatePosition\(|pine-transpiler/modules|exitContractOverrides',
 'pine-percentages':r'95%|95 percent|5% off|5 percent off|parity.*percent|percent.*parity|compatib.*percent|percent.*compatib',
}
meta={'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'Tracked code in explicit production/tool/public/Pine directories plus root code; excludes historical/meta, backup/archive/audit scripts and sensitive-named paths. No runtime state. Untracked application code and dynamically computed external paths are not proven absent.',
 'files':{name:hashlib.sha256((root/name).read_bytes()).hexdigest() for name in selected},'queries':{}}
for key,pattern in queries.items():
 command=['rg','-n','-i','--',pattern,*selected]
 result=subprocess.run(command,cwd=root,capture_output=True)
 (out/(key+'.stdout.log')).write_bytes(result.stdout)
 (out/(key+'.stderr.log')).write_bytes(result.stderr)
 meta['queries'][key]={'command':command,'exitStatus':result.returncode,'stdoutLines':len(result.stdout.splitlines()),'stdoutSha256':hashlib.sha256(result.stdout).hexdigest(),'stderrSha256':hashlib.sha256(result.stderr).hexdigest()}
 print(key,'files',len(selected),'matches',len(result.stdout.splitlines()),'exit',result.returncode)
(out/'SOURCE-SEARCHES.json').write_text(json.dumps(meta,indent=2)+'\n')
