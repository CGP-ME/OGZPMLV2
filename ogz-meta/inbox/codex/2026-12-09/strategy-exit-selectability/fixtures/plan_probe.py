import copy
import hashlib
import json
from pathlib import Path
import runpy

root = Path.cwd()
m = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not m['rejected'](m['require_isolation']())
settings = json.loads((root / 'config/settings.json').read_text())
internals = json.loads((root / 'config/internals.json').read_text())
before = copy.deepcopy(settings)
original_plan = json.loads((Path(__file__).parent / 'gauntlet-example.json').read_text())
owners = [name for name in settings['exitContracts'] if name != 'default']
plan = {'mode': 'strategy_exits', 'baseProfile': 'paper',
        'identity': copy.deepcopy(original_plan['experiment']['identity']), 'variants': []}
for name in owners:
    plan['variants'] += [{'strategy': name, 'name': 'native', 'changes': {}},
        {'strategy': name, 'name': 'scale-out-selection', 'changes': {
            'profitManagement.beScaleOut.enabled': not settings['exitContracts'][name]['profitManagement']['beScaleOut']['enabled']}}]
cells = m['validate_plan'](plan, settings)
assert isinstance(cells, list), cells
assert len(cells) == 2 * len(owners)
for cell in cells:
    prepared, receipt = m['prepare_settings'](settings, plan, cell)
    expected = copy.deepcopy(settings)
    expected['launchProfiles']['matrix-replay'] = prepared['launchProfiles']['matrix-replay']
    assert prepared['launchProfiles']['matrix-replay']['strategies']['soloFilter'] == [cell['strategy']]
    for field, value in cell['changes'].items():
        owner = expected['exitContracts'][cell['strategy']]
        parts = field.split('.')
        for part in parts[:-1]:
            owner = owner[part]
        owner[parts[-1]] = value
    assert prepared == expected, cell
    base = copy.deepcopy(settings['launchProfiles']['paper'])
    selected = copy.deepcopy(prepared['launchProfiles']['matrix-replay'])
    for key in ['mode', 'confirmLive', 'sessionRouter', 'strategies']:
        if key == 'sessionRouter':
            for field in ['mode', 'staticSession']:
                if field in base[key]:
                    selected[key][field] = base[key][field]
                else:
                    selected[key].pop(field, None)
        elif key == 'strategies':
            selected[key]['soloFilter'] = base[key]['soloFilter']
        else:
            selected[key] = base[key]
    assert selected == base
assert settings == before, 'The planner must not mutate canonical settings'
gauntlet = copy.deepcopy(original_plan)
gauntlet['experiment'] = plan
prepared = m['prepare_gauntlet'](gauntlet, settings, internals)
assert not m['rejected'](prepared), prepared
assert len(prepared['cases']) == len(cells) * 6
for cell in cells:
    cases = [case for case in prepared['cases'] if case['cellId'] == cell['id']]
    assert [(case['phase'], case['windowName'], case['symbol']) for case in cases] == [
        ('baseline', 'baseline', 'TSLA'), ('before', 'before', 'TSLA'),
        ('after', 'after', 'TSLA'), ('cross_ticker', 'baseline', 'RIOT'),
        ('cross_ticker', 'before', 'RIOT'), ('cross_ticker', 'after', 'RIOT')]
    assert len({case['policySha256'] for case in cases}) == 1
assert len({case['id'] for case in prepared['cases']}) == len(prepared['cases'])
assert prepared['twoYearWindows'] is True

bad_requests = [
    ('PropSafeEMAPullback', {'takeProfitPercent': 8}),
    ('EMATrendRetest', {'stopLossPercent': -0.5}),
    ('EMATrendRetest', {'trailingStopPercent': 1}),
    ('DonchianBreakout', {'profitManagement.trail.enabled': False}),
    ('EMASMACrossover', {'minConfidence': 0.01}),
    ('EMASMACrossover', {'profitManagement': {}}),
    ('EMASMACrossover', {'tpMode': 'atrMultiple'}),
    ('EMASMACrossover', {'maxHoldMode': 'session'}),
    ('EMASMACrossover', {'invalidationConditions': ['fictional_exit']}),
    ('EMASMACrossover', {'profitManagement.beScaleOut.enabled': 'false'}),
    ('EMASMACrossover', {'takeProfitPercent': float('inf')}),
]
rejections = []
for strategy, changes in bad_requests:
    bad = copy.deepcopy(plan)
    bad['variants'] = [{'strategy': strategy, 'name': 'invalid', 'changes': changes}]
    rejected = m['validate_plan'](bad, settings)
    assert m['rejected'](rejected), (strategy, changes, rejected)
    rejections.append({'strategy': strategy, 'changes': str(changes), 'reason': rejected['detail']})

# The production report boundary must distinguish absent trading evidence and
# mismatched ownership/values. These rows are deliberately synthetic contracts.
cell = next(c for c in cells if c['strategy'] == 'EMASMACrossover' and c['variant'] != 'native')
field = 'profitManagement.beScaleOut.enabled'
resolved = {f"exitContracts.EMASMACrossover.{field}": cell['changes'][field]}
empty = m['consumer_evidence']({'trades': []}, plan, cell, resolved)
assert empty['status'] == 'no_trade_policy_evidence' and not empty['mismatches']
policy = {'strategyName': 'EMASMACrossover', 'contract': {},
          'profitManagement': {'beScaleOut': {'enabled': cell['changes'][field]}}}
report = {'trades': [{'tradeId': 'synthetic', 'strategyName': 'EMASMACrossover', 'frozenExitPolicy': policy}]}
good = m['consumer_evidence'](report, plan, cell, resolved)
assert not good['mismatches']
policy['profitManagement']['beScaleOut']['enabled'] = not cell['changes'][field]
assert m['consumer_evidence'](report, plan, cell, resolved)['mismatches']
policy['strategyName'] = 'CandlePattern'
assert any(row.get('field') == 'strategyName' for row in m['consumer_evidence'](report, plan, cell, resolved)['mismatches'])

# Percentage consumers previously crashed after an otherwise completed replay.
percent_cell = {'id': 'synthetic-percentage', 'strategy': 'CandlePattern',
                'variant': 'percentage', 'changes': {'takeProfitPercent': 0.25}}
percent_resolved = {'exitContracts.CandlePattern.takeProfitPercent': 0.25,
                    'exitContracts.CandlePattern': settings['exitContracts']['CandlePattern']}
percent_report = {'trades': [{'tradeId': 'percentage', 'strategyName': 'CandlePattern',
    'frozenExitPolicy': {'strategyName': 'CandlePattern',
                        'contract': {'takeProfitPercent': 0.25, 'tpMode': 'percent'}}}]}
assert not m['consumer_evidence'](percent_report, plan, percent_cell, percent_resolved)['mismatches']

# Existing numeric and competition modes remain one-policy gauntlets.
for filename in ['gauntlet-example.json', 'competition-example.json']:
    existing = json.loads((Path(__file__).parent / filename).read_text())
    resolved_gauntlet = m['prepare_gauntlet'](existing, settings, internals)
    assert not m['rejected'](resolved_gauntlet), resolved_gauntlet
    assert len(resolved_gauntlet['cells']) == 1

print('EXIT_VARIANT_PLAN_RECEIPT ' + json.dumps({
    'sourceSha256': hashlib.sha256((root / 'tools/backtest-matrix.py').read_bytes()).hexdigest(),
    'strategyOwners': owners, 'variantCount': len(cells), 'gauntletCases': len(prepared['cases']),
    'allVariantsReceiveFullGauntlet': True, 'entryAndOtherOwnersUnchanged': True,
    'canonicalSettingsUnchanged': settings == before, 'rejectedRequests': rejections,
    'limits': ['Plan and report-admission verification only; no historical simulation or profitability claim.']
}, allow_nan=False))
