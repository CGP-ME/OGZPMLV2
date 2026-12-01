from pathlib import Path
from hashlib import sha256
import json,sys
root=Path('/opt/ogzprime/OGZPMLV2')
out=root/'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/learning'
ledger=out/'SOURCE-READS.json'
records=json.loads(ledger.read_text()) if ledger.exists() else []
for spec in sys.argv[1:]:
    parts=spec.split(':'); name=parts[0]; p=root/name
    if name.startswith(('data/','logs/','ogz-meta/','backtest-results/','node_modules/')) or '.env' in p.name or 'run-audit' in name:
        raise SystemExit('read boundary rejected '+name)
    b=p.read_bytes(); lines=b.decode().splitlines(); n=len(lines)
    lo,hi=(1,n) if len(parts)==1 else map(int,parts[1].split('-'))
    hi=min(hi,n)
    print(f'FILE {name} LINES {n} SHA256 {sha256(b).hexdigest()} READ {lo}-{hi}')
    for i in range(lo-1,hi): print(f'{i+1:05d}: {lines[i]}')
    records.append({'path':name,'line_count':n,'sha256':sha256(b).hexdigest(),'range':[lo,hi],'kind':'content','note':'Printed full range; any tool truncation requires explicit recovery.'})
ledger.write_text(json.dumps(records,indent=2)+'\n')
