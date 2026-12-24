"""Rebuild only this review's ignored source bundle from the immutable base."""
from pathlib import Path
import base64
import gzip
import hashlib
import json
import subprocess

packet = Path(__file__).resolve().parent
root = packet.parents[4]
pin = json.loads((packet / 'fixtures/source-pin.json').read_text())
files = {}
for relative, expected in pin['baseHashes'].items():
    data = subprocess.check_output(['git', 'show', pin['baseHead'] + ':' + relative], cwd=root)
    assert hashlib.sha256(data).hexdigest() == expected, relative
    files[relative] = data.decode()
compressed = gzip.compress(json.dumps(files).encode(), mtime=0)
bundle = (json.dumps({'gzipBase64': base64.b64encode(compressed).decode()}) + '\n').encode()
assert hashlib.sha256(bundle).hexdigest() == pin['sourceBundleSha256']
target = packet / 'fixtures/source.json'
if target.exists():
    assert target.read_bytes() == bundle
else:
    target.write_bytes(bundle)
print(json.dumps({'sourceCount': len(files), 'sha256': hashlib.sha256(bundle).hexdigest(), 'baseHead': pin['baseHead']}))
