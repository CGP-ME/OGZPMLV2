"""Reconcile retained synthetic replay artifacts. Imports no production modules."""
import hashlib
import json
from pathlib import Path

packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
cell = '54f7b0754da7bbb9'
fields = [
    'entryTime', 'exitTime', 'direction', 'positionEffect', 'entryPrice', 'exitPrice',
    'stopLoss', 'takeProfit', 'size', 'entryOrderQuantity', 'entryOrderQuantityUnit',
    'remainingOrderQuantityBeforeExit', 'remainingOrderQuantityUnit', 'exitOrderQuantity',
    'exitOrderQuantityUnit', 'closedOrderQuantity', 'quantityUnit', 'entryFeeQuantity',
    'exitFeeQuantity', 'rawPnlDollars', 'entryOrderFeeDollars', 'entryFeeDollars',
    'exitFeeDollars', 'feesDollars', 'netPnlDollars', 'netPnlPercent', 'strategyName',
    'confidence', 'exitReason',
]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


cases = {}
reports = {}
for name in ['cold-replay', 'earlier-history-replay']:
    directory = private / name
    path = directory / f'{cell}.json'
    wrapper = json.loads(path.read_text())
    report = wrapper['report']
    reports[name] = report
    log_path = directory / f'{cell}.log'
    log = log_path.read_text()
    decision_path = directory / f'{cell}-decisions.jsonl'
    decisions = [json.loads(line) for line in decision_path.read_text().splitlines()]
    assert wrapper['status'] == 'complete'
    assert wrapper['runnerExitCode'] == wrapper['sandboxExitCode'] == 0
    assert wrapper['accounting']['status'] == 'reconciled'
    assert wrapper['accounting']['mismatches'] == []
    assert report['executionFailures'] == report['processingFailures'] == report['windowEndFailures'] == []
    assert digest(decision_path) == wrapper['decisionEvidence']['artifact']['sha256']
    first_trade = report['trades'][0]
    # Receipt captures the candle start; execution is available at its native close.
    first_decision = next(row for row in decisions
                          if row['market']['priceHistoryLength'] == (19 if name == 'cold-replay' else 21))
    assert first_decision['orchestratorDecision']['winnerStrategy'] == first_trade['strategyName']
    assert first_decision['status'] == 'execute'
    cases[name] = {
        'reportSha256': digest(path), 'logSha256': digest(log_path),
        'decisionSha256': digest(decision_path),
        'sourceManifestSha256': digest(directory / 'sources.json'),
        'status': wrapper['status'], 'candles': report['summary']['candlesProcessed'],
        'completedPositions': len(report['trades']),
        'countedLearningOutcomes': report['patternMemory']['totalOutcomes'],
        'learningPolicy': report['patternMemory']['policy'],
        'noEntryFeaturesSkips': log.count('reason=no_entry_features'),
        'featureUnavailableWarnings': log.count('FEATURE_VECTOR_UNAVAILABLE'),
        'healthWarnings': log.count('PATTERN SYSTEM UNHEALTHY'),
        'offlineProviderErrorOccurrences': log.count('EAI_AGAIN'),
        'accounting': wrapper['accounting'],
        'firstTrade': {key: first_trade[key] for key in ['tradeId', *fields]},
        'firstTradeSkipLogPresent': f'skipped tradeId={first_trade["tradeId"]} reason=no_entry_features' in log,
        'firstEntryHistoryCount': first_decision['market']['priceHistoryLength'],
        'firstEntryCandleTimestamp': first_decision['candleTimestamp'],
        'firstEntryDecision': first_decision['decision'],
        'firstEntryLearning': first_decision['orchestratorDecision']['competingStrategies'][0]['learningSnapshot'],
    }

cold = reports['cold-replay']['trades']
earlier = reports['earlier-history-replay']['trades']
assert len(cold) == len(earlier) == 4
assert cases['cold-replay']['countedLearningOutcomes'] == 3
assert cases['cold-replay']['firstTradeSkipLogPresent']
assert cases['earlier-history-replay']['countedLearningOutcomes'] == 4
assert cases['earlier-history-replay']['noEntryFeaturesSkips'] == 0
assert cases['cold-replay']['sourceManifestSha256'] == cases['earlier-history-replay']['sourceManifestSha256']
differences = [
    {'positionOrdinal': i + 1, 'field': field, 'cold': a[field], 'earlierHistory': b[field]}
    for i, (a, b) in enumerate(zip(cold, earlier)) for field in fields if a[field] != b[field]
]
assert all(row['positionOrdinal'] == 4 for row in differences)
assert differences, 'Do not represent this comparison as an unchanged full trade sequence.'

probe_path = private / 'reachability-04.log'
probe = json.loads(next(line.split('=', 1)[1] for line in probe_path.read_text().splitlines()
                        if line.startswith('READINESS_RESULT=')))
exception_count = sum(item['reason'] == 'strategy_exception'
                      for row in probe['fullRows'] for item in row.get('unavailableStrategies', []))
assert exception_count == 0
assert all(row['mtfBaseFrameCandles'] == row['count'] for row in probe['fullRows'])
summary = {
    'kind': 'unchanged-source diagnosis; no repair or live activation',
    'sourceBase': json.loads((private / 'before.json').read_text())['head'],
    'probe': {
        'logSha256': digest(probe_path), 'observations': probe['observations'],
        'coldStarts': 64, 'warmup': probe['warmup'], 'bollingerPeriod': probe['bollingerPeriod'],
        'selectedWithMissingFeatures': len(probe['missingFeaturesWithSelectedDirection']),
        'strategyExceptions': exception_count,
        'allEvaluationsRetainCompleteBaseFrameHistory': True,
        'qualification': 'Overlapping windows; these are evaluations, not distinct filled trades.',
    },
    'cases': cases,
    'comparison': {'fieldsComparedPerPosition': fields, 'firstThreePositionsEqual': True,
                   'allFourPositionsEqual': False, 'differences': differences},
    'limits': [
        'Historical RIOT 15m CandlePattern replay; not a demonstrated live startup failure.',
        'Adding real history changes indicator state and the fourth position; not a no-behavior-change repair.',
        'Learning counts and skip logs do not establish persisted per-trade exactly-once delivery.',
        'No strategy rule, production configuration, source, bank or runtime changed.',
    ],
}
(packet / 'RECEIPTS.json').write_text(json.dumps(summary, indent=2) + '\n')
print(json.dumps({'cases': {name: {key: value[key] for key in ['candles', 'completedPositions',
                  'countedLearningOutcomes', 'noEntryFeaturesSkips']} for name, value in cases.items()},
                  'differingPositions': sorted({row['positionOrdinal'] for row in differences})}, indent=2))
