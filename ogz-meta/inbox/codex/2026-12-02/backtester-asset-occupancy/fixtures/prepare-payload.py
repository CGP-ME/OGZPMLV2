"""Recreate the recorded Git-source fixture without storing duplicate source files."""
import json
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = Path(__file__).resolve().parents[6]
BASE = '2b36a0665a21e53ce90f7837b25dd38ac5d73482'
TREE = '6838e58f0788e7e9d3ae9a5bfcd954485ec189c7'
manifest = json.loads((HERE / 'source-manifest.json').read_text())
paths = manifest['inheritedChangedPaths'] + ['CHANGELOG.md']
payload = {'tree': TREE, 'files': {name: subprocess.check_output(
    ['git', 'show', '9eb44bcf5aac8a7047748e940cf0848add5dc608' if name == 'core/OrderExecutor.js' else f'{BASE}:{name}'], cwd=ROOT, text=True) for name in paths}}
destination = HERE / 'candidate-files.json'
if destination.exists():
    assert json.loads(destination.read_text()) == payload, 'Existing payload differs; preserved'
else:
    destination.write_text(json.dumps(payload, indent=2) + '\n')
print(f'Verified {len(paths)} source payloads from {BASE}; shared source untouched')
