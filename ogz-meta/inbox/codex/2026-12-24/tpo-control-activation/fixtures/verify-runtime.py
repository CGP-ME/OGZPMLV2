"""Read captured TPO activation and customer evidence; imports no trading modules."""
from pathlib import Path
import hashlib, json
packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
read = lambda p: json.loads(p.read_text())
before, after, observed = [read(packet / f'runtime-{label}.json') for label in ('before', 'after', 'observed')]
activation = read(packet / 'activation-all.json')
assert activation['exitCode'] == 0 and activation['sourceCommit'] == before['head'] == activation['remoteCommit']
assert before['head'] == after['head'] == observed['head']
assert before['configHashes'] == after['configHashes'] == observed['configHashes']
assert before['credentialFileSha256'] == after['credentialFileSha256'] == observed['credentialFileSha256']
sources = [read(private / f'{label}-source.json') for label in ('before', 'after', 'observed')]
assert sources[0] == sources[1] == sources[2]
processes = [{p['name']: p for p in r['processes']} for r in (before, after, observed)]
for name, prior in processes[0].items():
    loaded, final = processes[1][name], processes[2][name]
    assert loaded['pid'] == final['pid'] and loaded['restartCount'] == final['restartCount']
    assert prior['pid'] != loaded['pid'] and loaded['restartCount'] == prior['restartCount'] + 1
    assert loaded['canonicalLaunchEnvironmentMatches'] and final['canonicalLaunchEnvironmentMatches']
start_positions, end_positions = [read(private / f'{label}-positions.json') for label in ('before', 'observed')]
start_closed, end_closed = [read(private / f'{label}-closed-hashes.json') for label in ('before', 'observed')]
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
old_browser, browser = [read(packet / f'browser-{label}.json') for label in ('before', 'after')]
assert old_browser['completed'] and browser['completed'] and not browser['pageErrors']
assert old_browser['fieldCount'] == 35 and browser['fieldCount'] == 30
assert browser['noFileOrSettingsMutation'] and browser['connected'] and browser['settingSaves'] == 0
assert all(old_browser['fields'][key] == value for key, value in browser['fields'].items())
assert browser['configuration']['settingsHash'] != old_browser['configuration']['settingsHash']
assert browser['servedSettingsJsSha256'] == sources[0]['public/js/panels/configuration-settings.js']
result = {'sourceCommit': before['head'], 'remoteCommitAtActivation': activation['remoteCommit'],
          'observedAt': observed['capturedAt'], 'processes': observed['processes'],
          'allFourRestartedOnce': True, 'sourceFilesMatched': len(sources[0]),
          'canonicalInputsAndCredentialsPreservedDuringActivation': True,
          'positionCustody': custody, 'priorCompletedRecordsPreserved': len(start_closed),
          'completedRecordCountAfter': len(end_closed), 'actualCustomerControls': {'before': 35, 'after': 30},
          'remainingControlValuesAndDescriptorsUnchanged': True,
          'customerConfiguration': browser['configuration'], 'pauseReason': observed['pauseReason'],
          'symbolHaltCount': observed['symbolHaltCount'], 'transition': observed['transition'],
          'limits': 'Actual canonical-process activation and public settings response/rendering. No live Save, forced TPO event, natural TPO fill, completed exit or calibration claim. Isolated execution separately proves retained controls reach the real strategy.'}
(packet / 'runtime-verification.json').write_text(json.dumps(result, indent=2) + '\n')
(packet / 'source-manifest.json').write_bytes((private / 'before-source.json').read_bytes())
print(json.dumps(result, indent=2))
