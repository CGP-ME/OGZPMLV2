import base64, hashlib, json, os, pathlib, subprocess, sys
root=pathlib.Path.cwd()
marker=json.loads(pathlib.Path('/run/ogz-helper-isolation.json').read_text())
assert all(os.readlink('/proc/self/ns/'+n)!=v for n,v in marker['hostNamespaces'].items()), 'isolation required'
payload=json.loads(pathlib.Path(sys.argv[1]).read_text())[sys.argv[2]]
for path, content in payload['overrides'].items():
    target=root/path
    assert target.resolve().is_relative_to(root)
    target.write_bytes(base64.b64decode(content))
mismatches=[p for p,h in payload['hashes'].items() if hashlib.sha256((root/p).read_bytes()).hexdigest()!=h]
assert not mismatches, mismatches
print('SOURCE_VARIANT '+json.dumps({'variant':sys.argv[2], 'verifiedFiles':len(payload['hashes']), 'overriddenFiles':sorted(payload['overrides'])}), flush=True)
raise SystemExit(subprocess.call(sys.argv[3:]))
