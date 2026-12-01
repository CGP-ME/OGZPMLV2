"""Restore committed source and the supplied candidate only inside test-isolated."""
from pathlib import Path
import hashlib, json, subprocess, sys, os
root=Path.cwd(); here=Path(__file__).resolve().parent
marker=json.loads(Path('/run/ogz-helper-isolation.json').read_text())
assert all(os.readlink('/proc/self/ns/'+name)!=value for name,value in marker['hostNamespaces'].items()), 'mandatory separate namespaces'
payload=json.load(sys.stdin)
for name,content in payload['sourceOverrides'].items():
    rel=Path(name)
    assert not rel.is_absolute() and '..' not in rel.parts
    assert rel.parts[0] in ('core','config','foundation','modules','test','trai_brain') or name in ('run-empire-v2.js','ogzprime-ssl-server.js')
    (root/rel).write_text(content)
actual={name:hashlib.sha256((root/name).read_bytes()).hexdigest() for name in payload['sourceOverrides']}
assert actual==payload['sourceOverrideHashes']
print('SOURCE_RESTORATION '+json.dumps({'baseRef':payload['baseRef'],'variant':payload['variant'],'terminalTree':payload.get('terminalTree'),'files':actual}),flush=True)
for name in ('core/OrderExecutor.js','core/BacktestRecorder.js'):
    subprocess.run(['node','--check',name],check=True)
if payload['scenario']=='existing-tests':
    names=['test/backtest-recorder-scope.test.js','test/fee-model.test.js','test/position-effect-trace-contract.test.js']
    command=['node','node_modules/jest/bin/jest.js','--runInBand','--runTestsByPath',*names]
    print('EXISTING_TEST_COMMAND '+json.dumps(command),flush=True)
    sys.exit(subprocess.run(command).returncode)
if payload['scenario']=='components':
    run=subprocess.run(['node',str(here/'fees-component-v1.cjs')],text=True)
    sys.exit(run.returncode)
import runpy
os.environ['FEE_PROOF_BARS']=str(payload['bars'])
runpy.run_path(str(here/'natural-partials-v1.py'),run_name='__main__')
