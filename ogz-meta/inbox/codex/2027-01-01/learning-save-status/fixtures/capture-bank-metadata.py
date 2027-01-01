"""Read only active-paper-bank envelope metadata; never copy its records."""
from pathlib import Path
import datetime, hashlib, json

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parent.parent / 'runtime'
internals = json.loads((root / 'config/internals.json').read_text())
transition = json.loads((root / 'data/session-router/transition-state.json').read_text())
scope = transition['runtimeScope']
assert scope['executionMode'] == 'paper'
assert scope['assetClass'] in ('crypto', 'stocks')
bank = root / internals['paths']['dataDir'] / ('unified-patterns.paper.' + scope['assetClass'] + '.json')
before = bank.stat()
body = bank.read_bytes()
after = bank.stat()
assert (before.st_ino, before.st_size, before.st_mtime_ns) == (after.st_ino, after.st_size, after.st_mtime_ns)
data = json.loads(body)
assert data['version'] == 2
assert data['patternCount'] == len(data['patterns'])
receipt = {
    'observedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'executionMode': scope['executionMode'], 'assetClass': scope['assetClass'],
    'path': str(bank.relative_to(root)), 'sha256': hashlib.sha256(body).hexdigest(),
    'bytes': len(body), 'mtimeNs': after.st_mtime_ns, 'snapshotBuiltAt': data['savedAt'],
    'totalPatterns': data['patternCount'], 'totalObservations': data['stats']['observations'],
    'totalOutcomes': data['stats']['outcomes'],
    'limits': 'Read-only snapshot metadata; no records copied; no fsync or crash durability claim.'
}
(packet / 'bank-metadata.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
