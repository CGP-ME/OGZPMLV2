from pathlib import Path
import subprocess, sys, hashlib, json, datetime, os

root = Path('/opt/ogzprime/OGZPMLV2')
base = Path(__file__).resolve().parent
label = sys.argv[1]
fixtures = sys.argv[2].split(',')
command = ['python3', 'scripts/test-isolated.py']
for fixture in fixtures:
    command.extend(['--fixture', fixture])
command.extend(['--', *sys.argv[3:]])
outdir = base / 'diagnostics'
outdir.mkdir(exist_ok=True)
meta_path = outdir / f'{label}.receipt.json'
if meta_path.exists():
    raise SystemExit('Refusing to overwrite an existing diagnostic receipt')
def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
env = dict(os.environ, GIT_OPTIONAL_LOCKS='0')
sources = sorted(set(row['path'] for row in map(json.loads, (base/'READ-MANIFEST.jsonl').read_text().splitlines())))
receipt = {'label': label, 'started': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'command': command, 'cwd': str(root),
           'head': subprocess.check_output(['git','rev-parse','HEAD'],text=True,env=env).strip(),
           'fixtures': {name: sha(root/name) for name in fixtures},
           'source_sha256': {name: sha(root/name) for name in sources},
           'stubs': [], 'environment': 'isolation launcher clears supervisor and sandbox environment'}
meta_path.write_text(json.dumps(receipt,indent=2)+'\n')
stdout_path = outdir/f'{label}.stdout.log'
stderr_path = outdir/f'{label}.stderr.log'
with stdout_path.open('wb') as out, stderr_path.open('wb') as err:
    result = subprocess.run(command,cwd=root,stdout=out,stderr=err)
receipt.update({'finished':datetime.datetime.now(datetime.timezone.utc).isoformat(), 'exit_status':result.returncode,
                'stdout':str(stdout_path.relative_to(root)), 'stdout_sha256':sha(stdout_path),
                'stderr':str(stderr_path.relative_to(root)), 'stderr_sha256':sha(stderr_path)})
meta_path.write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps({'label':label,'exit_status':result.returncode,'stdout_bytes':stdout_path.stat().st_size,
                  'stderr_bytes':stderr_path.stat().st_size,'receipt':str(meta_path)}))
sys.exit(result.returncode)
