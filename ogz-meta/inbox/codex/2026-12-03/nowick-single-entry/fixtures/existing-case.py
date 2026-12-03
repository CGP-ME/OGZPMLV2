from pathlib import Path
import base64, hashlib, json, os, subprocess, sys

assert Path('/run/ogz-helper-isolation.json').is_file(), 'mandatory isolation absent'
root = Path(__file__).resolve().parent
source = json.loads((root / 'source.json').read_text())
for name, data in source['restoreBase'].items():
    Path(name).write_bytes(base64.b64decode(data))
for name, data in json.loads((root / 'concurrent-base.json').read_text()).items():
    Path(name).write_bytes(base64.b64decode(data))
for name, data in source['candidate'].items():
    Path(name).write_bytes(base64.b64decode(data))
update = json.loads((root / 'case-update.json').read_text())
Path(update['path']).write_bytes(base64.b64decode(update['contentBase64']))
expected = dict(source['candidateHashes'])
expected[update['path']] = update['sha256']
for name, digest in expected.items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest, name
print('SOURCE_VERIFIED ' + json.dumps({'files': len(expected), 'base': source['baseHead'], 'laterTestOnlyCorrection': update['path'], 'sha256': update['sha256']}), flush=True)
command = ['node', 'node_modules/jest/bin/jest.js', '--runInBand', '--runTestsByPath',
           'test/trading-loop-trace-spine.test.js', '--testNamePattern',
           '^TradingLoop trace spine executes one NoWick entry handoff with ordinary sizing$']
credentials = root / 'existing-case-synthetic.env'
credentials.write_text('ALPACA_API_KEY=isolated-synthetic-key\nALPACA_API_SECRET=isolated-synthetic-secret\nKRAKEN_API_KEY=isolated-synthetic-key\nKRAKEN_API_SECRET=isolated-synthetic-secret\nWEBSOCKET_AUTH_TOKEN=isolated-synthetic-token\n')
environment = dict(os.environ)
environment['DOTENV_CONFIG_PATH'] = str(credentials)
result = subprocess.run(command, capture_output=True, text=True, env=environment)
print(result.stdout, end='', flush=True)
print(result.stderr, end='', file=sys.stderr, flush=True)
print('EXISTING_CASE_EXIT ' + str(result.returncode), flush=True)
sys.exit(result.returncode)
