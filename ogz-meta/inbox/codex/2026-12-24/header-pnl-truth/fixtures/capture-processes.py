#!/usr/bin/env python3
"""Read-only, credential-free PM2/source receipt for a static dashboard change."""
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

packet = Path(__file__).resolve().parents[1]
processes = json.loads(subprocess.check_output(['pm2', 'jlist'], text=True))
names = {'ogz-prime-v2', 'ogz-websocket', 'ogz-supervisor', 'ogz-stripe'}
rows = []
for process in processes:
    if process['name'] not in names:
        continue
    env = process['pm2_env']
    rows.append({'name': process['name'], 'pid': process['pid'], 'status': env['status'],
                 'restartCount': env['restart_time'], 'uptime': env['pm_uptime'],
                 'cwd': env['pm_cwd'], 'script': env['pm_exec_path']})
assert {row['name'] for row in rows} == names
source_paths = ['public/js/panels/header-strip.js', 'core/StateManager.js',
                'ogzprime-ssl-server.js', 'public/js/websocket.js',
                'config/settings.json', 'config/internals.json']
receipt = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(),
           'processes': rows,
           'sourceHashes': {p: hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in source_paths}}
(packet / ('processes-' + sys.argv[1] + '.json')).write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({'capturedAt': receipt['capturedAt'], 'processes': rows}))
