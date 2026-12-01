"""Pinned real runner, synthetic candles, passive final-state observation.

Invoke only through test-isolated.py. Source restoration affects the disposable
snapshot, never the checkout. The supplied sources are exact Git blobs.
"""
import hashlib
import json
import os
from pathlib import Path
import runpy
import sys

payload = json.load(sys.stdin)
for name, content in payload['sourceOverrides'].items():
    relative = Path(name)
    assert not relative.is_absolute() and '..' not in relative.parts
    assert name.endswith(('.js', '.json', '.py'))
    relative.write_text(content)
print('PINNED_SOURCE ' + json.dumps({
    'source': payload['source'],
    'hashes': {name: hashlib.sha256(Path(name).read_bytes()).hexdigest()
               for name in payload['sourceOverrides']},
}))
directory = Path(__file__).resolve().parent
os.environ['NODE_OPTIONS'] = '--require=' + str(directory / 'observe-fill-time.cjs')
runpy.run_path(str(Path('ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/backtester-window-end/fixtures/native-window-end.py')), run_name='__main__')
