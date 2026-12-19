"""One completed production-runner replay; no parameter calibration."""
import hashlib,json,runpy,sys
from pathlib import Path
root=Path.cwd()
fixture=root/'ogz-meta/inbox/codex/2026-12-10/confirmation-selection/fixtures'
matrix=runpy.run_path(str(root/'tools/backtest-matrix.py'))
plan=json.loads((fixture/'replay-plan.json').read_text())
settings=json.loads((root/'config/settings.json').read_text())
cells=matrix['validate_plan'](plan,settings)
assert isinstance(cells,list),cells
candles=json.loads((fixture/'market.json').read_text())
window_close = len(sys.argv) > 1 and sys.argv[1] == 'window-close'
if window_close:
    candles = candles[:247]
result=matrix['run_cell']({'plan':plan,'cell':cells[0],'candles':candles})
print('RUNNER_FULL_LOG_BEGIN',flush=True)
print(result.get('log',''),flush=True)
print('RUNNER_FULL_LOG_END',flush=True)
print('REPLAY_RESULT '+json.dumps({k:v for k,v in result.items() if k!='log'},allow_nan=False),flush=True)
assert result['status']=='complete', {k:result.get(k) for k in ('status','failure','detail')}
assert result['accounting']['status']=='reconciled'
assert result['report']['trades']
assert result['report']['summary']['executionComplete'] is True
if window_close:
    assert result['report']['windowEndPositions'], 'End-of-window execution did not run'
    assert result['report']['summary']['windowEndErrors'] == 0
