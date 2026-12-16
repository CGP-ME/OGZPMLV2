Run from `/opt/ogzprime/OGZPMLV2` only after obtaining the parent's serialized helper slot. This is the same source-pinning and mandatory isolation mechanism used for the recorded runs. Git source bytes are held in memory and streamed into the disposable helper; none are written to the host production checkout or retained in this packet. The replay filename below preserves the original receipts.

```bash
python3 - <<'PY'
import base64, hashlib, importlib.util, json, pathlib, subprocess

root = pathlib.Path.cwd()
packet = root / 'ogz-meta/inbox/codex/2026-12-16/regime-input-independent-review'
fixture = 'ogz-meta/inbox/codex/2026-12-16/regime-input-independent-review/fixtures/probe.cjs'
tree = '9bf6668d386c1fb5ee9c39b11b0311a1961f7911'
identity = json.loads((packet / 'source-identity.json').read_text())
assert hashlib.sha256((root / fixture).read_bytes()).hexdigest() == identity['fixtureSha256']
spec = importlib.util.spec_from_file_location('isolation', root / 'scripts/test-isolated.py')
isolation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(isolation)
manifest, overlay = {}, {}
for row in subprocess.check_output(['git', 'ls-tree', '-r', '-z', tree]).split(b'\0'):
    if not row:
        continue
    metadata, name = row.split(b'\t')
    name = name.decode()
    mode, kind, blob = metadata.decode().split()
    if kind != 'blob' or not isolation.eligible(pathlib.Path(name)):
        continue
    manifest[name] = blob
    source = root / name
    current = source.read_bytes() if source.is_file() else None
    actual = hashlib.sha1(b'blob ' + str(len(current)).encode() + b'\0' + current).hexdigest() if current is not None else None
    if actual != blob:
        overlay[name] = base64.b64encode(subprocess.check_output(['git', 'show', f'{tree}:{name}'])).decode()
assert manifest == identity['sourceBlobs']
tracked = subprocess.check_output(['git', 'ls-files', '-z']).decode().split('\0')
absent = [name for name in tracked if name and isolation.eligible(pathlib.Path(name)) and name not in manifest]
payload = {'tree': tree, 'manifest': manifest, 'overlay': overlay, 'absent': absent}
command = ['python3', 'scripts/test-isolated.py', '--fixture', fixture, '--', 'node', fixture]
with (packet / 'replay.raw.log').open('w') as output:
    run = subprocess.run(command, input=json.dumps(payload), text=True,
                         stdout=output, stderr=subprocess.STDOUT, cwd=root)
print(json.dumps({'exitCode': run.returncode, 'log': str(packet / 'replay.raw.log')}))
raise SystemExit(run.returncode)
PY
```

Read the complete `REGIME_REVIEW_RESULT` JSON in the log and all preceding output; process exit alone is not a behavior conclusion. The expected recorded result is 32 passed and zero failed. The fixture's frame lookup is a data provider; full orchestration, broker fills and disk restart remain outside its dynamic coverage. Release the helper slot immediately when the process exits.
