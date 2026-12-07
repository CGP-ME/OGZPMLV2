"""Verify the frozen native cache observation without importing trading code."""
from pathlib import Path
import collections
import hashlib
import json
import math

packet = Path(__file__).resolve().parent.parent
body = (packet / 'private/observed-candle-history.json').read_bytes()
current = json.loads(body)
before = json.loads((packet / 'private/before-candle-history.json').read_text())
assert current['schemaVersion'] == 3 and current['unit'] == 'ms'
assert current['legacy'] == before['legacy']
slots, origins = [], collections.Counter()
for key, rows in current['histories'].items():
    broker, symbol, timeframe = json.loads(key)
    times = []
    for row in rows:
        assert (row['brokerId'], row['symbol'], row['timeframe']) == (broker, symbol, timeframe)
        assert row['historyComplete'] is True
        assert all(isinstance(row[k], (int, float)) and math.isfinite(row[k])
                   for k in ('t', 'etime', 'o', 'h', 'l', 'c', 'v'))
        assert row['t'] < row['etime'] <= row['historyObservedAt'] and row['v'] >= 0
        assert row['l'] <= min(row['o'], row['c']) <= max(row['o'], row['c']) <= row['h']
        times.append(row['t'])
        origins[row['historyOrigin']] += 1
    assert times == sorted(set(times))
    slots.append({'broker': broker, 'symbol': symbol, 'timeframe': timeframe,
                  'completedNativeRows': len(rows)})
assert set(origins) <= {'broker_rest', 'broker_native'} and len(slots) == 35
result = {'rawSha256': hashlib.sha256(body).hexdigest(), 'savedAt': current['savedAt'],
          'slots': slots, 'totalRows': sum(row['completedNativeRows'] for row in slots),
          'origins': dict(origins), 'priorLegacyBodyEqual': True,
          'allRowsCompletedNativeValid': True}
(packet / 'cache-verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({key: value for key, value in result.items() if key != 'slots'}))
