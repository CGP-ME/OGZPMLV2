import json
import hashlib
from pathlib import Path
import runpy
import sys

root = Path.cwd()
m = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not m['rejected'](m['require_isolation']())
plan = json.loads((Path(__file__).parent / 'replay-plan.json').read_text())
settings = json.loads((root / 'config/settings.json').read_text())
cells = m['validate_plan'](plan, settings)
assert isinstance(cells, list), cells
cell = cells[int(sys.argv[1])]
candles = json.loads((Path(__file__).parent / 'market.json').read_text())
result = m['run_cell']({'plan': plan, 'cell': cell, 'candles': candles})
result['probeSourceSha256'] = hashlib.sha256((root / 'tools/backtest-matrix.py').read_bytes()).hexdigest()
print('EXIT_VARIANT_REPLAY_RECEIPT ' + json.dumps(result, allow_nan=False), flush=True)
assert result['status'] == 'complete', {k: result.get(k) for k in ('status', 'failure', 'detail')}
assert not result['consumerEvidence']['mismatches']
assert result['report']['trades'], 'No completed trades cannot prove exit behavior'
assert result['strategySelection']['active'] == ['CandlePattern']
assert all(row['strategyName'] == 'CandlePattern' for row in result['report']['trades'])
