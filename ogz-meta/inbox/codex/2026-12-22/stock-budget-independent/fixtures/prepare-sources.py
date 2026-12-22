"""Regenerate the exact synthetic-helper source payload from Git objects only."""
from pathlib import Path
import base64
import hashlib
import json
import gzip
import subprocess
import sys

root = Path.cwd()
packet = root / 'ogz-meta/inbox/codex/2026-12-22/stock-budget-delivery'
original = json.loads(gzip.decompress((packet / 'source-hashes.json.gz').read_bytes()))
changed = json.loads((packet / 'review-source-pin.json').read_text())['paths']
refs = {'base': 'c652b6e95458336dffddf9153fc762eeb2b70efa',
        'candidate': sys.argv[1] if len(sys.argv) > 1 else '407ef2504f5a63d991c6297d3607582600668bb8'}
out = {}
for name, ref in refs.items():
    payload = {'sourceRef': ref, 'hashes': {}, 'overrides': {}}
    for path, expected in original[name].items():
        source = ref if name == 'candidate' and path in changed else refs['base']
        content = subprocess.check_output(['git', 'show', source + ':' + path])
        digest = hashlib.sha256(content).hexdigest()
        assert digest == expected, path
        payload['hashes'][path] = digest
        payload['overrides'][path] = base64.b64encode(content).decode()
    out[name] = payload
target = Path(__file__).resolve().parent / 'exact-source-variants.json'
target.write_text(json.dumps(out))
print(json.dumps({'path': str(target), 'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                  'filesPerVariant': {name: len(value['hashes']) for name, value in out.items()}}))
