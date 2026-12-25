"""Compare retained before/after production executions; imports no application code."""
from pathlib import Path
import gzip,json
packet=Path(__file__).resolve().parents[1]
sections=['evaluations','reloaded','journals','pendingBefore','pendingReload','orders']
expected_fields={'nonCandidateResults','nonCandidateStrategies','reasons','reasoning'}
generated_ids={'id','orderId','brokerOrderId','decisionId','tradeId','clientOrderId','fillId'}
def read(path):
 return json.loads(gzip.decompress(path.read_bytes()) if path.suffix=='.gz' else path.read_text())
def compare(a,b,path=''):
 if isinstance(a,dict) and isinstance(b,dict):
  for key in sorted(a.keys()|b.keys()):
   if key in expected_fields|generated_ids:continue
   if key not in a or key not in b:yield {'path':path+'/'+key,'before':a.get(key),'after':b.get(key)}
   else:yield from compare(a[key],b[key],path+'/'+key)
 elif isinstance(a,list) and isinstance(b,list):
  if len(a)!=len(b):yield {'path':path,'beforeCount':len(a),'afterCount':len(b)}
  else:
   for i,(x,y) in enumerate(zip(a,b)):yield from compare(x,y,path+'/'+str(i))
 elif a!=b:yield {'path':path,'before':a,'after':b}
rows=[]
files=sorted(packet.glob('candidate-*.json.gz')) or sorted(packet.glob('candidate-*.json'))
for file in files:
 if '.command.json' in file.name:continue
 before=read(packet/file.name.replace('candidate-','baseline-',1));after=read(file)
 differences=[d for section in sections for d in compare(before[section],after[section],section)]
 rows.append({'case':file.name,'beforeError':before['error'],'afterError':after['error'],'differences':differences})
assert len(rows)==19, len(rows)
assert all(not r['beforeError'] and not r['afterError'] and not r['differences'] for r in rows),rows
print(json.dumps({'cases':len(rows),'comparisonSections':sections,'allowedReportFields':sorted(expected_fields),'generatedIdsExcludedFromCrossRunEquality':sorted(generated_ids),'unchanged':True},indent=2))
