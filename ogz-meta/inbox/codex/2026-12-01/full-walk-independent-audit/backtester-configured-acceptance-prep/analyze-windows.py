"""Metadata-only causal availability arithmetic; does not produce replay data."""
from pathlib import Path
from datetime import datetime, timezone
from bisect import bisect_right
import hashlib
import json

ROOT = Path('/opt/ogzprime/OGZPMLV2')
LANE = Path(__file__).resolve().parent
FRAMES = {'1m': 60000, '5m': 300000, '15m': 900000, '30m': 1800000,
          '1h': 3600000, '4h': 14400000, '1d': 86400000}

def ms(value):
    return int(datetime.fromisoformat(value.replace('Z', '+00:00')).timestamp() * 1000) if isinstance(value, str) else int(value * 1000)

def iso(value):
    return datetime.fromtimestamp(value / 1000, timezone.utc).isoformat().replace('+00:00', 'Z') if value is not None else None

inventory = json.loads((LANE / 'HISTORICAL-INVENTORY.json').read_text())
identities = {r['path']: r['sha256'] for r in inventory['records']}
def read(name):
    raw = (ROOT / name).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == identities[name]
    return json.loads(raw)

def describe(group, threshold):
    minute = {symbol: frames['1m'] for symbol, frames in group.items()}
    start = max(times[0] for times in minute.values())
    end = min(times[-1] for times in minute.values())
    counts = {symbol: {frame: bisect_right(times, end) for frame, times in frames.items()} for symbol, frames in group.items()}
    ready = []
    deficient = []
    for symbol, frames in group.items():
        for frame, times in frames.items():
            minimum = threshold.get(frame, 50)
            if len(times) < minimum:
                deficient.append({'symbol': symbol, 'timeframe': frame, 'availableTotal': len(times), 'requiredForThisAnalysis': minimum})
            else:
                ready.append(times[minimum - 1])
    mature_at = max(ready) if not deficient else None
    return {'commonOneMinuteCloseStart': iso(start), 'commonOneMinuteCloseEnd': iso(end),
            'commonMinuteIntervalExists': start <= end,
            'closedHistoryCountsByCommonMinuteEnd': counts,
            'thresholdsUsed': threshold, 'deficientStreams': deficient,
            'allRequiredHistoriesAvailableAt': iso(mature_at),
            'matureCommonIntervalStart': iso(max(start, mature_at)) if mature_at is not None and max(start, mature_at) <= end else None,
            'matureCommonIntervalEnd': iso(end) if mature_at is not None and max(start, mature_at) <= end else None}

stocks = {}
stock_root = 'ogz-meta/inbox/codex/2026-11-23/stop2-configured-stock-history/private'
for symbol in ['TSLA', 'NVDA', 'COIN', 'MARA', 'RIOT']:
    stocks[symbol] = {}
    for frame, duration in FRAMES.items():
        body = read(f'{stock_root}/{symbol}-{frame}-0.json')
        assert body['symbol'] == symbol
        stocks[symbol][frame] = [ms(row['t']) + duration for row in body['bars']]

entry_thresholds = {frame: 225 if frame in ['1m', '5m', '15m', '1h', '4h'] else 50 for frame in FRAMES}
stock_result = {'analysis': describe(stocks, entry_thresholds),
                'allFramesAtFiftyBars': describe(stocks, {frame: 50 for frame in FRAMES}),
                'perSymbolMinuteBounds': {symbol: [iso(frames['1m'][0]), iso(frames['1m'][-1])] for symbol, frames in stocks.items()},
                'qualification': 'Fixed-duration closes follow the delivered replay contract, conditional on the frame named in each raw-response filename. The responses themselves omit feed/frame/capture-completion metadata; this is not an admission or provenance certification.'}

kraken_root = 'ogz-meta/inbox/codex/2026-11-19/stop2-cleanup-activation/private'
crypto = {}
for prefix in ['kraken-rest-', 'kraken-rest-compare-']:
    frames = {}
    keys = set()
    for frame, duration in FRAMES.items():
        body = read(f'{kraken_root}/{prefix}{frame}.json')
        arrays = [(key, rows) for key, rows in body['result'].items() if isinstance(rows, list)]
        assert len(arrays) == 1
        pair, rows = arrays[0]
        keys.add(pair)
        # Analyze the prefix only; do not export or rewrite a dataset. The final
        # response row's closed status is not certified by this preparation.
        frames[frame] = [ms(row[0]) + duration for row in rows[:-1]]
    group = {'response-pair:' + ','.join(sorted(keys)): frames}
    crypto[prefix] = {'rawResultPairKeys': sorted(keys), 'rowsPerFrameConsidered': {k: len(v) for k, v in frames.items()},
                      'analysisExcludingLastRawRowPerFrame': describe(group, entry_thresholds),
                      'qualification': 'Conditional metadata calculation excludes the final raw row per frame without changing files. It does not certify provider completion, identity provenance, raw-wrapper admission, crypto configuration or trade execution. Daily context can be available before the minute window; a daily close inside that short window is not required for causal observation.'}

result = {'createdUtc': datetime.now(timezone.utc).isoformat(),
          'method': 'Count supplied native rows whose implied fixed-duration close is no later than each candidate decision cutoff. Do not use future higher-frame rows as warmup. No aggregation, relabeling, dataset creation, imports or tests.',
          'maturityLowerBoundBasis': 'MADynamicSR requires max(entryMaPeriod=20,srMaPeriod=200)+slopeLookback=5+historyPadding=20 => 225 entry-frame bars. MTF slow SMA requires 50 closed bars, although readiness starts at 30. These are source-backed lower bounds, not exhaustive proof that every feature is mature.',
          'stockResponses': stock_result, 'krakenResponses': crypto,
          'inputIdentityBasis': 'HISTORICAL-INVENTORY.json; all input hashes rechecked before this arithmetic.'}
with (LANE / 'CAUSAL-WINDOWS.json').open('x') as out:
    json.dump(result, out, indent=2)
    out.write('\n')
print(json.dumps(result, indent=2))
