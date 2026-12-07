"""Compare private saved bank artifacts only; never import or write trading state."""
from pathlib import Path
import hashlib
import json

packet = Path(__file__).resolve().parent.parent
before = json.loads((packet / 'before-boundary.json').read_text())
after = json.loads((packet / 'final-boundary.json').read_text())
final_by_path = {row['path']: row for row in after['banks']}
rows = []
for row in before['banks']:
    name = Path(row['path']).name
    old_bytes = (packet / 'private' / ('before-' + name)).read_bytes()
    new_bytes = (packet / 'private' / ('final-' + name)).read_bytes()
    assert hashlib.sha256(old_bytes).hexdigest() == row['sha256']
    assert hashlib.sha256(new_bytes).hexdigest() == final_by_path[row['path']]['sha256']
    old = json.loads(old_bytes)['patterns']
    new = json.loads(new_bytes)['patterns']
    has_outcome = lambda value: bool(value.get('outcomes')) or any(
        value.get(key, 0) != 0 for key in ('wins', 'losses', 'totalPnL'))
    keys = [key for key, value in old.items() if has_outcome(value)]
    missing = [key for key in keys if key not in new]
    # Compare the complete old record, including its feature/scope and economics.
    # Observation-only updates would be reported here rather than hidden.
    changed = [key for key in keys if key in new and old[key] != new[key]]
    rows.append({'bank': row['path'], 'beforeSha256': row['sha256'],
                 'afterSha256': final_by_path[row['path']]['sha256'],
                 'outcomeBearingRecordsBefore': len(keys),
                 'missingOutcomeBearingRecords': len(missing),
                 'changedOutcomeBearingRecords': len(changed),
                 'removedOutcomeFreeRecords': sum(key not in new for key in old if key not in keys),
                 'addedRecords': sum(key not in old for key in new)})
    assert not missing and not changed, row['path']
result = {'banks': rows, 'scope': 'Exact before/final saved artifacts across this activation window only.',
          'limits': 'No new completed-position learning or exactly-once persistence claim.'}
(packet / 'history-preservation.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result))
