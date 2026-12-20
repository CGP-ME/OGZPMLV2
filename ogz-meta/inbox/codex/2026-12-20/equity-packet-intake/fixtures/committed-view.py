"""Restore the pinned committed view only inside mandatory disposable isolation."""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys

subprocess.run(['node', '-e', 'require("./test/helpers/require-isolation.cjs")()'], check=True)
packet = json.loads(Path(__file__).with_name('source-view-private.json').read_text())
for name, digest in packet['workingHashes'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest, name + ' source drift'
subprocess.run(['git', 'apply', '--reverse', '--check', '-'], input=packet['patch'], text=True, check=True)
subprocess.run(['git', 'apply', '--reverse', '-'], input=packet['patch'], text=True, check=True)
for name, digest in packet['committedHashes'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest, name + ' committed mismatch'
pin_path = Path(__file__).with_name('source-pin.json')
pin = json.loads(pin_path.read_text())
pin['workingHashes'] = {name: packet['committedHashes'][name] for name in pin['workingHashes']}
pin_path.write_text(json.dumps(pin))
print('PINNED_COMMITTED_SOURCE ' + json.dumps({'head': packet['head'], 'files': len(packet['committedHashes'])}), flush=True)
os.execvp(sys.argv[1], sys.argv[1:])
