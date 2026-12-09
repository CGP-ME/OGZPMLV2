import hashlib
import json
from pathlib import Path
import runpy
import sys

root = Path.cwd()
fixture = Path(__file__).parent
phase = sys.argv[1]
manifest = json.loads((fixture / 'sources.json').read_text())
if phase != 'working':
    payload = json.loads((fixture / ('before.json' if phase == 'before' else 'candidate.json')).read_text())
    for name, body in payload['files'].items():
        (root / name).write_text(body)
    manifest.update(payload['hashes'])
for name, digest in manifest.items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == digest, name
settings = json.loads((root / 'config/settings.json').read_text())
if phase == 'sized':
    settings['strategies']['CandlePattern']['entryConfirmation']['baseSizeMultiplier'] = 1.25
    (root / 'config/settings.json').write_text(json.dumps(settings, indent=2))
experiment_hash = hashlib.sha256((root / 'config/settings.json').read_bytes()).hexdigest()
m = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
assert not m['rejected'](m['require_isolation']())
plan = json.loads((fixture / 'replay-plan.json').read_text())
cells = m['validate_plan'](plan, settings)
assert isinstance(cells, list), cells
candles = json.loads((fixture / 'market.json').read_text())
result = m['run_cell']({'plan': plan, 'cell': cells[0], 'candles': candles})
assert result['status'] == 'complete', {key: result.get(key) for key in ('status', 'failure', 'detail', 'log')}
assert result['accounting']['status'] == 'reconciled'
assert result['report']['trades']
records = []
for file in sorted(Path('/tmp').glob('matrix-cell-*/reports/ledger/*.jsonl')):
    for line in file.read_text().splitlines():
        records.append({'file': file.name, 'row': json.loads(line)})
assert records, 'Persisted receipts missing'
if phase != 'before':
    proposals = [item['row'] for item in records if item['row'].get('_type') == 'decision_autopsy'
                 and item['row'].get('orchestratorDecision', {}).get('winnerStrategy') == 'CandlePattern']
    assert proposals, 'No natural winner decisions'
    for row in proposals:
        winner = next(signal for signal in row['strategySignals'] if signal['name'] == 'CandlePattern')
        confirmation = winner['decisionAttribution']['entryConfirmation']
        assert confirmation['owner'] == 'CandlePattern'
        assert confirmation['unavailableCount'] == 3, confirmation
        assert all(check['values'] is None for check in confirmation['checks'])
        assert confirmation['sizingMultiplier'] == (1.25 if phase == 'sized' else 1)
    completed = [item['row'] for item in records if item['file'].startswith('decisions_')]
    assert completed, 'No completed decision ledgers'
    for row in completed:
        sizing = row['positionSizing']
        assert sizing['entryConfirmation']['owner'] == 'CandlePattern'
        assert sizing['sizingContributors']['strategyEntryMultiplier'] == (1.25 if phase == 'sized' else 1)
        assert row['orchestratorDecision']['decisionAttribution']['entryConfirmation'] == sizing['entryConfirmation']
print('ENTRY_REPLAY_RECEIPT ' + json.dumps({'phase': phase, 'source': manifest,
    'experimentSettingsSha256': experiment_hash, 'marketSha256': hashlib.sha256((fixture / 'market.json').read_bytes()).hexdigest(),
    'result': result, 'records': records}, allow_nan=False), flush=True)
