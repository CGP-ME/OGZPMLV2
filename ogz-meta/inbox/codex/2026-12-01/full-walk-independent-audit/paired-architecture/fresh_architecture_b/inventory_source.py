"""Lexical source inventory only. Never imports or executes application modules."""
from pathlib import Path
import subprocess, hashlib, json, re
ROOT=Path('/opt/ogzprime/OGZPMLV2')
OUT=Path(__file__).resolve().parent
paths=subprocess.check_output(['rg','--files','core','modules','brokers','foundation','server','public','pine-transpiler','trai_brain','scripts','tools','deploy','backtest'],cwd=ROOT,text=True).splitlines()
paths += ['package.json','ecosystem.config.js','start-ogzprime.sh','run-empire-v2.js','ogzprime-ssl-server.js','instrument.js','TierFeatureFlags.js','TradingProfileManager.js','Dockerfile','config/settings.json','config/internals.json','backtest.sh','backtest.ps1']
excluded_parts={'restore-reference','_ds','__tests__','tests','test','fixtures','test-fixtures','probes','corpus','archive','data','logs','mercury-bridge','claude-bridge'}
extensions={'.js','.json','.py','.sh','.ps1','.html'}
inventory=[]; edges=[]
for name in sorted(set(paths)):
 p=Path(name)
 if any(part in excluded_parts for part in p.parts) or ('audit' in p.name.lower()) or ('backup' in p.name.lower()) or '.env' in p.name or (p.suffix not in extensions and p.name!='Dockerfile'): continue
 raw=(ROOT/p).read_bytes(); text=raw.decode('utf-8',errors='replace');lines=text.splitlines()
 inventory.append({'path':name,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'lines':len(lines),'coverage':'inventory_and_lexical_import_scan_only'})
 for i,line in enumerate(lines,1):
  for m in re.finditer(r'''require\(['"]([^'"]+)['"]\)''',line):
   target=m.group(1);resolved=None
   if target.startswith('.'):
    base=(ROOT/p).parent/target
    for candidate in [base,Path(str(base)+'.js'),Path(str(base)+'.json'),base/'index.js']:
     if candidate.is_file():
      resolved=str(candidate.resolve().relative_to(ROOT));break
   edges.append({'source':name,'line':i,'specifier':target,'resolved':resolved,'evidence':'lexical_require_match_unverified_call'})
(OUT/'source-inventory.json').write_text(json.dumps(inventory,indent=2)+'\n')
(OUT/'lexical-imports.json').write_text(json.dumps(edges,indent=2)+'\n')
print(json.dumps({'inventory_files':len(inventory),'lexical_require_edges':len(edges)}))
for name in ['run-empire-v2.js','core/ModuleAutoLoader.js','core/TradingLoop.js','core/OrderExecutor.js','core/CandleProcessor.js','core/SessionRouter.js','core/StrategyOrchestrator.js']:
 print(name+': '+', '.join(f"{e['line']} {e['specifier']}" for e in edges if e['source']==name))
