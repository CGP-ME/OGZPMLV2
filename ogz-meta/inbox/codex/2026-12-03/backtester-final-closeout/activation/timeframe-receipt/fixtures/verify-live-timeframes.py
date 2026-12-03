"""Compare fixed post-reload trace notifications with their saved decisions."""
from pathlib import Path
import collections, datetime, hashlib, json, re

packet = Path(__file__).resolve().parent.parent
log = packet / 'private/after-ogz-prime-v2-stdout.log'
raw = log.read_bytes()
text = raw.decode(errors='replace')
text = text[text.index('[CHECKPOINT-001] Environment loaded via ConfigLoader'):]
decoder = json.JSONDecoder()
def fields(text):
    result, pos = {}, 0
    while match := re.search(r'\b(\w+)=', text[pos:]):
        start = pos + match.end()
        try:
            value, size = decoder.raw_decode(text[start:])
        except json.JSONDecodeError:
            end = text.find(' ', start)
            end = len(text) if end < 0 else end
            value, size = text[start:end], end - start
        result[match[1]] = value
        pos = start + size
    return result

events = collections.defaultdict(dict)
for line in text.splitlines():
    m = re.search(r'\[EVAL-TRACE\]\[([^\]]+)\](.*)', line)
    if not m: continue
    name = m[1]
    if name not in ('ANALYSIS_START', 'STRATEGY_DECISION', 'DECISION_AUTOPSY', 'EXECUTE_HANDOFF', 'EXECUTE_RETURN'): continue
    row = fields(m[2]); key = row.get('traceId')
    if key:
        events[key][name] = {k: row.get(k) for k in ('symbol', 'timeframe', 'action', 'executionMode', 'persisted')}
assert events, 'No fresh decision evidence'
autopsy_path = Path('logs/decisions/autopsy_2026-12-03.jsonl')
with autopsy_path.open('rb') as f:
    start = max(0, autopsy_path.stat().st_size - 16 * 1024 * 1024)
    f.seek(start)
    if start: f.readline()
    saved_lines = f.read().splitlines()
saved = {}
for line in saved_lines:
    row = json.loads(line)
    if row.get('traceId') in events:
        saved[row['traceId']] = {'symbol': row['symbol'], 'timeframe': row['timeframe'],
            'executionMode': row['executionMode'], 'lineSha256': hashlib.sha256(line).hexdigest()}
checks, incomplete, mismatches = [], [], []
for key, stages in events.items():
    if 'ANALYSIS_START' not in stages: continue
    required = ('STRATEGY_DECISION', 'DECISION_AUTOPSY')
    if not all(s in stages for s in required) or key not in saved:
        incomplete.append(key); continue
    expected = stages['ANALYSIS_START']['timeframe']
    valid = all(stages[name]['timeframe'] == expected for name in required) and saved[key]['timeframe'] == expected
    row = {'traceId': key, 'timeframe': expected, 'consistent': valid, 'stages': stages, 'savedDecision': saved[key]}
    checks.append(row)
    if not valid: mismatches.append(key)
result = {'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'logSha256': hashlib.sha256(raw).hexdigest(), 'checkedCompleteAnalysisTraces': len(checks),
    'timeframes': sorted({v['timeframe'] for v in checks}), 'mismatches': mismatches,
    'incompleteTraces': incomplete, 'checks': checks,
    'limit': 'Natural fixed paper observation. The two reviewed notification fields and saved evaluation are compared to ANALYSIS_START; execution handoff is retained separately because an exit can belong to another timeframe. Not all timeframes, strategies, fills or exit-only cases.'}
(packet / 'live-timeframe-verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({k: v for k, v in result.items() if k != 'checks'}, indent=2))
assert checks and not mismatches and not incomplete
