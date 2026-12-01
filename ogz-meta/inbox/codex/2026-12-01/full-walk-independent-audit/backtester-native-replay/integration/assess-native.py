"""Read saved synthetic runtime artifacts; never import or run trading modules."""
import hashlib
import json
import math
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
checks = []
receipts = []
source_pins = json.loads((HERE / 'SOURCE-PIN.json').read_text())


def check(name, passed, detail=None):
    checks.append(dict(check=name, passed=bool(passed), detail=detail))


def close(a, b):
    return math.isclose(a, b, abs_tol=1e-8, rel_tol=1e-10)


def milliseconds(value):
    return int(datetime.fromisoformat(value.replace('Z', '+00:00')).timestamp() * 1000)


def inspect(attempt, case):
    output = HERE / attempt / 'output'
    work = output / case
    processes = {r['label']: r for r in json.loads((output / 'processes.json').read_text())}
    check(case + ': child completed', processes[case]['exitCode'] == 0)
    check(case + ': descriptor validated', processes['descriptor-' + case]['exitCode'] == 0)
    applied = json.loads((work / 'applied-source.json').read_text())
    if not case.startswith('base-'):
        expected_pin = source_pins if attempt == 'attempt-10' else json.loads((HERE / ('SOURCE-PIN-v4.json' if attempt == 'attempt-08' else 'SOURCE-PIN-v3.json')).read_text())
        check(case + ': exact recorded source', applied == expected_pin['sources'])
    report_files = list((work / 'reports').rglob('report*.json'))
    check(case + ': one report', len(report_files) == 1)
    report = json.loads(report_files[0].read_text())
    state = json.loads((work / 'final-state.json').read_text())
    observed = [json.loads(line) for line in (work / 'observed.jsonl').read_text().splitlines()]
    descriptor = json.loads((work / 'descriptor.json').read_text())
    inputs = {(p.stem.rsplit('-', 1)[0], p.stem.rsplit('-', 1)[1]): json.loads(p.read_text())
              for p in work.glob('*-*.json') if p.stem.startswith(('TSLA-', 'MSFT-'))}
    summary = report['summary']
    check(case + ': runtime complete without execution errors', summary['executionComplete']
          and all(summary[k] == 0 for k in ['inputErrors', 'errors', 'executionErrors', 'windowEndErrors']))
    check(case + ': no recorded failures', all(report[k] == [] for k in
          ['executionFailures', 'windowEndFailures', 'processingFailures', 'windowEndPositions'] if k != 'windowEndPositions'))
    check(case + ': every supplied candle processed', summary['candlesProcessed'] == sum(map(len, inputs.values())))
    check(case + ': flat final saved state', state['activeTrades'] == [] and close(state['position'], 0))
    check(case + ': summary equals account equity', close(summary['finalBalance'], state['balance'] + state['realizedPnL']))
    trades = report['trades']
    check(case + ': outcome net equals account net', close(sum(t['netPnlDollars'] for t in trades), state['realizedPnL']))
    check(case + ': fees summed once', close(sum(t['feesDollars'] for t in trades), summary.get('totalFeesPaid', 0)))
    groups = defaultdict(list)
    for t in trades:
        groups[t['tradeId']].append(t)
        check(case + ': outcome arithmetic ' + str(t['tradeNumber']),
              close(t['rawPnlDollars'] - t['feesDollars'], t['netPnlDollars'])
              and close(t['entryFeeDollars'] + t['exitFeeDollars'], t['feesDollars'])
              and milliseconds(t['exitTime']) >= milliseconds(t['entryTime'])
              and close(t['holdTimeMinutes'], (milliseconds(t['exitTime']) - milliseconds(t['entryTime'])) / 60000))
    for index, rows in enumerate(groups.values()):
        check(case + ': charged entry fee allocation ' + str(index),
              close(sum(t['entryFeeDollars'] for t in rows), rows[0]['entryOrderFeeDollars'])
              and close(sum(t['closedOrderQuantity'] for t in rows), rows[0]['entryOrderQuantity']))
    active = {}
    duplicate = []
    mutations = [r for r in observed if r.get('event') == 'STATE_MUTATION' and r['fields'].get('success')]
    for event in mutations:
        f = event['fields']
        if f['operation'] == 'openPosition':
            if f['symbol'] in active:
                duplicate.append(f['symbol'])
            active[f['symbol']] = f['orderId']
        elif f['operation'] == 'applyFill' and f.get('closed'):
            check(case + ': fill belongs to open asset', active.get(f['symbol']) == f['orderId'])
            active.pop(f['symbol'], None)
    check(case + ': one simultaneous position per asset', not duplicate and not active, duplicate)
    scope_mismatches = []
    trade_by_id = {t['tradeId']: t for t in trades}
    for event in mutations:
        row = trade_by_id.get(event['fields'].get('orderId'))
        if row and any(event.get(k) != row.get(k) for k in ['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode']):
            scope_mismatches.append(dict(event=event['event'], operation=event['fields']['operation'],
                symbol=event['symbol'], eventTimeframe=event['timeframe'], tradeTimeframe=row['timeframe']))
    check(case + ': state mutation has actual trade scope', not scope_mismatches, scope_mismatches)
    pending_traces = []
    for event in observed:
        if event.get('kind') == 'execute':
            pending_traces = []
        elif event.get('kind') == 'executeResult':
            if not case.startswith('base-'):
                expected_scope = event['executionScope']
                check(case + ': execution events preserve returned scope', all(
                    all(t.get(k) == expected_scope.get(k) for k in
                        ['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode'])
                    for t in pending_traces))
            pending_traces = []
        elif event.get('event') in ['STATE_MUTATION', 'ORDER_EXECUTE_START', 'ORDER_PLAN',
                                  'ORDER_BLOCKED', 'EVAL_RULE_CHECK', 'ORDER_EXCEPTION']:
            pending_traces.append(event)
    if not case.startswith('base-'):
        coverage = report['dataCoverage']
        check(case + ': all input file hashes retained', all(
            s['sha256'] == hashlib.sha256((work / Path(s['dataFile']).name).read_bytes()).hexdigest()
            for s in coverage['streams']))
        captures = [r for r in observed if r.get('kind') == 'capture']
        for index, c in enumerate(captures):
            native = inputs[(c['symbol'], c['timeframe'])]
            source = [r for r in native if r['t'] == c['candle']['t']]
            check(case + ': original OHLC ' + str(index), len(source) == 1 and all(
                c['candle'][key] == source[0][key] for key in ['t', 'etime', 'o', 'h', 'l', 'c', 'v', 'symbol', 'timeframe']))
            current_time = c['candle']['etime']
            check(case + ': no future-ended MTF ' + str(index), all(
                all(end <= current_time for end in info['ends']) for info in c['mtf'].values()))
            for frame, info in c['mtf'].items():
                expected = [r for r in inputs.get((c['symbol'], frame), []) if r['etime'] <= current_time]
                check(case + ': same-close MTF available ' + str(index) + ':' + frame,
                      info['ends'] == [r['etime'] for r in expected]
                      and all(s == c['symbol'] for s in info['symbols']))
        batches = [r for r in observed if r.get('event') == 'REPLAY_BATCH_READY']
        decisions = [r['fields'] for r in observed if r.get('event') == 'REPLAY_DECISION_CAPTURED']
        expected_decisions = []
        for b in batches:
            f = b['fields']
            expected_decisions.extend((symbol, frame, f['eventTimeMs'])
                for symbol in coverage['scheduling']['symbolOrder']
                for frame in coverage['scheduling']['entryOrder']
                if any(s['symbol'] == symbol and s['timeframe'] == frame for s in f['streams']))
        actual_decisions = [(r['symbol'], r['timeframe'], r['eventTimeMs']) for r in decisions]
        check(case + ': configured decision order', actual_decisions == expected_decisions)
        check(case + ': cycle count including warmup', coverage['entryEvaluationCount'] == len(decisions))
        batch_events = []
        for event in observed:
            kind = event.get('kind', event.get('event'))
            if kind == 'REPLAY_BATCH_READY':
                if batch_events:
                    first_decision = next((i for i, k in enumerate(batch_events) if k == 'REPLAY_DECISION_CAPTURED'), len(batch_events))
                    check(case + ': capture batch before execution', 'capture' not in batch_events[first_decision:])
                batch_events = []
            batch_events.append(kind)
        first_decision = next((i for i, k in enumerate(batch_events) if k == 'REPLAY_DECISION_CAPTURED'), len(batch_events))
        check(case + ': final capture batch before execution', 'capture' not in batch_events[first_decision:])
        for t in trades:
            check(case + ': entry at native availability ' + str(t['tradeNumber']),
                  milliseconds(t['entryTime']) in [r['etime'] for r in inputs[(t['symbol'], t['timeframe'])]])
            if t['exitReason'] == 'BACKTEST_END_CLOSE':
                mark = coverage['finalMarks'][t['symbol']]
                signed_slippage = -.0005 if t['direction'] == 'long' else .0005
                check(case + ': own-symbol terminal close ' + str(t['tradeNumber']),
                    milliseconds(t['exitTime']) == mark['eventTimeMs']
                    and close(t['exitPrice'], mark['price'] * (1 + signed_slippage)))
        risk = [r['trade'] for r in observed if r.get('kind') == 'riskResult']
        check(case + ': risk outcomes share historical time', Counter((r['tradeId'], r['timestamp']) for r in risk)
              == Counter((t['tradeId'], t['exitTime']) for t in trades))
    receipts.append(dict(case=case, attempt=attempt, report=str(report_files[0].relative_to(HERE)),
        candleCount=summary['candlesProcessed'], closedOutcomeRows=len(trades), positionLifecycles=len(groups),
        partialRows=sum(t['isPartialClose'] for t in trades), finalEquity=summary['finalBalance'],
        net=state['realizedPnL'], fees=summary.get('totalFeesPaid', 0), openPositions=len(state['activeTrades']),
        stateMutationScopeMismatches=scope_mismatches,
        stderr=(output / (case + '.stderr')).read_text().splitlines()))
    return report


reports = {'base-single': inspect('attempt-05', 'base-single')}
for case in ['single-partial', 'bundle-forward', 'short-terminal', 'single-30m', 'single-1d']:
    reports[case] = inspect('attempt-07', case)
for case in ['cross-frame', 'observation-stop']:
    reports[case] = inspect('attempt-08', case)
for case in ['bundle-partial', 'seven-frames', 'observation-warmup']:
    reports[case] = inspect('attempt-10', case)

comparison_keys = ['symbol', 'timeframe', 'direction', 'entryTime', 'exitTime', 'entryPrice', 'exitPrice',
                   'entryOrderQuantity', 'closedOrderQuantity', 'feesDollars', 'netPnlDollars', 'exitReason']
check('input permutation leaves financial outcomes unchanged',
      [[t[k] for k in comparison_keys] for t in reports['bundle-partial']['trades']]
      == [[t[k] for k in comparison_keys] for t in reports['bundle-forward']['trades']])
check('single-stream financial compatibility', all(close(reports['base-single']['summary'][k],
      reports['single-partial']['summary'][k]) for k in ['totalTrades', 'netPnlDollars', 'totalFeesPaid', 'finalBalance']))
check('seven native frames and five entry frames', len(reports['seven-frames']['dataCoverage']['streams']) == 14
      and reports['seven-frames']['dataCoverage']['entryEvaluationCount'] == 20)
check('natural short terminal close reached', any(t['direction'] == 'short' and t['exitReason'] == 'BACKTEST_END_CLOSE'
      for t in reports['short-terminal']['trades']))
check('normal exit can use later other-frame event', any(t['isPartialClose'] and t['timeframe'] == '15m'
      and milliseconds(t['exitTime']) % 900000 == 60000 for t in reports['cross-frame']['trades']))
bad = HERE / 'attempt-07/output'
bad_report = json.loads(next((bad/'bad-provider/reports').rglob('report*.json')).read_text())
check('contradictory native provider rejected before all trading', bad_report['summary']['candlesAttempted'] == 0
      and bad_report['trades'] == [] and not bad_report['summary']['executionComplete']
      and bad_report['inputAdmission']['failures'][0]['code'] == 'provider_mismatch')
check('missing configured stream rejects startup', 'missing configured native stream TSLA:1m'
      in (bad/'missing-stream.stderr').read_text() and not list((bad/'missing-stream/reports').rglob('report*.json')))
for case, attempt in [('single-partial', 'attempt-01'), ('bundle-partial', 'attempt-01'),
                      ('bundle-forward', 'attempt-01'), ('cross-frame', 'attempt-03'), ('short-terminal', 'attempt-04')]:
    previous = json.loads(next((HERE/attempt/'output'/case/'reports').rglob('report*.json')).read_text())
    check(case + ': scope correction leaves trade economics unchanged',
          [[t[k] for k in comparison_keys] for t in previous['trades']]
          == [[t[k] for k in comparison_keys] for t in reports[case]['trades']])
for frame in ['30m', '1d']:
    before = json.loads(next((HERE/'attempt-06/output'/('base-'+frame)/'reports').rglob('report*.json')).read_text())
    after = reports['single-'+frame]
    check(frame + ': selected single-file frame is evaluated', after['dataCoverage']['entryEvaluationCount'] == 29
          and after['dataCoverage']['scheduling']['entryOrder'] == [frame] and len(after['trades']) > 0)
    check(frame + ': selected single-file economics preserved', all(close(before['summary'][k], after['summary'][k])
          for k in ['totalTrades', 'netPnlDollars', 'totalFeesPaid', 'finalBalance']))
observation = reports['observation-stop']
stop = [t for t in observation['trades'] if t['exitReason'] == 'stop_loss']
check('observation-only close executes actual protective stop at supplied time/price', len(stop) == 1
      and stop[0]['exitTime'] == '2025-01-06T22:00:00.000Z' and close(stop[0]['exitPrice'], 85 * .9995))
check('observation-only close generates no additional entries or cycles',
      observation['dataCoverage']['entryEvaluationCount'] == 29 and len({t['tradeId'] for t in observation['trades']}) == 1
      and len(observation['trades']) == 2 and all(t['timeframe'] == '1m' for t in observation['trades']))
for case in ['bundle-partial', 'cross-frame', 'observation-stop']:
    events = [json.loads(line) for line in (HERE/'attempt-08/output'/case/'observed.jsonl').read_text().splitlines()]
    executions = {e['traceId']: e for e in events if e.get('kind') == 'executeResult' and e.get('traceId')}
    handoffs = [e for e in events if e.get('event') == 'EXECUTE_HANDOFF']
    returns = [e for e in events if e.get('event') == 'EXECUTE_RETURN']
    check(case + ': caller events actually exercised', len(handoffs) > 0 and len(returns) > 0)
    for event in handoffs + returns:
        execution = executions[event['traceId']]
        check(case + ': caller event matches actual execution scope ' + event['event'], all(
              event[k] == execution['executionScope'][k]
              for k in ['symbol', 'timeframe', 'brokerId', 'accountId', 'assetClass', 'executionMode']))
warmup = reports['observation-warmup']
warmup_stop = [t for t in warmup['trades'] if t['exitReason'] == 'stop_loss']
check('entry-frame warmup retains protective exit at native mark', len(warmup_stop) == 1
      and warmup_stop[0]['exitTime'] == '2025-01-06T22:00:00.000Z'
      and close(warmup_stop[0]['exitPrice'], 85 * .9995))
check('entry-frame warmup keeps new entries blocked and original position ownership',
      len({t['tradeId'] for t in warmup['trades']}) == 1 and len(warmup['trades']) == 2
      and all(t['timeframe'] == '1m' for t in warmup['trades'])
      and warmup['dataCoverage']['entryEvaluationCount'] == 31)
result = dict(source=source_pins, allCheckedAssertionsPass=all(r['passed'] for r in checks),
              failedChecks=[r for r in checks if not r['passed']], cases=receipts,
              checkCount=len(checks), checks=checks,
              limits=['Synthetic candle history and diagnostic settings, not profitability or broker/browser proof.',
                      'Cycle counts include production warmup returns.',
                      'Scope comparison covers the emitted order/plan/refusal/mutation events in these actual runs; broker recovery paths are source-reviewed, not exercised here.'])
(HERE / 'BEHAVIOR.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({k: result[k] for k in ['allCheckedAssertionsPass', 'failedChecks', 'checkCount']}, indent=2))
raise SystemExit(0 if result['allCheckedAssertionsPass'] else 1)
