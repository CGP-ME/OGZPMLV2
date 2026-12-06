#!/usr/bin/env python3
"""Package public Git source for the isolated before/after receipt fixture."""
import argparse
import hashlib
import json
from pathlib import Path
import runpy
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('base')
parser.add_argument('candidate')
args = parser.parse_args()
eligible = runpy.run_path('scripts/test-isolated.py', run_name='source_rules')['eligible']
variants = {}
for phase, ref in [('base', args.base), ('candidate', args.candidate)]:
    tree = subprocess.check_output(['git', 'rev-parse', ref + '^{tree}'], text=True).strip()
    names = subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', tree], text=True).splitlines()
    paths, overlay = {}, {}
    for name in names:
        if not eligible(Path(name)):
            continue
        body = subprocess.check_output(['git', 'show', tree + ':' + name])
        paths[name] = hashlib.sha256(body).hexdigest()
        if not Path(name).exists() or Path(name).read_bytes() != body:
            overlay[name] = body.decode()
    variants[phase] = {'tree': tree, 'phase': 'before' if phase == 'base' else 'candidate-delivery',
                       'paths': paths, 'overlay': overlay}
    print(f'{phase}: {tree}, {len(paths)} source hashes, {len(overlay)} source overlays')
destination = Path(__file__).with_name('delivery-sources.json')
destination.write_text(json.dumps(variants) + '\n')
print(destination)
