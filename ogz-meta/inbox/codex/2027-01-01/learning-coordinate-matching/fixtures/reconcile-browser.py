"""Reconcile retained customer observations; no browser or trading imports."""
from pathlib import Path
import datetime, hashlib, json

packet = Path(__file__).resolve().parent.parent / 'runtime'
read = lambda name: json.loads((packet / name).read_text())
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
browser = read('browser-v3.json')
assert browser['completed'] and read('browser-v3-exit.json')['exitCode'] == 0
assert browser['pageErrors'] == []
assert all(browser[key] is False for key in ('settingsChanged', 'sourceOverride', 'fabricatedFrames'))
assert [window['phase'] for window in browser['windows']] == ['initial', 'refresh']
frames = [frame for window in browser['windows'] for frame in window['frames']]
assert len(frames) == 6 and len({frame['timestamp'] for frame in frames}) == 6
for window in browser['windows']:
    assert len(window['frames']) == 3 and window['disconnects'] == []
    assert window['settings'][0]['ownerId'] == browser['settingsOwner']
    for frame in window['frames']:
        rendered, pattern = frame['rendered'], frame['pattern']
        assert frame['timestamp'] >= window['startedAt']
        assert frame['symbol'] == rendered['selectedSymbol'] == 'BTC-USD'
        assert frame['timeframe'] == '15m' and frame['executionMode'] == 'paper'
        assert rendered['currentPattern']['ts'] == frame['timestamp']
        assert rendered['currentPattern']['pattern'] == pattern['name']
        assert rendered['currentPattern']['confidence'] == pattern['confidence'] == 0
        assert rendered['currentPattern']['directionAuthority'] == pattern['directionAuthority'] == 'none'
        assert rendered['confidenceValue'] == '0%'
        assert rendered['confidenceLabel'] == 'Historical outcome score'
        assert rendered['evidenceMeaning'] == 'Historical evidence; not a calibrated win probability.'
        assert rendered['directionAuthority'] == 'This evidence does not choose buy or sell.'
sources = read('browser-source.json')['files']
public_sources = {name: value for name, value in sources.items() if name.startswith('public/')}
assert set(public_sources) == {item['file'] for item in browser['servedSource']}
for item in browser['servedSource']:
    assert item['sha256'] == sources[item['file']] == digest(Path(item['file']))
    assert item['status'] == 200
    if item['file'].endswith('.html'):
        assert 'no-store' in item['cacheControl']
assert browser['thresholdControl']['label'] == 'Pattern memory feature similarity threshold'
assert browser['thresholdControl']['value'] == '0.62' and browser['thresholdControl']['disabled'] is False
assert browser['summary']['fuzzyLookupsDuringWindow'] == 0
assert browser['summary']['learnedPatternFrames'] == 0
assert frames[0]['patternMemory']['exactMatches'] == 181706
assert frames[-1]['patternMemory']['exactMatches'] == 181717
images = ['threshold-control-v3.png', 'pattern-v3-initial.png', 'pattern-v3-refresh.png']
result = {
    'sourceCommit': browser['sourceCommit'],
    'capturedBrowserReceiptSha256': digest(packet / 'browser-v3.json'),
    'frameCount': len(frames), 'sameFrameRenderedIdentityAndMeaningComparisons': len(frames),
    'servedResponses': len(browser['servedSource']), 'uniqueServedSourceFiles': len(public_sources),
    'thresholdControl': browser['thresholdControl'],
    'firstFrameUtc': datetime.datetime.fromtimestamp(frames[0]['timestamp'] / 1000, datetime.timezone.utc).isoformat(),
    'lastFrameUtc': datetime.datetime.fromtimestamp(frames[-1]['timestamp'] / 1000, datetime.timezone.utc).isoformat(),
    'naturalExactCounterIncrease': 11,
    'naturalNonExactMatchObserved': False,
    'naturalNonExactCounterStartAndEnd': [1076, 1076],
    'visualInspection': [{'file': 'private/' + name, 'sha256': digest(packet / 'private' / name)} for name in images],
    'visualResult': 'Coordinator viewed all three images: editable 0.62 feature-similarity control; selected BTC historical score 0% and no buy/sell authority on both pages. Initial not-attempted and refreshed completed snapshot status remain distinct from current memory.',
    'failedAttemptsRetained': ['browser.json: incorrect search accessibility role', 'browser-v2.json: wrapper/input selector ambiguity', 'reconciliation-attempt1.json: incorrectly expected backend/config pins to be HTTP resources'],
    'limits': 'Observed label, ordinary exact-owner activity and customer refresh. No natural successful non-exact comparison, live per-coordinate arithmetic, changed-value Save, enabled learned boost, broker fill or profitability proof. The generic counter-change sentence in browser-v3.json is conditional and supplies no non-exact proof when the recorded delta is zero.'
}
(packet / 'browser-reconciliation.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
