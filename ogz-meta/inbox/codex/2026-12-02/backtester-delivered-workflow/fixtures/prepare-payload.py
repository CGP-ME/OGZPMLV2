"""Recreate pinned delivered source inside a fixture payload; shared source is untouched."""
import json
import subprocess
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = Path(__file__).resolve().parents[6]
PIN = '88721f1778770cf1972ed76efa9d507826727f7c'
TREE = '5c261f1a6717c6183f851b70a347e7b2f69da9dc'
manifest = json.loads((HERE / 'source-manifest.json').read_text())
paths = manifest['inheritedChangedPaths'] + ['CHANGELOG.md']
payload = {'tree': TREE, 'files': {name: subprocess.check_output(['git', 'show', f'{PIN}:{name}'], cwd=ROOT, text=True) for name in paths}}
destination = HERE / 'candidate-files.json'
if destination.exists():
    assert json.loads(destination.read_text()) == payload, 'Existing payload differs; preserved'
else:
    destination.write_text(json.dumps(payload, indent=2) + '\n')
print(f'Verified {len(paths)} source payloads from {PIN}; shared source untouched')
