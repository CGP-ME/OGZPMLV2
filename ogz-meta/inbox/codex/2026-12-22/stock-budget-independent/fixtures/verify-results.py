"""Check the saved synthetic execution observations; imports no trading code."""
from pathlib import Path
import hashlib
import json

folder = Path(__file__).resolve().parents[1]
combined = {}
checks = []

def check(name, passed, evidence=None):
    checks.append({'name': name, 'passed': bool(passed), 'evidence': evidence})

for variant in ('base', 'candidate'):
    matrix = json.loads((folder / f'{variant}-matrix-v2.json').read_text())
    paper = json.loads((folder / f'{variant}-paper.json').read_text())
    rows = {row['name']: row for row in matrix['results']}
    for row in paper['results']:
        rows[row['name']] = row
    combined[variant] = rows
    check(f'{variant}:37_distinct_cases', len(rows) == 37)
    check(f'{variant}:paper_reruns_exit_zero', all(run['exitCode'] == 0 for run in paper['runs']))
    for name, row in rows.items():
        if row['stage'] != 'execution':
            continue
        trade = row['trade']
        if trade:
            check(f'{variant}:{name}:stored_quantity_and_notional',
                  abs(trade['sizeUsd'] - trade['entryOrderQuantity'] * trade['entryPrice']) < 1e-9)
            check(f'{variant}:{name}:ledger_state_callback_agree',
                  row['state']['count'] == 1 and row['journalCallbackCount'] == 1
                  and trade['sizeUsd'] == row['state']['inPosition']
                  and trade['sizeUsd'] == row['journalSizeUsd']
                  and trade['sizeUsd'] == trade['ledgerPositionSizing']['finalSizeUsd'])
            completion = row['reconciliation'][0] if row['reconciliation'] else row['result']
            check(f'{variant}:{name}:execution_completed', completion['success'] is True
                  and completion['stateMutationSucceeded'] is True)
        else:
            check(f'{variant}:{name}:blocked_before_state_or_callback', row['result']['success'] is False
                  and row['state']['count'] == 0 and row['state']['inPosition'] == 0
                  and row['journalCallbackCount'] == 0)

base, candidate = combined['base'], combined['candidate']
for name in ('minimum_above_budget_long', 'minimum_above_budget_short', 'minimum_exact_preslippage_long',
             'sizing_multiplier_down', 'limit_minimum_above_budget'):
    check(f'{name}:base_fills_candidate_refuses', base[name]['trade'] is not None
          and candidate[name]['trade'] is None
          and candidate[name]['result']['reason'].startswith('stock_share_range_impossible'))

for name, row in candidate.items():
    if row['stage'] != 'execution':
        continue
    plan = row['plan']
    selected = min(plan['requestedSizeUsd'], plan['absoluteCapSizeUsd'], plan['maxPositionSizeUsd'])
    check(f'candidate:{name}:planned_notional_within_selected', plan['sizeUsd'] <= selected + 1e-9)
    if row['trade'] and 'limitPrice' not in row['input']:
        check(f'candidate:{name}:market_fill_notional_within_selected', row['trade']['sizeUsd'] <= selected + 1e-9)

for name in ('long_slippage_whole_boundary', 'paper_market_long'):
    check(f'{name}:boundary_quantity_and_dollars', base[name]['trade']['sizeUsd'] == 500.25
          and candidate[name]['trade']['sizeUsd'] == 400.2
          and candidate[name]['trade']['entryOrderQuantity'] == 4)

for name in ('limit_improved_short', 'limit_pending_short'):
    check(f'{name}:unchanged_price_improvement_notional',
          all(combined[v][name]['plan']['sizeUsd'] == 500
              and combined[v][name]['trade']['sizeUsd'] == 550
              and combined[v][name]['trade']['entryPrice'] == 110
              and combined[v][name]['trade']['entryOrderQuantity'] == 5 for v in combined))

for name in ('slippage_one', 'slippage_above_one'):
    check(f'{name}:new_domain_rejection', base[name]['accepted'] is True and candidate[name]['accepted'] is False)
check('negative_slippage_rejected_both', all(combined[v]['slippage_negative']['accepted'] is False for v in combined))
check('near_one_slippage_accepted_both', all(combined[v]['slippage_near_one']['accepted'] is True for v in combined))
check('live_planner_excludes_simulation_slippage', candidate['live_plan_no_simulated_slippage']['plan']
      == {'orderQuantity': 5, 'sizeUsd': 500, 'budgetPrice': 100})

record = {'verdict': 'clean_scoped_review' if all(c['passed'] for c in checks) else 'verification_failed',
          'caseCountPerSource': {v: len(rows) for v, rows in combined.items()},
          'executionCasesPerSource': {v: sum(r['stage'] == 'execution' for r in rows.values()) for v, rows in combined.items()},
          'checks': checks,
          'sourceReceipts': {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(folder.glob('*.json'))}}
(folder / 'verified-results.json').write_text(json.dumps(record, indent=2) + '\n')
(folder / 'combined-observations.json').write_text(json.dumps(combined, indent=2) + '\n')
print(json.dumps({'verdict': record['verdict'], 'checks': len(checks),
                  'failed': [c['name'] for c in checks if not c['passed']],
                  'cases': record['caseCountPerSource'], 'executionCases': record['executionCasesPerSource']}))
raise SystemExit(0 if all(c['passed'] for c in checks) else 1)
