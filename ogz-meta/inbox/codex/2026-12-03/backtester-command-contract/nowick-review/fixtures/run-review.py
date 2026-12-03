import hashlib
import json
from pathlib import Path
import subprocess
import sys

assert Path('/run/ogz-helper-isolation.json').is_file()
fixtures = Path(__file__).resolve().parent
pin = json.loads((fixtures / 'pinned-source.json').read_text())
for name, source in pin['restore'].items():
    target = Path.cwd() / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(source['text'])
    assert hashlib.sha256(target.read_bytes()).hexdigest() == source['sha256'], name
print('REVIEW_SOURCE ' + json.dumps({'tree': pin['tree'], 'restored': {
    name: source['sha256'] for name, source in pin['restore'].items()
}}), flush=True)
result = subprocess.run(['node', str(fixtures / 'probe.cjs')], text=True)
sys.exit(result.returncode)
