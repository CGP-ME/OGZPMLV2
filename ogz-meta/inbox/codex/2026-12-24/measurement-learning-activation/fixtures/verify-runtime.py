"""Reconcile reviewed measurement/learning activation and natural public-browser evidence."""
from pathlib import Path
import hashlib, json
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
read = lambda p: json.loads(p.read_text())
before, after, observed = [read(packet / f'runtime-{label}.json') for label in ('before','after','observed')]
activations = [read(packet / f'activation-{label}.json') for label in ('bot',)]
assert all(a['exitCode'] == 0 and a['sourceCommit'] == before['head'] == a['remoteCommit'] for a in activations)
assert before['head'] == after['head'] == observed['head']
assert before['configHashes'] == after['configHashes'] == observed['configHashes']
assert before['credentialFileSha256'] == after['credentialFileSha256'] == observed['credentialFileSha256']
sources = [read(private / f'{label}-source.json') for label in ('before','after','observed')]
assert sources[0] == sources[1] == sources[2]
processes = [{p['name']:p for p in r['processes']} for r in (before,after,observed)]
for name, prior in processes[0].items():
    loaded, final = processes[1][name], processes[2][name]
    assert loaded['pid'] == final['pid'] and loaded['restartCount'] == final['restartCount']
    if name == 'ogz-prime-v2':
        assert prior['pid'] != loaded['pid'] and loaded['restartCount'] == prior['restartCount'] + 1
    else:
        assert prior['pid'] == loaded['pid'] and prior['restartCount'] == loaded['restartCount']
    assert loaded['canonicalLaunchEnvironmentMatches'] and final['canonicalLaunchEnvironmentMatches']
start_positions, end_positions = [read(private / f'{label}-positions.json') for label in ('before','observed')]
start_closed, end_closed = [read(private / f'{label}-closed-hashes.json') for label in ('before','observed')]
assert all(end_closed.get(k) == v for k,v in start_closed.items())
fields=['symbol','direction','executionMode','brokerId','accountId','assetClass','timeframe','entryPrice','entryTime',
        'entryOrderQuantity','entryOrderQuantityUnit','entryStrategy','entryInstructions','exitContract','frozenExitPolicy','scopeKey']
custody=[]
for key, prior in start_positions.items():
    assert key in end_positions, 'A natural close requires its own retained receipt before acceptance'
    current=end_positions[key]
    assert all(field in prior and prior[field]==current[field] for field in fields)
    assert prior['remainingOrderQuantity']==current['remainingOrderQuantity']
    assert prior['decisionLedger']['positionSizing']==current['decisionLedger']['positionSizing']
    custody.append({'symbol':prior['symbol'],'direction':prior['direction'],'executionMode':prior['executionMode'],
                    'preservedEntryFields':len(fields),'remainingQuantity':current['remainingOrderQuantity'],'entrySizingUnchanged':True})
browser=read(packet/'browser-verification.json')
assert browser['completed'] and not browser['pageErrors']
assert browser['configurationAndCredentialsUnchanged']
assert browser['heatbarVisible'] and browser['visibleRejections']
assert all(value==sources[0][name] for name,value in browser['servedSource'].items())
result={'sourceCommit':before['head'],'remoteCommitAtActivation':activations[0]['remoteCommit'],
        'observedAt':observed['capturedAt'],'processes':observed['processes'],
        'botRestartedOnce':True,'websocketSupervisorAndCheckoutNotRestarted':True,
        'sourceFilesMatched':len(sources[0]),'canonicalConfigsAndCredentialsUnchanged':True,
        'savedPositionCustody':custody,'priorCompletedRecordsPreserved':len(start_closed),
        'completedRecordCountAfter':len(end_closed),'actualBrowserNaturalRejectionObserved':True,
        'pauseReason':observed['pauseReason'],'symbolHaltCount':observed['symbolHaltCount'],
        'transition':observed['transition'],
        'privateBrowserEvidenceSha256':hashlib.sha256((private/'browser-frames.json').read_bytes()).hexdigest(),
        'limits':'Actual public Chromium observes natural ATR-filter reasons after the controlled paper-bot restart. Zero-ATR and promoted-cap triggers remain isolated evidence; no forced production data, forced trade, real broker fill or whole-learning/Stop-3 acceptance.'}
(packet/'runtime-verification.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
