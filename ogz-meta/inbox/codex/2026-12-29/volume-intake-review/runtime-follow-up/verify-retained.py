"""Compare retained receipts only. No application imports, runtime or Git operations.

Private artifacts are read in place; output contains comparisons and safe metadata,
not position objects, account identifiers, credentials or private log contents.
"""
from pathlib import Path
import datetime
import hashlib
import json
import re

here = Path(__file__).resolve().parent
review = here.parent
runtime = review.parent / 'volume-intake-repair' / 'runtime'
root = next(p for p in here.parents if (p / 'run-empire-v2.js').is_file())
inputs = {}


def body(path):
    value = path.read_bytes()
    inputs[str(path.relative_to(root))] = {
        'sha256': hashlib.sha256(value).hexdigest(), 'bytes': len(value)
    }
    return value


def read(path):
    return json.loads(body(path))


labels = ['before', 'after', 'observed', 'final']
captures = {label: read(runtime / f'runtime-{label}.json') for label in labels}
sources = {label: read(runtime / 'private' / f'{label}-source.json') for label in labels}
positions = {label: read(runtime / 'private' / f'{label}-positions.json') for label in labels}
closed = {label: read(runtime / 'private' / f'{label}-closed-hashes.json') for label in labels}
activation = read(runtime / 'activation.json')
verification = read(runtime / 'runtime-verification.json')
reviewed = read(review / 'follow-up' / 'source-identity.json')
expected = {row['path']: row['sha256'] for row in reviewed['changedSources']}
checks = {}
checks['source'] = {
    'commit': activation['sourceCommit'],
    'remoteCommitAtActivationMatches': activation['sourceCommit'] == activation['remoteCommit'],
    'allCaptureCommitsMatch': all(c['head'] == activation['sourceCommit'] for c in captures.values()),
    'reviewedCandidateTree': reviewed['candidateTree'],
    'eightActivationHashesMatchReviewedSource': activation['reviewedSourceHashes'] == expected,
    'capturedManifestCount': len(sources['before']),
    'allCapturedManifestsEqual': all(s == sources['before'] for s in sources.values()),
    'eightReviewedHashesMatchEveryManifest': all(all(s.get(k) == v for k, v in expected.items()) for s in sources.values()),
    'manifestFilesMatchRecordedHashes': all(hashlib.sha256((runtime / 'private' / f'{label}-source.json').read_bytes()).hexdigest() == captures[label]['sourceManifestSha256'] for label in labels),
    'publicManifestEqualsBefore': read(runtime / 'source-manifest.json') == sources['before'],
    'scope': 'Retained on-disk inventories; not a claim that all 679 files were loaded into process memory.'
}
processes = {label: {p['name']: p for p in c['processes']} for label, c in captures.items()}
checks['activation'] = {
    'commandExitCode': activation['exitCode'],
    'activationLogHashMatches': hashlib.sha256(body(runtime / 'private' / 'activation.log')).hexdigest() == activation['stdoutAndStderrSha256'],
    'startedAt': activation['startedAt'], 'completedAt': activation['completedAt'],
    'capturesAt': {label: c['capturedAt'] for label, c in captures.items()},
    'sameFourNamedProcesses': all(set(p) == set(processes['before']) and len(p) == 4 for p in processes.values()),
    'onlyBotPidChanged': [name for name in processes['before'] if processes['before'][name]['pid'] != processes['after'][name]['pid']] == ['ogz-prime-v2'],
    'onlyBotRestartIncrementedOnce': all(processes['after'][name]['restartCount'] - p['restartCount'] == (1 if name == 'ogz-prime-v2' else 0) for name, p in processes['before'].items()),
    'afterThroughFinalProcessIdentityStable': all(all((p['pid'], p['restartCount'], p['startedAtMs']) == (processes['after'][name]['pid'], processes['after'][name]['restartCount'], processes['after'][name]['startedAtMs']) for name, p in processes[label].items()) for label in ['observed', 'final']),
    'allCapturedOnline': all(p['status'] == 'online' for rows in processes.values() for p in rows.values()),
    'configuredEnvironmentAssertionsPresent': all(p['canonicalLaunchEnvironmentMatches'] and not p['alternateOverrideKeys'] for rows in processes.values() for p in rows.values()),
    'configFileHashesEqual': all(c['configHashes'] == captures['before']['configHashes'] for c in captures.values()),
    'credentialFileHashesEqual': all(c['credentialFileSha256'] == captures['before']['credentialFileSha256'] for c in captures.values()),
    'wholeStateHashChangedAtRestart': captures['before']['stateSha256'] != captures['after']['stateSha256'],
    'wholeTransitionHashChangedAtRestart': captures['before']['transitionSha256'] != captures['after']['transitionSha256'],
    'stateAndTransitionHashesStableAfterThroughFinal': all((captures[label]['stateSha256'], captures[label]['transitionSha256']) == (captures['after']['stateSha256'], captures['after']['transitionSha256']) for label in ['observed', 'final']),
    'scope': 'Configured keys and named override absence are capture-method assertions. Full process environments are not retained.'
}
fields = ['symbol', 'direction', 'executionMode', 'brokerId', 'accountId', 'assetClass', 'timeframe', 'entryPrice',
          'entryTime', 'entryOrderQuantity', 'entryOrderQuantityUnit', 'entryStrategy', 'entryInstructions',
          'exitContract', 'frozenExitPolicy', 'scopeKey']
checks['custody'] = {
    'positionCounts': {label: len(v) for label, v in positions.items()},
    'identicalPositionKeys': all(set(v) == set(positions['before']) for v in positions.values()),
    'checkedEntryFields': fields,
    'comparisons': [],
    'closedMapCounts': {label: len(v) for label, v in closed.items()},
    'closedCountsMatchCapture': all(len(closed[label]) == captures[label]['closedPositions'] for label in labels),
    'closedMapsIdentical': all(v == closed['before'] for v in closed.values()),
    'scope': 'Private position objects compared directly. Prior closed-record identity/hash maps compared directly; raw complete closed-trade objects were not retained here.'
}
for label in ['after', 'observed', 'final']:
    for key, prior in positions['before'].items():
        current = positions[label].get(key, {})
        checks['custody']['comparisons'].append({
            'label': label,
            'sixteenEntryFieldsPresentAndEqual': all(field in prior and field in current and prior[field] == current[field] for field in fields),
            'remainingQuantityEqual': prior.get('remainingOrderQuantity') == current.get('remainingOrderQuantity'),
            'entrySizingEqual': prior.get('decisionLedger', {}).get('positionSizing') == current.get('decisionLedger', {}).get('positionSizing'),
            'changedTopLevelFieldNames': sorted(k for k in set(prior) | set(current) if prior.get(k) != current.get(k))
        })
raw_config = read(runtime / 'private' / 'runtime-config-proof.json')
config = read(runtime / 'config-proof-projection.json')
checks['runtimeConfigProjection'] = {
    'rawHashMatches': hashlib.sha256((runtime / 'private' / 'runtime-config-proof.json').read_bytes()).hexdigest() == config['sourceSha256'],
    'eventTimestampFingerprintMatch': all(raw_config.get(k) == config.get(k) for k in ['event', 'timestamp', 'configFingerprint']),
    'modeProjectionMatches': raw_config['configLoader']['mode'] == config['mode'],
    'paperMode': config['mode']['execution']['value'] == 'paper' and config['mode']['paperTrading']['value'] is True and config['mode']['liveTrading']['value'] is False,
    'emittedBetweenActivationAndAfterCapture': activation['startedAt'] < config['timestamp'] < captures['after']['capturedAt']
}
checks['browser'] = {}
raw_browser = {}
for label in ['before', 'after', 'decision']:
    public = read(runtime / f'browser-{label}.json')
    raw = read(runtime / 'private' / f'browser-{label}-raw.json')
    raw_browser[label] = raw
    screenshot = body(runtime / 'private' / f'chart-{label}.png')
    checks['browser'][label] = {
        'completed': public.get('completed') is True,
        'startedAt': public['startedAt'], 'finishedAt': public['finishedAt'],
        'pageErrors': public['pageErrors'],
        'http200NoStore': public['httpStatus'] == 200 and 'no-store' in public['cacheControl'],
        'rawArtifactHashMatches': hashlib.sha256((runtime / 'private' / f'browser-{label}-raw.json').read_bytes()).hexdigest() == public['rawSha256'],
        'rawPricesEqualPublic': raw['prices'] == public['prices'],
        'naturalFrameCount': len(raw['prices']),
        'distinctCandleTimestampCount': len({p['timestamp'] for p in raw['prices']}),
        'allVolumeJoinsEqual': all(p['measuredVolume'] == p['storedVolume'] == p['renderedVolume'] == p['candle']['volume'] and p['matches'] is True for p in raw['prices']),
        'allObservedVolumesStrictlyPositive': all(isinstance(p['measuredVolume'], (int, float)) and p['measuredVolume'] > 0 for p in raw['prices']),
        'selectedSymbolTimeframeMatch': all(p['symbol'] == public['view']['symbol'] and p['timeframe'] == public['view']['timeframe'] for p in raw['prices']),
        'twoServedSourcesMatchCapturedInventory': len(public['servedSource']) == 2 and all(sources['before'].get(k) == v for k, v in public['servedSource'].items()),
        'screenshotHashMatches': hashlib.sha256(screenshot).hexdigest() == public['screenshotSha256'],
        'naturalDecisionCount': len(raw['decisions']),
        'naturalDecisionCountMatches': len(raw['decisions']) == public['naturalDecisionFrames'],
        'noOverrideOrSaveAsserted': public['sourceOverride'] is False and public['fabricatedFrames'] is False and public['settingsChanged'] is False,
        'configCredentialPreservationAssertion': public.get('configurationAndCredentialsPreserved') is True
    }
projection = read(runtime / 'natural-decision-projection.json')
checks['naturalDecision'] = {
    'rawArtifactHashMatches': projection['rawArtifactSha256'] == hashlib.sha256((runtime / 'private' / 'browser-decision-raw.json').read_bytes()).hexdigest(),
    'projectedFrames': [],
    'volumeProfileBoostMarkerAbsentInRetainedDecisionFrames': not any('volume_profile_boost' in json.dumps(d['frame']) for d in raw_browser['decision']['decisions']),
    'scope': 'Natural HOLD/explanation evidence; no natural volume-profile boost or isolated-to-live malformed-volume recovery proof.'
}
for p in projection['frames']:
    entry = raw_browser['decision']['decisions'][p['rawObservationIndex']]
    frame = entry['frame']
    signal = frame['signal']
    checks['naturalDecision']['projectedFrames'].append({
        'rawObservationIndex': p['rawObservationIndex'],
        'typeOwnerTimeMatch': entry['type'] == p['type'] and all(frame.get(k) == p[k] for k in ['symbol', 'timeframe', 'timestamp']),
        'directionConfidenceReasonsAndSignalCountMatch': all(signal[k] == p[k] for k in ['direction', 'confidence', 'reasons']) and len(signal['signals']) == p['signalCount'],
        'direction': signal['direction'], 'signalCount': len(signal['signals'])
    })
logs = read(runtime / 'log-window.json')
checks['retainedLogs'] = []
patterns = ['uncaughtException', 'unhandledRejection', 'FATAL', 'ConfigLoader.*ERROR',
            'NATIVE_HISTORY_RESTORE', 'CANDLE_HISTORY_APPLIED', 'OUTCOME.*skipped', '429',
            'ENTRY.*refus', 'error', 'pattern_capacity', 'UnifiedPatternMemory', 'ATR.*below',
            'ConfigLoader', 'OGZTPO', 'OgzTpoIntegration', 'SELECTION_COMPLETE']
for row in logs:
    log = body(runtime / 'private' / f"{row['process']}-{row['stream']}-window.log")
    text = log.decode(errors='replace')
    checks['retainedLogs'].append({
        'process': row['process'], 'stream': row['stream'],
        'retainedBytesAndHashMatch': len(log) == row['bytes'] and hashlib.sha256(log).hexdigest() == row['sha256'],
        'markerCountsMatch': row['markerCounts'] == {p: len(re.findall(p, text, flags=re.I)) for p in patterns},
        'originalOffsetContinuousAsserted': row['originalOffsetContinuous'],
        'errorMarkerCount': row['markerCounts']['error'],
        'http401Present': '401' in text,
        'traiOrLlmPresent': 'TRAI' in text or 'LLM' in text,
        'inceptionMentioned': 'inception' in text.lower(),
        'authenticationErrorTypePresent': 'authentication_error' in text,
        'invalidApiKeyCodePresent': 'invalid_api_key' in text,
        'volumeTextPresent': 'volume' in text.lower()
    })
for p in sorted((runtime / 'fixtures').iterdir()):
    body(p)
for name in ['browser-setup-attempts.json', 'browser-before-attempt-1.json']:
    read(runtime / name)
for p in [root / 'CHANGELOG.md', root / 'ogz-meta/inbox/codex/2026-12-23/stop3-final-batch-runtime/BATCH-DISPOSITION.md', runtime.parent / 'README.md']:
    body(p)
result = {
    'reviewedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'operation': 'Static retained-artifact comparison only; scripts were read, never invoked.',
    'checks': checks, 'inputManifest': inputs,
    'limits': 'No new runtime, browser, provider, Git or trading-module operation; no private contents copied. Hashes establish retained-byte agreement, not independent acquisition of the original observations.'
}
(here / 'CHECKS.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'checks': checks, 'inputCount': len(inputs)}, indent=2))
