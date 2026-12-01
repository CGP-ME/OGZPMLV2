"""Execute only inside the mandatory helper isolation boundary."""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys
import tempfile

root = Path.cwd()
marker = json.loads(Path('/run/ogz-helper-isolation.json').read_text())
assert all(os.readlink('/proc/self/ns/' + name) != value
           for name, value in marker['hostNamespaces'].items())
payload = json.load(sys.stdin)
for name, data in payload['sourceOverrides'].items():
    path = Path(name)
    assert not path.is_absolute() and '..' not in path.parts
    (root / path).write_text(data)
actual = {name: hashlib.sha256((root / name).read_bytes()).hexdigest()
          for name in payload['sourceOverrides']}
assert actual == payload['sourceHashes']
print('SOURCE_RESTORATION ' + json.dumps({'sourceRef': payload['sourceRef'], 'hashes': actual}), flush=True)

work = Path(tempfile.mkdtemp(prefix='zero-duration-independent-'))
data = work / 'alpaca-TSLA-15m-synthetic.json'
data.write_text(json.dumps([{'timestamp': 1793630400000, 'open': 100, 'high': 101,
                             'low': 99, 'close': 100, 'volume': 10000,
                             'symbol': 'TSLA', 'timeframe': '15m'}]))
descriptor = {
    'schemaVersion': 1, 'launchProfile': 'backtest-all',
    'identity': {'broker': 'alpaca', 'assetClass': 'stocks', 'tradingPair': 'TSLA',
                 'symbols': ['TSLA'], 'candleTimeframe': '15m'},
    'data': {'candleFile': str(data)},
    'report': {'tag': 'zero-duration-independent', 'outputDir': str(work / 'reports')},
    'state': {'stateFile': str(work / 'state/state.json'), 'dataDir': str(work / 'state'), 'freshStart': True},
    'services': {'dashboard': False, 'notifications': False, 'sentry': False, 'webhookOrders': False},
    'feeProfile': 'ttp_real', 'overrides': {'trai.enabled': False},
}
descriptor_path = work / 'run.json'
descriptor_path.write_text(json.dumps(descriptor))
env_path = work / 'offline.env'
env_path.write_text('ALPACA_API_KEY=synthetic-unusable\nALPACA_API_SECRET=synthetic-unusable\n')
env = dict(os.environ, BACKTEST_RUN_DESCRIPTOR_PATH=str(descriptor_path),
           DOTENV_CONFIG_PATH=str(env_path), ZERO_REVIEW_VARIANT=payload['variant'])
print('SYNTHETIC_DESCRIPTOR ' + json.dumps(descriptor), flush=True)
run = subprocess.run(['node', '-r', 'dotenv/config', str(Path(__file__).with_name('actual-outcome-chain.cjs'))], env=env)
raise SystemExit(run.returncode)
