"""Read captured native-history consumption activation and customer evidence; imports no trading modules."""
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
browser = read(packet / 'browser-after.json')
assert browser['completed'] and not browser['pageErrors']
assert browser['configurationAndCredentialsPreserved'] and browser['sourceOverride'] is False and browser['fabricatedFrames'] is False
for name, digest in browser['servedSource'].items():
    assert digest == sources[0][name]
assert browser['noCandidateRows'] and not browser['missingReasons']
assert browser['displayJoins'] and all(row['matches'] for row in browser['displayJoins'])
observations = browser['frames']
import datetime
parse_time = lambda value: datetime.datetime.fromisoformat(value.replace('Z', '+00:00')).timestamp() * 1000
activation_finished = parse_time(activation['completedAt'])
assert parse_time(browser['startedAt']) > activation_finished
assert all(parse_time(frame['observedAt']) > activation_finished and frame['timestamp'] > activation_finished for frame in observations)
assert parse_time(after['capturedAt']) <= parse_time(browser['startedAt'])
assert parse_time(observed['capturedAt']) >= parse_time(browser['finishedAt'])
owner = browser['ownerObservation']
assert owner['settingsAndStateScopeJoined'] is True and len(owner['seenOwners']) == 1
assert owner['observedOwnerId'] == owner['seenOwners'][0]
assert not owner['disconnects'] and not owner['socketDisconnects']
assert len(owner['requests']) == 2 and len(owner['settings']) == 2
for request in owner['requests']:
    replies = [reply for reply in owner['settings'] if reply['requestId'] == request['requestId']]
    assert len(replies) == 1
    reply = replies[0]
    assert reply['success'] is True and reply['profile'] == 'paper' and reply['ownerId'] == owner['observedOwnerId']
    assert parse_time(reply['observedAt']) >= parse_time(request['sentAt']) > activation_finished
    assert all(reply['configuration'][key] == value for key, value in owner['expectedConfiguration'].items())
assert owner['settings'][0]['configuration'] == owner['settings'][1]['configuration']
identity_fields = ('brokerId', 'accountHash', 'assetClass', 'executionMode')
identity = lambda scope: {key: scope[key] for key in identity_fields}
runtime_identity = identity(after['transition']['runtimeScope'])
assert runtime_identity == identity(observed['transition']['runtimeScope'])
states = [state for state in owner['states'] if state['scopeComplete'] and state['runtimeScopeStatus'] == 'complete'
          and state['timestamp'] > activation_finished and parse_time(state['observedAt']) > activation_finished]
assert states and all(state['ownerId'] == owner['observedOwnerId'] for state in states)
assert all(identity(state['scope']) == runtime_identity for state in states)
assert all(identity(frame) == runtime_identity for frame in observations)
# Symbol/timeframe are preserved in each natural frame. They may legitimately
# differ from the router base frame during MTF evaluation of this same account.
scope_joins = [{'symbol': frame['symbol'], 'timeframe': frame['timeframe'],
                'accountIdentityMatched': True,
                'sameSymbolTimeframeStateObserved': any(state['scope']['symbol'] == frame['symbol']
                    and state['scope']['timeframe'] == frame['timeframe'] for state in states)} for frame in observations]
# The earlier delivered cold-start receipt records 1/30 despite loaded REST history.
# Here the actual restarted process must report a post-calculation TPO condition
# before it could accumulate the configured requirement from new native bars.
settings = read(Path('config/settings.json'))
internals = read(Path('config/internals.json'))
required_bars = settings['strategies']['OGZTPO']['normLength'] + internals['indicators']['ogzTpoIntegrationPolicy']['warmupPadding']
bot_started = processes[1]['ogz-prime-v2']['startedAtMs']
ready_reasons = ('No valid TPO crossover on this candle', 'TPO crossover strength ',
                 'TPO crossover is outside ', 'TPO crossover lacks ', 'OGZ TPO ')
readiness = []
for frame in observations:
    for row in frame['rows']:
        if row['owner'] != 'OGZTPO': continue
        assert all(frame.get(k) for k in ('symbol', 'timeframe', 'brokerId', 'accountHash', 'assetClass', 'executionMode'))
        assert frame['executionMode'] == 'paper'
        assert row.get('reason', '').startswith(ready_reasons), row
        unit = frame['timeframe'][-1]
        duration_ms = int(frame['timeframe'][:-1]) * {'m':60000, 'h':3600000, 'd':86400000}[unit]
        elapsed_ms = parse_time(frame['observedAt']) - bot_started
        assert 0 < elapsed_ms < (required_bars - 1) * duration_ms, 'Elapsed time alone could permit ordinary warmup'
        readiness.append({'symbol': frame['symbol'], 'timeframe': frame['timeframe'],
                          'owner': row['owner'], 'reason': row['reason'],
                          'requiredBars': required_bars, 'elapsedSinceProcessStartMs': elapsed_ms,
                          'newNativeBarsAloneInsufficient': True})
assert readiness, 'No natural TPO readiness condition captured'

result = {'sourceCommit': before['head'], 'remoteCommitAtActivation': activation['remoteCommit'],
          'observedAt': observed['capturedAt'], 'processes': observed['processes'],
           'onlyPaperBotRestartedOnce': True, 'sourceFilesMatched': len(sources[0]),
           'processAttribution': {'method': 'unique bot/relay reverse TCP tuple, stable PID/start identities, one observed relay settings/state owner, matching broker/account/asset/mode',
                                  'ownerId': owner['observedOwnerId'], 'runtimeIdentity': runtime_identity,
                                  'configuration': owner['settings'][0]['configuration'],
                                  'relaySocketPair': observed['relaySocketPair'], 'naturalFrameScopeJoins': scope_joins,
                                  'perFramePidField': False,
                                  'limits': 'Correlation across recorded socket/process snapshots and natural browser messages; not a PID carried on each decision frame or a complete census of nonresponding owners. No disconnect was observed during the browser window.'},
          'canonicalConfigFilesAndCredentialFilePreserved': True,
          'environmentScope': 'Configured launch keys and named alternate-override absence checked in actual process environments; not equality of every environment variable',
          'positionCustody': custody, 'priorCompletedRecordsPreserved': len(start_closed),
          'completedRecordCountAfter': len(end_closed), 'naturalCustomerFrames': len(observations), 'matchedReasonDisplayJoins': len(browser['displayJoins']), 'missingReasonsAfter': len(browser['missingReasons']), 'nativeHistoryReadiness': readiness, 'postActivationFrameTimesVerified': True,
          'pauseReason': observed['pauseReason'],
          'symbolHaltCount': observed['symbolHaltCount'], 'transition': observed['transition'],
           'limits': 'Observed paper-bot activation and naturally received TPO post-calculation conditions at the served customer heatbar before new bars alone could warm its buffer; not a literal first-decision capture. Attribution is the explicit socket/owner/account correlation above, not a per-frame PID field. Other owners retain separate isolated observation-versus-cold-history proof. No settings Save, forced strategy, source/frame override, live broker fill, profitability or whole-stop acceptance.'}
(packet / 'runtime-verification.json').write_text(json.dumps(result, indent=2) + '\n')
(packet / 'source-manifest.json').write_bytes((private / 'before-source.json').read_bytes())
print(json.dumps(result, indent=2))
