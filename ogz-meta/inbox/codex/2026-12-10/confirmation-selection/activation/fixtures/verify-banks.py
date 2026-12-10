"""Compare retained private bank snapshots; publish counts, never pattern bodies."""
from pathlib import Path
import collections
import hashlib
import json

PACKET = Path(__file__).resolve().parent.parent
boundaries = {label: json.loads((PACKET / f'{label}-boundary.json').read_text())
              for label in ('before', 'final')}
rows = []
for bank in boundaries['before']['banks']:
    name = Path(bank['path']).name
    snapshots = {}
    for label, boundary in boundaries.items():
        data = (PACKET / 'private' / f'{label}-{name}').read_bytes()
        recorded = next(item for item in boundary['banks'] if item['path'] == bank['path'])
        assert hashlib.sha256(data).hexdigest() == recorded['sha256']
        snapshots[label] = json.loads(data)
    before, final = snapshots['before'], snapshots['final']
    old, new = before['patterns'], final['patterns']
    removed, added, common = old.keys() - new.keys(), new.keys() - old.keys(), old.keys() & new.keys()
    rows.append({
        'path': bank['path'], 'beforePatterns': len(old), 'finalPatterns': len(new),
        'removedPatterns': len(removed), 'addedPatterns': len(added),
        'commonPatterns': len(common), 'changedCommonPatterns': sum(old[key] != new[key] for key in common),
        'removedWins': sum(old[key]['wins'] for key in removed),
        'removedLosses': sum(old[key]['losses'] for key in removed),
        'beforeStatuses': dict(collections.Counter(value['status'] for value in old.values())),
        'finalStatuses': dict(collections.Counter(value['status'] for value in new.values())),
        'statsBefore': before['stats'], 'statsFinal': final['stats'],
        'changedTopLevelFields': sorted(key for key in before.keys() | final.keys()
                                        if before.get(key) != final.get(key)),
    })
result = {
    'beforeCapturedAt': boundaries['before']['capturedAt'],
    'finalCapturedAt': boundaries['final']['capturedAt'], 'banks': rows,
    'existingRetentionSource': 'core/UnifiedPatternMemory.js:601-660',
    'knownOpenPriorityDefect': 'core/UnifiedPatternMemory.js:631 maps promoted rank 0 to 2; already recorded in 2026-12-07/learning-review-intake/README.md. Not changed by this repair.',
    'limits': [
        'These are frozen file snapshot differences, not a per-mutation event audit.',
        'All observed records have learning status; no runtime promoted-vs-neutral eviction is established.',
        'The crypto backup baseline is older than the active baseline and loses one old win-bearing record; the active-bank comparison removes only zero-outcome records. Do not conflate those baselines.',
        'Normal retention remains active; bank files are not byte-identical. This observation does not approve the retention policy.',
    ],
}
(PACKET / 'bank-observation.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps([{key: row[key] for key in ('path', 'removedPatterns', 'addedPatterns',
      'changedCommonPatterns', 'removedWins', 'removedLosses')} for row in rows]))
