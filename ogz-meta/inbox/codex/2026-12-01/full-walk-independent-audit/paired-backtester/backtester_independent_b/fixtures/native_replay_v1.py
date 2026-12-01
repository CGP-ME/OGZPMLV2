"""Synthetic observations of unmodified production entry points; no broker/model mocks."""
from pathlib import Path
import base64
import hashlib
import json
import math
import os
import runpy
import subprocess

ROOT = Path.cwd()
WORK = Path('/tmp/backtester-independent-b-v1')
WORK.mkdir()
settings = json.loads((ROOT / 'config/settings.json').read_text())
key_names = ['ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET', settings['trai']['llm']['apiKeyEnv']]
env_file = WORK / 'synthetic-constructor-inputs.env'
env_file.write_text(''.join(f'{key}=synthetic-offline-unusable\n' for key in key_names))
identity = dict(broker='alpaca', assetClass='stocks', tradingPair='TSLA', symbols=['TSLA'], candleTimeframe='15m')

def replay(name, candles):
    folder = WORK / name
    folder.mkdir()
    data = folder / 'tsla-15m-synthetic.json'
    data.write_text(json.dumps(candles))
    descriptor = dict(schemaVersion=1, launchProfile='backtest-all', identity=identity,
        data=dict(candleFile=str(data)), report=dict(tag=name, outputDir=str(folder / 'reports')),
        state=dict(stateFile=str(folder / 'state/account.json'), dataDir=str(folder / 'state'), freshStart=True),
        services=dict(dashboard=False, notifications=False, sentry=False, webhookOrders=False),
        feeProfile='zero', overrides={})
    desc = folder / 'descriptor.json'
    desc.write_text(json.dumps(descriptor))
    env = dict(os.environ, BACKTEST_RUN_DESCRIPTOR_PATH=str(desc), DOTENV_CONFIG_PATH=str(env_file))
    command = ['node', 'run-empire-v2.js']
    result = subprocess.run(command, cwd=ROOT, env=env, text=True, capture_output=True)
    (folder/'runner.stdout').write_text(result.stdout)
    (folder/'runner.stderr').write_text(result.stderr)
    (folder/'command.json').write_text(json.dumps(dict(command=command, exitCode=result.returncode,
        synthetic=True, modelResponsesMocked=False, credentials='inert constructor strings in isolated network namespace'),indent=2))
    reports = list((folder/'reports').rglob('report-*.json'))
    return dict(name=name, exitCode=result.returncode, reports=[str(p.relative_to(WORK)) for p in reports], candles=len(candles))

start = 1736173800000  # Explicit synthetic historical epoch milliseconds.
candles = []
for i in range(360):
    opening = 100 + 3 * math.sin(i * .23) + .008 * i
    close = 100 + 3 * math.sin((i + 1) * .23) + .008 * (i + 1)
    candles.append(dict(timestamp=start+i*900000, open=opening, high=max(opening,close)+.45,
                        low=min(opening,close)-.45, close=close, volume=100000,
                        symbol='TSLA', timeframe='15m', complete=True))
observations = [replay('ordinary-360', candles)]
invalid = [dict(timestamp=start, open=100, high=101, low=99, close=100, volume=100000,
                symbol='NVDA', timeframe='1m', complete=False),
           dict(timestamp=start, open=100, high=102, low=99, close=101, volume=100000,
                symbol='NVDA', timeframe='1m', complete=False),
           dict(timestamp=start+900000, open=100, high=101, low=99, close=0, volume=100000,
                symbol='NVDA', timeframe='1m', complete=False)]
observations.append(replay('invalid-payload-3', invalid))
matrix = runpy.run_path(str(ROOT/'tools/backtest-matrix.py'))
validation = matrix['validate_candles'](invalid, identity)
(WORK/'python-validation.json').write_text(json.dumps(validation,indent=2))
cli = ['node','tools/matrix-sweep.js','--conf','--solo=NoWickImbalance','--fee-profile=zero',
       '--data='+str(WORK/'ordinary-360/tsla-15m-synthetic.json')]
result = subprocess.run(cli, cwd=ROOT, env=dict(os.environ,DOTENV_CONFIG_PATH=str(env_file)), text=True,capture_output=True)
(WORK/'nowick-cli.stdout').write_text(result.stdout)
(WORK/'nowick-cli.stderr').write_text(result.stderr)
(WORK/'nowick-cli-command.json').write_text(json.dumps(dict(command=cli,exitCode=result.returncode),indent=2))
(WORK/'observations.json').write_text(json.dumps(observations,indent=2))
for file in sorted(WORK.rglob('*')):
    if not file.is_file(): continue
    raw=file.read_bytes()
    print('SYNTHETIC_ARTIFACT '+json.dumps(dict(path=str(file.relative_to(WORK)),sha256=hashlib.sha256(raw).hexdigest(),base64=base64.b64encode(raw).decode())))
