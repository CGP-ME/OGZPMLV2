"""Read existing candle payloads; write metadata only. No production imports or dataset writes."""
from pathlib import Path
from datetime import datetime, timezone
from collections import Counter
import hashlib
import json
import math
import re

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = Path(__file__).resolve().parent
FRAME_MS = {'1m': 60000, '5m': 300000, '15m': 900000, '30m': 1800000,
            '1h': 3600000, '4h': 14400000, '1d': 86400000}

def time_ms(value):
    if isinstance(value, str) and not re.fullmatch(r'[0-9.]+', value):
        return int(datetime.fromisoformat(value.replace('Z', '+00:00')).timestamp() * 1000)
    n = float(value)
    if not math.isfinite(n):
        raise ValueError('non-finite timestamp')
    return int(n * 1000 if n < 100000000000 else n)

def iso(value):
    return datetime.fromtimestamp(value / 1000, timezone.utc).isoformat().replace('+00:00', 'Z') if value is not None else None

def inspect(name):
    file = ROOT / name
    before = file.stat()
    raw = file.read_bytes()
    data = json.loads(raw)
    after = file.stat()
    metadata = data.get('metadata', {}) if isinstance(data, dict) else {}
    if not isinstance(metadata, dict):
        metadata = {}
    frame_match = re.search(r'(?:^|[-_])(1m|5m|15m|30m|1h|4h|1d)(?:[-_.]|$)', file.name, re.I)
    filename_frame = frame_match.group(1).lower() if frame_match else None
    declared_frame = metadata.get('timeframe') or (data.get('timeframe') if isinstance(data, dict) else None)
    analysis_frame = declared_frame or filename_frame
    if isinstance(data, list):
        rows, container, structural = data, 'array', True
    elif isinstance(data.get('candles'), list):
        rows, container, structural = data['candles'], 'candles', True
    elif isinstance(data.get('bars'), list):
        rows, container, structural = data['bars'], 'bars (raw API wrapper)', False
    elif isinstance(data.get('result'), dict):
        arrays = [(key, value) for key, value in data['result'].items() if isinstance(value, list)]
        if len(arrays) != 1:
            raise ValueError('ambiguous raw result arrays: ' + name)
        key, rows = arrays[0]
        container, structural = 'result.' + key + ' (raw API row arrays)', False
    else:
        return {'path': name, 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw),
                'container': 'unrecognized', 'topKeys': list(data) if isinstance(data, dict) else None}
    values, invalid, fields, completion = [], 0, Counter(), Counter()
    prices_invalid = 0
    for row in rows:
        try:
            if isinstance(row, dict):
                fields.update(row.keys())
                key = next(k for k in ['timestamp', 't', 'time'] if k in row)
                values.append(time_ms(row[key]))
                for k in ['complete', 'isClosed']:
                    if k in row:
                        completion[k + '=' + str(row[k])] += 1
                numbers = [float(row[short] if short in row else row[long]) for short, long in
                           [('o', 'open'), ('h', 'high'), ('l', 'low'), ('c', 'close'), ('v', 'volume')]]
                o, h, l, c, v = numbers
                if not all(math.isfinite(x) for x in numbers) or min(o, h, l, c) <= 0 or h < max(o, l, c) or l > min(o, c) or v < 0:
                    prices_invalid += 1
            elif isinstance(row, list):
                values.append(time_ms(row[0]))
            else:
                invalid += 1
        except (KeyError, StopIteration, ValueError, TypeError, IndexError):
            invalid += 1
    diffs = [b - a for a, b in zip(values, values[1:])]
    duration = FRAME_MS.get(analysis_frame)
    top_identity = {k: data[k] for k in ['symbol', 'timeframe', 'provider', 'feed', 'adjustment', 'sessionProfile', 'timestampConvention'] if isinstance(data, dict) and k in data}
    metadata_identity = {k: metadata[k] for k in ['symbol', 'timeframe', 'alpacaTimeframe', 'provider', 'feed', 'feedType', 'adjustment', 'sessionProfile', 'timestampConvention', 'source', 'requestedStart', 'requestedEnd', 'generatedAt', 'candleCount'] if k in metadata}
    return {'path': name, 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw),
            'unchangedDuringRead': before.st_size == after.st_size and before.st_mtime_ns == after.st_mtime_ns,
            'container': container, 'replayContainerCompatible': structural,
            'metadata': metadata_identity, 'topLevelIdentity': top_identity,
            'declaredFrame': declared_frame, 'filenameFrameLead': filename_frame,
            'frameUsedForIntervalArithmetic': analysis_frame,
            'frameArithmeticBasis': 'declared file metadata' if declared_frame else 'filename lead only; not an authenticated identity declaration',
            'rowCount': len(rows), 'timestampCount': len(values), 'invalidRowsOrFields': invalid,
            'objectOhlcvGeometryFailures': prices_invalid if rows and isinstance(rows[0], dict) else None,
            'firstIsoInSuppliedOrder': iso(values[0]) if values else None,
            'lastIsoInSuppliedOrder': iso(values[-1]) if values else None,
            'minTimestampMs': min(values) if values else None, 'maxTimestampMs': max(values) if values else None,
            'firstImpliedCloseIso': iso(values[0] + duration) if values and duration else None,
            'lastImpliedCloseIso': iso(values[-1] + duration) if values and duration else None,
            'duplicateTimestamps': len(values) - len(set(values)), 'nonIncreasingSteps': sum(x <= 0 for x in diffs),
            'overlapStepsAtNamedFrameDuration': sum(x < duration for x in diffs) if duration else None,
            'cadenceStepCountsMs': Counter(diffs).most_common(5), 'suppliedCompletionFlags': dict(completion),
            'rowFieldOccurrenceCounts': dict(fields),
            'custodyQualifier': 'In-place existing file read; provenance metadata is recorded as declared, without independent provider verification. No candle payload copied to this packet.'}

names = []
for file in sorted((ROOT / 'tuning').glob('*.json')):
    if re.search(r'(report|results|summary|baseline)', file.name, re.I):
        continue
    names.append(str(file.relative_to(ROOT)))
names += ['data/btc-15m-2025.json', 'data/kraken-btc-15m-recent.json']
stock = ROOT / 'ogz-meta/inbox/codex/2026-11-23/stop2-configured-stock-history/private'
names += [str(p.relative_to(ROOT)) for p in sorted(stock.glob('*-*-0.json'))
          if re.fullmatch(r'(TSLA|NVDA|COIN|MARA|RIOT)-(1m|5m|15m|30m|1h|4h|1d)-0.json', p.name)]
for folder in ['stop2-paper-activation', 'stop2-cleanup-activation']:
    directory = ROOT / 'ogz-meta/inbox/codex/2026-11-19' / folder / 'private'
    names += [str(p.relative_to(ROOT)) for p in sorted(directory.glob('kraken-rest-*.json'))]
names.append('ogz-meta/inbox/codex/2026-11-11/backtest-rest-review/live-bitstamp/candles.json')
records = [inspect(name) for name in names]
result = {'createdUtc': datetime.now(timezone.utc).isoformat(), 'fileCount': len(records),
          'method': 'Read-only JSON and timestamp/field arithmetic with Python standard library; no trading imports, runtime calls, tests or dataset generation.',
          'records': records,
          'excludedContents': ['data/candle-history.json and other runtime/state/journal/bank files',
                               'live-wire, live-settings, transition, account and activation records',
                               'private HTTP headers and request credentials',
                               'archived review ledgers, source snapshots and prior technical findings']}
target = LANE / 'HISTORICAL-INVENTORY.json'
with target.open('x') as out:
    json.dump(result, out, indent=2)
    out.write('\n')
print(json.dumps({'inventory': str(target.relative_to(ROOT)), 'files': len(records),
                  'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                  'shapeCounts': dict(Counter(r['container'] for r in records))}, indent=2))
for r in records:
    print(json.dumps({k: r.get(k) for k in ['path', 'rowCount', 'declaredFrame', 'filenameFrameLead', 'firstIsoInSuppliedOrder', 'lastIsoInSuppliedOrder', 'duplicateTimestamps', 'nonIncreasingSteps', 'overlapStepsAtNamedFrameDuration', 'invalidRowsOrFields']}, separators=(',', ':')))
