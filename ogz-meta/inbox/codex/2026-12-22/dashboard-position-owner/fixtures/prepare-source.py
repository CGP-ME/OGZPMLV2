"""Recreate private pinned-source fixtures; never alter the checkout or runtime."""
from pathlib import Path
import base64
import gzip
import hashlib
import json
import subprocess
import sys

packet = Path(__file__).resolve().parents[1]
root = Path.cwd()
pin = json.loads((packet / 'review-source-pin.json').read_text())
candidate = sys.argv[1] if len(sys.argv) > 1 else pin['candidate']
hashes = json.loads(gzip.decompress((packet / 'source-hashes.json.gz').read_bytes()))
payload = {}
for variant, manifest in hashes.items():
    overrides = {}
    for name, expected in manifest.items():
        ref = candidate if variant == 'candidate' and name in pin['paths'] else pin['base']
        body = subprocess.check_output(['git', 'show', ref + ':' + name], cwd=root)
        assert hashlib.sha256(body).hexdigest() == expected, (variant, name, 'source mismatch')
        path = root / name
        if not path.exists() or path.read_bytes() != body:
            overrides[name] = base64.b64encode(body).decode()
    payload[variant] = {'hashes': manifest, 'overrides': overrides}
target = packet / 'private/fixtures/source-variants.json'
target.parent.mkdir(parents=True, exist_ok=True)
target.parent.chmod(0o700)
target.write_text(json.dumps(payload) + '\n')
target.chmod(0o600)
print(json.dumps({key: {'verifiedFiles': len(value['hashes']),
                       'overriddenFiles': len(value['overrides'])}
                  for key, value in payload.items()}))
