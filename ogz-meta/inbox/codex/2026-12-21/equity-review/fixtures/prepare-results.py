"""Classify retained production-method observations; no trading imports."""
from pathlib import Path
import hashlib
import json
import subprocess

ROOT = Path(__file__).resolve().parents[6]
OUT = Path(__file__).resolve().parents[1]
RUNS = {
    'base': ['v2-base-01', 'v2-base-boundaries-01', 'v2-base-dashboard-02'],
    'candidate': ['v2-candidate-02', 'v2-candidate-boundaries-01', 'v2-candidate-dashboard-03'],
    'working': ['v2-working-01', 'v2-working-boundaries-01', 'v2-working-dashboard-02'],
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    pin = json.loads((OUT / 'review-source-pin.json').read_text())
    for name, expected in pin['paths'].items():
        assert sha((ROOT / name).read_bytes()) == expected['working'], 'SOURCE_DRIFT: ' + name
    data, commands, summaries = {}, {}, {}
    for variant, labels in RUNS.items():
        data[variant], summaries[variant] = {}, []
        for label in labels:
            receipt = json.loads((OUT / (label + '.command.json')).read_text())
            raw = (OUT / (label + '.log')).read_bytes()
            assert receipt['exitCode'] == 0 and receipt['logSha256'] == sha(raw)
            commands[label] = receipt
            for line_number, line in enumerate(raw.decode().splitlines(), 1):
                if not line.startswith('CASE '):
                    continue
                item = json.loads(line[5:])
                data[variant][item['name']] = item
                brief = {'case': item['name'], 'log': label + '.log', 'line': line_number}
                if 'result' in item and isinstance(item['result'], dict):
                    brief.update({'success': item['result'].get('success'), 'reason': item['result'].get('reason'),
                                  'orderAccepted': item['result'].get('orderAccepted')})
                for source in ['before', 'after']:
                    if source in item:
                        brief[source] = {k: item[source].get(k) for k in ['equity', 'available', 'integrity', 'realizedPnL']}
                if 'equity' in item:
                    brief.update({k: item.get(k) for k in ['equity', 'available', 'integrity']})
                if 'plans' in item:
                    brief['plans'] = [{k: p.get(k) for k in ['equity', 'available', 'positionSize']} | {
                        'orderQuantity': p['plan'].get('orderQuantity'), 'sizeUsd': p['plan'].get('sizeUsd')
                    } for p in item['plans']]
                if 'heldExecutionEvidence' in item:
                    brief['heldExecutionEvidence'] = item['heldExecutionEvidence']
                if 'ui' in item:
                    u = item['ui']
                    brief['ui'] = {'headerEquity': u['header']['equity'], 'hero': u['heroText'],
                                   'riskReady': u['risk']['ready'], 'sizeReady': u['size']['ready'],
                                   'aggregate': u['aggregateText'], 'rows': u['rows']}
                summaries[variant].append(brief)
    checks = []

    def check(name, condition):
        checks.append({'name': name, 'satisfied': bool(condition)})
        assert condition, name

    for variant in ['candidate', 'working']:
        d = data[variant]
        for direction in ['long', 'short']:
            for name in ['missing-mark-', 'unrelated-mark-']:
                r = d[name + direction]
                check(variant + ':' + name + direction,
                      r['equity'] is None and r['available'] is None
                      and r['frame']['equity'] is None and r['frame']['unrealizedPnL'] is None
                      and r['positions'][0]['currentPrice'] is None
                      and r['integrity']['status'] == 'untrusted')
            check(variant + ':reload-' + direction,
                  d['reload-' + direction]['equity'] == d['own-mark-' + direction]['equity'])
            for entering in ['long', 'short']:
                stem = f'entry-held-{direction}-new-{entering}-'
                r = d[stem + 'unpriced']
                check(variant + ':' + stem + 'unpriced',
                      r['result']['success'] is False and r['result']['reason'] == 'equity_unavailable'
                      and r['result']['orderAccepted'] is False and r['plans'] == []
                      and len(r['after']['positions']) == 1 and r['pendingEntries'] == [])
                check(variant + ':' + stem + 'priced', d[stem + 'priced']['result']['success'] is True)
            exit_record = d[f'exit-{direction}-while-other-position-unpriced']
            check(variant + ':exit-' + direction,
                  exit_record['before']['equity'] is None and exit_record['result']['success'] is True
                  and len(exit_record['closedTrades']) == 1 and len(exit_record['activeIds']) == 1)
            unknown = d['panel-unknown-state-' + direction]['ui']
            timer = d['panel-unknown-timer-' + direction]['ui']
            tick = d['panel-own-tick-before-state-' + direction]['ui']
            restored = d['panel-restored-' + direction]['ui']
            check(variant + ':panel-unavailable-' + direction,
                  unknown['header']['equity'] is None and unknown['heroText'] == '$--.--'
                  and unknown['risk']['ready'] is False and unknown['size']['ready'] is False
                  and unknown['aggregateText'] == '--'
                  and next(p for p in unknown['rows'] if p['symbol'] == 'MSFT')['currentText'] == '--')
            check(variant + ':panel-timer-' + direction, timer['rows'] == unknown['rows'] and timer['aggregateText'] == '--')
            check(variant + ':panel-own-tick-' + direction,
                  next(p for p in tick['rows'] if p['symbol'] == 'MSFT')['currentText'] == '$49.00'
                  and next(p for p in tick['rows'] if p['symbol'] == 'MSFT')['pnlText'] == '--'
                  and tick['aggregateText'] == '--')
            check(variant + ':panel-restored-' + direction,
                  restored['header']['equity'] == d['panel-restored-' + direction]['backend']['equity']
                  and restored['risk']['ready'] and restored['size']['ready'] and restored['aggregateText'] != '--')
        for wanted in [0, -100]:
            r = d[f'nonpositive-equity-{wanted}']
            check(variant + ':nonpositive-' + str(wanted), r['before']['equity'] == wanted
                  and r['result']['reason'] == 'no_available_capital' and r['plans'] == [])
            check(variant + ':panel-finite-' + str(wanted), d[f'panel-finite-equity-{wanted}']['ui']['header']['equity'] == wanted)
    for direction in ['long', 'short']:
        for entering in ['long', 'short']:
            stem = f'entry-held-{direction}-new-{entering}-'
            check('base:' + stem + 'missing-mark-entry-executes', data['base'][stem + 'unpriced']['result']['success'] is True)
            a, b = data['base'][stem + 'priced'], data['candidate'][stem + 'priced']
            check('candidate:ordinary-sizing-equals-base:' + stem,
                  all(a['plans'][0][k] == b['plans'][0][k] for k in ['equity', 'available', 'positionSize']))
    for variant in RUNS:
        d = data[variant]
        a, b = d['entry-long-current-held-mark'], d['entry-long-future-held-mark']
        check(variant + ':existing-future-mark-size-consequence', a['plans'][0]['plan']['orderQuantity'] == 33
              and b['plans'][0]['plan']['orderQuantity'] == 34 and b['correctiveAccepted'] is False
              and b['heldExecutionEvidence']['reason'] == 'execution_price_in_future')
    report = {'reviewDate': '2026-12-21', 'source': pin,
              'disposition': 'No newly introduced blocking defect reproduced in the bounded missing-symbol-mark equity contract; inherited future-mark trust and consumer cadence limits remain.',
              'caseCountByVariant': {k: len(v) for k, v in data.items()}, 'checks': checks,
              'observations': summaries, 'commands': commands,
              'headAtCompletion': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
              'branchAtCompletion': subprocess.check_output(['git', 'branch', '--show-current'], cwd=ROOT, text=True).strip()}
    (OUT / 'review-results.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'caseCountByVariant': report['caseCountByVariant'], 'checksSatisfied': len(checks),
                      'head': report['headAtCompletion'], 'branch': report['branchAtCompletion']}))


if __name__ == '__main__':
    main()
