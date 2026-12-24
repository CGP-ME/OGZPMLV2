"""Read-only joins between activation, canonical state, journal and real browser."""
from pathlib import Path
from urllib.parse import quote
import datetime
import hashlib
import json

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
read = lambda path: json.loads(path.read_text())
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
before, after, observed = [read(packet / f'runtime-{label}.json') for label in ('before', 'after', 'observed')]
activation = read(packet / 'activation-command.json')
assert activation['exitCode'] == 0
assert before['head'] == after['head'] == observed['head'] == activation['sourceCommit']
assert before['configHashes'] == after['configHashes'] == observed['configHashes']
assert before['credentialFileSha256'] == after['credentialFileSha256'] == observed['credentialFileSha256']
sources = [read(private / f'{label}-source.json') for label in ('before', 'after', 'observed')]
assert sources[0] == sources[1] == sources[2]
processes = [{p['name']: p for p in r['processes']} for r in (before, after, observed)]
for name, prior in processes[0].items():
    loaded, final = processes[1][name], processes[2][name]
    assert loaded['pid'] == final['pid'] and loaded['restartCount'] == final['restartCount']
    if name == 'ogz-prime-v2':
        assert loaded['pid'] != prior['pid'] and loaded['restartCount'] == prior['restartCount'] + 1
    else:
        assert prior['pid'] == loaded['pid'] and prior['restartCount'] == loaded['restartCount']
    assert loaded['canonicalLaunchEnvironmentMatches'] and final['canonicalLaunchEnvironmentMatches']

start_positions, end_positions = [read(private / f'{label}-positions.json') for label in ('before', 'observed')]
start_closed, end_closed = [read(private / f'{label}-closed-hashes.json') for label in ('before', 'observed')]
assert all(end_closed.get(key) == value for key, value in start_closed.items())
fields = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass',
          'timeframe', 'entryPrice', 'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit',
          'entryStrategy', 'entryInstructions', 'exitContract', 'frozenExitPolicy', 'scopeKey']
custody = []
for key, trade in start_positions.items():
    assert key in end_positions, 'Saved position requires separate natural-close evidence'
    current = end_positions[key]
    assert all(field in trade and trade[field] == current[field] for field in fields)
    assert trade['remainingOrderQuantity'] == current['remainingOrderQuantity']
    assert trade['decisionLedger']['positionSizing'] == current['decisionLedger']['positionSizing']
    custody.append({'symbol': trade['symbol'], 'executionMode': trade['executionMode'],
                    'verifiedEntryFields': len(fields), 'remainingQuantity': current['remainingOrderQuantity'],
                    'entrySizingUnchanged': True})

browser = read(private / 'browser-first-after.json')
frames = read(private / 'browser-frames-first-after.json')
assert browser['completed'] and not browser['pageErrors']
assert browser['before'] == browser['after'] == before['configHashes']
baseline = read(packet / 'browser-baseline.json')
expected_controls = {item['path']: item['browserValue'] for item in baseline['controls']}
assert {item['path']: item['value'] for item in browser['controls']} == expected_controls
assert all(item['present'] and not item['disabled'] for item in browser['controls'])
for served in browser['sourceResponses']:
    assert served.get('deliveredSha256') == served.get('localSha256') and served.get('deliveredSha256'), served['path']
snapshots = [item['data'] for item in frames if item['page'] == 'dashboard' and item['data']['type'] == 'state_update']
assert snapshots and browser['sizingRows']
activated_at = datetime.datetime.fromisoformat(activation['completedAt']).timestamp() * 1000
assert all(frame['timestamp'] > activated_at for frame in snapshots)
joins = []
for row in browser['sizingRows']:
    trade = end_positions[row['tradeId']]
    receipt = trade['decisionLedger']['positionSizing']
    matched = [(frame, p) for frame in snapshots for p in frame['state']['positions'] if p['tradeId'] == row['tradeId']]
    assert matched and all(p['entrySizing'] == receipt for _, p in matched)
    assert all(frame.get('ownerId') for frame, _ in matched)
    assert row['detailVisible']
    expected = {
        'Executed entry': f"${receipt['finalSizeUsd']:.2f}",
        'Equity at entry': f"${receipt['accountEquity']:.2f}",
        'Entry allocation': f"{receipt['finalPercent'] * 100:.2f}%",
        'Confidence size factor': f"{receipt['confidenceMultiplier']:.4f}x",
        'Combined size factor': f"{receipt['confluenceMultiplier']:.4f}x",
        'Configured base': f"{receipt['basePercent'] * 100:.2f}%",
    }
    budget = receipt['sizingBudget']
    for label, key in [('Requested', 'requestedSizeUsd'), ('After limits', 'limitedSizeUsd'), ('Rounded plan', 'plannedSizeUsd')]:
        expected[label] = f"${budget[key]:.2f}"
    for label, key in [('Position maximum', 'configuredPositionMaximumUsd'), ('Absolute position cap', 'absolutePositionCapUsd'),
                       ('Remaining book allowance', 'aggregateRemainingUsd'), ('Available capital at entry', 'availableCapitalUsd')]:
        expected[label] = f"${budget['limits'][key]:.2f}"
    assert row['cells'] == expected
    assert receipt['formula'] in row['text']
    parts = [quote(str(trade[key]), safe="-_.!~*'()") for key in
             ('executionMode', 'brokerId', 'accountId', 'assetClass', 'symbol', 'timeframe')]
    ledger = root / 'data/journal' / '__'.join(f'{len(value)}-{value}' for value in parts) / 'trade-ledger.jsonl'
    entry = None
    with ledger.open() as lines:
        for line in lines:
            record = json.loads(line)
            if record.get('event') == 'ENTRY' and record.get('orderId') == trade['orderId']:
                assert entry is None, 'Multiple matching entry receipts need investigation'
                entry = record
    assert entry and entry['positionSizing'] == receipt
    kept = private / ('entry-journal-' + hashlib.sha256(row['tradeId'].encode()).hexdigest()[:12] + '.json')
    kept.write_text(json.dumps(entry, indent=2) + '\n'); kept.chmod(0o600)
    joins.append({'symbol': trade['symbol'], 'direction': trade['direction'], 'strategy': trade['entryStrategy'],
                  'timeframe': trade['timeframe'], 'executionMode': trade['executionMode'],
                  'matchingSnapshots': len(matched), 'displayedCells': expected,
                  'receiptStateJournalAndBrowserAgree': True, 'journalReceiptSha256': sha(kept)})
assert 'cap 50% equity' not in browser['sizingText'] and 'Max Loss' not in browser['sizingText']
result = {'sourceCommit': activation['sourceCommit'], 'remoteCommitAtActivation': activation['remoteCommit'],
          'activation': activation['argv'], 'observedAt': observed['capturedAt'],
          'onlyBotRestartedOnce': True, 'stableAfterActivation': True, 'canonicalLaunchEnvironmentsMatch': True,
          'sourceFilesMatched': len(sources[0]), 'canonicalConfigsAndCredentialsUnchanged': True,
          'savedPositionCustody': custody, 'priorCompletedRecordsPreserved': len(start_closed),
          'completedRecordCountAfter': len(end_closed), 'stateSizingJournalBrowserJoins': joins,
          'browser': {'version': browser['browserVersion'], 'startedAt': browser['startedAt'], 'finishedAt': browser['finishedAt'],
                      'controlPage': browser['controlPage'], 'dashboardPage': browser['dashboardPage'],
                      'controlsObserved': len(browser['controls']), 'controlValuesUnchanged': True, 'pageErrors': browser['pageErrors'],
                      'initialUnauthenticatedResponses': browser['http'], 'sourceFilesDelivered': len(browser['sourceResponses'])},
          'pauseReason': observed['pauseReason'], 'symbolHaltCount': observed['symbolHaltCount'], 'transition': observed['transition'],
          'privateEvidenceHashes': {name: sha(private / name) for name in
                                   ('browser-first-after.json', 'browser-frames-first-after.json', 'sizing-after.png')},
          'limits': 'Real public Chromium and running paper owner. Live unchanged-value Save is separate; no live changed-policy application, broker fill, profitability or whole-dashboard acceptance is claimed.'}
(packet / 'runtime-browser-verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
