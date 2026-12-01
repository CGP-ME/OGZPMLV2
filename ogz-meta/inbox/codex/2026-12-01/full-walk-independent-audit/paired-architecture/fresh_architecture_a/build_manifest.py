from pathlib import Path
from collections import defaultdict
import json,hashlib,datetime,subprocess
ROOT=Path('/opt/ogzprime/OGZPMLV2'); OUT=Path(__file__).resolve().parent
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat()
raw_events=[json.loads(x) for x in (OUT/'source-read-events.jsonl').read_text().splitlines()]
groups=defaultdict(list)
invalid=[]
for r in raw_events:
 if r['read_end']<r['read_start']:
  invalid.append(r);continue
 groups[(r['path'],r['sha256'])].append(r)
files=[]
for (path,sha),events in sorted(groups.items()):
 covered=set()
 for r in events: covered.update(range(r['read_start'],r['read_end']+1))
 total=events[-1]['total_lines']
 def spans(values):
  result=[]
  for v in sorted(values):
   if result and v==result[-1][1]+1: result[-1][1]=v
   else: result.append([v,v])
  return result
 current=ROOT/path
 current_sha=hashlib.sha256(current.read_bytes()).hexdigest() if current.is_file() else None
 files.append({'path':path,'sha256':sha,'bytes':events[-1]['bytes'],'total_lines':total,
  'read_classification':'full' if len(covered)==total else 'partial',
  'read_spans':spans(covered),'unique_lines_read':len(covered),'unread_spans':spans(set(range(1,total+1))-covered),
  'first_read_at':events[0]['at'],'last_read_at':events[-1]['at'],'display_events':len(events),
  'current_sha256':current_sha,'source_drift_since_read':current_sha!=sha})
metadata=[]
for cmd in [['git','branch','--show-current'],['git','rev-parse','HEAD'],['git','rev-parse','HEAD^{tree}'],['git','status','--short','--branch','--untracked-files=no'],['git','diff','--cached','--quiet'],['git','diff','--cached','--stat']]:
 p=subprocess.run(cmd,cwd=ROOT,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 metadata.append({'command':cmd,'exit_status':p.returncode,'stdout':p.stdout,'stderr':p.stderr})
index=ROOT/'.git/index'
meta={'captured_at':now(),'commands':metadata,'index':{'bytes':index.stat().st_size,'sha256':hashlib.sha256(index.read_bytes()).hexdigest()},'initial_identity':{'at':'2026-12-01T05:18:18Z','branch':'codex/archive-legacy-env','head':'7cca10cd515bd3163c62a885b45a021504646657','head_tree':'c4cc687a96885f3bf3b1626e5fc6049dc39eea48','index_sha256':'58f460874fb0dc271aaea8696601b82528fd4bf83da7c100d5866e313eb9ba09'},'remote_checked':False,'git_mutations_by_investigator':False}
(OUT/'source-identity.json').write_text(json.dumps(meta,indent=2)+'\n')
roots=['core','foundation','modules','brokers','server','utils','pine-transpiler','pinescript','src','public','tools','scripts','deploy','.github']
cmd=['rg','--files',*roots,'-g','*.js','-g','*.cjs','-g','*.mjs','-g','*.py','-g','*.sh','-g','*.html','-g','*.pine','-g','*.yml','-g','*.yaml','-g','!**/*audit*','-g','!**/*review*','-g','!**/*backup*','-g','!**/*restore*','-g','!**/_ds/**','-g','!**/data/**','-g','!**/logs/**','-g','!**/archive/**','-g','!**/inbox/**','-g','!**/fixtures/**','-g','!**/*.test.*']
p=subprocess.run(cmd,cwd=ROOT,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
paths=sorted(set(p.stdout.splitlines()) | {f['path'] for f in files})
examined={f['path'] for f in files}
inventory={'captured_at':now(),'command':cmd,'exit_status':p.returncode,'stderr':p.stderr,'interpretation':'Filename inventory only. No content-read credit, no correctness implication. Actual read files appended to census; code in excluded historical/private/vendor trees is intentionally not searched. Initial hashed inventory is preserved separately.','files':[{'path':s,'actual_source_read_recorded':s in examined} for s in paths]}
(OUT/'inventory-expanded.json').write_text(json.dumps(inventory,indent=2)+'\n')
summary={'actual_source_files':len(examined),'source_versions':len(files),'full_read_versions':sum(f['read_classification']=='full' for f in files),'partial_read_versions':sum(f['read_classification']=='partial' for f in files),'unique_read_lines_across_versions':sum(f['unique_lines_read'] for f in files),'raw_display_events':len(raw_events),'invalid_empty_events_excluded':len(invalid),'source_drift_files':[f['path'] for f in files if f['source_drift_since_read']],'inventory_filename_count':len(paths)}
manifest={'schema_version':1,'created_at':now(),'source_root':str(ROOT),'phase1_receipt':'ALIGNMENT.md','read_method':'Numbered source displays recorded by read_source.py; known output truncations recovered. Search-only hits and inventory hashes are not full reads.','coverage_summary':summary,'invalid_empty_display_events':invalid,'files':files}
(OUT/'source-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
rows=['# Actual source-read coverage','', 'This table summarizes source-manifest.json. Complete operating-document reads are separately preserved in ALIGNMENT.md. Ranges are inclusive; hashes pin examined working bytes.','', '| Source | Read class | Lines read / file | Actual read spans | SHA-256 |','|---|---|---:|---|---|']
for f in files:
 ranges=', '.join(str(s) if s==e else f'{s}–{e}' for s,e in f['read_spans'])
 rows.append(f"| {f['path']} | {f['read_classification']} | {f['unique_lines_read']}/{f['total_lines']} | {ranges} | `{f['sha256']}` |")
(OUT/'READ-COVERAGE.md').write_text('\n'.join(rows)+'\n')
print(json.dumps(summary,indent=2));print(json.dumps(meta,indent=2))
