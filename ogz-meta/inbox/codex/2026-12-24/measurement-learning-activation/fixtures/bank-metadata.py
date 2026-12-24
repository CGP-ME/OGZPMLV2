"""Read only existing paper-bank metadata; never import or invoke the trading code."""
import collections, datetime, hashlib, json, sys
from pathlib import Path

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
label = sys.argv[1]
assert label in ('before', 'after', 'observed')
rows = []
for bucket in ('crypto', 'stocks'):
    path = root / 'data' / f'unified-patterns.paper.{bucket}.json'
    body = path.read_bytes()
    data = json.loads(body)
    rows.append({'bucket': bucket, 'path': str(path.relative_to(root)),
                 'sha256': hashlib.sha256(body).hexdigest(), 'bytes': len(body),
                 'version': data.get('version'), 'patternCount': len(data['patterns']),
                 'statusCounts': dict(collections.Counter(p.get('status') for p in data['patterns'].values())),
                 'lastPruneTime': data.get('stats', {}).get('lastPruneTime'),
                 'observations': data.get('stats', {}).get('observations'),
                 'outcomes': data.get('stats', {}).get('outcomes')})
receipt = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'mode': 'read_only_saved_metadata', 'banks': rows,
           'limits': 'Saved metadata is not a dump of in-memory state or proof of a particular eviction.'}
(packet / f'banks-{label}.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
