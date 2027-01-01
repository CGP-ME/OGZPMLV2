"""Read captured reporting activation and actual customer evidence; imports no trading modules."""
from pathlib import Path
import hashlib, json
packet = Path(__file__).resolve().parent.parent / 'runtime'
private = packet / 'private'
read = lambda p: json.loads(p.read_text())
before, after, observed = [read(packet / f'runtime-{label}.json') for label in ('before', 'after', 'observed')]
activation = read(packet / 'activation.json')
assert activation['exitCode'] == 0 and activation['sourceCommit'] == before['head'] == activation['remoteCommit']
assert before['head'] == after['head'] == observed['head']
assert before['configHashes'] == after['configHashes'] == observed['configHashes']
assert before['credentialFileSha256'] == after['credentialFileSha256'] == observed['credentialFileSha256']
assert before['osBootId'] == after['osBootId'] == observed['osBootId']
sources = [read(private / f'{label}-source.json') for label in ('before', 'after', 'observed')]
for label, capture in zip(('before', 'after', 'observed'), (before, after, observed)):
    assert hashlib.sha256((private / f'{label}-source.json').read_bytes()).hexdigest() == capture['sourceManifestSha256']
assert sources[0] == sources[1] == sources[2]
roles = {'ogz-prime-v2', 'ogz-websocket', 'ogz-supervisor', 'ogz-stripe'}
for capture in (before, after, observed):
    assert len(capture['processes']) == 4 and {p['name'] for p in capture['processes']} == roles
processes = [{p['name']: p for p in r['processes']} for r in (before, after, observed)]
for name, prior in processes[0].items():
    loaded, final = processes[1][name], processes[2][name]
    assert loaded['pid'] == final['pid'] and loaded['restartCount'] == final['restartCount']
    assert loaded['startedAtMs'] == final['startedAtMs'] and loaded['processStartTicks'] == final['processStartTicks']
    if name == 'ogz-prime-v2':
        assert prior['pid'] != loaded['pid'] and loaded['restartCount'] == prior['restartCount'] + 1
        assert prior['startedAtMs'] < loaded['startedAtMs'] and prior['processStartTicks'] < loaded['processStartTicks']
    else:
        assert prior['pid'] == loaded['pid'] and loaded['restartCount'] == prior['restartCount']
        assert prior['startedAtMs'] == loaded['startedAtMs'] and prior['processStartTicks'] == loaded['processStartTicks']
    assert loaded['canonicalLaunchEnvironmentMatches'] and final['canonicalLaunchEnvironmentMatches']
for capture, owners in zip((before, after, observed), processes):
    pair = capture['relaySocketPair']
    assert pair['bot']['pid'] == owners['ogz-prime-v2']['pid']
    assert pair['relay']['pid'] == owners['ogz-websocket']['pid']
    assert pair['bot']['peer'] == pair['relay']['local'] and pair['bot']['local'] == pair['relay']['peer']
    assert pair['bot']['peer']['port'] == 3010
    assert all(endpoint['inode'] > 0 and endpoint['fd'] >= 0 for endpoint in pair.values())
assert after['relaySocketPair'] == observed['relaySocketPair'], 'Bot/relay TCP connection changed between post-start captures'
start_positions, end_positions = [read(private / f'{label}-positions.json') for label in ('before', 'observed')]
start_closed, end_closed = [read(private / f'{label}-closed-hashes.json') for label in ('before', 'observed')]
assert len(start_closed) == before['closedPositions'] and len(end_closed) == observed['closedPositions'], 'Closed-record identity map collapsed records'
assert all(end_closed.get(k) == v for k, v in start_closed.items())
fields = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass', 'timeframe', 'entryPrice',
          'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit', 'entryStrategy', 'entryInstructions',
          'exitContract', 'frozenExitPolicy', 'scopeKey']
custody = []
for key, prior in start_positions.items():
    assert key in end_positions, 'A natural close requires its own reconciliation before acceptance'
    current = end_positions[key]
    assert all(field in prior and prior[field] == current[field] for field in fields)
    assert prior['remainingOrderQuantity'] == current['remainingOrderQuantity']
    assert prior['decisionLedger']['positionSizing'] == current['decisionLedger']['positionSizing']
    custody.append({'symbol': prior['symbol'], 'direction': prior['direction'], 'executionMode': prior['executionMode'],
                    'preservedEntryFields': len(fields), 'remainingQuantity': current['remainingOrderQuantity'],
                    'entrySizingUnchanged': True})
browser = read(packet.parent / 'consumer-probe/browser-after.json')
reconciled_path = packet.parent / 'consumer-probe/browser-after-reconciliation.json'
reconciled = read(reconciled_path)
assert reconciled['verificationCompleted'] and reconciled['requiredContractAccepted']
assert reconciled['sourceReceiptSha256'] == hashlib.sha256((packet.parent / 'consumer-probe/browser-after.json').read_bytes()).hexdigest()
assert browser.get('completed') is None and not browser['pageErrors']
assert browser['failure'] == reconciled['originalFailure'] == 'Page refresh did not observe closure of the old actual connection'
assert reconciled['currentSourceAndConfigurationMatch'] and reconciled['originalReceiptAndHelperUnchanged']
assert not reconciled['oldSocketClosureObserved']
assert hashlib.sha256((packet.parent / 'consumer-probe/fixtures/verify-browser-after.cjs').read_bytes()).hexdigest() == reconciled['verifierSha256']
assert hashlib.sha256((packet.parent / 'consumer-probe/fixtures/browser-reporting-after.cjs').read_bytes()).hexdigest() == reconciled['originalHelperSha256']
for name, digest in reconciled['inputHashes'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest
for name, digest in reconciled['configChecks'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest == observed['configHashes'][name]
assert hashlib.sha256(Path('.env').read_bytes()).hexdigest() == observed['credentialFileSha256']
browser_summary = reconciled['summary']
assert not browser['sourceOverride'] and not browser['fabricatedFrames'] and not browser['settingsChanged']
assert browser['activationReference']['sourceCommit'] == before['head']
assert browser['activationReference']['sha256'] == hashlib.sha256((packet / 'activation.json').read_bytes()).hexdigest()
assert browser['runtimeReference']['sha256'] == hashlib.sha256((packet / 'runtime-after.json').read_bytes()).hexdigest()
assert browser['runtimeReference']['head'] == after['head']
assert browser['sourceManifest']['files'] == activation['reviewedSourceHashes']
for name, digest in browser['sourceManifest']['files'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest
for item in browser['servedSource']:
    assert item['status'] == 200 and item['sha256'] == sources[0][item['file']]
import datetime
parse_time = lambda value: datetime.datetime.fromisoformat(value.replace('Z', '+00:00')).timestamp() * 1000
activated = parse_time(activation['completedAt'])
assert activated < parse_time(after['capturedAt']) <= parse_time(browser['startedAt'])
assert parse_time(observed['capturedAt']) >= parse_time(browser['finishedAt'])
identity_keys = ('brokerId', 'accountHash', 'assetClass', 'executionMode')
identity = lambda value: {k: value[k] for k in identity_keys}
runtime_identity = identity(after['transition']['runtimeScope'])
assert runtime_identity == identity(observed['transition']['runtimeScope'])
all_frames, all_joins, owners = [], [], []
for window in browser['windows']:
    assert window['http']['status'] == 200 and 'no-store' in window['http']['cacheControl']
    assert window['http']['bodySha256'] == browser['sourceManifest']['files']['public/unified-dashboard-v2.html']
    owner = window['owners']
    assert window['settingsAndFrameAccountJoined'] and len(owner['seenOwners']) == 1
    assert window['observedOwnerId'] == owner['seenOwners'][0]
    assert not owner['disconnects'] and not owner['socketDisconnects']
    assert len(owner['requests']) == len(owner['settings']) == 2
    for request in owner['requests']:
        replies = [r for r in owner['settings'] if r['requestId'] == request['requestId']]
        assert len(replies) == 1
        reply = replies[0]
        assert reply['success'] and reply['profile'] == 'paper' and reply['ownerId'] == window['observedOwnerId']
        assert parse_time(reply['observedAt']) >= parse_time(request['sentAt']) > activated
        assert all(reply['configuration'][k] == v for k, v in browser['expectedConfiguration'].items())
    assert owner['settings'][0]['configuration'] == owner['settings'][1]['configuration']
    states = [s for s in owner['states'] if s['scopeComplete'] and s['runtimeScopeStatus'] == 'complete']
    assert states and all(s['ownerId'] == window['observedOwnerId'] and identity(s['scope']) == runtime_identity for s in states)
    for frame in window['frames']:
        assert identity(frame) == runtime_identity
        assert frame['timestamp'] > activated and parse_time(frame['observedAt']) > activated
    assert len(window['frames']) == len(window['displayJoins']) > 0
    for join in window['displayJoins']:
        assert len(join['counts']) == 3 and all(c['matches'] for c in join['counts'])
        if join['selected']: assert join['meaningMatches']
    all_frames.extend(window['frames']); all_joins.extend(window['displayJoins']); owners.append(window['observedOwnerId'])
assert len(browser['windows']) == 2 and len(set(owners)) == 1
assert browser_summary['pageRefreshNewConnectionObserved']
assert browser_summary['historicalSelectedJoins'] > 0
result = {
    'sourceCommit': before['head'], 'remoteCommitAtActivation': activation['remoteCommit'],
    'observedAt': observed['capturedAt'], 'onlyPaperBotRestartedOnce': True,
    'processes': observed['processes'], 'sourceFilesMatched': len(sources[0]),
    'reviewedReportingFiles': browser['sourceManifest']['files'],
    'canonicalConfigFilesAndCredentialFilePreserved': True,
    'environmentScope': 'Actual configured launch keys and named alternate override absence; not every inherited environment variable',
    'positionCustody': custody, 'priorCompletedRecordsPreserved': len(start_closed),
    'completedRecordCountAfter': len(end_closed),
    'naturalCustomerFrames': len(all_frames), 'countDisplayJoins': len(all_joins) * 3,
    'selectedPatternMeaningJoins': browser_summary['selectedPatternJoins'],
    'historicalScoreMeaningJoins': browser_summary['historicalSelectedJoins'],
    'pageRefreshNewConnectionObserved': True, 'oldSocketClosureObserved': False,
    'originalBrowserFailure': browser['failure'],
    'retainedBrowserReconciliationSha256': hashlib.sha256(reconciled_path.read_bytes()).hexdigest(),
    'processAttribution': {'method': 'stable process/source snapshots, reverse bot/relay TCP tuple, one observed settings/state owner and matching account scope',
        'ownerId': owners[0], 'runtimeIdentity': runtime_identity, 'relaySocketPair': observed['relaySocketPair'],
        'perFramePidField': False},
    'pauseReason': observed['pauseReason'], 'symbolHaltCount': observed['symbolHaltCount'], 'transition': observed['transition'],
    'limits': 'Actual natural paper reporting and served DOM, not calibrated scores, bank durability/health, full-learning acceptance, forced null/disconnect cases or real-money execution. Page refresh establishes a distinct new actual connection; old-socket closure was not observed. The original failed browser receipt remains unchanged and is joined to separate retained-evidence verification. This is not an injected bot/network failure. Process attribution is correlation; frames do not carry PID/ownerId. No settings Save, source/frame override or forced trades.'
}
(packet / 'runtime-verification.json').write_text(json.dumps(result, indent=2) + '\n')
(packet / 'source-manifest.json').write_bytes((private / 'before-source.json').read_bytes())
print(json.dumps(result, indent=2))
