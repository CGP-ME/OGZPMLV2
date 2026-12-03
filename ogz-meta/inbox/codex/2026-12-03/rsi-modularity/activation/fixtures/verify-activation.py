"""Read fixed activation evidence; import no bot module and change no runtime state."""
from pathlib import Path
import collections
import datetime
import hashlib
import json
import re

packet = Path(__file__).resolve().parent.parent
def read(name): return json.loads((packet / name).read_text())
def sha(raw): return hashlib.sha256(raw).hexdigest()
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

before, after, final = [read(f'{label}-boundary.json') for label in ('before', 'after', 'final')]
windows = read('log-windows.json')
for window in windows['windows']:
    raw = (packet / window['capturePath']).read_bytes()
    assert len(raw) == window['bytes'] and sha(raw) == window['sha256']
processes = []
for original in before['processes']:
    later = next(row for row in final['processes'] if row['name'] == original['name'])
    expected_restart = int(original['name'] == 'ogz-prime-v2')
    assert later['restarts'] - original['restarts'] == expected_restart
    assert (later['pid'] != original['pid']) == bool(expected_restart)
    assert later['canonicalEnvironmentMatches'] and later['status'] == 'online'
    processes.append({'name': original['name'], 'restartDelta': expected_restart,
                      'pidChanged': bool(expected_restart), 'online': True})
for boundary in (after, final):
    p = boundary['preservation']
    assert p['completePriorClosedRowsPreserved'] and p['dotenvUnchanged']
    assert not p['missingJournalPaths'] and p['symbolHaltsUnchanged']
    assert all(not row['changedImmutableFields'] and (row['stillOpen'] or row['closedRecordPresent'])
               for row in p['positions'])
    assert all(row['suffix'] == '.json' for row in p['changedJournalPrefixes'])
    assert boundary['pauseReason'] is None and boundary['transition']['freezeNewEntries'] is False
states = [read(f'private/{label}-state.json') for label in ('before', 'final')]
positions = []
for key, original in states[0]['activeTrades']:
    later = dict(states[1]['activeTrades'])[key]
    owned_fields = ('symbol', 'brokerId', 'accountId', 'assetClass', 'executionMode',
                    'timeframe', 'entryPrice', 'entryTime', 'entryOrderQuantity',
                    'remainingOrderQuantity', 'frozenExitPolicy')
    assert all(original.get(field) == later.get(field) for field in owned_fields)
    positions.append({'symbol': original['symbol'], 'sameIdentityQuantityAndFrozenPolicy': True})
config = read('canonical-config-check.json')
assert all(row['matches'] for row in config['checks'].values())
assert config['botFingerprint'] == config['relayOwnerFingerprint']
live = read('live-timeframe-verification.json')
assert live['checkedCompleteAnalysisTraces'] > 0 and not live['mismatches'] and not live['incompleteTraces']
text = (packet / 'private/after-ogz-prime-v2-stdout.log').read_text().split('[RUNTIME-CONFIG-PROOF]', 1)[1]
native, gaps, rsi = collections.Counter(), [], []
for line in text.splitlines():
    match = re.search(r'\[EVAL-TRACE\]\[([^\]]+)\](.*)', line)
    if match:
        event, row = match[1], fields(match[2])
        if event == 'CANDLE_PROCESSOR_RECEIVED':
            native[(row.get('symbol'), row.get('timeframe'), row.get('sourceEventStatus'))] += 1
        if event == 'GAP_BACKFILL_COMPLETED':
            gaps.append({key: value for key, value in row.items()
                         if key not in ('accountId', 'configuration', 'scope', 'epochId')})
    if '[ORCH][NO_SIGNAL]' in line and re.search(r'nullStrategies=.*\bRSI\b', line):
        rsi.append({'lineSha256': sha(line.encode()), 'evaluation': int(re.search(r'eval=(\d+)', line)[1]),
                    'returnedNull': True})
assert rsi
stderr = (packet / 'private/after-ogz-prime-v2-stderr.log').read_text()
assert not any(marker in text + stderr for marker in ('[RSI-CONFIG]', 'TypeError', 'ReferenceError', 'STRATEGY_UNAVAILABLE'))
summary = read('passive-window-summary.json')
assert not summary['parseErrors']
assert summary['hydration'][-1]['hydratedCount'] == 35
assert summary['hydration'][-1]['unavailableCount'] == summary['hydration'][-1]['recoveryPendingCount'] == 0
result = {'verifiedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
          'fixedLogWindowsVerified': len(windows['windows']), 'processes': processes,
          'configuration': config['checks'], 'positions': positions,
          'closedRowsPreserved': final['preservation']['closedRowsBefore'],
          'journalPreservation': final['preservation'],
          'freshTraceCounts': summary['botTraceCountsAfterConfigurationProof'],
          'nativeReceivesAfterNewConfigProof': [dict(symbol=s, timeframe=t, status=v, count=n)
              for (s, t, v), n in sorted(native.items())],
          'rsiEvaluatorObservations': rsi, 'gapBackfillReceipts': gaps,
          'completeAnalysisTracesMatchedToSavedDecisions': live['checkedCompleteAnalysisTraces'],
          'stderrLines': stderr.splitlines(),
          'limits': ['No fresh fill in this fixed window; RSI null decisions do not prove a qualifying live RSI entry.',
                     'Canonical launch environments are checked for four roles; the full in-memory fingerprint is the bot owner receipt.',
                     'Runtime uses the recorded inherited working source plus the reviewed RSI change, not a clean committed checkout.',
                     'The inherited missing RSI/MA input reporting gap remains in REVIEW.md.']}
(packet / 'verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({key: result[key] for key in ('fixedLogWindowsVerified', 'positions', 'closedRowsPreserved',
    'completeAnalysisTracesMatchedToSavedDecisions', 'rsiEvaluatorObservations', 'gapBackfillReceipts', 'stderrLines')}))
