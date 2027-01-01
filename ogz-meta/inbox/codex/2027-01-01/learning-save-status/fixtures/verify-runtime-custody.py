"""Read captured save-status activation custody; imports no trading modules."""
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
result = {
    'sourceCommit': before['head'], 'remoteCommitAtActivation': activation['remoteCommit'],
    'observedAt': observed['capturedAt'], 'onlyPaperBotRestartedOnce': True,
    'processes': observed['processes'], 'sourceFilesMatched': len(sources[0]),
    'reviewedSaveStatusFiles': activation['reviewedSourceHashes'],
    'canonicalConfigFilesAndCredentialFilePreserved': True,
    'environmentScope': 'Actual configured launch keys and named alternate override absence; not every inherited environment variable',
    'positionCustody': custody, 'priorCompletedRecordsPreserved': len(start_closed),
    'completedRecordCountAfter': len(end_closed),
    'pauseReason': observed['pauseReason'], 'symbolHaltCount': observed['symbolHaltCount'],
    'transition': observed['transition'], 'relaySocketPair': observed['relaySocketPair'],
    'limits': 'Custody only. Actual customer save-status observation is joined separately. No live fault injection or durability guarantee.'
}
for name, digest in activation['reviewedSourceHashes'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest
(packet / 'runtime-custody.json').write_text(json.dumps(result, indent=2) + '\n')
(packet / 'source-manifest.json').write_bytes((private / 'before-source.json').read_bytes())
print(json.dumps(result, indent=2))
