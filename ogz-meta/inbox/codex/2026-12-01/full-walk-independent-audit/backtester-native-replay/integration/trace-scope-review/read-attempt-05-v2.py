"""Inspect already saved receipts. No production imports or process execution."""
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone
import base64
import gzip
import hashlib
import json
import math

HERE = Path(__file__).resolve().parent
PACKET = HERE.parent
OUTPUT = PACKET / 'attempt-05/output'
identities = {}


def read(path):
    data = path.read_bytes()
    identities[str(path.relative_to(PACKET))] = {
        'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data),
        'lines': len(data.splitlines()), 'mode': 'complete saved bytes parsed; not whole-text manual reading',
    }
    return data


def obj(path):
    return json.loads(read(path))


pins = obj(PACKET / 'SOURCE-PIN-v2.json')
pack = json.loads(gzip.decompress(base64.b64decode(obj(PACKET / 'fixtures/source-pack-v2.json')['gzipBase64'])))
pack_integrity = []
for group in ['committed', 'candidate']:
    for path, item in pack[group].items():
        digest = hashlib.sha256(base64.b64decode(item['base64'])).hexdigest()
        pack_integrity.append({'group': group, 'path': path, 'sha256': digest,
            'matches_embedded_pin': digest == item['sha256'],
            'matches_review_pin': digest == pins['sources'].get(path) if group == 'candidate' else None})
restoration = obj(OUTPUT / 'source-restoration.json')
processes = obj(OUTPUT / 'processes.json')
for row in processes:
    for stream in ['stdout', 'stderr']:
        data = read(OUTPUT / (row['label'] + '.' + stream))
        row[stream + 'SavedBytesMatch'] = len(data) == row[stream + 'Bytes']
launcher = obj(PACKET / 'attempt-05/launcher-receipt.json')
launcher_integrity = {stream: hashlib.sha256(read(PACKET / 'attempt-05' / (stream + '.txt'))).hexdigest()
    == launcher[stream + 'Sha256'] for stream in ['stdout', 'stderr']}
scope_keys = ['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode']
executor_events = {'STATE_MUTATION', 'ORDER_EXECUTE_START', 'ORDER_PLAN', 'ORDER_BLOCKED', 'EVAL_RULE_CHECK', 'ORDER_EXCEPTION'}
cases = []
for case in ['base-single', 'single-partial', 'bundle-partial', 'bundle-forward', 'seven-frames', 'cross-frame', 'short-terminal']:
    work = OUTPUT / case
    applied = obj(work / 'applied-source.json')
    expected = {path: item['sha256'] for path, item in pack['committed'].items() if path in pins['sources']} if case == 'base-single' else pins['sources']
    rows = [json.loads(line) for line in read(work / 'observed.jsonl').decode().splitlines()]
    report_path, = (work / 'reports/runs').glob('*/report*.json')
    report = obj(report_path)
    state = obj(work / 'final-state.json')
    by_id = {row['tradeId']: row for row in report['trades']}
    mutations = [(number, row) for number, row in enumerate(rows, 1)
        if row.get('event') == 'STATE_MUTATION' and row['fields'].get('success')]
    mutation_mismatch = []
    mutation_unmatched = []
    examples = []
    for number, event in mutations:
        trade = by_id.get(event['fields'].get('orderId'))
        if trade is None:
            mutation_unmatched.append(number)
        elif any(event.get(key) != trade.get(key) for key in scope_keys):
            mutation_mismatch.append(number)
        if len(examples) < 4:
            examples.append({'line': number, 'operation': event['fields'].get('operation'),
                'action': event['fields'].get('action'), 'scope': {key: event.get(key) for key in scope_keys},
                'reported_trade_scope': {key: trade.get(key) for key in scope_keys} if trade else None})
    pending = []
    compared = 0
    return_count = 0
    empty_groups = 0
    mismatches = []
    successful_actions = Counter()
    for number, event in enumerate(rows, 1):
        if event.get('kind') == 'execute':
            pending = []
        elif event.get('kind') == 'executeResult':
            return_count += 1
            if not pending:
                empty_groups += 1
            expected_scope = event.get('executionScope', {})
            for trace_line, trace in pending:
                compared += 1
                if any(trace.get(key) != expected_scope.get(key) for key in scope_keys):
                    mismatches.append({'traceLine': trace_line, 'returnLine': number, 'event': trace.get('event')})
            if event.get('success'):
                successful_actions[event.get('action')] += 1
            pending = []
        elif event.get('event') in executor_events:
            pending.append((number, event))
    cases.append({'case': case, 'applied_source_matches': applied == expected,
        'raw_observation_rows': len(rows), 'event_counts': dict(Counter(row.get('event') for row in rows if row.get('event'))),
        'successful_actions': dict(successful_actions), 'return_groups': return_count,
        'empty_return_groups': empty_groups, 'executor_events_compared': compared,
        'executor_scope_mismatches': mismatches, 'successful_mutations': len(mutations),
        'mutation_scope_mismatches': mutation_mismatch, 'unmatched_mutations': mutation_unmatched,
        'mutation_examples': examples, 'outcome_rows': len(report['trades']),
        'final_open_positions': len(state['activeTrades']),
        'net_matches_saved_state': math.isclose(sum(t['netPnlDollars'] for t in report['trades']), state['realizedPnL'], abs_tol=1e-8),
        'summary_total_fees_present': 'totalFeesPaid' in report['summary'],
        'fees_match_summary': math.isclose(sum(t['feesDollars'] for t in report['trades']), report['summary']['totalFeesPaid'], abs_tol=1e-8) if 'totalFeesPaid' in report['summary'] else None})
behavior = obj(PACKET / 'BEHAVIOR.json')
result = {'read_utc': datetime.now(timezone.utc).isoformat(), 'phase': 'receipt review after source freeze',
    'candidate_tree': pins['candidateTree'], 'pack_integrity': pack_integrity,
    'restoration_matches_pin': restoration['appliedCandidate'] == pins['sources'],
    'launcher_integrity': launcher_integrity, 'processes': processes, 'cases': cases,
    'author_check_count': behavior['checkCount'], 'author_failed_checks': [r for r in behavior['checks'] if not r['passed']],
    'limits': ['Saved-data analysis only; no fixture or production code executed.',
        'The observer excludes caller handoff/return and broker reconciliation traces.',
        'Executor grouping follows sequential execute/executeResult brackets in this observer.',
        'Seven-frame warmup case has no executions and cannot establish money-changing scope coverage.',
        'No claim that every one of the forty source sites executed.'],
    'inputs': identities}
(HERE / 'ATTEMPT-05-RECEIPT-ASSESSMENT.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'candidate_tree': result['candidate_tree'], 'pack_hashes_match': all(r['matches_embedded_pin'] and r['matches_review_pin'] is not False for r in pack_integrity),
    'restoration_matches_pin': result['restoration_matches_pin'], 'launcher_integrity': launcher_integrity,
    'cases': [{key: value for key, value in row.items() if key not in ['event_counts', 'mutation_examples']} for row in cases]}, indent=2))
