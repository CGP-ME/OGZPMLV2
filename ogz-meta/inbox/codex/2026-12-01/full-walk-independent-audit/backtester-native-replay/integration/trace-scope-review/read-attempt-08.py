"""Read saved caller-attribution receipts; do not import or run production code."""
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
import base64
import gzip
import hashlib
import json
import math
import subprocess

HERE = Path(__file__).resolve().parent
PACKET = HERE.parent
ATTEMPT = PACKET / 'attempt-08'
identities = {}


def read(path):
    raw = path.read_bytes()
    identities[str(path.relative_to(PACKET))] = {'sha256': hashlib.sha256(raw).hexdigest(),
        'bytes': len(raw), 'lines': len(raw.splitlines()), 'mode': 'complete saved bytes parsed'}
    return raw


def obj(path):
    return json.loads(read(path))


pin = obj(PACKET / 'SOURCE-PIN-v4.json')
fixture_manifest = obj(ATTEMPT / 'fixture-manifest.json')
fixture_matches = {name: hashlib.sha256(read(ATTEMPT / 'fixtures' / name)).hexdigest() == digest
    for name, digest in fixture_manifest.items()}
pack = json.loads(gzip.decompress(base64.b64decode(obj(ATTEMPT / 'fixtures/source-pack.json')['gzipBase64'])))
source_matches = {}
for name, item in pack['candidate'].items():
    raw = base64.b64decode(item['base64'])
    tree_raw = subprocess.check_output(['git', 'show', pin['candidateTree'] + ':' + name])
    digest = hashlib.sha256(raw).hexdigest()
    source_matches[name] = digest == item['sha256'] == pin['sources'][name] and raw == tree_raw
restoration_matches = obj(ATTEMPT / 'output/source-restoration.json')['appliedCandidate'] == pin['sources']
processes = obj(ATTEMPT / 'output/processes.json')
for process in processes:
    for stream in ['stdout', 'stderr']:
        raw = read(ATTEMPT / 'output' / (process['label'] + '.' + stream))
        process[stream + 'SavedBytesMatch'] = len(raw) == process[stream + 'Bytes']
launcher = obj(ATTEMPT / 'launcher-receipt.json')
launcher_matches = {stream: hashlib.sha256(read(ATTEMPT / ('launcher.' + stream))).hexdigest()
    == launcher[stream + 'Sha256'] for stream in ['stdout', 'stderr']}
scope_keys = ['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode']
cases = []
for case in ['bundle-partial', 'cross-frame', 'observation-stop']:
    work = ATTEMPT / 'output' / case
    rows = [json.loads(line) for line in read(work / 'observed.jsonl').decode().splitlines()]
    reports = list((work / 'reports/runs').glob('*/report*.json'))
    if len(reports) != 1:
        raise ValueError('receipt cardinality changed: ' + case)
    report = obj(reports[0])
    state = obj(work / 'final-state.json')
    results = [(n, row) for n, row in enumerate(rows, 1) if row.get('kind') == 'executeResult']
    caller = [(n, row) for n, row in enumerate(rows, 1) if row.get('event') in ['EXECUTE_HANDOFF', 'EXECUTE_RETURN']]
    keys = Counter((r.get('traceId'), r.get('symbol'), r.get('action')) for _, r in results)
    comparisons = []
    for number, event in caller:
        event_key = (event.get('traceId'), event.get('symbol'), event.get('action'))
        matches = [(n, row) for n, row in results if (row.get('traceId'), row.get('symbol'), row.get('action')) == event_key]
        if len(matches) != 1:
            comparisons.append({'line': number, 'event': event['event'], 'unambiguous_result': False,
                'result_matches': len(matches)})
            continue
        result_line, result = matches[0]
        comparisons.append({'line': number, 'result_line': result_line, 'event': event['event'],
            'action': event['action'], 'success': result.get('success'), 'unambiguous_result': True,
            'expected_scope': result['executionScope'],
            'scope_matches': all(event.get(k) == result['executionScope'].get(k) for k in scope_keys),
            'nested_fields_agree': all(event['fields'].get(k) == event.get(k) for k in scope_keys),
            'chronology_correct': number < result_line if event['event'] == 'EXECUTE_HANDOFF' else number > result_line})
    by_id = {r['tradeId']: r for r in report['trades']}
    mutations = [(n, row) for n, row in enumerate(rows, 1)
        if row.get('event') == 'STATE_MUTATION' and row['fields'].get('success')]
    mutation_issues = []
    for number, event in mutations:
        trade = by_id.get(event['fields'].get('orderId'))
        if trade is None or any(event.get(k) != trade.get(k) for k in scope_keys):
            mutation_issues.append(number)
    cases.append({'case': case, 'source_matches': obj(work / 'applied-source.json') == pin['sources'],
        'observed_rows': len(rows), 'execution_results': len(results),
        'duplicate_execution_keys': [list(k) for k, count in keys.items() if count > 1],
        'caller_counts': dict(Counter(e['event'] for _, e in caller)),
        'caller_success_actions': dict(Counter(c['action'] for c in comparisons if c.get('success'))),
        'caller_comparisons': comparisons,
        'all_caller_comparisons_match': bool(comparisons) and all(c.get('unambiguous_result') and c.get('scope_matches')
            and c.get('nested_fields_agree') and c.get('chronology_correct') for c in comparisons),
        'successful_state_mutations': len(mutations), 'mutation_scope_issues': mutation_issues,
        'outcomes': len(report['trades']), 'final_open_positions': len(state['activeTrades']),
        'net_matches_saved_state': math.isclose(sum(t['netPnlDollars'] for t in report['trades']), state['realizedPnL'], abs_tol=1e-8),
        'fees_match_summary': math.isclose(sum(t['feesDollars'] for t in report['trades']), report['summary']['totalFeesPaid'], abs_tol=1e-8)})
author = obj(PACKET / 'BEHAVIOR-v4.json')
result = {'read_utc': datetime.now(timezone.utc).isoformat(), 'candidate_tree': pin['candidateTree'],
    'fixture_matches': fixture_matches, 'source_matches_pinned_tree': source_matches,
    'restoration_matches': restoration_matches, 'launcher_matches': launcher_matches,
    'processes': processes, 'cases': cases,
    'author_check_count': author['checkCount'], 'author_failed_checks': [c for c in author['checks'] if not c['passed']],
    'limits': ['Only saved data and pinned git blobs read; no production tests or probes executed.',
        'Three synthetic cases; no live broker, WebSocket/browser or account-transition evidence.',
        'Only caller events actually emitted are compared; direct terminal/exit-only calls may omit these event types.',
        'No claim that this revalidates the separately reviewed scheduling repairs.'], 'inputs': identities}
(HERE / 'ATTEMPT-08-RECEIPT-ASSESSMENT.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({**{k: result[k] for k in ['candidate_tree', 'fixture_matches', 'source_matches_pinned_tree', 'restoration_matches', 'launcher_matches']},
    'cases': [{k: v for k, v in case.items() if k != 'caller_comparisons'} for case in cases]}, indent=2))
