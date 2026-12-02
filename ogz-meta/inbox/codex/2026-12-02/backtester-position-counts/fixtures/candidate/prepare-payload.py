"""Recreate the recorded Git-source fixture without storing duplicate source files."""
import json
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = Path(__file__).resolve().parents[7]
BASE = 'ca0ac40a8cde9abee98c8627c9a627412376e18a'
TREE = 'd1fc5926d01fd1c57afd04d514f92c9771903d3e'
manifest = json.loads((HERE / 'source-manifest.json').read_text())
paths = manifest['inheritedChangedPaths'] + ['CHANGELOG.md']
payload = {'tree': TREE, 'files': {name: subprocess.check_output(
    ['git', 'show', f'{BASE}:{name}'], cwd=ROOT, text=True) for name in paths}}
destination = HERE / 'candidate-files.json'
if destination.exists():
    assert json.loads(destination.read_text()) == payload, 'Existing payload differs; preserved'
else:
    destination.write_text(json.dumps(payload, indent=2) + '\n')
print(f'Verified {len(paths)} source payloads from {BASE}; shared source untouched')
