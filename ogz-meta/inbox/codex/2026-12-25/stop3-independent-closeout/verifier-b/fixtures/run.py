#!/usr/bin/env python3
"""Host receipt capture only; every target command runs through test-isolated.py."""
import argparse, datetime, hashlib, json, pathlib, subprocess, time

ROOT = pathlib.Path('/opt/ogzprime/OGZPMLV2')
PACKET = ROOT / 'ogz-meta/inbox/codex/2026-12-25/stop3-independent-closeout/verifier-b'
IDENTITY = str((PACKET / 'fixtures/identity.cjs').relative_to(ROOT))
PIN = '3b751e40ca8ecd6a5bea2c12bbc562268f12067f'

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True).strip()

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

p = argparse.ArgumentParser()
p.add_argument('label')
p.add_argument('--fixture', action='append', default=[])
p.add_argument('--source', action='append', default=[])
p.add_argument('command', nargs=argparse.REMAINDER)
a = p.parse_args()
command = a.command[1:] if a.command[:1] == ['--'] else a.command
assert a.label and '/' not in a.label and '..' not in a.label
assert command
assert git('rev-parse', 'HEAD') == PIN
assert git('status', '--porcelain', '--untracked-files=no') == ''
out = PACKET / 'runs' / a.label
out.mkdir(parents=True, exist_ok=False)
fixtures = list(dict.fromkeys([IDENTITY] + a.fixture))
cmd = ['python3', 'scripts/test-isolated.py']
for f in fixtures:
    cmd += ['--fixture', f]
if command[0] == 'node': command = ['node', '--require', './' + IDENTITY] + command[1:]
cmd += ['--'] + command
before = {s: digest(ROOT/s) for s in a.source}
receipt = {'label':a.label, 'startedUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'head':PIN, 'tree':git('rev-parse','HEAD^{tree}'), 'branch':git('branch','--show-current'),
           'command':cmd, 'fixtures':{f:digest(ROOT/f) for f in fixtures}, 'sourceBefore':before}
started=time.monotonic()
with (out/'stdout.log').open('wb') as stdout, (out/'stderr.log').open('wb') as stderr:
    result=subprocess.run(cmd,cwd=ROOT,stdout=stdout,stderr=stderr)
receipt.update(exitCode=result.returncode,seconds=time.monotonic()-started,
               endedUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),
               sourceAfter={s:digest(ROOT/s) for s in a.source}, headAfter=git('rev-parse','HEAD'),
               trackedStatusAfter=git('status','--porcelain','--untracked-files=no'))
for name in ['stdout.log','stderr.log']:
    q=out/name
    receipt[name]={'sha256':digest(q),'bytes':q.stat().st_size}
prefix='VERIFIER_B_LOADED_SOURCE '
loaded=[]
for line in (out/'stdout.log').read_text(errors='replace').splitlines():
    if line.startswith(prefix): loaded.append(json.loads(line[len(prefix):]))
receipt['loadedSourceRecords']=loaded
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps({'label':a.label,'exitCode':result.returncode,'seconds':receipt['seconds'],
                  'receipt':str((out/'receipt.json').relative_to(ROOT)),
                  'stdoutBytes':receipt['stdout.log']['bytes'],'stderrBytes':receipt['stderr.log']['bytes'],
                  'loadedSourceRecords':len(loaded)}))
raise SystemExit(result.returncode)
