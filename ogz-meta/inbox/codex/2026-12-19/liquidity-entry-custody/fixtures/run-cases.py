"""Execute production entry paths only through the mandatory isolation launcher."""
from pathlib import Path
import base64
import gzip
import json
import math
import subprocess
import sys

packet = Path(__file__).resolve().parents[1]
root = Path.cwd()
fixture = str((packet / 'fixtures/sweep-entry.cjs').relative_to(root))
cases = [("LiquiditySweep", "sweep-limit", side, mode)
         for side in ("current", "mirror")
         for mode in ("marketable", "resting", "no-touch", "expiry")]
cases += [("LiquiditySweep", "sweep-miss", side, "marketable") for side in ("current", "mirror")]
cases += [("OpeningRangeBreakout", "orb", side, "marketable") for side in ("current", "mirror")]
cases += [("TimeSeriesMomentum", "rise", "current", "marketable")]
results = []
prefix = sys.argv[1] if len(sys.argv) > 1 else 'working'
variant = sys.argv[2] if len(sys.argv) > 2 else None
for owner, shape, side, mode in cases:
    label = '-'.join((prefix, owner, shape, side, mode))
    command = ['python3', 'scripts/test-isolated.py', '--fixture', fixture, '--',
               'node', fixture, owner, shape, '100000', side, mode]
    if variant:
        selector = str((packet / 'fixtures/source-variant.py').relative_to(root))
        source_map = str((packet / 'fixtures/source-variants.json').relative_to(root))
        command = ['python3', 'scripts/test-isolated.py', '--fixture', fixture,
                   '--fixture', selector, '--fixture', source_map, '--',
                   'python3', selector, variant, 'node', fixture, owner, shape, '100000', side, mode]
    run = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180)
    (packet / (label + '.log.gz')).write_bytes(gzip.compress(run.stdout))
    encoded = [line.split('RECEIPT_GZIP ', 1)[1] for line in run.stdout.decode(errors='replace').splitlines()
               if line.startswith('RECEIPT_GZIP ')]
    result = {'case': label, 'command': command, 'exitCode': run.returncode, 'checks': [], 'failures': []}
    def check(name, condition):
        result['checks'].append(name)
        if not condition:
            result['failures'].append(name)
    check('process_completed', run.returncode == 0)
    check('receipt_present', bool(encoded))
    if encoded:
        data = json.loads(gzip.decompress(base64.b64decode(encoded[-1])).decode().removeprefix('RECEIPT_JSON '))
        (packet / (label + '.json.gz')).write_bytes(gzip.compress(json.dumps(data, indent=2).encode()))
        check('production_path_no_exception', data['error'] is None)
        if shape == 'sweep-miss':
            check('no_entry_has_no_order_or_position', not data['executions'] and not data['reloaded'] and not data['orders'])
        else:
            selected = data['handoffs'][-1]['selected'] if data['handoffs'] else {}
            is_limit = owner != 'TimeSeriesMomentum'
            if is_limit:
                check('selected_limit_instruction', selected.get('orderTypeHint') == 'LIMIT')
            if owner == 'LiquiditySweep':
                candidate = next(row for row in selected['allResults'] if row['strategyName'] == owner)
                geometry = candidate['structuralExitLevels']
                entry = selected['limitPrice']
                expected_stop = -abs((geometry['stopLoss'] - entry) / entry * 100)
                expected_target = abs((geometry['takeProfit'] - entry) / entry * 100)
                check('structural_geometry_uses_requested_limit', geometry['entryPrice'] == entry)
                check('contract_stop_uses_requested_entry', math.isclose(selected['exitContract']['stopLossPercent'], expected_stop, abs_tol=1e-10))
                check('contract_target_uses_requested_entry', math.isclose(selected['exitContract']['takeProfitPercent'], expected_target, abs_tol=1e-10))
            expected_positions = 0 if mode in ('no-touch', 'expiry') else 1
            check('expected_position_count', len(data['reloaded']) == expected_positions)
            if mode != 'marketable':
                check('no_position_before_limit_touch', len(data['before']) == 0)
                check('pending_order_retained_on_disk', len(data['pendingBefore']) == 1 and
                      data['pendingBefore'] == data['pendingReload'])
                check('same_candle_does_not_duplicate_fill', data['reconciliation']['countAfterFirst'] ==
                      data['reconciliation']['countAfterSecond'])
                check('pending_custody_after_evidence', len(data['orders']) == (1 if mode == 'no-touch' else 0))
            for trade in data['reloaded']:
                if owner == 'LiquiditySweep':
                    stop_sign = -1 if trade['direction'] == 'long' else 1
                    expected_fill_stop = trade['entryPrice'] * (1 + stop_sign * abs(expected_stop) / 100)
                    check('saved_stop_uses_strategy_distance', math.isclose(trade['initialStop'], expected_fill_stop, abs_tol=1e-10))
                    if math.isclose(trade['entryPrice'], entry, abs_tol=1e-10):
                        check('at_limit_fill_keeps_requested_stop', math.isclose(trade['initialStop'], geometry['stopLoss'], abs_tol=1e-10))
                instruction = trade.get('entryInstructions')
                check('saved_instruction_present', instruction is not None)
                if instruction:
                    check('resolved_type_is_executed_type', instruction['resolvedOrderType'] == ('limit' if is_limit else 'market'))
                    if is_limit:
                        check('requested_price_preserved', instruction['requestedLimitPrice'] == selected['limitPrice'])
                        check('limit_price_bound_respected', trade['entryPrice'] <= instruction['resolvedLimitPrice']
                              if trade['direction'] == 'long' else trade['entryPrice'] >= instruction['resolvedLimitPrice'])
                    rows = [row for bundle in data['journals'] for row in bundle['rows']
                            if row.get('event') == 'ENTRY' and row.get('orderId') == trade['orderId']]
                    frames = [row for row in data['frames'] if row['type'] == 'trade' and row['orderId'] == trade['orderId']]
                    check('actual_journal_keeps_instruction', bool(rows) and all(row.get('entryInstructions') == instruction for row in rows))
                    check('dashboard_payload_keeps_instruction', bool(frames) and all(row.get('entryInstructions') == instruction for row in frames))
        result['source'] = data['source']
    results.append(result)
    print(json.dumps({k: v for k, v in result.items() if k != 'source'}), flush=True)
(packet / ('CASES-' + prefix + '.json')).write_text(json.dumps(results, indent=2) + '\n')
sys.exit(1 if any(result['failures'] for result in results) else 0)
