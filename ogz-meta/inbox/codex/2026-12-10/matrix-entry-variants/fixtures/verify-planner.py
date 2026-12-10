"""Bounded planner/custody verification; execute only through test-isolated.py."""
import copy
import json
from pathlib import Path
import runpy

root = Path.cwd()
here = Path(__file__).resolve().parent
current = runpy.run_path(str(root / 'tools/backtest-matrix.py'))
before = runpy.run_path(str(here / 'matrix-before.py'))
settings = json.loads((root / 'config/settings.json').read_text())
internals = json.loads((root / 'config/internals.json').read_text())
original = copy.deepcopy(settings)
plan = json.loads((here / 'plan.json').read_text())
old_result = before['validate_plan'](copy.deepcopy(plan), settings)
assert before['rejected'](old_result), old_result
cells = current['validate_plan'](plan, settings)
assert isinstance(cells, list) and len(cells) == 3, cells
owners = [name for name, value in settings['strategies'].items()
          if isinstance(value, dict) and 'entryConfirmation' in value]
changes = dict(calibration='operator_calibrated', timeframes=['1h', '4h'],
               check='macd_alignment', minimumConfirmations=1,
               scoreBonusPerConfirmation=.01, baseSizeMultiplier=1.25,
               sizeBonusPerConfirmation=.1, rsiBuyMax=35, rsiSellMin=65)
for owner in owners:
    trial = copy.deepcopy(plan)
    trial['variants'] = [dict(strategy=owner, name='all-controls', changes=changes)]
    expanded = current['validate_plan'](trial, settings)
    assert isinstance(expanded, list), expanded
    prepared, receipt = current['prepare_settings'](settings, trial, expanded[0])
    assert prepared['strategies'][owner]['entryConfirmation'] == changes
    assert receipt['entryVariant']['policy'] == changes
    assert prepared['launchProfiles']['matrix-replay']['strategies']['soloFilter'] == [owner]
    restored = copy.deepcopy(prepared)
    restored['strategies'][owner]['entryConfirmation'] = settings['strategies'][owner]['entryConfirmation']
    del restored['launchProfiles']['matrix-replay']
    assert restored == settings, owner
assert settings == original, 'Source configuration changed'

invalid = [dict(baseSizeMultiplier=0), dict(baseSizeMultiplier=float('inf')),
           dict(baseSizeMultiplier=True), dict(scoreBonusPerConfirmation=2),
           dict(sizeBonusPerConfirmation=-1), dict(minimumConfirmations=4),
           dict(minimumConfirmations=True), dict(minimumConfirmations=1.5),
           dict(timeframes=['1h', '1h']), dict(timeframes=['15d']),
           dict(timeframes=[{}]), dict(check='invented'), dict(calibration='calibrated'),
           dict(rsiBuyMax=80, rsiSellMin=20), dict(rsiSellMin=float('nan')),
           dict(unknownControl=5)]
for change in invalid:
    trial = copy.deepcopy(plan)
    trial['variants'] = [dict(strategy='CandlePattern', name='invalid', changes=change)]
    assert current['rejected'](current['validate_plan'](trial, settings)), change

for filename in ('confidence-example.json', 'exit-variants-example.json', 'competition-example.json'):
    trial = json.loads((here / filename).read_text())
    if filename == 'competition-example.json':
        trial = trial['experiment']
    assert isinstance(current['validate_plan'](trial, settings), list), filename

gauntlet = json.loads((here / 'gauntlet.json').read_text())
prepared = current['prepare_gauntlet'](gauntlet, settings, internals)
assert len(prepared['cases']) == 18 and prepared['twoYearWindows'] is True, prepared
assert len({case['id'] for case in prepared['cases']}) == 18
for cell in prepared['cells']:
    scheduled = [case for case in prepared['cases'] if case['cellId'] == cell['id']]
    assert len(scheduled) == 6
    assert {case['policySha256'] for case in scheduled} == {prepared['policies'][cell['id']]}
assert settings == original
print(json.dumps({'status': 'verified', 'before': old_result,
                  'ownersChecked': owners, 'controlsChecked': list(changes),
                  'invalidPlansRejected': len(invalid), 'sourceSettingsUnchanged': True,
                  'otherModesAccepted': ['numeric', 'strategy_exits', 'competition'],
                  'gauntletCases': len(prepared['cases']), 'variantsReceiveEveryCase': True}))
