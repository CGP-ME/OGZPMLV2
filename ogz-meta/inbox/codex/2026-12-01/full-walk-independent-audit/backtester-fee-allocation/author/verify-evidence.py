"""Check preserved artifacts only; does not import or execute application code."""
from pathlib import Path
from collections import defaultdict
import csv
import datetime
import difflib
import hashlib
import json
import math
import re

here = Path(__file__).resolve().parent
repo = here.parents[6]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path):
    return json.loads(path.read_text())


def near(left, right):
    assert math.isclose(left, right, rel_tol=1e-12, abs_tol=1e-10), (left, right)


identity = load(here / 'SOURCE-IDENTITY-v3.json')
candidate_names = [row['path'] for row in identity['candidate']]
assert candidate_names == [
    'core/OrderExecutor.js', 'core/BacktestRecorder.js',
    'test/backtest-recorder-scope.test.js', 'test/fee-model.test.js',
    'test/position-effect-trace-contract.test.js',
]
rebuilt = ''.join(''.join(difflib.unified_diff(
    (here / 'source-base' / name).read_text().splitlines(True),
    (here / 'candidate-v3' / name).read_text().splitlines(True),
    fromfile='a/' + name, tofile='b/' + name,
)) for name in candidate_names)
assert rebuilt == (here / 'candidate-v3.patch').read_text()
assert digest(here / 'candidate-v3.patch') == identity['candidatePatchSha256']
for row in identity['candidate']:
    assert digest(here / 'candidate-v3' / row['path']) == row['sha256']
for name in candidate_names[:2]:
    assert (here / 'candidate-v3' / name).read_bytes() == (here / 'candidate-v2' / name).read_bytes()
for row in identity['baseSources']:
    assert digest(here / 'source-base' / row['path']) == row['sha256']

run_receipts = []
for run in sorted((here / 'runs').iterdir()):
    receipt = load(run / 'receipt.json')
    assert digest(run / 'input.json') == receipt['stdinSha256']
    payload = load(run / 'input.json')
    assert {name: hashlib.sha256(text.encode()).hexdigest()
            for name, text in payload['sourceOverrides'].items()} == payload['sourceOverrideHashes']
    for name, expected in receipt['fixtureSha256'].items():
        assert digest(repo / name) == expected
    restoration = next(line.removeprefix('SOURCE_RESTORATION ') for line in
                       (run / 'stdout').read_text().splitlines()
                       if line.startswith('SOURCE_RESTORATION '))
    assert json.loads(restoration)['files'] == payload['sourceOverrideHashes']
    run_receipts.append({'name': run.name, 'scenario': receipt['scenario'],
                         'exitCode': receipt['exitCode'], 'sourceOverrideCount': len(payload['sourceOverrides'])})


def report(run_name):
    reports = list((here / 'runs' / run_name / 'artifacts/reports').rglob('report-TSLA.json'))
    assert len(reports) == 1
    return load(reports[0])


base320 = report('natural-base-320-v1')
fee320 = report('natural-fee-320-v1')
fields = ['entryTime', 'exitTime', 'direction', 'entryPrice', 'exitPrice',
          'entryOrderQuantity', 'closedOrderQuantity', 'isPartialClose',
          'exitReason', 'rawPnlDollars']
assert len(base320['trades']) == len(fee320['trades']) == 96
assert [[row[field] for field in fields] for row in base320['trades']] == [
    [row[field] for field in fields] for row in fee320['trades']]
groups = defaultdict(list)
for row in fee320['trades']:
    groups[row['tradeId']].append(row)
assert len(groups) == 71
partials = [rows for rows in groups.values() if len(rows) > 1]
assert len(partials) == 25
for rows in groups.values():
    near(sum(row['closedOrderQuantity'] for row in rows), rows[0]['entryOrderQuantity'])
    near(sum(row['entryFeeDollars'] for row in rows), rows[0]['entryOrderFeeDollars'])
near(sum(row['feesDollars'] for row in base320['trades']), 144)
near(sum(row['feesDollars'] for row in fee320['trades']), 125.25)
base_state = load(here / 'runs/natural-base-320-v1/state.json')
fee_state = load(here / 'runs/natural-fee-320-v1/state.json')
for field in ['realizedPnL', 'totalPnL', 'balance', 'initialBalance']:
    near(base_state[field], fee_state[field])
assert base_state['activeTrades'] == fee_state['activeTrades'] == []

terminal29 = report('natural-terminal-29-v1')
combined29 = report('natural-combined-29-v2')
assert len(terminal29['trades']) == len(combined29['trades']) == 5
assert [[row[field] for field in fields] for row in terminal29['trades']] == [
    [row[field] for field in fields] for row in combined29['trades']]
near(sum(row['feesDollars'] for row in terminal29['trades']), 7.5)
near(sum(row['feesDollars'] for row in combined29['trades']), 6.75)
combined_state = load(here / 'runs/natural-combined-29-v2/state.json')
near(sum(row['netPnlDollars'] for row in combined29['trades']), combined_state['realizedPnL'])
near(combined_state['totalPnL'] - combined_state['realizedPnL'], 6.75)
assert combined_state['activeTrades'] == []
target = [row for row in combined29['trades'] if row['entryOrderQuantity'] == 25]
assert len(target) == 2 and len({row['tradeId'] for row in target}) == 1
assert all(row['direction'] == 'short' and row['closedOrderQuantity'] == 12.5 for row in target)
assert {row['exitReason'] for row in target} == {'partial_exit_1r', 'BACKTEST_END_CLOSE'}
for row in target:
    near(row['entryOrderFeeDollars'], .75)
    near(row['entryFeeDollars'], .375)
    near(row['exitFeeDollars'], .75)
    near(row['feesDollars'], 1.125)
csv_paths = list((here / 'runs/natural-combined-29-v2/artifacts/reports').rglob('*.csv'))
assert len(csv_paths) == 1
csv_rows = list(csv.DictReader(csv_paths[0].open()))
assert len(csv_rows) == len(combined29['trades'])
for json_row, csv_row in zip(combined29['trades'], csv_rows):
    for csv_key, json_key in [('entry_order_fee_dollars', 'entryOrderFeeDollars'),
                              ('entry_fee_dollars', 'entryFeeDollars'),
                              ('exit_fee_dollars', 'exitFeeDollars'), ('fees_dollars', 'feesDollars')]:
        near(float(csv_row[csv_key]), json_row[json_key])
near(sum(float(row['fees_dollars']) for row in csv_rows), 6.75)

components = load(here / 'runs/component-fee-v1/component-result.json')
assert len(components) == 6
for case in components:
    near(case['actualFees'], case['expectedFees'])
    near(case['net'], case['expectedNet'])

failures = []
for name in ['existing-tests-base-v1', 'existing-tests-fee-v3']:
    stderr = (here / 'runs' / name / 'stderr').read_text()
    assert 'Tests:       5 failed, 18 passed, 23 total' in stderr
    assert load(here / 'runs' / name / 'receipt.json')['exitCode'] == 1
    failures.append(sorted(item for item in re.findall(r'  ● ([^\n]+)', stderr) if item != 'Console'))
assert failures[0] == failures[1] and len(failures[0]) == 5

frozen = here.parent.parent / 'paired-backtester/backtester_independent_a'
freeze = load(frozen / 'FREEZE.json')
assert digest(frozen / 'FREEZE.json') == '88458b3a7665b7fcfa38b08a5573463f45d115cd9897e59f92f6397435f58bc3'
for row in freeze['artifacts']:
    assert digest(frozen / row['path']) == row['sha256']

result = {
    'verifiedUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'verificationKind': 'Preserved artifact checks only; no application imports or new trading execution',
    'candidatePatchSha256': identity['candidatePatchSha256'],
    'candidatePathCount': len(candidate_names),
    'runtimeV3IdenticalToExecutedV2': True,
    'runs': run_receipts,
    'feeOnlyEconomicExecutionUnchanged': True,
    'feeOnlyCompletedGroups': len(groups),
    'feeOnlyPartialGroups': len(partials),
    'feeOnlyPartialDirections': {direction: sum(rows[0]['direction'] == direction for rows in partials)
                                 for direction in ['long', 'short']},
    'feeOnlyStateAccountingUnchanged': True,
    'combinedTerminalLifecycleReportStateMatch': True,
    'combinedCsvFeePrecisionMatch': True,
    'componentCasesReconciled': len(components),
    'existingTestsBaseAndCandidate': {'passed': 18, 'failed': 5, 'failures': failures[0]},
    'firstPassArtifactCountVerifiedUnchanged': len(freeze['artifacts']),
    'limitations': [
        'The fee-only run retains the separate terminal report gap.',
        'The 29-bar integration uses terminal tree 47d509c85989910d559a33c051b098d0667db4cb.',
        'Existing suites are not all green; matching base setup/API failures remain.',
        'No provider, broker, PM2, live-runtime or full-matrix proof.',
    ],
}
(here / 'VERIFICATION.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
