import hashlib,json,runpy
from pathlib import Path
root=Path.cwd();fixture=Path(__file__).parent
m=runpy.run_path(str(root/'tools/backtest-matrix.py'))
assert not m['rejected'](m['require_isolation']())
settings=json.loads((root/'config/settings.json').read_text())
plan=json.loads((fixture/'replay-plan.json').read_text());cells=m['validate_plan'](plan,settings)
assert isinstance(cells,list),cells
candles=json.loads((fixture/'market.json').read_text())
result=m['run_cell']({'plan':plan,'cell':cells[0],'candles':candles})
assert result['status']=='complete', {k:result.get(k) for k in ('status','failure','detail','log')}
assert result['accounting']['status']=='reconciled'
assert result['report']['trades']
assert result['report']['dataCoverage']['candlesProcessed']==len(candles)
print('REPLAY_TIME_RESULT '+json.dumps({'marketSha256':hashlib.sha256((fixture/'market.json').read_bytes()).hexdigest(),'result':result},allow_nan=False),flush=True)
