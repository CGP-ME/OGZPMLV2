"""Actual bot replay with a natural final-bar entry and terminal close.

Run through test-isolated.py only. Source blobs arrive through stdin and are
restored only in its disposable snapshot. All inputs and credentials are inert.
"""
import hashlib
import json
import math
import os
from pathlib import Path
import subprocess
import sys

payload = json.load(sys.stdin)
for name, content in payload['sourceOverrides'].items():
    target = Path(name)
    assert not target.is_absolute() and '..' not in target.parts
    assert target.suffix in ('.js', '.json', '.py')
    target.write_text(content)
print('PINNED_SOURCE ' + json.dumps({
    'source': payload['source'],
    'hashes': {name: hashlib.sha256(Path(name).read_bytes()).hexdigest()
               for name in payload['sourceOverrides']},
}))
folder = Path('/tmp/native-zero-duration')
folder.mkdir()
settings = json.loads(Path('config/settings.json').read_text())
inert = folder / 'inert.env'
inert.write_text(''.join(f'{key}=synthetic-offline-unusable\n' for key in [
    'ALPACA_API_KEY', 'ALPACA_API_SECRET', 'KRAKEN_API_KEY', 'KRAKEN_API_SECRET',
    settings['trai']['llm']['apiKeyEnv'],
]))
candles = []
for i in range(360):
    opening = 100 + 3 * math.sin(i * .23) + .008 * i
    close = 100 + 3 * math.sin((i + 1) * .23) + .008 * (i + 1)
    candles.append(dict(timestamp=1736173800000 + i * 900000,
                        open=opening, high=max(opening, close) + .45,
                        low=min(opening, close) - .45, close=close,
                        volume=100000, symbol='TSLA', timeframe='15m', complete=True))
data = folder / 'tsla-15m-synthetic.json'
data.write_text(json.dumps(candles))
descriptor = dict(schemaVersion=1, launchProfile='backtest-all',
    identity=dict(broker='alpaca', assetClass='stocks', tradingPair='TSLA',
                  symbols=['TSLA'], candleTimeframe='15m'),
    data=dict(candleFile=str(data)),
    report=dict(tag='zero-duration-proof', outputDir=str(folder / 'reports')),
    state=dict(stateFile=str(folder / 'state/account.json'), dataDir=str(folder / 'state'), freshStart=True),
    services=dict(dashboard=False, notifications=False, sentry=False, webhookOrders=False),
    feeProfile='ttp_real', overrides={})
desc = folder / 'descriptor.json'
desc.write_text(json.dumps(descriptor))
child = subprocess.run(['node', 'run-empire-v2.js'], text=True, capture_output=True,
    env=dict(os.environ, BACKTEST_RUN_DESCRIPTOR_PATH=str(desc), DOTENV_CONFIG_PATH=str(inert)))
reports = [json.loads(p.read_text()) for p in (folder / 'reports').rglob('report-*.json')]
print('ZERO_DURATION_RESULT ' + json.dumps(dict(
    exitCode=child.returncode, stdout=child.stdout, stderr=child.stderr,
    reports=reports, descriptor=descriptor, inputSha256=hashlib.sha256(data.read_bytes()).hexdigest())))
