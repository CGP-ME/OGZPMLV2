#!/usr/bin/env python3
"""Restore exact source only inside the mandatory helper namespaces."""
import base64
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

root = Path.cwd()
marker = json.loads(Path('/run/ogz-helper-isolation.json').read_text())
assert all(os.readlink('/proc/self/ns/' + name) != value
           for name, value in marker['hostNamespaces'].items()), 'isolated namespaces required'
variant = json.loads(Path(sys.argv[1]).read_text())[sys.argv[2]]
for path, encoded in variant['overrides'].items():
    target = root / path
    assert target.resolve().is_relative_to(root)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(base64.b64decode(encoded))
assert not [path for path, value in variant['hashes'].items()
            if hashlib.sha256((root / path).read_bytes()).hexdigest() != value]
print('SOURCE_VARIANT ' + json.dumps({'variant': sys.argv[2], 'ref': variant['ref'],
                                     'verifiedFiles': len(variant['hashes'])}), flush=True)
raise SystemExit(subprocess.call(sys.argv[3:]))
