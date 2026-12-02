"""Reconcile captured execution records without importing trading code."""
import argparse
import gzip
import hashlib
import json
import math
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--capture', required=True)
parser.add_argument('--receipts', required=True)
args = parser.parse_args()
capture = Path(args.capture).resolve()
receipts = Path(args.receipts).resolve()
receipts.mkdir()
custody = json.loads((capture / 'capture-receipt.json').read_text())
assert custody['launcherExit'] == 0 and custody['extractionError'] is None
assert custody['fixture']['childExit'] == 0
run = capture / 'generated/run'
source = json.loads((run / 'source-verification.json').read_text())
fields = ['symbol', 'direction', 'timeframe', 'strategyName', 'entryTime', 'exitTime',
          'entryPrice', 'exitPrice', 'entryOrderQuantity', 'closedOrderQuantity',
          'entryOrderFeeDollars', 'entryFeeDollars', 'exitFeeDollars', 'feesDollars',
          'rawPnlDollars', 'netPnlDollars', 'isPartialClose', 'balanceBefore',
          'balanceAfter', 'exitReason', 'confidence', 'stopLoss', 'takeProfit',
          'partialFraction', 'remainingOrderQuantityBeforeExit']


def same(a, b):
    return math.isfinite(a) and math.isfinite(b) and math.isclose(a, b, abs_tol=1e-8, rel_tol=1e-10)


def one(paths):
    found = list(paths)
    assert len(found) == 1, [str(p) for p in found]
    return found[0]


cases = []
raw_trades = []
for label in ['zero-1', 'zero-2', 'commissions']:
    directory = run / label
    native_path = one(directory.rglob('report-native-streams.json'))
    matrix_path = one(directory.glob('matrix-*.json'))
    native_bytes = native_path.read_bytes()
    matrix_bytes = matrix_path.read_bytes()
    native = json.loads(native_bytes)
    matrix = json.loads(matrix_bytes)
    assert matrix['totalConfigs'] == matrix['parsedConfigs'] == 1
    assert matrix['erroredConfigs'] == 0 and not matrix['failed']
    worker = matrix['results'][0]
    assert worker['exitCode'] == 0 and worker['executionComplete'] is True
    summary = native['summary']
    assert summary['executionComplete'] is True
    assert summary['candlesProcessed'] == summary['candlesAccepted'] == 4831
    for name in ['candlesRejected', 'inputErrors', 'errors', 'executionErrors', 'windowEndErrors']:
        assert summary[name] == 0, (label, name, summary[name])
    assert not native['processingFailures'] and not native['executionFailures']
    assert not native['windowEndFailures'] and not native['windowEndPositions']
    trades = native['trades']
    assert trades and all(t['isPartialClose'] is False for t in trades)
    assert len({t['tradeId'] for t in trades}) == len(trades)
    assert summary['totalTrades'] == summary['totalExitEvents'] == len(trades)
    assert not summary['positionResults']['errors'] and not summary['positionResults']['pending']
    ledger = {}
    for path in (directory / 'ledger').glob('decisions_*.jsonl'):
        for line in path.open():
            item = json.loads(line)
            if item.get('outcome'):
                ledger[item['tradeId']] = item['outcome']
    calculations = []
    for t in trades:
        sign = {'long': 1, 'short': -1}[t['direction']]
        gross = sign * (t['exitPrice'] - t['entryPrice']) * t['closedOrderQuantity']
        assert same(gross, t['rawPnlDollars'])
        entry_fee = 0 if label != 'commissions' else max(t['entryOrderQuantity'] * 0.005, 0.75)
        exit_fee = 0 if label != 'commissions' else max(t['closedOrderQuantity'] * 0.005, 0.75)
        assert same(entry_fee, t['entryOrderFeeDollars']) and same(entry_fee, t['entryFeeDollars'])
        assert same(exit_fee, t['exitFeeDollars'])
        fees = entry_fee + exit_fee
        net = gross - fees
        assert same(fees, t['feesDollars']) and same(net, t['netPnlDollars'])
        assert same(t['balanceBefore'] + net, t['balanceAfter'])
        outcome = ledger[t['tradeId']]
        assert outcome['outcomeStatus'] == 'complete'
        assert same(outcome['netPnlDollars'], net)
        calculations.append({'tradeNumber': t['tradeNumber'], 'tradeId': t['tradeId'],
                             'symbol': t['symbol'], 'direction': t['direction'],
                             'gross': gross, 'fees': fees, 'net': net,
                             'balanceBefore': t['balanceBefore'], 'balanceAfter': t['balanceAfter'],
                             'persistedOutcomeNet': outcome['netPnlDollars']})
    overlaps = [(a['tradeId'], b['tradeId']) for i, a in enumerate(trades) for b in trades[i + 1:]
                if a['symbol'] == b['symbol'] and
                max(a['entryTime'], b['entryTime']) < min(a['exitTime'], b['exitTime'])]
    assert not overlaps, (label, overlaps)
    net_total = sum(t['netPnlDollars'] for t in trades)
    fee_total = sum(t['feesDollars'] for t in trades)
    assert same(net_total, summary['netPnlDollars']) and same(fee_total, summary['totalFeesPaid'])
    assert same(summary['startingBalance'] + net_total, summary['finalBalance'])
    assert worker['trades'] == len(trades)
    assert same(worker['netPnl'], net_total) and same(worker['fees'], fee_total)
    cases.append({'label': label, 'feeProfile': matrix['feeProfile'],
                  'tuningProfile': matrix['tuningProfile'],
                  'requestedOverrides': worker['workerEnv']['requestedOverrides'],
                  'resolved': worker['workerEnv']['resolved'],
                  'datasetSha256': matrix['dataset']['sha256'],
                  'inputRows': summary['candlesProcessed'], 'positions': len(trades),
                  'exitEvents': len(trades), 'sameSymbolOverlaps': overlaps,
                  'netPnl': net_total, 'fees': fee_total, 'finalBalance': summary['finalBalance'],
                  'rowsReconciled': len(calculations), 'persistedOutcomesReconciled': len(calculations),
                  'rowCalculations': calculations,
                  'nativeReportSha256': hashlib.sha256(native_bytes).hexdigest(),
                  'matrixReportSha256': hashlib.sha256(matrix_bytes).hexdigest()})
    raw_trades.append(trades)
    (receipts / f'{label}-native-report.json.gz').write_bytes(gzip.compress(native_bytes, mtime=0))
    (receipts / f'{label}-matrix-report.json.gz').write_bytes(gzip.compress(matrix_bytes, mtime=0))
    (receipts / f'{label}-trades.csv').write_bytes((native_path.parent / 'trades.csv').read_bytes())
    (receipts / f'{label}-matrix.csv').write_bytes(matrix_path.with_suffix('.csv').read_bytes())

differences = []
if len(raw_trades[0]) != len(raw_trades[1]):
    differences.append({'field': 'rowCount', 'first': len(raw_trades[0]), 'second': len(raw_trades[1])})
for i, (first, second) in enumerate(zip(raw_trades[0], raw_trades[1])):
    for field in fields:
        if first[field] != second[field]:
            differences.append({'row': i + 1, 'field': field, 'first': first[field], 'second': second[field]})
result = {'sourceCommit': source['sourceCommit'], 'sourceTree': source['sourceTree'],
          'sourceFilesVerified': len(source['verified']), 'restoredInsideIsolation': source['restored'],
          'caseSelection': json.loads((run / 'sweep-case-selection.json').read_text()),
          'executedConfigIdentities': json.loads((run / 'executed-config-identities.json').read_text()),
          'cases': cases, 'repeat': {'fields': fields, 'rows': len(raw_trades[0]), 'differences': differences},
          'feeComparison': {'netDifference': cases[2]['netPnl'] - cases[0]['netPnl'],
                            'commissionFees': cases[2]['fees'],
                            'note': 'Fees also change later equity-dependent quantities; each case uses its actual quantities.'},
          'capture': {k: custody[k] for k in ['launcherExit', 'elapsedSeconds', 'extractionError']},
          'limits': ['Finite CandlePattern/current-eval comparison; not the 42-position all-strategy scenario.',
                     'Existing tuning profile assumptions are explicit, not a new sizing-policy approval.',
                     'No partial exits in this historical sample; separate production-method evidence covers partials.',
                     'No live activation, online TRAI, all-strategy maturity or profitability claim.']}
(receipts / 'comparison.json').write_text(json.dumps(result, indent=2) + '\n')
(receipts / 'capture.json').write_text(json.dumps(custody, indent=2) + '\n')
assert not differences, differences
assert len({c['datasetSha256'] for c in cases}) == 1
print(json.dumps({'source': result['sourceCommit'], 'elapsedSeconds': result['capture']['elapsedSeconds'],
                  'repeatDifferences': len(differences),
                  'cases': [{k: c[k] for k in ['label', 'positions', 'netPnl', 'fees', 'rowsReconciled', 'persistedOutcomesReconciled']} for c in cases]}, indent=2))
