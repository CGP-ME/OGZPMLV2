#!/usr/bin/env python3
"""Create a source-only payload from pinned Git objects; no index/worktree mutation."""
import base64
import hashlib
import json
from pathlib import Path
import runpy
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[6]
OUT = Path(__file__).resolve().parents[1]
REFS = {
    'base': 'c652b6e95458336dffddf9153fc762eeb2b70efa',
    'candidate': '276327f74f4d745b55cff9b2e7cf42638b23b994',
}


def git(*args):
    return subprocess.check_output(['git', '-C', str(ROOT), *args])


launcher = ROOT / 'scripts/test-isolated.py'
assert launcher.read_bytes() == git('show', REFS['base'] + ':scripts/test-isolated.py')
eligible = runpy.run_path(str(launcher))['eligible']
payload = {}
manifest = {'refs': REFS, 'sourceSelection': 'Exact pinned tree files accepted by unchanged test-isolated.py eligible()', 'variants': {}}
for name, ref in REFS.items():
    rows = git('ls-tree', '-r', '-z', REFS['base']).split(b'\0')
    files = []
    for row in rows:
        if not row:
            continue
        meta, path = row.split(b'\t', 1)
        mode, kind, oid = meta.decode().split()
        path = path.decode()
        if kind == 'blob' and mode != '120000' and eligible(Path(path)):
            files.append(path)
    contents = {path: git('show', ((sys.argv[1] if len(sys.argv) > 1 else REFS['candidate']) if name == 'candidate' and path == 'core/StrategyOrchestrator.js' else REFS['base']) + ':' + path) for path in sorted(files)}
    hashes = {path: hashlib.sha256(data).hexdigest() for path, data in contents.items()}
    payload[name] = {'ref': ref, 'hashes': hashes,
                     'overrides': {path: base64.b64encode(data).decode() for path, data in contents.items()}}
    manifest['variants'][name] = {'fileCount': len(files), 'hashes': hashes}
destination = OUT / 'fixtures/source-variants.json'
destination.write_text(json.dumps(payload, sort_keys=True, separators=(',', ':')))
manifest['payloadSha256'] = hashlib.sha256(destination.read_bytes()).hexdigest()
manifest['payloadBytes'] = destination.stat().st_size
manifest['launcherSha256'] = hashlib.sha256(launcher.read_bytes()).hexdigest()
(OUT / 'source-manifest.json').write_text(json.dumps(manifest, indent=2, sort_keys=True) + '\n')
print(json.dumps({'refs': REFS, 'files': {k: v['fileCount'] for k, v in manifest['variants'].items()},
                  'payloadSha256': manifest['payloadSha256'], 'payloadBytes': manifest['payloadBytes']}))
