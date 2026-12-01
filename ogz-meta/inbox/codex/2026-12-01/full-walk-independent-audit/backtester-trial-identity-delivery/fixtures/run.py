import json
from pathlib import Path
import subprocess
import sys

assert Path('/run/ogz-helper-isolation.json').is_file()
here = Path(__file__).resolve().parent
bundle = json.loads((here / 'source-bundle.json').read_text())
results = []
for variant in ('base', 'candidate'):
    for name, content in bundle[variant].items():
        target = Path(name)
        assert not target.is_absolute() and '..' not in target.parts
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content)
    child = subprocess.run(['node', str(here / 'flow.cjs'), variant], capture_output=True, text=True)
    results.append(dict(variant=variant, exitCode=child.returncode, stdout=child.stdout, stderr=child.stderr))
    if child.returncode:
        print(json.dumps(results))
        sys.exit(child.returncode)
print(json.dumps(results))
