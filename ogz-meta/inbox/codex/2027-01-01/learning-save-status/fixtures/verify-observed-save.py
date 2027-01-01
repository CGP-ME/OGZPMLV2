"""Reconcile retained natural browser receipts with runtime and disk metadata."""
from pathlib import Path
import datetime, hashlib, json

packet = Path(__file__).resolve().parent.parent
read = lambda p: json.loads(p.read_text())
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
ms = lambda s: datetime.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp() * 1000
browser_path = packet / 'consumer/browser-after.json'
browser = read(browser_path)
activation = read(packet / 'runtime/activation.json')
after = read(packet / 'runtime/runtime-after.json')
observed = read(packet / 'runtime/runtime-observed.json')
bank = read(packet / 'runtime/bank-metadata.json')
custody = read(packet / 'runtime/runtime-custody.json')
source = read(packet / 'runtime/source-manifest.json')
delivery = read(packet / 'candidate-delivery.json')
assert browser['completed'] and not browser['pageErrors'] and 'failure' not in browser
assert not browser['sourceOverride'] and not browser['fabricatedFrames'] and not browser['settingsChanged']
assert browser['helperSha256'] == sha(packet / 'consumer/fixtures/browser-save-status.cjs')
assert browser['activationReference']['sha256'] == sha(packet / 'runtime/activation.json')
assert browser['runtimeReference']['sha256'] == sha(packet / 'runtime/runtime-after.json')
assert browser['sourceManifest']['sha256'] == sha(packet / 'candidate-delivery.json')
assert browser['sourceManifest']['files'] == delivery['files'] == activation['reviewedSourceHashes']
assert activation['sourceCommit'] == activation['remoteCommit'] == custody['sourceCommit'] == delivery['head']
assert ms(activation['completedAt']) < ms(after['capturedAt']) <= ms(browser['startedAt'])
assert ms(browser['finishedAt']) <= ms(observed['capturedAt'])
for item in browser['servedSource']:
    assert item['status'] == 200 and item['sha256'] == source[item['file']]
identity = lambda value: {k: value[k] for k in ('brokerId', 'accountHash', 'assetClass', 'executionMode')}
runtime_identity = identity(after['transition']['runtimeScope'])
assert runtime_identity == identity(observed['transition']['runtimeScope'])
frames, owners = [], []
current_count_joins = snapshot_count_joins = 0
assert len(browser['windows']) == 2
for window in browser['windows']:
    assert window['http']['status'] == 200 and 'no-store' in window['http']['cacheControl']
    assert window['http']['bodySha256'] == delivery['files']['public/unified-dashboard-v2.html']
    owners.append(window['observedOwnerId'])
    assert window['owners']['seenOwners'] == [window['observedOwnerId']]
    assert not window['owners']['disconnects'] and not window['owners']['socketDisconnects']
    assert len(window['owners']['requests']) == len(window['owners']['settings']) == 2
    for reply in window['owners']['settings']:
        assert reply['success'] and reply['profile'] == 'paper' and reply['ownerId'] == window['observedOwnerId']
        assert all(reply['configuration'][k] == v for k, v in browser['expectedConfiguration'].items())
    states = [s for s in window['owners']['states'] if s['scopeComplete'] and s['runtimeScopeStatus'] == 'complete']
    assert states and all(identity(s['scope']) == runtime_identity for s in states)
    for frame in window['frames']:
        assert identity(frame) == runtime_identity
        assert frame['timestamp'] >= ms(window['startedAt']) > ms(activation['completedAt'])
        memory, dom = frame['patternMemory'], frame['rendered']
        for key in ('total', 'totalObservations', 'totalOutcomes'):
            assert dom['memoryValues'][key] == format(memory[key], ',')
            current_count_joins += 1
        persistence = memory['persistence']
        assert persistence['status'] == dom['persistenceStatus']
        assert dom['persistenceText'] == {'not_attempted': 'Not yet attempted', 'saved': 'Last write completed'}[persistence['status']]
        attempt, saved = persistence['lastAttempt'], persistence['lastSuccessfulWrite']
        assert dom['lastAttemptAt'] == (attempt['at'] if attempt else None)
        assert dom['errorCode'] == (attempt['errorCode'] if attempt else None)
        assert dom['lastSuccessfulWriteAt'] == (saved['at'] if saved else None)
        for key in ('totalPatterns', 'totalObservations', 'totalOutcomes'):
            assert dom['snapshotValues'][key] == (format(saved[key], ',') if saved else None)
            snapshot_count_joins += int(saved is not None)
        frames.append(frame)
assert len(set(owners)) == 1
first = browser['windows'][0]['frames']
not_attempted = next(f for f in first if f['patternMemory']['persistence']['status'] == 'not_attempted')
saved_frame = next(f for f in first if f['patternMemory']['persistence']['status'] == 'saved')
assert not_attempted['timestamp'] < saved_frame['timestamp']
saved_frames = [f for f in frames if f['patternMemory']['persistence']['status'] == 'saved']
latest = max(saved_frames, key=lambda f: ms(f['patternMemory']['persistence']['lastSuccessfulWrite']['at']))
receipt = latest['patternMemory']['persistence']
for key in ('totalPatterns', 'totalObservations', 'totalOutcomes'):
    assert bank[key] == receipt['lastSuccessfulWrite'][key]
assert bank['executionMode'] == runtime_identity['executionMode'] == 'paper'
assert bank['assetClass'] == runtime_identity['assetClass']
assert ms(bank['snapshotBuiltAt']) <= ms(receipt['lastAttempt']['at']) <= ms(receipt['lastSuccessfulWrite']['at']) <= ms(bank['observedAt'])
initial = [e for e in browser['websocketLifecycle'] if e['event'] == 'created' and e['window'] == 'initial']
reloads = [e for e in browser['websocketLifecycle'] if e['event'] == 'created' and e['window'] == 'page-refresh']
assert initial and reloads and {e['id'] for e in initial}.isdisjoint(e['id'] for e in reloads)
assert all(f['patternMemory']['persistence']['status'] == 'saved' for f in browser['windows'][1]['frames'])
result = {
    'sourceCommit': delivery['head'], 'browserReceiptSha256': sha(browser_path),
    'bankMetadataSha256': sha(packet / 'runtime/bank-metadata.json'),
    'runtimeCustodySha256': sha(packet / 'runtime/runtime-custody.json'),
    'observedFrames': len(frames), 'currentCountDisplayJoins': current_count_joins,
    'snapshotCountDisplayJoins': snapshot_count_joins,
    'naturalNotAttemptedToSavedObserved': True, 'freshPageAndNewConnectionObserved': True,
    'actualSnapshotMatchesLastSuccessfulWrite': True,
    'lastSuccessfulWrite': receipt['lastSuccessfulWrite'],
    'bankSnapshotBuiltAt': bank['snapshotBuiltAt'], 'bankFileSha256': bank['sha256'],
    'bankMtimeNs': bank['mtimeNs'], 'observedOwnerId': owners[0],
    'scheduledIntervalMs': browser['naturalTransition']['unchangedScheduledIntervalMs'],
    'limits': 'Natural local-write report and same-count disk snapshot; no forced fault/save, fsync guarantee, new durability policy or whole-learning acceptance. Save caller is inferred from unchanged schedule/source and no manual save; the DTO does not carry a caller label. Process identity is correlated through runtime/source/socket/state/settings receipts; frames lack per-frame PID.'
}
(packet / 'runtime/observed-save-verification.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
