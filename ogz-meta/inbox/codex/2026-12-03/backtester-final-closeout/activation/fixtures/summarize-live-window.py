"""Read already captured bot/relay log windows; make no runtime requests."""
import argparse
import collections
import datetime
import hashlib
import json
from pathlib import Path
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--bot-log', type=Path, required=True)
parser.add_argument('--relay-log', type=Path, required=True)
parser.add_argument('--out', type=Path, required=True)
args = parser.parse_args()
decoder = json.JSONDecoder()


def fields(text):
    result, pos = {}, 0
    while match := re.search(r'\b(\w+)=', text[pos:]):
        start = pos + match.end()
        try:
            value, length = decoder.raw_decode(text[start:])
        except json.JSONDecodeError:
            end = text.find(' ', start)
            end = len(text) if end < 0 else end
            value, length = text[start:end], end - start
        result[match[1]] = value
        pos = start + length
    return result


def select(value, keys):
    return {key: value.get(key) for key in keys}


result = {'observedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
          'inputs': [], 'botConfigurationProofs': [], 'relayConfigurationOwners': [],
          'traceCounts': {}, 'nativeReceiveCounts': [], 'hydration': [],
          'websocketConnectionMarkers': {}, 'executionReturns': [], 'parseErrors': []}
events, native, sockets = collections.Counter(), collections.Counter(), collections.Counter()
bot_events_before, bot_events_after = collections.Counter(), collections.Counter()
for role, path in [('bot', args.bot_log), ('relay', args.relay_log)]:
    digest, offset, lines = hashlib.sha256(), 0, 0
    bot_proof_seen = False
    with path.open('rb') as stream:
        for raw in stream:
            digest.update(raw)
            lines += 1
            text = raw.decode('utf-8', errors='replace')
            identity = {'role': role, 'line': lines, 'byteOffset': offset,
                        'lineSha256': hashlib.sha256(raw).hexdigest()}
            offset += len(raw)
            for marker in ['[StateManager] Dashboard WebSocket connected',
                           '[WebSocketManager] Dashboard WebSocket connected',
                           '[WS] Trading bot identified']:
                if marker in text:
                    sockets[marker] += 1
            try:
                if '[RUNTIME-CONFIG-PROOF]' in text:
                    proof = json.loads(text.split('[RUNTIME-CONFIG-PROOF]', 1)[1])
                    bot_proof_seen = role == 'bot'
                    config = proof.get('configLoader', {})
                    result['botConfigurationProofs'].append({**identity,
                        **select(proof, ['timestamp', 'configFingerprint']),
                        'mode': config.get('mode'),
                        'broker': select(config.get('broker', {}),
                            ['id', 'assetClass', 'tradingPair', 'symbols', 'candleTimeframe', 'alpacaMode']),
                        'ttpEnabled': config.get('evalRules', {}).get('enabled')})
                if '[TRAI_REQUEST_CONFIGURATION]' in text:
                    owner = json.loads(text.split('[TRAI_REQUEST_CONFIGURATION]', 1)[1])
                    result['relayConfigurationOwners'].append({**identity,
                        'ownerId': owner.get('ownerId'),
                        'configuration': select(owner.get('configuration', {}),
                            ['fingerprint', 'role', 'settings', 'internals', 'settingsHash', 'internalsHash'])})
                match = re.search(r'\[EVAL-TRACE\]\[([^\]]+)\](.*)', text)
                if match:
                    name, payload = match[1], fields(match[2])
                    events[name] += 1
                    if role == 'bot':
                        (bot_events_after if bot_proof_seen else bot_events_before)[name] += 1
                    if name == 'CANDLE_PROCESSOR_RECEIVED':
                        native[tuple(payload.get(key) for key in
                            ['symbol', 'timeframe', 'sourceEventKind', 'sourceEventStatus'])] += 1
                    if name == 'REST_HYDRATION_COMPLETE':
                        result['hydration'].append({**identity,
                            'status': payload.get('status'),
                            'hydratedCount': len(payload.get('hydrated', [])),
                            'unavailableCount': len(payload.get('unavailable', [])),
                            'recoveryPendingCount': len(payload.get('recoveryPending', []))})
                    if name == 'EXECUTE_RETURN':
                        result['executionReturns'].append({**identity,
                            'afterBotProof': bot_proof_seen,
                            **select(payload, ['symbol', 'action', 'success', 'reason',
                                'orderAccepted', 'stateMutationSucceeded', 'executionMode'])})
            except (json.JSONDecodeError, TypeError, ValueError) as error:
                result['parseErrors'].append({**identity, 'errorType': type(error).__name__})
    result['inputs'].append({'role': role, 'path': str(path), 'bytes': offset,
                             'lines': lines, 'sha256': digest.hexdigest()})
result['traceCounts'] = dict(events)
result['botTraceCountsBeforeConfigurationProof'] = dict(bot_events_before)
result['botTraceCountsAfterConfigurationProof'] = dict(bot_events_after)
result['nativeReceiveCounts'] = [dict(zip(
    ['symbol', 'timeframe', 'sourceEventKind', 'sourceEventStatus', 'count'], (*key, count)))
    for key, count in sorted(native.items(), key=lambda item: str(item[0]))]
result['websocketConnectionMarkers'] = dict(sockets)
result['limits'] = [
    'Parent owns source-log offsets, capture times and process attribution; this parser reads those fixed captures only.',
    'Window totals may include the prior process; bot event counts are also split around its first captured configuration proof.',
    'Relay configuration is the bot owner receipt, not independent full snapshots for every process role.',
    'Native receive counts include forming updates; they do not count completed bars or fills.',
    'Absent markers and parse errors remain visible; this collector does not assign a pass verdict.']
args.out.parent.mkdir(parents=True, exist_ok=True)
args.out.write_text(json.dumps(result, indent=2) + '\n')
args.out.chmod(0o600)
print(json.dumps({'receipt': str(args.out), 'inputs': result['inputs'],
    'botProofCount': len(result['botConfigurationProofs']),
    'relayOwnerCount': len(result['relayConfigurationOwners']),
    'parseErrorCount': len(result['parseErrors'])}))
