"""Reconcile retained final/runtime observations only; no bot imports or live operations."""
from pathlib import Path
import hashlib
import json

packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
read = lambda path: json.loads(path.read_text())
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
before, observed, final = [read(packet / f'runtime-{label}.json')
                           for label in ('before', 'observed', 'final')]
assert before['head'] == observed['head'] == final['head']
assert observed['processes'] == final['processes']
assert before['configHashes'] == final['configHashes']
assert before['credentialFileSha256'] == final['credentialFileSha256']
sources = [read(private / f'{label}-source.json') for label in ('before', 'observed', 'final')]
assert sources[0] == sources[1] == sources[2]
closed = [read(private / f'{label}-closed-hashes.json') for label in ('before', 'final')]
assert len(closed[0]) == before['closedPositions']
assert len(closed[1]) == final['closedPositions']
assert all(closed[1].get(key) == value for key, value in closed[0].items())
positions = [read(private / f'{label}-positions.json') for label in ('before', 'final')]
assert set(positions[0]) == set(positions[1])
fields = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass',
          'timeframe', 'entryPrice', 'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit',
          'entryStrategy', 'entryInstructions', 'exitContract', 'frozenExitPolicy', 'scopeKey']
for key, old in positions[0].items():
    new = positions[1][key]
    assert all(field in old and old[field] == new[field] for field in fields)
    assert old['remainingOrderQuantity'] == new['remainingOrderQuantity']
    assert old['decisionLedger']['positionSizing'] == new['decisionLedger']['positionSizing']

decision = read(packet / 'browser-decision.json')
assert decision['completed'] and not decision['pageErrors']
assert not decision['sourceOverride'] and not decision['fabricatedFrames'] and not decision['settingsChanged']
assert decision['configurationAndCredentialsPreserved']
assert decision['rawSha256'] == sha(private / 'browser-decision-raw.json')
assert all(sources[0][name] == digest for name, digest in decision['servedSource'].items())
assert len(decision['prices']) == 30
assert all(row['measuredVolume'] == row['storedVolume'] == row['renderedVolume']
           and row['measuredVolume'] >= 0 for row in decision['prices'])
assert decision['naturalDecisionFrames'] == len(decision['decisionFrameHashes']) == 2
projection = read(packet / 'natural-decision-projection.json')
assert projection['rawArtifactSha256'] == decision['rawSha256']
assert projection['volumeProfileBoostObserved'] is False

result = {
    'sourceCommit': final['head'], 'finalObservedAt': final['capturedAt'],
    'sameProcessesAndRestartCountsSinceActivation': True,
    'canonicalConfigAndCredentialFilesPreserved': True,
    'sourceFilesMatched': len(sources[0]), 'savedPositionsPreserved': len(positions[0]),
    'comparedEntryFieldsPerPosition': len(fields), 'entrySizingAndRemainingQuantityPreserved': True,
    'priorCompletedRecordsPreserved': len(closed[0]), 'completedRecordsAtFinalCapture': len(closed[1]),
    'additionalNaturalChartUpdateJoins': len(decision['prices']),
    'naturalDecisionFrames': decision['naturalDecisionFrames'],
    'naturalVolumeProfileBoostObserved': False,
    'scope': 'Stored-capture reconciliation, not another restart, browser session, trade or whole-state identity claim.'
}
(packet / 'runtime-final-verification.json').write_text(json.dumps(result, indent=2) + '\n')

err = private / 'ogz-prime-v2-pm_err_log_path-window.log'
out = private / 'ogz-prime-v2-pm_out_log_path-window.log'
relay = private / 'ogz-websocket-pm_err_log_path-window.log'
assert 'HTTP 401' in err.read_text() and 'invalid_api_key' in err.read_text()
assert 'Mercury (Inception Labs)' in out.read_text() and 'mercury-3' in out.read_text()
assert 'HTTP 401' in relay.read_text()
startup = {
    'provider': 'Mercury (Inception Labs)', 'model': 'mercury-3',
    'observedFailure': 'TRAI LLM initialization received HTTP 401 invalid_api_key; relay TRAI source refresh also received HTTP 401.',
    'rawLogHashes': {path.name: sha(path) for path in (out, err, relay)},
    'credentialFilePreserved': before['credentialFileSha256'] == final['credentialFileSha256'],
    'separateDisposition': 'Unresolved provider authentication issue surfaced during authorized startup; no credential or TRAI change included in the volume repair.',
    'otherObservation': 'A StateManager dashboard WebSocket closed notice appears in the captured activation interval. Later public-browser candle/decision reception is observed; the undated line does not establish its exact trigger or recovery of that particular StateManager connection.',
    'limits': 'Bounded startup capture only; repeated initialization messages are not counted as independent provider requests. No claim of an error-free startup or whole-system health.'
}
(packet / 'startup-observations.json').write_text(json.dumps(startup, indent=2) + '\n')
identity = [{'name': path.name, 'bytes': path.stat().st_size, 'sha256': sha(path)}
            for path in sorted(private.iterdir()) if path.is_file()]
(packet / 'private-evidence-manifest.json').write_text(json.dumps({
    'scope': 'Identity only. Raw account/state/log/browser evidence remains private on the VPS and is excluded from Git.',
    'files': identity
}, indent=2) + '\n')
print(json.dumps(result, indent=2))
