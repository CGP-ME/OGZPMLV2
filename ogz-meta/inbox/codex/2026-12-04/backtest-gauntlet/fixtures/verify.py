"""Bounded actual-runner observations; only run through test-isolated.py."""
import copy
import hashlib
import json
from pathlib import Path
import runpy
import sys

root = Path.cwd()
matrix = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not matrix['rejected'](matrix['require_isolation']())
source_receipt = None
if len(sys.argv) > 1:
    source_receipt = json.loads(Path(sys.argv[1]).read_text())
    for name, content in source_receipt['changes'].items():
        path = root / name
        assert not Path(name).is_absolute() and '..' not in Path(name).parts
        path.write_text(content)
    for name, digest in source_receipt['manifest'].items():
        assert hashlib.sha256((root / name).read_bytes()).hexdigest() == digest, name
    matrix = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
fixture = json.loads(Path(__file__).with_name('boundary-input.json').read_text())
plan = fixture['plan']
cell = matrix['expand_grid'](plan)[0]
rows = fixture['candles']
closes = [matrix['candle_interval'](row, '15m')[1] for row in rows]
observations = {}
for name, candles, window in [
    ('start_included_end_excluded', rows[:3], {'startTimeMs': closes[1], 'endTimeMs': closes[2] + 1}),
    ('all_warmup', rows[:3], {'startTimeMs': closes[2] + 1, 'endTimeMs': closes[2] + 900000}),
    ('end_boundary_rejected', rows[:3], {'startTimeMs': closes[0], 'endTimeMs': closes[2]}),
    ('legacy_single_stream', rows, None),
]:
    payload = {'plan': plan, 'cell': cell, 'candles': candles}
    if window is not None:
        payload['evaluationWindow'] = window
    result = matrix['run_cell'](payload)
    observations[name] = result
    report = result.get('report') or {}
    if name == 'start_included_end_excluded':
        assert result['status'] == 'no_trades', result.get('failure')
        assert report['dataCoverage']['warmupCandles'] == 1
        assert report['dataCoverage']['evaluationCandles'] == 2
        assert report['dataCoverage']['entryEvaluationCount'] == 2
    elif name in ('all_warmup', 'end_boundary_rejected'):
        expected = 'empty_evaluation_window' if name == 'all_warmup' else 'outside_evaluation_window'
        assert result['status'] == 'failed'
        assert report['summary']['executionComplete'] is False
        assert expected in [row['code'] for row in report['inputAdmission']['failures']]
        assert report['summary']['candlesProcessed'] == 0
        assert report['trades'] == []
    else:
        assert result['status'] in ('complete', 'no_trades'), result.get('failure')
        assert report['dataCoverage']['candlesProcessed'] == len(rows)

# Explicit fee-on experiment, isolated from the zero-commission configuration.
fee_plan = copy.deepcopy(plan)
fee_plan['feeProfile'] = 'ttp_real'
fee_result = matrix['run_cell']({'plan': fee_plan, 'cell': cell, 'candles': rows})
assert fee_result['status'] == 'complete', fee_result.get('failure')
assert fee_result['accounting']['totals']['fees'] > 0
observations['explicit_fees'] = fee_result
altered = copy.deepcopy(fee_result['report'])
altered['trades'][0]['netPnlDollars'] += 1
negative = matrix['reconcile_economics'](altered)
assert negative['status'] == 'mismatch'
observations['altered_fill_detected'] = negative
altered = copy.deepcopy(fee_result['report'])
altered['executionAccount']['realizedPnL'] += 1
negative = matrix['reconcile_economics'](altered)
assert negative['status'] == 'mismatch'
observations['altered_execution_account_detected'] = negative

if len(sys.argv) > 2:
    native = json.loads(Path(sys.argv[2]).read_text())
    for name, packet in native['files'].items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(packet))
    settings = json.loads((root / 'config/settings.json').read_text())
    internals = json.loads((root / 'config/internals.json').read_text())
    prepared = matrix['prepare_gauntlet'](native['spec'], settings, internals)
    assert not matrix['rejected'](prepared), prepared
    assert prepared['twoYearWindows'] is False
    inputs = matrix['load_gauntlet_inputs'](native['spec'], prepared)
    assert not matrix['rejected'](inputs), inputs
    for case in prepared['cases']:
        payload = matrix['gauntlet_case_input'](native['spec'], prepared, inputs, case)
        assert not matrix['rejected'](payload), payload
        result = matrix['run_cell'](payload)
        assert result['status'] == 'complete', {k:v for k,v in result.items() if k not in ('log','report')}
        assert result['policy']['settingsSha256'] == prepared['policySha256']
        result['gauntletCase'] = case
        observations[case['id']] = result

print('GAUNTLET_VERIFICATION ' + json.dumps({
    'candidateTree': source_receipt['tree'] if source_receipt else None,
    'verifiedSourceFiles': len(source_receipt['manifest']) if source_receipt else None,
    'sourceHashes': {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in
                     ['core/BacktestRunner.js', 'foundation/ConfigLoader.js', 'tools/backtest-matrix.py']},
    'observations': observations,
}, allow_nan=False))
