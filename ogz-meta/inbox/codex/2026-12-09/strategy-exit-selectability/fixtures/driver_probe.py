"""Exercise real scheduling/publication with controlled worker outcomes, not trades."""
import copy
import csv
import hashlib
import json
from pathlib import Path
import runpy
import tempfile

root = Path.cwd()
m = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not m['rejected'](m['require_isolation']())
g = m['execute_matrix'].__globals__
settings = json.loads((root / 'config/settings.json').read_text())
fixture = Path(__file__).parent
spec = json.loads((fixture / 'gauntlet-example.json').read_text())
numeric = copy.deepcopy(spec['experiment'])
competition = json.loads((fixture / 'competition-example.json').read_text())['experiment']
plan = {'mode': 'strategy_exits', 'baseProfile': 'paper',
        'identity': copy.deepcopy(numeric['identity']), 'variants': [
            {'strategy': 'CandlePattern', 'name': 'native', 'changes': {}},
            {'strategy': 'CandlePattern', 'name': 'target', 'changes': {'takeProfitPercent': 0.25}}]}
cells = m['validate_plan'](plan, settings)
assert isinstance(cells, list), cells
visited = []
fail_one = False

def worker(payload, directory, expected):
    cell = payload['cell']
    visited.append((cell['id'], str(directory)))
    if fail_one and directory.name.startswith('baseline-') and cell['id'] == cells[0]['id']:
        return {'cell': cell, **m['failure']('fixture_worker', 'Deliberately failed baseline case')}
    prepared, receipt = m['prepare_settings'](settings, payload['plan'], cell)
    # Replay identity varies per ticker; the existing receipt hashes the same
    # frozen experiment profile, not the runtime static-session symbol.
    if 'evaluationWindow' in payload:
        reference, _ = m['prepare_settings'](settings, plan, cell)
    else:
        reference = prepared
    digest = hashlib.sha256(json.dumps(reference, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
    return {'cell': cell, 'status': 'no_trades', 'policy': {'settingsSha256': digest},
            'report': {'summary': {'totalTrades': 0, 'totalPnL': 0, 'totalFeesPaid': 0},
                       'trades': [], 'windowEndPositions': []},
            'consumerEvidence': {'status': 'no_trade_policy_evidence', 'mismatches': []}}

g['dispatch_cell'] = worker
# The isolation launcher intentionally excludes .git; provide the two inspected
# source hashes needed by the controller instead of invoking host git here.
g['source_manifest'] = lambda: {name: hashlib.sha256((root / name).read_bytes()).hexdigest()
    for name in ['tools/backtest-matrix.py', 'scripts/test-isolated.py']}
# These structural rows are intentionally sparse. They test dispatch and file
# publication only; they are never passed to a trading module.
dates = ['2019-12-31', '2020-01-02', '2021-12-31', '2022-01-02',
         '2023-12-31', '2024-01-02', '2025-12-31', '2026-01-02']
times = [int(m['utc_date'](date).timestamp() * 1000) for date in dates]

def bars(symbol, frame):
    return [{'timestamp': ts, 'open': 100, 'high': 101, 'low': 99, 'close': 100.5,
             'volume': 1000, 'symbol': symbol, 'timeframe': frame} for ts in times]

publication = []
with tempfile.TemporaryDirectory(prefix='exit-driver-') as temp:
    work = Path(temp)
    for name, selected in [('strategy_exits', plan), ('numeric', numeric), ('competition', competition)]:
        destination = work / name
        outcome = m['execute_matrix'](selected, bars('TSLA', '15m'), destination, workers=2)
        assert outcome['status'] == 'complete', outcome
        rows = list(csv.DictReader((destination / 'matrix.csv').open()))
        assert len(rows) == len(outcome['results'])
        assert json.loads((destination / 'matrix.json').read_text())['status'] == 'complete'
        if name == 'strategy_exits':
            assert [row['variant'] for row in rows] == ['native', 'target']
            assert json.loads(rows[1]['changes']) == {'takeProfitPercent': 0.25}
        publication.append({'mode': name, 'rows': len(rows), 'published': True})

    spec['experiment'] = plan
    spec['warmupBars'] = 0
    for declaration in spec['streams']:
        source = work / f"{declaration['symbol']}-{declaration['timeframe']}.json"
        source.write_text(json.dumps(bars(declaration['symbol'], declaration['timeframe'])))
        declaration['candleFile'] = str(source)
    visited.clear()
    fail_one = True
    outcome = m['execute_gauntlet'](spec, work / 'gauntlet', workers=2)
    assert outcome['status'] == 'failed', outcome
    assert len(outcome['results']) == 12, outcome
    assert sum(row['status'] == 'failed' for row in outcome['results']) == 1
    assert len(visited) == 12
    assert {row['case']['phase'] for row in outcome['results']} == {'baseline', 'before', 'after', 'cross_ticker'}
    for row in outcome['results']:
        assert row['receipt'] and (work / 'gauntlet' / row['receipt']).is_file()
    saved = json.loads((work / 'gauntlet' / 'gauntlet.json').read_text())
    assert len(saved['results']) == 12 and saved['status'] == 'failed'

print('EXIT_VARIANT_DRIVER_RECEIPT ' + json.dumps({
    'sourceSha256': hashlib.sha256((root / 'tools/backtest-matrix.py').read_bytes()).hexdigest(),
    'csvPublication': publication, 'scheduledCases': 12, 'recordedCases': 12,
    'intentionalWorkerFailures': 1, 'overallStatus': 'failed',
    'limits': ['Controlled worker outcomes prove scheduling/publication only, not trading or historical data quality.']
}))
