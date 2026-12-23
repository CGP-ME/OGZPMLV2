#!/usr/bin/env python3
"""Check captured independent results; never imports trading code."""
import json
import math
from pathlib import Path

folder = Path(__file__).resolve().parents[1]
reports = {name: json.loads((folder / (name + '-results.json')).read_text())
           for name in ('base', 'candidate')}
checks = []


def check(name, condition):
    if not condition:
        raise AssertionError(name)
    checks.append(name)


base = reports['base']
candidate = reports['candidate']
b = {row['name']: row for row in base['rows']}
c = {row['name']: row for row in candidate['rows']}
check('same-case-census', set(b) == set(c) and len(c) == 23)
for report in reports.values():
    check(report['variant'] + '-config-not-mutated', report['settingsUnchanged'])
    check(report['variant'] + '-all-profiles-disabled', all(value is False for value in report['profileEnables'].values()))
    check(report['variant'] + '-normal-routing-zero-calls', report['normalRoutingCalls'] == 0)
    check(report['variant'] + '-not-active', 'MarketRegime' not in report['activeStrategies'])
check('same-vote-policy', base['votePolicy'] == candidate['votePolicy'])
check('same-config-fingerprint', base['configFingerprint'] == candidate['configFingerprint'])
for path, value in base['sourceHashes'].items():
    check('source-identity-' + path,
          (value != candidate['sourceHashes'][path]) == (path == 'core/StrategyOrchestrator.js'))
for name in c:
    if c[name]['kind'] != 'native-producer-consumer':
        continue
    check(name + '-same-producer-regime', b[name]['regime'] == c[name]['regime'])
    check(name + '-same-producer-trend', b[name]['producerTrend'] == c[name]['producerTrend'])
    check(name + '-projection-preserved', c[name]['producerTrend'] == c[name]['projectedTrend'])
    if c[name]['regime']['currentRegime'] in ('trending_up', 'trending_down'):
        check(name + '-base-canonical-label-drop', b[name]['vote'] is None)
    else:
        check(name + '-non-directional-unchanged', b[name]['vote'] is None and c[name]['vote'] is None)

for name, direction, confidence in [
    ('steady-up', 'buy', 0.8), ('steady-down', 'sell', 0.8),
    ('moderate-up', 'buy', 0.64), ('moderate-down', 'sell', 0.64),
    ('up-regime-down-supertrend', 'buy', 0.2902024291497976),
    ('down-regime-up-supertrend', 'sell', 0.2902024291497976),
    ('supertrend-warmup', 'buy', 0.56),
]:
    row = c[name]
    check(name + '-direction', row['vote']['direction'] == direction)
    check(name + '-confidence', math.isclose(row['vote']['confidence'], confidence, abs_tol=1e-12))
    check(name + '-available-input', row['regime']['input']['available'])

check('up-conflict-is-native', c['up-regime-down-supertrend']['projectedTrend'] == 'down')
check('down-conflict-is-native', c['down-regime-up-supertrend']['projectedTrend'] == 'up')
check('conflict-label', all('[conflict]' in c[name]['vote']['reason'] for name in
                          ('up-regime-down-supertrend', 'down-regime-up-supertrend')))
check('warmup-trend-absent', c['supertrend-warmup']['projectedTrend'] is None)
check('warmup-below-trading-loop-threshold', c['supertrend-warmup']['candles'] < candidate['warmupCandles'])
check('short-history-unavailable', c['insufficient-regime-history']['regime']['input']['available'] is False)
check('sideways-category', c['sideways']['regime']['currentRegime'] == 'ranging')
check('volatile-category', c['volatile-sideways']['regime']['currentRegime'] == 'volatile')
for name in ('steady-up', 'steady-down'):
    check(name + '-normal-routing-identical', b[name]['normalRouting'] == c[name]['normalRouting'])
    check(name + '-normal-routing-no-market-regime', 'MarketRegime' not in c[name]['normalRouting']['allResultStrategies'])
for name in ('legacy-bull-aligned', 'legacy-bear-aligned', 'legacy-bull-conflict',
             'legacy-bear-conflict', 'legacy-accumulation', 'legacy-distribution', 'unknown-regime'):
    check(name + '-unchanged', b[name]['vote'] == c[name]['vote'])
for name in ('legacy-regime-native-up', 'legacy-regime-native-down'):
    check(name + '-native-trend-now-aligned', math.isclose(c[name]['vote']['confidence'], 0.6))
    check(name + '-base-native-trend-was-partial', math.isclose(b[name]['vote']['confidence'], 0.42))
check('canonical-unknown-trend-partial', math.isclose(c['canonical-unknown-trend']['vote']['confidence'], 0.42))
for name in c:
    if name.startswith('absent-regime-'):
        check(name + '-null', b[name]['vote'] is None and c[name]['vote'] is None)

result = {'result': 'PASS', 'assertionCount': len(checks), 'checks': checks,
          'casesPerSource': len(c), 'nativeCasesPerSource': sum(row['kind'] == 'native-producer-consumer' for row in c.values()),
          'scope': 'Label consumption with unchanged settings and dormant MarketRegime switch; no enabled runtime or financial proof'}
(folder / 'verified-results.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({key: value for key, value in result.items() if key != 'checks'}))
