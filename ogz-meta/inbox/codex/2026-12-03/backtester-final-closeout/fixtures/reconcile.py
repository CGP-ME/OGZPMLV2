"""Reconcile retained native replay artifacts; imports no bot modules."""
import collections
import gzip
import hashlib
import json
import math
from pathlib import Path

root = Path(__file__).resolve().parents[1]
capture = root / 'attempt-01'
run = capture / 'generated/run'
out = root / 'receipts'
out.mkdir(exist_ok=True)
reports = list((run / 'reports/runs').glob('*/report-native-streams.json'))
assert len(reports) == 1
report_path = reports[0]
raw = report_path.read_bytes()
report = json.loads(raw)
summary = report['summary']
source = json.loads((run / 'source-verification.json').read_text())
custody = json.loads((capture / 'capture-receipt.json').read_text())
assert custody['launcherExit'] == custody['fixture']['childExit'] == 0
assert custody['extractionError'] is None and custody['fixture']['fixtureError'] is None
assert summary['executionComplete'] is True
assert summary['candlesProcessed'] == summary['candlesAccepted'] == 4831
for name in ['candlesRejected', 'inputErrors', 'errors', 'executionErrors', 'windowEndErrors']:
    assert summary[name] == 0, (name, summary[name])
for name in ['processingFailures', 'executionFailures', 'windowEndFailures']:
    assert report[name] == [], name
assert summary['positionResults'] == {'errors': [], 'pending': []}
trades = report['trades']
assert len(trades) == len({t['tradeId'] for t in trades}) == 42
assert summary['totalTrades'] == summary['totalExitEvents'] == len(trades)
assert all(t['isPartialClose'] is False for t in trades)
ledger = {}
for path in (run / 'reports/ledger').glob('decisions_*.jsonl'):
    for line in path.open():
        item = json.loads(line)
        if item.get('outcome'):
            assert item['tradeId'] not in ledger
            ledger[item['tradeId']] = item['outcome']
assert len(ledger) == len(trades)


def same(a, b):
    return math.isfinite(a) and math.isfinite(b) and math.isclose(a, b, abs_tol=1e-8, rel_tol=1e-10)


calculations = []
balance = summary['startingBalance']
for t in trades:
    gross = {'long': 1, 'short': -1}[t['direction']] * (t['exitPrice'] - t['entryPrice']) * t['closedOrderQuantity']
    assert same(gross, t['rawPnlDollars'])
    assert t['entryFeeDollars'] == t['entryOrderFeeDollars'] == t['exitFeeDollars'] == t['feesDollars'] == 0
    net = gross - t['feesDollars']
    assert same(net, t['netPnlDollars'])
    assert same(balance, t['balanceBefore'])
    balance += net
    assert same(balance, t['balanceAfter'])
    outcome = ledger[t['tradeId']]
    assert outcome['outcomeStatus'] == 'complete'
    assert same(outcome['netPnlDollars'], net)
    calculations.append({k: t[k] for k in ['tradeNumber', 'tradeId', 'symbol', 'direction', 'entryTime', 'exitTime']}
                        | {'quantity': t['closedOrderQuantity'], 'gross': gross, 'fees': t['feesDollars'],
                           'net': net, 'balance': balance, 'ledgerNet': outcome['netPnlDollars']})
overlaps = [(a['tradeId'], b['tradeId']) for i, a in enumerate(trades) for b in trades[i + 1:]
            if a['symbol'] == b['symbol'] and
            max(a['entryTime'], b['entryTime']) < min(a['exitTime'], b['exitTime'])]
assert not overlaps, overlaps
net_total = sum(t['netPnlDollars'] for t in trades)
assert same(net_total, summary['netPnlDollars'])
assert same(summary['startingBalance'] + net_total, summary['finalBalance'])
assert same(balance, summary['finalBalance'])
assert summary['totalFeesPaid'] == 0
assert summary['winners'] == sum(t['netPnlDollars'] > 0 for t in trades)
assert summary['losers'] == sum(t['netPnlDollars'] < 0 for t in trades)
terminal = report['windowEndPositions']
assert len(terminal) == 1
assert all(terminal[0][key] == value for key, value in trades[-1].items())
assert terminal[0]['status'] == 'closed_at_window_end' and terminal[0]['includedInTrades'] is True
assert terminal[0]['exitReason'] == 'BACKTEST_END_CLOSE'
assert terminal[0]['closedOrderQuantity'] == terminal[0]['remainingOrderQuantityBeforeExit']

prior_path = Path('ogz-meta/inbox/codex/2026-12-02/backtester-asset-occupancy/receipts/native-report.json.gz')
prior = json.loads(gzip.decompress(prior_path.read_bytes()))
fields = ['symbol', 'direction', 'timeframe', 'strategyName', 'entryTime', 'exitTime',
          'entryPrice', 'exitPrice', 'entryOrderQuantity', 'closedOrderQuantity',
          'entryOrderFeeDollars', 'entryFeeDollars', 'exitFeeDollars', 'feesDollars',
          'rawPnlDollars', 'netPnlDollars', 'isPartialClose', 'balanceBefore',
          'balanceAfter', 'exitReason', 'confidence', 'stopLoss', 'takeProfit',
          'partialFraction', 'remainingOrderQuantityBeforeExit']
assert len(prior['trades']) == len(trades)
differences = [{'row': i + 1, 'field': field, 'prior': a[field], 'current': b[field]}
               for i, (a, b) in enumerate(zip(prior['trades'], trades)) for field in fields
               if a[field] != b[field]]
assert not differences, differences
stderr = (capture / 'child.stderr').read_text()
warnings = collections.Counter()
for line in stderr.splitlines():
    if 'EAI_AGAIN api.inceptionlabs.ai' in line:
        warnings['offline_inception_dns'] += 1
    if 'feature_input_unavailable' in line:
        warnings['feature_input_unavailable'] += 1
    if 'asset_already_open' in line:
        warnings['asset_already_open'] += 1
result = {
    'sourceCommit': source['sourceCommit'], 'sourceTree': source['sourceTree'],
    'sourceFilesVerified': len(source['verified']), 'reportSha256': hashlib.sha256(raw).hexdigest(),
    'inputCandles': summary['candlesProcessed'], 'summary': summary,
    'rowsReconciled': len(calculations), 'persistedOutcomesReconciled': len(ledger),
    'sameSymbolOverlappingPairs': overlaps,
    'positionsBySymbol': dict(collections.Counter(t['symbol'] for t in trades)),
    'positionsByDirection': dict(collections.Counter(t['direction'] for t in trades)),
    'terminalClose': {k: terminal[0][k] for k in ['symbol', 'exitReason', 'isPartialClose', 'closedOrderQuantity', 'netPnlDollars']},
    'rowCalculations': calculations,
    'priorComparison': {'path': str(prior_path), 'fields': fields, 'rows': len(trades), 'differences': differences,
                        'meaning': 'Cross-build economic comparison, not an identical-source repeat.'},
    'warningCounts': dict(warnings), 'captureSeconds': custody['elapsedSeconds'],
    'verificationCorrection': 'The first analyzer compared the entire terminal-close object to its trade row. The terminal object also has four legitimate status/source fields. The corrected analyzer compares every trade field and explicitly verifies closed_at_window_end/includedInTrades; no bot or replay change was needed.',
    'limits': ['Finite five-stock, seven-native-frame sample; no whole-bot profitability acceptance.',
               'Offline isolation intentionally prevents TRAI network access; no online TRAI claim.',
               'No partial exits in this sample; separate retained production-method receipts cover partials.',
               'All original NoWick mechanical rules are not certified without the operator source specification.',
               'Existing confidence, sizing, MTF opt-ins and strategy readiness remain later walk policy work.']}
(out / 'reconciliation.json').write_text(json.dumps(result, indent=2) + '\n')
(out / 'native-report.json.gz').write_bytes(gzip.compress(raw, mtime=0))
(out / 'trades.csv').write_bytes((report_path.parent / 'trades.csv').read_bytes())
(out / 'capture.json').write_text(json.dumps(custody, indent=2) + '\n')
print(json.dumps({k: result[k] for k in ['sourceCommit', 'inputCandles', 'rowsReconciled',
      'persistedOutcomesReconciled', 'sameSymbolOverlappingPairs', 'terminalClose',
      'positionsByDirection', 'warningCounts', 'captureSeconds']}, indent=2))
