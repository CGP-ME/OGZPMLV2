#!/usr/bin/env python3
"""Read preserved Phase10 evidence only. Does not launch or import project code."""
from collections import Counter
from pathlib import Path
import hashlib
import json

LANE = Path(__file__).resolve().parent
AUTHOR = LANE.parent / 'implementation'
errors = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def check(condition, name):
    if not condition:
        errors.append(name)


def load(path):
    return json.loads(path.read_text())


def verify_manifest(root, manifest, key):
    results = []
    for item in manifest[key]:
        path = root / item['path']
        data = path.read_bytes()
        passed = sha(data) == item['sha256'] and len(data) == item['bytes']
        check(passed, 'manifest mismatch: ' + str(path))
        results.append({'path': item['path'], 'sha256': sha(data), 'bytes': len(data), 'match': passed})
    return results


author_manifest = verify_manifest(AUTHOR, load(AUTHOR / 'FREEZE.json'), 'artifacts')
review_manifest = verify_manifest(LANE, load(LANE / 'SOURCE-FREEZE.json'), 'files')
fixture_hash = sha((AUTHOR / 'fixtures/native-outcomes.cjs').read_bytes())
check(fixture_hash == '5494dbdf73d7e7e5b48bc85a4044d20f15869469970a56f829898744c2a3e669', 'fixture identity')
check((AUTHOR / 'original/pipeline-phase10-statemachine.js').read_bytes() == (LANE / 'source/base/ogz-meta/pipeline-phase10-statemachine.js').read_bytes(), 'baseline source differs')
check((AUTHOR / 'candidate/pipeline-phase10-statemachine.js').read_bytes() == (LANE / 'source/candidate/ogz-meta/pipeline-phase10-statemachine.js').read_bytes(), 'candidate source differs')

runs = {}
for run_name in ['baseline-01', 'candidate-01']:
    directory = AUTHOR / 'runs' / run_name
    command = load(directory / 'command.json')
    receipt = load(directory / 'receipt.json')
    output = (directory / 'stdout.log').read_bytes()
    stderr = (directory / 'stderr.log').read_bytes()
    check(sha(output) == receipt['stdout_sha256'], run_name + ' stdout receipt')
    check(sha(stderr) == receipt['stderr_sha256'], run_name + ' stderr receipt')
    check(receipt['source_sha256_before'] == receipt['source_sha256_after'], run_name + ' during-run drift')
    check(all(receipt[key] == value for key, value in command.items()), run_name + ' command/receipt mismatch')
    check(receipt['exit_status'] == 0 and receipt['timeout'] is None, run_name + ' harness exit/timeout')
    check(sha((directory / 'native-outcomes.cjs').read_bytes()) == fixture_hash, run_name + ' fixture copy')
    records = {'INPUT': [], 'PROCESS_RESULT': [], 'SNAPSHOT': [], 'FIXTURE_RESULT': []}
    other = []
    lines = output.decode().splitlines()
    for line_no, line in enumerate(lines, 1):
        tag, _, value = line.partition(' ')
        if tag in records:
            records[tag].append({'line': line_no, 'value': json.loads(value)})
        else:
            other.append({'line': line_no, 'text': line})
    check(len(records['INPUT']) == 39, run_name + ' input count')
    check(len(records['PROCESS_RESULT']) == 40, run_name + ' child count')
    check(len(records['SNAPSHOT']) == 1 and len(records['FIXTURE_RESULT']) == 1, run_name + ' singleton markers')
    snapshot = records['SNAPSHOT'][0]['value']
    snapshot_map = {row['path']: row['sha256'] for row in snapshot['dependencies']}
    for path, digest in receipt['source_sha256_before'].items():
        check(snapshot_map[path] == digest, run_name + ' loaded/host identity: ' + path)
    check(records['FIXTURE_RESULT'][0]['value']['failures'] == [], run_name + ' fixture failures')
    inputs = {item['value']['name']: item for item in records['INPUT']}
    children = {item['value']['name']: item for item in records['PROCESS_RESULT']}
    check(len(inputs) == 39 and len(children) == 40, run_name + ' duplicate case names')
    for name, item in inputs.items():
        value = item['value']
        if value['content'] is not None:
            check(sha(value['content'].encode()) == value['sha256'], run_name + ' input hash: ' + name)
    reports = {}
    for name, item in children.items():
        child = item['value']
        check(child['status'] == 1 and child['signal'] is None and child['error'] is None, run_name + ' child exit/signal/spawn: ' + name)
        check(child['executable'] == '/usr/bin/node', run_name + ' executable: ' + name)
        if name != 'text-long' and child['stdout']:
            reports[name] = json.loads(child['stdout'])
    runs[run_name] = {'receipt': receipt, 'snapshot': snapshot, 'snapshot_map': snapshot_map,
                      'inputs': inputs, 'children': children, 'reports': reports,
                      'producer_stdout': other, 'fixture_result': records['FIXTURE_RESULT'][0]['value'],
                      'stdout_lines': len(lines), 'stdout_sha256': sha(output), 'stderr_sha256': sha(stderr)}

before = runs['baseline-01']
after = runs['candidate-01']
check({key: item['value'] for key, item in before['inputs'].items()} == {key: item['value'] for key, item in after['inputs'].items()}, 'before/after input records')
check(before['producer_stdout'] == after['producer_stdout'], 'before/after producer stdout')
changed_dependencies = [key for key in before['snapshot_map'] if before['snapshot_map'][key] != after['snapshot_map'].get(key)]
check(changed_dependencies == ['ogz-meta/pipeline-phase10-statemachine.js'], 'changed loaded dependencies')
check(len(after['reports']) == 39 and len(before['reports']) == 38, 'JSON report count')
common_issues = after['reports']['long']['codeIssues']
check(len(common_issues) == 4, 'static finding count')
not_verified = ['entry_fill_exit_history', 'final_position_state', 'one_position_per_ticker', 'recorder_completeness', 'subsequent_state_mutation', 'quantity_reconciliation', 'fee_and_pnl_correctness']
case_rows = []
evidence = load(AUTHOR / 'EVIDENCE.json')
author_cases = {row['case']: row for row in evidence['case_comparison']}
for name, item in after['children'].items():
    old = before['children'][name]['value']
    new = item['value']
    prior_report = before['reports'].get(name)
    report = after['reports'].get(name)
    outcome = report['closedOutcomeValidation'] if report else None
    check(new['stderr'] == '', 'candidate child stderr: ' + name)
    if report:
        check(report['codeIssues'] == common_issues, 'candidate static consistency: ' + name)
        check(all(report[field] is None for field in ['totalEvents', 'validTransitions', 'invalidTransitions', 'violations']), 'candidate transition fields: ' + name)
        check(report['summary']['passRate'] is None, 'candidate pass rate: ' + name)
        check(outcome['notVerified'] == not_verified, 'candidate evidence limits: ' + name)
        check(outcome['validRows'] + outcome['invalidRows'] == outcome['rowsExamined'], 'candidate row accounting: ' + name)
        check(outcome['partialRows'] + outcome['fullRows'] == outcome['validRows'], 'candidate partial/full accounting: ' + name)
        check(report['summary']['outcomeStatus'] == outcome['status'], 'candidate summary status: ' + name)
    if prior_report:
        check(prior_report['codeIssues'] == common_issues, 'baseline static consistency: ' + name)
    derived = {'case': name, 'before_child_exit': old['status'], 'after_child_exit': new['status'],
               'before_stderr_bytes': len(old['stderr'].encode()), 'after_stderr_bytes': len(new['stderr'].encode()),
               'before_total_events': prior_report.get('totalEvents') if prior_report else None,
               'before_invalid_transitions': prior_report.get('invalidTransitions') if prior_report else None,
               'before_violations': [row['bugType'] for row in prior_report['violations']] if prior_report else None,
               'after_outcome_result': outcome}
    check(derived == author_cases[name], 'author case comparison differs: ' + name)
    input_record = after['inputs'].get(name)
    source_rows = []
    if input_record and input_record['value']['content']:
        content_lines = input_record['value']['content'].splitlines()
        headers = content_lines[0].split(',')
        selected = ['trade_number', 'trade_id', 'symbol', 'entry_time', 'exit_time', 'direction', 'position_effect', 'entry_price', 'exit_price', 'net_pnl_dollars', 'is_partial_close', 'partial_fraction']
        for csv_line, line in enumerate(content_lines[1:], 2):
            values = line.split(',')
            source_rows.append({'csv_line': csv_line, 'header_width': len(headers), 'row_width': len(values),
                                'selected_facts': {key: values[headers.index(key)] for key in selected if key in headers and headers.index(key) < len(values)}})
    case_rows.append({**derived, 'raw_before_line': before['children'][name]['line'],
                      'raw_after_line': item['line'], 'input_line': input_record['line'] if input_record else None,
                      'input_sha256': input_record['value']['sha256'] if input_record else None,
                      'input_rows': source_rows, 'executable': new['executable'], 'argv': new['argv'],
                      'before_stderr': old['stderr'] if old['stderr'] else None})

baseline_directory = before['children']['input-directory']['value']
check(baseline_directory['stdout'] == '' and 'EISDIR' in baseline_directory['stderr'], 'baseline directory failure cause')
for run in [before, after]:
    check(run['children']['text-long']['value']['stderr'] == '', 'text child stderr')
text_after = after['children']['text-long']['value']['stdout']
check('Outcome validation: valid_rows' in text_after and 'not verified' in text_after and 'Legacy static heuristic: 4' in text_after, 'candidate text contract')
check('STATE MACHINE CLEAN' not in text_after and 'All state transitions are valid' not in text_after, 'candidate text false lifecycle claim')
check(evidence['baseline_snapshot'] == before['snapshot'] and evidence['candidate_snapshot'] == after['snapshot'], 'author snapshot summaries')
check(evidence['identical_input_records'] == len(before['inputs']), 'author identical input count')
check(evidence['static_findings_unchanged'] == common_issues, 'author static findings summary')

summary = {'author_manifest_files_verified': len(author_manifest), 'own_frozen_source_files_verified': len(review_manifest),
           'same_input_records': len(before['inputs']), 'same_fixture_sha256': fixture_hash,
           'loaded_dependencies': len(before['snapshot_map']), 'unchanged_loaded_dependencies': len(before['snapshot_map']) - len(changed_dependencies),
           'changed_loaded_dependencies': changed_dependencies, 'node_versions': [before['snapshot']['node'], after['snapshot']['node']],
           'harness_exits': [before['receipt']['exit_status'], after['receipt']['exit_status']],
           'cli_children': {key: len(value['children']) for key, value in runs.items()},
           'cli_exit_counts': {key: dict(Counter(row['value']['status'] for row in value['children'].values())) for key, value in runs.items()},
           'candidate_status_counts': dict(Counter(row['closedOutcomeValidation']['status'] for row in after['reports'].values())),
           'candidate_rows_total': sum(row['closedOutcomeValidation']['rowsExamined'] for row in after['reports'].values()),
           'candidate_valid_rows': sum(row['closedOutcomeValidation']['validRows'] for row in after['reports'].values()),
           'candidate_invalid_rows': sum(row['closedOutcomeValidation']['invalidRows'] for row in after['reports'].values()),
           'baseline_report_count': len(before['reports']), 'candidate_report_count': len(after['reports']),
           'static_issues_per_returned_json_report': len(common_issues),
           'baseline_directory_exception': 'input-directory exits 1 on uncaught EISDIR before any report/static scan; not a scanner-caused exit.',
           'comparison_errors': errors}
output = {'purpose': 'Read-only reconciliation of existing author artifacts, not a new runtime test or probe.',
          'summary': summary, 'author_manifest': author_manifest, 'source_freeze_verification': review_manifest,
          'snapshots': {key: value['snapshot'] for key, value in runs.items()},
          'cases': case_rows,
          'text_children': {key: value['children']['text-long'] for key, value in runs.items()}}
(LANE / 'BEHAVIOR-READBACK.json').write_text(json.dumps(output, indent=2) + '\n')
print(json.dumps(summary, indent=2))
for case in case_rows:
    result = case['after_outcome_result']
    compact = {'case': case['case'], 'raw_line': case['raw_after_line'],
               'before': {'events': case['before_total_events'], 'invalid': case['before_invalid_transitions'], 'violations': case['before_violations']},
               'after': {key: result[key] for key in ['status', 'rowsExamined', 'validRows', 'invalidRows', 'partialRows', 'fullRows']} if result else None,
               'findings': [{key: finding[key] for key in ['code', 'field', 'line'] if key in finding} for finding in result['findings']] if result else []}
    print(json.dumps(compact))
