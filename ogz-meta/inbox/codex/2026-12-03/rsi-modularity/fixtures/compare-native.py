"""Compare retained real-runner reports; this reads data and imports no bot code."""
from pathlib import Path
import collections
import gzip
import hashlib
import json

PACKET = Path(__file__).resolve().parent.parent
RECEIPTS = PACKET / 'receipts'
before = json.loads(gzip.decompress((RECEIPTS / 'native-before-report.json.gz').read_bytes()))
after = json.loads(gzip.decompress((RECEIPTS / 'native-after-report.json.gz').read_bytes()))
differences = []


def compare(a, b, path):
    if type(a) != type(b):
        differences.append(path)
    elif isinstance(a, dict):
        for key in sorted(a.keys() | b.keys()):
            if key not in a or key not in b:
                differences.append(path + '.' + key)
            else:
                compare(a[key], b[key], path + '.' + key)
    elif isinstance(a, list):
        if len(a) != len(b):
            differences.append(path + '.length')
        for index, (left, right) in enumerate(zip(a, b)):
            compare(left, right, f'{path}[{index}]')
    elif a != b:
        differences.append(path)


sections = ['summary', 'trades', 'windowEndPositions', 'executionFailures',
            'windowEndFailures', 'processingFailures', 'metrics', 'dataCoverage']
for section in sections:
    compare(before[section], after[section], section)
allowed = {'summary.duration'}
for index in range(len(before['trades'])):
    allowed.update(f'trades[{index}].{field}' for field in (
        'tradeId', 'frozenExitPolicy.builtAtMs', 'frozenExitPolicy.policyHash',
        'frozenExitPolicy.configuration.fingerprint'))
unexpected = [path for path in differences if path not in allowed]
assert not unexpected, unexpected
for report in [before, after]:
    assert report['summary']['executionComplete'] is True
    assert report['dataCoverage']['complete'] is True
    assert report['dataCoverage']['candlesProcessed'] == 4831
    assert len(report['trades']) == report['summary']['totalTrades'] == 38
    assert not report['windowEndPositions']
    for section in ['executionFailures', 'windowEndFailures', 'processingFailures']:
        assert report[section] == []
    for key in ['settings', 'internals', 'settingsHash', 'internalsHash']:
        assert before['configuration'][key] == after['configuration'][key]

overlaps = []
for index, trade in enumerate(after['trades']):
    for other in after['trades'][index + 1:]:
        if trade['symbol'] != other['symbol']:
            continue
        if max(trade['entryTime'], other['entryTime']) < min(trade['exitTime'], other['exitTime']):
            overlaps.append([trade['tradeNumber'], other['tradeNumber']])
assert not overlaps, overlaps
receipt = {
    'comparedSections': sections,
    'beforeAndAfterComplete': True,
    'candlesProcessedEach': 4831,
    'completedPositionsEach': 38,
    'strategyCounts': dict(collections.Counter(t['strategyName'] for t in after['trades'])),
    'startingBalanceEach': after['summary']['startingBalance'],
    'finalBalanceEach': after['summary']['finalBalance'],
    'netPnlDollarsEach': after['summary']['netPnlDollars'],
    'feesDollarsEach': after['summary']['totalFeesPaid'],
    'unexpectedDifferences': unexpected,
    'sameSymbolPositionOverlaps': overlaps,
    'allowedDifferencesObserved': differences,
    'allowedDifferenceReason': 'Independent runs have distinct generated trade IDs, wall-clock duration and policy build times. Separate output/state descriptor paths change configuration provenance fingerprints and the policy hashes containing them. All other frozen policy fields, configuration revisions/hashes and trade fields match exactly.',
    'sourceEvidence': ['foundation/ConfigLoader.js:2223', 'core/dto/FrozenExitPolicy.js:43', 'core/PolicyBuilder.js:556'],
    'limitations': ['The 35-stream historical sample has no completed RSI position; the separate actual-method before/after receipts cover qualifying RSI signals and selection.',
                    'This is isolated historical execution, not broker execution or natural runtime activation.',
                    'Existing feature-input warnings and blocked TRAI network attempts remain retained in raw logs.'],
    'reports': {name: hashlib.sha256((RECEIPTS / name).read_bytes()).hexdigest()
                for name in ['native-before-report.json.gz', 'native-after-report.json.gz']},
}
(RECEIPTS / 'native-comparison.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({key: receipt[key] for key in ['candlesProcessedEach', 'completedPositionsEach',
                 'finalBalanceEach', 'unexpectedDifferences', 'sameSymbolPositionOverlaps']}))
