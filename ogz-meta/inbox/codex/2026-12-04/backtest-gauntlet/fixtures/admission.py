"""Exercise actual plan admission and one concrete publication failure."""
import copy
import json
from pathlib import Path
import runpy
import tempfile

matrix = runpy.run_path('tools/backtest-matrix.py')
assert not matrix['rejected'](matrix['require_isolation']())
native = json.loads(Path(__file__).with_name('native-input.json').read_text())
for name, packet in native['files'].items():
    path = Path(name)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(packet))
settings = json.loads(Path('config/settings.json').read_text())
internals = json.loads(Path('config/internals.json').read_text())
spec = native['spec']
observations = {}
for name in ('missing_native_frame', 'reused_ticker', 'retuned_holdout', 'overlapping_windows'):
    changed = copy.deepcopy(spec)
    if name == 'missing_native_frame':
        changed['streams'].pop()
    elif name == 'reused_ticker':
        changed['crossTickers'] = changed['baselineSymbols'][:]
    elif name == 'retuned_holdout':
        changed['experiment']['confidence'] = [0.5, 0.6]
    else:
        changed['windows']['before']['end'] = changed['windows']['baseline']['end']
    result = matrix['prepare_gauntlet'](changed, settings, internals)
    assert matrix['rejected'](result), name
    observations[name] = result

two_year = copy.deepcopy(spec)
two_year['windows'] = {'baseline': {'start': '2022-01-01', 'end': '2024-01-01'},
                      'before': {'start': '2020-01-01', 'end': '2022-01-01'},
                      'after': {'start': '2024-01-01', 'end': '2026-01-01'}}
prepared = matrix['prepare_gauntlet'](two_year, settings, internals)
assert prepared['twoYearWindows'] is True
inputs = matrix['load_gauntlet_inputs'](two_year, prepared)
result = matrix['gauntlet_case_input'](two_year, prepared, inputs, prepared['cases'][0])
assert matrix['rejected'](result)
observations['six_year_plan_refuses_short_dataset'] = result
result = matrix['candle_interval']({'timestamp': 1735900000000.5}, '1m')
assert matrix['rejected'](result)
observations['fractional_timestamp_not_rounded'] = result

# Inject only a filesystem permission failure, before any worker is dispatched.
# Actual planner/publication code runs; no model/broker or trading response is mocked.
execute = matrix['execute_gauntlet']
execute.__globals__['source_manifest'] = lambda: {'tools/backtest-matrix.py': 'publication-fixture-no-worker'}
old_mkdir = Path.mkdir
def refused_case(path, *args, **kwargs):
    if path.name == 'baseline-baseline-MARA':
        raise PermissionError('intentional case publication failure')
    return old_mkdir(path, *args, **kwargs)
Path.mkdir = refused_case
try:
    result = execute(spec, Path(tempfile.mkdtemp()) / 'results')
finally:
    Path.mkdir = old_mkdir
assert result['status'] == 'failed'
assert len(result['results']) == 1
row = result['results'][0]
assert row['receipt'] is None
assert row['failureDetails']['cause'] == 'PermissionError'
observations['unpublished_case_has_no_receipt_pointer'] = row
print('ADMISSION_VERIFICATION ' + json.dumps(observations, allow_nan=False))
