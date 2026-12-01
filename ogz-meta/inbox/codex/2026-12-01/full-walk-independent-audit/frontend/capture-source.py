import json, hashlib, subprocess
from pathlib import Path
from datetime import datetime, timezone
ROOT=Path('/opt/ogzprime/OGZPMLV2')
OUT=ROOT/'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/frontend'
def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT)
def sha(b):return hashlib.sha256(b).hexdigest()
initial=json.loads((OUT/'SOURCE-MANIFEST.json').read_text())
reads=[json.loads(x) for x in (OUT/'READS.jsonl').read_text().splitlines()]
paths=set(x['path'] for x in initial['files'])|set(x['path'] for x in reads if '/frontend/' not in x['path'])
head=git('rev-parse','HEAD').decode().strip()
files=[];drift=[]
for p in sorted(paths):
 data=(ROOT/p).read_bytes()
 try:hb=git('show',f'{head}:{p}');hs=sha(hb)
 except subprocess.CalledProcessError:hs=None
 r=[x for x in reads if x['path']==p]
 item={'path':p,'bytes':len(data),'lines':len(data.splitlines()),'sha256':sha(data),'head_sha256':hs,'dirty':sha(data)!=hs,'manual_numbered_read_requested':bool(r),'read_hashes':sorted(set(x['sha256'] for x in r)),'initial_sha256':next((x['sha256'] for x in initial['files'] if x['path']==p),None)}
 item['changed_since_initial_inventory']=item['initial_sha256'] is not None and item['initial_sha256']!=item['sha256']
 item['changed_since_read']=any(h!=item['sha256'] for h in item['read_hashes'])
 if item['changed_since_initial_inventory'] or item['changed_since_read']:drift.append(p)
 files.append(item)
stage=git('ls-files','--stage','-z')
status=git('status','--porcelain=v1','-z','--untracked-files=normal').decode().split('\0')
tracked=[s for s in status if s and not s.startswith('?? ')]
untracked=[s[3:] for s in status if s.startswith('?? ')]
state={'captured_at':datetime.now(timezone.utc).isoformat(),'branch':git('branch','--show-current').decode().strip(),'head':head,'head_tree':git('rev-parse',f'{head}^{{tree}}').decode().strip(),'index_stage_sha256':sha(stage),'staged_paths':git('diff','--cached','--name-only').decode().splitlines(),'tracked_dirty_status':tracked,'normal_untracked_entries':len(untracked),'untracked_top_level_counts':{},'note':'No write-tree, staging, branch change, commit or runtime command used. Parent/shared workspace advanced HEAD during research; initial alignment receipt remains unchanged.'}
for p in untracked:
 top=p.split('/')[0];state['untracked_top_level_counts'][top]=state['untracked_top_level_counts'].get(top,0)+1
manifest={'captured_at':state['captured_at'],'branch':state['branch'],'head':head,'source_count':len(files),'source_drift_from_initial_or_reads':drift,'interpretation':'Hashes identify source bytes only. A source candidate is not automatically manually inspected. COVERAGE.md and READS.jsonl state actual depth and truncation corrections. No private/runtime data or public proof account datasets included.','files':files}
(OUT/'SOURCE-MANIFEST-FINAL.json').write_text(json.dumps(manifest,indent=2)+'\n')
(OUT/'STATE-FINAL.json').write_text(json.dumps(state,indent=2)+'\n')
print(json.dumps({'head':head,'source_count':len(files),'drift':drift,'staged_paths':state['staged_paths'],'dirty_count':len(tracked),'normal_untracked_entries':len(untracked),'index_stage_sha256':state['index_stage_sha256']},indent=2))
