"""Finite broker-native replay through the existing production Matrix runner."""
import hashlib
import json
from pathlib import Path
import runpy
import sys

root = Path.cwd()
fixture = Path(__file__).parent
phase = sys.argv[1]
assert phase in ('before', 'after')
# All fixture mutation is inside the mandatory disposable isolation snapshot.
if phase == 'before':
    for name, body in json.loads((fixture / 'before-source.json').read_text()).items():
        (root / name).write_text(body)
manifest = json.loads((fixture / ('sources-' + phase + '.json')).read_text())
for name, digest in manifest.items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == digest, name
settings = json.loads((root / 'config/settings.json').read_text())
matrix = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not matrix['rejected'](matrix['require_isolation']())
plan = json.loads((fixture / 'replay-plan.json').read_text())
cells = matrix['validate_plan'](plan, settings)
assert isinstance(cells, list), cells
candles = json.loads((fixture / 'market.json').read_text())
result = matrix['run_cell']({'plan': plan, 'cell': cells[0], 'candles': candles})
assert result['status'] == 'complete', {key: result.get(key) for key in ('status', 'failure', 'detail', 'log')}
assert result['accounting']['status'] == 'reconciled'
assert result['report']['trades']
records = []
for file in sorted(Path('/tmp').glob('matrix-cell-*/reports/ledger/*.jsonl')):
    for line in file.read_text().splitlines():
        records.append({'file': file.name, 'row': json.loads(line)})
completed = [item['row'] for item in records if item['file'].startswith('decisions_')]
assert completed, 'No completed position decision ledgers'
if phase == 'after':
    for row in completed:
        decision = row['orchestratorDecision']
        assert decision['winnerStrategy'] == 'CandlePattern'
        selection = decision['decisionAttribution']['selection']
        assert selection['selected'] is True
        assert selection['basis'] == 'ranking_score'
        assert selection['winnerStrategy'] == 'CandlePattern'
        assert selection['pendingTieBreaker'] is None
        assert row['positionSizing']['entryConfirmation']['owner'] == 'CandlePattern'
print('CONFIRMATION_REPLAY_RECEIPT ' + json.dumps({'phase': phase, 'source': manifest,
    'marketSha256': hashlib.sha256((fixture / 'market.json').read_bytes()).hexdigest(),
    'result': result, 'records': records,
    'limits': ['Single-strategy native RIOT replay verifies delivery/accounting and unchanged economics.',
               'Positive confirmation tie cases use separately identified synthetic candles/proposals.']}, allow_nan=False), flush=True)
