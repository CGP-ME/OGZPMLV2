"""Independently reconcile retained replay facts, inside the helper sandbox."""
import json
import math
from pathlib import Path

here = Path(__file__).resolve().parent
rows = json.loads((here / 'replay-receipts.json').read_text())
summaries = []
for item in rows:
    r = item['result']
    report = r['report']
    summary = report['summary']
    trades = report['trades']
    evidence = r['consumerEvidence']['entryVariant']
    policy = evidence['resolvedPolicy']
    assert r['status'] in ('complete', 'no_trades') and r['runnerExitCode'] == 0
    assert summary['executionComplete'] and report['dataCoverage']['complete']
    assert report['configuration']['fingerprint'] == r['fingerprint']
    assert r['entryInputs'] == [{'path': 'strategies.CandlePattern.entryConfirmation', 'policy': policy, 'issues': []}]
    assert not r['consumerEvidence']['mismatches'] and r['accounting']['status'] == 'reconciled'
    assert report['executionAccount']['openPositions'] == 0
    assert all(t['status'] == 'closed_at_window_end' and t['includedInTrades'] is True for t in report['windowEndPositions'])
    assert item['decisionsSha256'] == r['decisionEvidence']['artifact']['sha256']
    assert item['decisionRows'] == r['decisionEvidence']['artifact']['records']
    assert r['decisionEvidence']['summary']['entryEvaluations'] == report['dataCoverage']['entryEvaluationCount']
    for proposal in evidence['proposals']:
        c = proposal['confirmation']
        assert c['owner'] == 'CandlePattern' and c['policy'] == policy
        confirmed = sum(check['status'] == 'confirmed' for check in c['checks'])
        assert c['confirmedCount'] == confirmed
        assert c['eligible'] == (confirmed >= policy['minimumConfirmations'])
        assert math.isclose(c['scoreBonus'], confirmed * policy['scoreBonusPerConfirmation'])
        assert math.isclose(c['sizingMultiplier'], policy['baseSizeMultiplier'] + confirmed * policy['sizeBonusPerConfirmation'])
        for check in c['checks']:
            if check['status'] in ('confirmed', 'not_confirmed'):
                assert check['candleEndTime'] <= c['decisionCandleEndTime']
                values = check['values']
                if policy['check'] == 'trend_alignment':
                    expected = values['smaFast'] > values['smaSlow'] if c['direction'] == 'buy' else values['smaFast'] < values['smaSlow']
                    assert (check['status'] == 'confirmed') == expected
    net = 0
    positions = {}
    for t in trades:
        assert t['strategyName'] == t['frozenExitPolicy']['strategyName'] == 'CandlePattern'
        assert t['winnerDecisionAttribution']['entryConfirmation']['policy'] == policy
        assert t['winnerDecisionAttribution']['entryConfirmation']['eligible'] is True
        gross = (t['exitPrice']-t['entryPrice']) * t['closedOrderQuantity'] * (1 if t['direction']=='long' else -1)
        fees = t['entryFeeDollars'] + t['exitFeeDollars']
        assert math.isclose(gross, t['rawPnlDollars'], abs_tol=1e-8)
        assert math.isclose(gross-fees, t['netPnlDollars'], abs_tol=1e-8)
        net += gross-fees
        p = positions.setdefault(t['tradeId'], {'entered': t['entryOrderQuantity'], 'closed': 0, 'final': 0})
        p['closed'] += t['closedOrderQuantity']; p['final'] += t['isPartialClose'] is False
    assert all(p['final'] == 1 and math.isclose(p['entered'],p['closed']) for p in positions.values())
    assert len(positions) == summary['totalTrades']
    assert math.isclose(net, summary['finalBalance']-summary['initialBalance'], abs_tol=1e-7)
    summaries.append({'path': item['path'], 'sha256': item['sha256'], 'status': r['status'],
                      'variant': r['cell']['variant'], 'candles': report['dataCoverage']['candlesProcessed'],
                      'completedPositions': len(positions), 'proposals': evidence['observedProposals'],
                      'eligible': evidence['eligibleProposals'], 'confirmedCounts': sorted({p['confirmation']['confirmedCount'] for p in evidence['proposals']}),
                      'directions': sorted({t['direction'] for t in trades}), 'accounting': 'independently_reconciled',
                      'policySha256': r.get('frozenPolicySha256'), 'decisionSha256': item['decisionsSha256']})

single = {row['result']['cell']['variant']: row['result'] for row in rows if '/cli-run-01/' in row['path']}
normal, boosted, rejected = (single[name] for name in ('current-policy', 'illustrative-size-125', 'require-one-higher-frame'))
assert normal['report']['summary']['totalTrades'] == boosted['report']['summary']['totalTrades'] == 33
a,b = normal['report']['trades'][0],boosted['report']['trades'][0]
assert a['entryTime'] == b['entryTime'] and a['entryPrice'] == b['entryPrice']
assert (a['entryOrderQuantity'],b['entryOrderQuantity']) == (8,10)
assert rejected['status'] == 'no_trades' and not rejected['report']['trades']
assert rejected['consumerEvidence']['entryVariant']['observedProposals'] == 80
assert rejected['consumerEvidence']['entryVariant']['eligibleProposals'] == 0
assert all(p['rejectedBy'] == 'strategy_entry_confirmation' for p in rejected['consumerEvidence']['entryVariant']['proposals'])
native = [r for r in rows if '/native-gauntlet-01/' in r['path']]
assert len(native) == 12
for name in ('current-policy', 'confirmed-size-score'):
    cases = [r['result'] for r in native if r['result']['cell']['variant'] == name]
    assert len(cases) == 6 and len({c['frozenPolicySha256'] for c in cases}) == 1
    assert {(c['gauntletCase']['symbol'],c['gauntletCase']['windowName']) for c in cases} == {(s,w) for s in ('MARA','RIOT') for w in ('before','baseline','after')}
    assert all(len(c['report']['dataCoverage']['streams'])==7 for c in cases)
    if name == 'confirmed-size-score':
        assert all(0 < c['consumerEvidence']['entryVariant']['eligibleProposals'] < c['consumerEvidence']['entryVariant']['observedProposals'] for c in cases)
print(json.dumps({'status':'verified','runs':summaries,'sameEntryQuantity':{'current':8,'multiplier125':10},
                  'sourcePolicyAndTimelineVerified':True, 'fullTwoYearCalibrationRun':False}))
