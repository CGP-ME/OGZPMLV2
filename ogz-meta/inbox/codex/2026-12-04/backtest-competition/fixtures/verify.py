"""Actual production replay and receipt checks; run only through test-isolated.py."""
import copy
import hashlib
import json
from pathlib import Path
import runpy
import sys
import tempfile

root = Path.cwd()
matrix = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not matrix['rejected'](matrix['require_isolation']())
source = json.loads(Path(sys.argv[1]).read_text())
for name, content in source['changes'].items():
    assert not Path(name).is_absolute() and '..' not in Path(name).parts
    (root / name).write_text(content)
for name, digest in source['manifest'].items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == digest, name
matrix = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
native = json.loads(Path(sys.argv[2]).read_text())
spec = json.loads(Path(sys.argv[3]).read_text())
for name, packet in native['files'].items():
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(packet))
settings_path = root / 'config/settings.json'
settings = json.loads(settings_path.read_text())
internals = json.loads((root / 'config/internals.json').read_text())
plan = spec['experiment']
prepared = matrix['prepare_gauntlet'](spec, settings, internals)
assert not matrix['rejected'](prepared), prepared
inputs = matrix['load_gauntlet_inputs'](spec, prepared)
assert not matrix['rejected'](inputs), inputs
observations, checks = {}, {}

result_settings, policy = matrix['prepare_settings'](settings, plan, prepared['cell'])
assert {key: value for key, value in result_settings.items() if key != 'launchProfiles'} == {key: value for key, value in settings.items() if key != 'launchProfiles'}
assert {key: value for key, value in result_settings['launchProfiles'].items() if key != 'matrix-replay'} == settings['launchProfiles']
expected_profile = copy.deepcopy(settings['launchProfiles'][plan['baseProfile']])
expected_profile['mode'] = 'backtest'
expected_profile['confirmLive'] = False
expected_profile['sessionRouter']['mode'] = 'static'
expected_profile['sessionRouter']['staticSession'] = plan['identity']['assetClass']
expected_profile['strategies']['soloFilter'] = []
assert result_settings['launchProfiles']['matrix-replay'] == expected_profile
checks['policy_copy_preserved'] = True
bad_plan = copy.deepcopy(plan)
bad_plan['confidence'] = [0.1]
bad = matrix['validate_plan'](bad_plan, settings)
assert matrix['rejected'](bad)
checks['competition_axes_refused'] = bad

for case in prepared['cases']:
    settings_path.write_text(json.dumps(settings))
    payload = matrix['gauntlet_case_input'](spec, prepared, inputs, case)
    assert not matrix['rejected'](payload), payload
    result = matrix['run_cell'](payload)
    observations[case['id']] = result
    assert result['status'] == 'complete', {key: value for key, value in result.items() if key not in ('log', 'report')}
    assert result['policy']['settingsSha256'] == prepared['policySha256']
    assert result['accounting']['status'] == 'reconciled'
    assert result['decisionEvidence']['summary']['entryEvaluations'] == result['report']['dataCoverage']['entryEvaluationCount']
    performance = result['strategyRegimePerformance']['groups']
    assert sum(group['completedPositions'] for group in performance) == result['accounting']['completedPositions']
    assert abs(sum(group['netPnl'] for group in performance) - result['accounting']['totals']['net']) < 1e-7
    print('CASE_COMPLETE', case['id'], result['accounting']['completedPositions'], flush=True)

sample = observations[prepared['cases'][0]['id']]
rows = sample['decisionEvidence']['rows']
report = sample['report']
active = sample['strategySelection']['active']
receipt_root = Path(tempfile.mkdtemp(prefix='decision-receipt-'))
(receipt_root / 'ledger').mkdir()
target = receipt_root / 'ledger/autopsy_fixture.jsonl'
entry_index = next(index for index, row in enumerate(rows) if row['source'] == 'trading_loop')
for name in ['missing_decision', 'duplicate_decision', 'wrong_configuration']:
    altered = copy.deepcopy(rows)
    if name == 'missing_decision':
        altered.pop(entry_index)
    elif name == 'duplicate_decision':
        altered.append(copy.deepcopy(altered[entry_index]))
    else:
        altered[entry_index]['configuration']['fingerprint'] = 'not-the-run'
    target.write_text(''.join(json.dumps(row) + '\n' for row in altered))
    result = matrix['decision_evidence'](receipt_root, report, active)
    assert matrix['rejected'](result), name
    checks[name] = result

# Two partial exits belong to one completed position; another position is a loss.
economics = {'trades': [
    {'tradeId': 'partial', 'strategyName': 'RSI', 'regimeAtEntry': 'ranging', 'timeframe': '15m', 'rawPnlDollars': 40, 'feesDollars': 3, 'netPnlDollars': 37},
    {'tradeId': 'partial', 'strategyName': 'RSI', 'regimeAtEntry': 'ranging', 'timeframe': '15m', 'rawPnlDollars': -10, 'feesDollars': 2, 'netPnlDollars': -12},
    {'tradeId': 'other', 'strategyName': 'RSI', 'regimeAtEntry': 'ranging', 'timeframe': '15m', 'rawPnlDollars': -5, 'feesDollars': 1, 'netPnlDollars': -6},
]}
group = matrix['strategy_regime_performance'](economics)['groups'][0]
assert (group['completedPositions'], group['wins'], group['losses'], group['netPnl'], group['fees']) == (2, 1, 1, 19, 6)
checks['partial_exit_grouping'] = group

# A controlled malformed/incomplete report at the real runner-consumer boundary.
# The runner executes normally; this is fault injection, not a natural failure claim.
old_matrix = runpy.run_path(str(Path(sys.argv[5])))
old_matrix['run_cell'].__globals__['ROOT'] = root
for label, target_matrix in [('initial', old_matrix), ('repaired', matrix)]:
    settings_path.write_text(json.dumps(settings))
    owner = target_matrix['run_cell'].__globals__
    original_parse = owner['parse_json']
    def partial_report(value, stage):
        parsed = original_parse(value, stage)
        if stage == 'report':
            row = copy.deepcopy(parsed['trades'][0])
            row['isPartialClose'] = True
            row['closedOrderQuantity'] = row['entryOrderQuantity'] / 2
            row['rawPnlDollars'] = (row['exitPrice'] - row['entryPrice']) * row['closedOrderQuantity'] * (1 if row['direction'] == 'long' else -1)
            row['entryFeeDollars'] = row['entryOrderFeeDollars'] / 2
            row['exitFeeDollars'] /= 2
            row['feesDollars'] = row['entryFeeDollars'] + row['exitFeeDollars']
            row['netPnlDollars'] = row['rawPnlDollars'] - row['feesDollars']
            parsed['trades'] = [row]
            parsed['summary'].update(executionComplete=False, totalTrades=0, totalExitEvents=1)
            parsed['dataCoverage']['complete'] = False
            parsed['executionAccount']['openPositions'] = 1
        return parsed
    owner['parse_json'] = partial_report
    try:
        fault = target_matrix['run_cell'](matrix['gauntlet_case_input'](spec, prepared, inputs, prepared['cases'][0]))
    finally:
        owner['parse_json'] = original_parse
    assert fault['status'] == 'failed' and fault['failure'] == 'runner_incomplete'
    if label == 'initial':
        assert fault['strategyRegimePerformance']['groups'][0]['completedPositions'] == 1
    else:
        assert 'strategyRegimePerformance' not in fault
    checks['partial_only_failed_run_' + label] = {
        'status': fault['status'], 'failure': fault['failure'],
        'injection': 'actual runner report replaced at parse boundary with one partial-only open position',
        'reportedCompletedPerformance': fault.get('strategyRegimePerformance'),
        'accounting': fault['accounting'],
    }

settings_path.write_text(json.dumps(settings))
legacy = json.loads(Path(sys.argv[4]).read_text())
legacy_result = matrix['run_cell']({'plan': legacy['plan'], 'cell': matrix['expand_grid'](legacy['plan'])[0], 'candles': legacy['candles']})
assert legacy_result['status'] == 'complete', legacy_result.get('failure')
assert legacy_result['accounting']['status'] == 'reconciled'
observations['legacy_single_strategy'] = legacy_result

settings_path.write_text(json.dumps(settings))
disabled = copy.deepcopy(internals)
disabled['decisionRecords']['autopsyEnabled'] = False
(root / 'config/internals.json').write_text(json.dumps(disabled))
payload = matrix['gauntlet_case_input'](spec, prepared, inputs, prepared['cases'][0])
disabled_result = matrix['run_cell'](payload)
assert disabled_result['status'] == 'failed' and disabled_result['stage'] == 'competition_configuration'
checks['disabled_recorder_refused'] = disabled_result

print('COMPETITION_VERIFICATION ' + json.dumps({'candidateTree': source['tree'],
    'verifiedSourceFiles': len(source['manifest']), 'prepared': prepared,
    'checks': checks, 'observations': observations}, allow_nan=False), flush=True)
