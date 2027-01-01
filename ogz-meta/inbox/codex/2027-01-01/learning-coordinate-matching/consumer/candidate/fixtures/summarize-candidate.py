import datetime
import hashlib
import json
from pathlib import Path

p = Path(__file__).resolve().parents[1]
base = p.parent
b = json.loads((base / 'current-attempt1.json').read_text())
d = json.loads((p / 'candidate-attempt1.json').read_text())
command = json.loads((p / 'candidate-attempt1.command.json').read_text())
sha = lambda value: hashlib.sha256(value).hexdigest()

def lookup(value):
    if value is None:
        return None
    row = {key: value[key] for key in ['source', 'confidence', 'similarity']}
    if 'completedEvidence' in value['stats']:
        row['selectedCompletedSamples'] = value['stats']['completedEvidence']['sampleCount']
    return row

def selection(value):
    snapshot = value['learningSnapshot']
    qualification = snapshot['sizingQualification']
    return {key: value[key] for key in ['winnerStrategy', 'direction', 'confidence', 'sizingMultiplier']} | {
        'source': snapshot['source'], 'learningMultiplier': qualification['multiplier'],
        'reason': qualification['reason'],
        'completedSamples': (qualification.get('evidence') or {}).get('sampleCount'),
    }

assert command['exitCode'] == 0
source_checks = []
for kind, files in [('explicitPins', d['source']['files']), ('loadedSources', d['loadedSources'])]:
    mismatches = [name for name, digest in files.items() if sha(Path(name).read_bytes()) != digest]
    assert not mismatches
    source_checks.append({'kind': kind, 'count': len(files), 'mismatches': mismatches})
frozen = json.loads((base / 'FROZEN.json').read_text())
for name, row in frozen['members'].items():
    assert sha((base / name).read_bytes()) == row['sha256'], name
for key in ['ordinary', 'near', 'different']:
    assert b['ordinary'][key]['feature'] == d['ordinary'][key]['feature']
for key in ['a', 'b']:
    assert b['controlledDto'][key]['feature'] == d['controlledDto'][key]['feature']

comparisons = []
for name, bd, cd, bn, cn in [
    ('exact', b['ordinary']['exactSizing'], d['ordinary']['exactSizing'], b['ordinary']['actualGatherOrder']['exact'], d['ordinary']['actualGatherOrder']['exact']),
    ('different', b['ordinary']['differentSizing'], d['ordinary']['differentSizing'], b['ordinary']['actualGatherOrder']['different'], d['ordinary']['actualGatherOrder']['different']),
    ('controlled', b['controlledDto']['sizing'], d['controlledDto']['sizing'], b['controlledDto']['actualGatherOrder'], d['controlledDto']['actualGatherOrder']),
]:
    row = {'case': name, 'direct': {}, 'naturalGatherOrder': {}}
    for mode in ['disabled', 'enabled']:
        before, after = selection(bd[mode]), selection(cd[mode])
        natural_before, natural_after = selection(bn[mode]['selected']), selection(cn[mode]['selected'])
        for field in ['winnerStrategy', 'direction', 'confidence', 'sizingMultiplier', 'learningMultiplier', 'reason', 'completedSamples']:
            assert before[field] == after[field]
            assert natural_before[field] == natural_after[field]
        row['direct'][mode] = {'baseline': before, 'candidate': after}
        row['naturalGatherOrder'][mode] = {'baseline': natural_before, 'candidate': natural_after}
    comparisons.append(row)

x = d['siblingConsumers']
t, eight = x['thresholdControl'], x['eightCoordinate']
scale = json.loads(Path('config/internals.json').read_text())['patternMemory']['matching']['distanceScale']
formula_checks = []
for name, stored, query, result in [
    ('ordinary_near', d['ordinary']['ordinary']['feature'], d['ordinary']['near']['feature'], d['ordinary']['controls']['near']),
    ('ordinary_different', d['ordinary']['ordinary']['feature'], d['ordinary']['different']['feature'], d['ordinary']['controls']['different']),
    ('controlled_dto', d['controlledDto']['a']['feature'], d['controlledDto']['b']['feature'], d['controlledDto']['matched']),
    ('eight_coordinate', eight['flat']['feature'], eight['changed']['feature'], eight['similar']),
]:
    assert stored['featureSchema'] == query['featureSchema']
    distance = sum(abs(a - z) for a, z in zip(stored['features'], query['features']))
    expected = max(0, 1 - distance / (len(stored['features']) * scale))
    assert expected == result['similarity']
    formula_checks.append({'case': name, 'coordinateCount': len(stored['features']), 'absoluteDifferenceSum': distance,
        'retainedDistanceScale': scale, 'expectedSimilarity': expected, 'actualSimilarity': result['similarity']})

summary = {
    'completedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'baselineHead': d['source']['base'], 'parentCandidatePinSha256': d['source']['parentPinSha256'],
    'baselineResultSha256': sha((base / 'current-attempt1.json').read_bytes()),
    'candidateResultSha256': sha((p / 'candidate-attempt1.json').read_bytes()),
    'fixtureSha256': command['fixtureSha256'], 'exitCode': 0,
    'sourceChecks': source_checks, 'baselineFrozenMembersUnchanged': len(frozen['members']),
    'featureRecordsEqualToBaseline': True,
    'lookupComparison': [{'case': key, 'baseline': lookup(b['ordinary']['controls'][key]), 'candidate': lookup(d['ordinary']['controls'][key])}
        for key in ['exact', 'near', 'different', 'otherAccount', 'otherTimeframe', 'otherSchema']],
    'controlledLookupComparison': {'baseline': lookup(b['controlledDto']['matched']), 'candidate': lookup(d['controlledDto']['matched'])},
    'sameCoordinateFormulaChecks': formula_checks, 'selectionComparisons': comparisons,
    'sourceTagConsumers': [{key: value for key, value in row.items() if key != 'lookup'} | {'lookup': lookup(row['lookup'])}
        for row in x['sourceTagConsumers']],
    'traiProviderInitialized': x['traiProviderInitialized'],
    'thresholdContrast': {
        'before': {'value': t['before']['value'], 'lookup': lookup(t['before']['lookup']), 'selected': selection(t['before']['selected'])},
        'after': {'value': t['after']['value'], 'different': lookup(t['after']['different']), 'near': lookup(t['after']['near']),
            'exact': lookup(t['after']['exact']), 'selected': selection(t['after']['selected'])},
        'restored': t['restored'],
    },
    'eightCoordinate': {'featureSchema': eight['flat']['feature']['featureSchema'], 'labels': eight['flat']['feature']['labels'],
        'exact': lookup(eight['exact']), 'similar': lookup(eight['similar']), 'crossSchema': eight['crossSchema'],
        'direct': {mode: selection(eight['direct'][mode]) for mode in ['disabled', 'enabled']},
        'natural': {mode: selection(eight['actualGatherOrder'][mode]['selected']) for mode in ['disabled', 'enabled']}},
    'currentLearningEnabled': d['initialLearningSizing']['enabled'], 'sourceSettingsRestored': d['sourceSettingsRestored'],
    'limits': d['limits'] + [
        'Controlled changed-coordinate score remains above unchanged eligibility thresholds; no calibrated rejection guarantee.',
        'Local TRAI confidence uses actual UPM singleton; no initialize/processDecision/provider call. Optional pattern pack is absent in isolation.',
        'SmartMoneySweep separate native profile history is absent; its registration runs and reports unavailable.',
        'Consumer evidence is not independent adversarial review or runtime/customer proof.',
    ],
}
with (p / 'SUMMARY.json').open('x') as output:
    json.dump(summary, output, indent=2)
    output.write('\n')
print(json.dumps({'summarySha256': sha((p / 'SUMMARY.json').read_bytes()), 'sourceChecks': source_checks,
    'baselineMembersPreserved': len(frozen['members']), 'formulaChecks': len(formula_checks)}))
