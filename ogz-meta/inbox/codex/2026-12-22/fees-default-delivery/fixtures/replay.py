"""Exercise optional fee profiles through the production matrix worker and runner."""
from pathlib import Path
import json
import runpy

root = Path.cwd()
prior = root / 'ogz-meta/inbox/codex/2026-12-22/price-time-contract/fixtures'
module = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not module['rejected'](module['require_isolation']())
settings = json.loads((root / 'config/settings.json').read_text())
candles = json.loads((prior / 'market.json').read_text())
results = []
for profile in ('zero', 'ttp_real'):
    plan = json.loads((prior / 'replay-plan.json').read_text())
    plan['feeProfile'] = profile
    cells = module['validate_plan'](plan, settings)
    assert isinstance(cells, list), cells
    result = module['run_cell']({'plan': plan, 'cell': cells[0], 'candles': candles})
    assert result['status'] == 'complete', {k: result.get(k) for k in ('status', 'failure', 'detail', 'log')}
    assert result['accounting']['status'] == 'reconciled'
    assert result['report']['trades']
    assert result['report']['dataCoverage']['candlesProcessed'] == len(candles)
    results.append({'profile': profile, 'result': result})
print('FEE_PROFILE_REPLAY_RESULT ' + json.dumps({'cases': results}, allow_nan=False), flush=True)
