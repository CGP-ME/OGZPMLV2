"""Untimed, isolated production replay. Outputs include every child exit and log.

Synthetic settings and candles exist only in the disposable helper snapshot.
The observer delegates every call to the original production implementation.
"""
import base64
import gzip
import hashlib
import io
import json
import math
import os
import subprocess
import sys
import tarfile
from pathlib import Path

ROOT = Path.cwd()
HERE = Path(__file__).resolve().parent
OUT = HERE / 'output'
OUT.mkdir()
pack = json.loads(gzip.decompress(base64.b64decode(
    json.loads((HERE / 'source-pack.json').read_text())['gzipBase64'])))


def restore(files):
    restored = {}
    for name, item in files.items():
        target = ROOT / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(base64.b64decode(item['base64']))
        actual = hashlib.sha256(target.read_bytes()).hexdigest()
        assert actual == item['sha256'], name
        restored[name] = actual
    return restored


(OUT / 'source-restoration.json').write_text(json.dumps({
    'baseHead': pack['baseHead'], 'restoredCommitted': restore(pack['committed']),
    'appliedCandidate': restore(pack['candidate']),
}, indent=2))
base_settings = json.loads((ROOT / 'config/settings.json').read_text())
processes = []


def run(label, command, env=None):
    # Intentionally no timeout: completion and every child status are inspected.
    result = subprocess.run(command, env=env, capture_output=True)
    stdout = OUT / (label + '.stdout')
    stderr = OUT / (label + '.stderr')
    stdout.write_bytes(result.stdout)
    stderr.write_bytes(result.stderr)
    receipt = dict(label=label, command=command, exitCode=result.returncode,
                   stdoutBytes=len(result.stdout), stderrBytes=len(result.stderr))
    processes.append(receipt)
    (OUT / 'processes.json').write_text(json.dumps(processes, indent=2))
    return receipt


for name in pack['candidate']:
    run('syntax-' + Path(name).stem, ['node', '--check', name])

overrides = {
    'strategies.soloFilter': ['RSI'], 'strategies.RSI.regimeMaFilter.enabled': False,
    'strategies.RSI.exitAbove': 99, 'confidence.minTradeConfidence': .1,
    'positionSizing.maxPositionSize': .25,
    'exitContracts.RSI.stopLossPercent': -10, 'exitContracts.RSI.takeProfitPercent': 50,
    'exitContracts.RSI.profitManagement.trail.enabled': False,
    'exitContracts.RSI.profitManagement.tieredExit.enabled': True,
    'exitContracts.RSI.profitManagement.tieredExit.enableMarketAdaptation': False,
    'exitContracts.RSI.profitManagement.tieredExit.profitTiers.tier1': .002,
    'exitContracts.RSI.profitManagement.tieredExit.profitTiers.tier2': .5,
    'exitContracts.RSI.profitManagement.tieredExit.profitTiers.tier3': .7,
    'exitContracts.RSI.profitManagement.tieredExit.profitTiers.final': 1,
    'exitContracts.RSI.profitManagement.tieredExit.tier1ExitFraction': .5,
}
all_frames = ['1m', '5m', '15m', '30m', '1h', '4h', '1d']
durations = dict(zip(all_frames, [60000, 300000, 900000, 1800000, 3600000, 14400000, 86400000]))
cases = sys.argv[1:] or ['base-single', 'single-partial', 'bundle-partial',
    'bundle-forward', 'seven-frames', 'bad-provider', 'missing-stream']
for case in cases:
    work = OUT / case
    work.mkdir()
    source_set = {name: pack['committed'][name] for name in pack['candidate']} if case.startswith('base-') else pack['candidate']
    (work / 'applied-source.json').write_text(json.dumps(restore(source_set), indent=2))
    settings = json.loads(json.dumps(base_settings))
    settings['trai']['enabled'] = False
    settings['trai']['enableBacktest'] = False
    settings['trai']['llm']['enabled'] = False
    settings['tuningProfiles']['definitions']['native-probe'] = dict(
        name='native-probe', launchProfile='backtest-all',
        description='Synthetic isolated native replay; not operator configuration', overrides={})
    settings['features']['enableDynamicSizing'] = False
    settings['positionSizing']['basePositionSize'] = .2
    settings['positionSizing']['maxPositionSize'] = .25
    settings['entryLogic']['sizing']['absoluteCapPercent'] = .25
    settings['exitContracts']['RSI']['minConfidence'] = .1
    if case == 'short-terminal':
        # The matrix writes these contract leaves into its isolated settings;
        # they are not among the narrower worker descriptor override paths.
        settings['exitContracts']['EMASMACrossover']['minConfidence'] = .4
        settings['exitContracts']['EMASMACrossover']['atrMinPercent'] = .1
    if case in ['bundle-partial', 'bundle-forward', 'bad-provider', 'missing-stream', 'cross-frame']:
        settings['orchestrator']['mtfTimeframes'] = ['1m', '15m']
        settings['orchestrator']['entryTimeframes'] = ['15m', '1m'] if case == 'cross-frame' else ['1m', '15m']
    if case.startswith('observation-'):
        settings['orchestrator']['mtfTimeframes'] = ['1m', '15m' if case == 'observation-warmup' else '30m']
        settings['orchestrator']['entryTimeframes'] = ['1m', '15m'] if case == 'observation-warmup' else ['1m']
    (ROOT / 'config/settings.json').write_text(json.dumps(settings, indent=2))
    (work / 'synthetic-settings.json').write_text(json.dumps(settings, indent=2))
    selected_frame = case.split('-')[-1] if case.endswith(('-30m', '-1d')) else '15m'
    single = case in ['base-single', 'single-partial', 'short-terminal'] or case.endswith(('-30m', '-1d'))
    symbols = ['TSLA'] if single or case.startswith('observation-') else ['TSLA', 'MSFT']
    frames = [selected_frame] if single else settings['orchestrator']['mtfTimeframes']
    streams = []
    for symbol in symbols:
        scale = 1 if symbol == 'TSLA' else 2
        closes = [scale * (100 + (i % 2) * .02) for i in range(24)] + [scale * x for x in [99.5, 99.6, 99.7, 99.8, 99.9]]
        if symbol == 'MSFT':
            closes = closes[:-1]
        for frame in frames:
            rows = []
            count = 2 if case == 'seven-frames' else len(closes)
            for i in range(count):
                end = 1736226000000 + i * 86400000 if case == 'seven-frames' else 1736173800000 + (i + 1) * 900000
                if single and selected_frame in ['30m', '1d']:
                    end = 1736173800000 + (i + 1) * durations[frame]
                close = 100 * scale if case == 'seven-frames' else closes[i]
                opened = close if case == 'seven-frames' else closes[max(i - 1, 0)]
                # Later 1m marks exercise a position owned by the 15m strategy.
                if case == 'cross-frame' and frame == '1m':
                    end += 60000
                    if i == 26:
                        close = 99.8 * scale
                rows.append(dict(t=end-durations[frame], etime=end, o=opened,
                    h=max(opened, close)+.3*scale, l=min(opened, close)-.3*scale,
                    c=close, v=1000000, symbol=symbol, timeframe=frame, provider='alpaca', complete=True))
            if case.startswith('observation-') and frame != '1m':
                # Native closes after the last 1m row. The first is nonterminal
                # and breaches the actual RSI exit contract; the next recovers.
                rows = []
                for i, close in enumerate([85, 99.9]):
                    end = 1736173800000 + 30 * 900000 + i * durations[frame]
                    rows.append(dict(t=end-durations[frame], etime=end, o=99.9,
                        h=max(99.9, close)+.3, l=min(99.9, close)-.3,
                        c=close, v=1000000, symbol=symbol, timeframe=frame,
                        provider='alpaca', complete=True))
            if case == 'short-terminal':
                from datetime import datetime, timedelta, timezone
                rows = []
                day = datetime(2026, 11, 2, 14, 30, tzinfo=timezone.utc)
                while len(rows) < 293:
                    if day.weekday() < 5:
                        for slot in range(26):
                            i = len(rows)
                            if i >= 293:
                                break
                            start = int((day + timedelta(minutes=15*slot)).timestamp()*1000)
                            close = 10 + .55*math.sin(i/8) + .002*i
                            opened = rows[-1]['c'] if rows else close
                            rows.append(dict(t=start, etime=start+900000, o=opened,
                                h=max(opened, close)+.06, l=min(opened, close)-.06, c=close,
                                v=10000+73*(i % 17), symbol=symbol, timeframe=frame, provider='alpaca', complete=True))
                    day += timedelta(days=1)
            if case == 'bad-provider' and symbol == 'MSFT' and frame == '15m':
                rows[-1]['provider'] = 'kraken'
            data = work / (symbol + '-' + frame + '.json')
            data.write_text(json.dumps(rows, indent=2))
            streams.append(dict(candleFile=str(data), symbol=symbol, timeframe=frame,
                provider='alpaca', feed='iex', adjustment='all', sessionProfile='extended'))
    data_field = dict(candleFile=streams[0]['candleFile']) if single else dict(
        streams=streams if case == 'bundle-forward' else list(reversed(streams)))
    if case == 'missing-stream':
        data_field['streams'].pop()
    identity = dict(broker='alpaca', assetClass='stocks', tradingPair=symbols[0],
                    candleTimeframe=selected_frame if single else '1m' if case.startswith('observation-') else '15m', symbols=symbols)
    case_overrides = overrides if case != 'short-terminal' else {
        'strategies.soloFilter': ['EMASMACrossover'],
        'confidence.minTradeConfidence': .4,
        'filters.atrEnabled': True,
        'filters.atrMinPercent': .1,
        'exitContracts.EMASMACrossover.stopLossPercent': -1,
    }
    descriptor = dict(schemaVersion=1, launchProfile='backtest-all', identity=identity,
        data=data_field, report=dict(tag='native-'+case, outputDir=str(work/'reports')),
        state=dict(stateFile=str(work/'state.json'), dataDir=str(work/'data'), freshStart=True),
        services=dict(dashboard=False, notifications=False, sentry=False, webhookOrders=False),
        tuningProfile='native-probe', feeProfile='ttp_real', overrides=case_overrides)
    d = work / 'descriptor.json'
    d.write_text(json.dumps(descriptor, indent=2))
    e = work / 'synthetic.env'
    e.write_text('ALPACA_API_KEY=synthetic-native\nALPACA_API_SECRET=synthetic-native\n')
    env = dict(os.environ, BACKTEST_RUN_DESCRIPTOR_PATH=str(d), DOTENV_CONFIG_PATH=str(e))
    run('descriptor-'+case, ['node', str(HERE/'descriptor.cjs'), str(d)], env)
    run(case, ['node', '--require', str(HERE/'observe.cjs'), 'run-empire-v2.js'], env)

buffer = io.BytesIO()
with tarfile.open(fileobj=buffer, mode='w:gz') as archive:
    archive.add(OUT, arcname='output')
print('NATIVE_ARTIFACT=' + base64.b64encode(buffer.getvalue()).decode())
print(json.dumps(processes))
