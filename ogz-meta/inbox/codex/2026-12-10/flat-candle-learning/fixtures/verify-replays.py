"""Verify retained offline replay receipts; imports no trading implementation."""
import copy
import json
import os
from pathlib import Path
import re

marker = json.loads(Path('/run/ogz-helper-isolation.json').read_text())
assert marker['projectRoot'] == str(Path.cwd())
assert all(os.readlink(f'/proc/self/ns/{name}') != marker['hostNamespaces'][name] for name in ('mnt', 'net', 'pid'))
packet = json.loads((Path(__file__).parent / 'replay-evidence.json').read_text())
assert packet['sourceChanges'] == ['CHANGELOG.md', 'core/FeatureExtractor.js']
fields = '''entryTime exitTime direction positionEffect entryPrice exitPrice stopLoss takeProfit size
entryOrderQuantity entryOrderQuantityUnit remainingOrderQuantityBeforeExit remainingOrderQuantityUnit
exitOrderQuantity exitOrderQuantityUnit closedOrderQuantity quantityUnit entryFeeQuantity exitFeeQuantity
rawPnlDollars entryOrderFeeDollars entryFeeDollars exitFeeDollars feesDollars netPnlDollars netPnlPercent
strategyName confidence exitReason maxFavorableExcursionPercent maxAdverseExcursionPercent
mfePercent maePercent isPartialClose partialFraction balanceBefore balanceAfter holdTimeMinutes symbol
brokerId assetClass executionMode timeframe regimeAtEntry atrAtEntry rsiAtEntry'''.split()
skipped = re.compile(r'\[PATTERN\]\[OUTCOME\] skipped tradeId=(\S+) reason=no_entry_features')
cases = []
recovered = []
for row in packet['cases']:
    old, new = row['before'], row['after']
    a, b = old['report'], new['report']
    assert new['runnerExitCode'] == new['sandboxExitCode'] == 0
    assert new['status'] in ('complete', 'no_trades')
    assert b['summary']['executionComplete'] is True
    assert b['dataCoverage']['complete'] is True
    assert new['accounting']['status'] == 'reconciled'
    assert a['dataCoverage']['candlesProcessed'] == b['dataCoverage']['candlesProcessed']
    assert len(a['trades']) == len(b['trades'])
    assert all(b['summary'][key] == 0 for key in ('errors', 'executionErrors', 'windowEndErrors', 'inputErrors'))
    missed_before = set(skipped.findall(row['beforeLog']))
    assert not skipped.findall(row['afterLog'])
    assert 'PATTERN SYSTEM UNHEALTHY' not in row['afterLog']
    for before, after in zip(a['trades'], b['trades']):
        for field in fields:
            assert before[field] == after[field], (row['path'], field, before[field], after[field])
        policies = [copy.deepcopy(trade['frozenExitPolicy']) for trade in (before, after)]
        for policy in policies:
            # Build wall time and run identity differ; preserve every policy value
            # and both canonical file hashes for the substantive comparison.
            del policy['builtAtMs']
            del policy['policyHash']
            del policy['configuration']['fingerprint']
        assert policies[0] == policies[1], (row['path'], 'frozenExitPolicy')
        if before['tradeId'] in missed_before:
            recovered.append({key: after[key] for key in
                              ('symbol', 'timeframe', 'direction', 'entryTime', 'exitTime', 'netPnlDollars')}
                             | {'case': row['path']})
    bank = b['patternMemory']
    assert bank['decisionReadsEnabled'] is False and bank['policy'] == 'backtest_harvest_only'
    assert bank['totalOutcomes'] == bank['tradeResults'] == len(b['trades'])
    cases.append({'case': row['path'], 'candles': b['dataCoverage']['candlesProcessed'],
                  'completedTrades': len(b['trades']), 'learningBefore': a['patternMemory']['totalOutcomes'],
                  'learningAfter': bank['totalOutcomes'], 'economicFieldsComparedPerTrade': len(fields),
                  'featureWarningsBefore': row['beforeLog'].count('FEATURE_VECTOR_UNAVAILABLE'),
                  'featureWarningsAfter': row['afterLog'].count('FEATURE_VECTOR_UNAVAILABLE'),
                  'offlineProviderWarnings': row['afterLog'].count('EAI_AGAIN'), 'hashes': row['hashes']})
assert len(cases) == 15 and len(recovered) == 5
result = {'cases': cases, 'recovered': recovered, 'comparedFields': fields,
          'sourceChanges': packet['sourceChanges'],
          'sourceFiles': len(packet['newSource']),
          'loadedExtractorSha256': packet['newSource']['core/FeatureExtractor.js'],
          'frozenExitPoliciesEqualExcept': ['builtAtMs', 'policyHash', 'configuration.fingerprint'],
          'totalCandles': sum(case['candles'] for case in cases),
          'completedTrades': sum(case['completedTrades'] for case in cases),
          'learnedBefore': sum(case['learningBefore'] for case in cases),
          'learnedAfter': sum(case['learningAfter'] for case in cases),
          'executionEconomicsUnchanged': True, 'learningCountMatchesCompletedTrades': True,
          'limits': 'Offline short-window CandlePattern replays; inherited working source identified. Success-event console lines are filtered by the existing replay logging mode: these are bank/report count reconciliations, not per-trade event joins or crash-safe exactly-once proof. No live acceptance or profitability claim. Stored record identity and disk persistence checked separately with real production methods.'}
print('REPLAY_VERIFICATION_JSON=' + json.dumps(result))
