"""Static source text census only; no application imports or runtime data reads."""
from pathlib import Path
import collections
import hashlib
import json
import re
import subprocess

root = Path.cwd()
out = root / 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/boot'
tracked = subprocess.check_output(['git', 'ls-files', '-z']).decode().split('\0')
allowed = {'core', 'foundation', 'modules', 'brokers', 'server', 'utils', 'scripts', 'deploy', '.github', 'config'}
explicit = {'public/stripe-checkout.js', 'public/launcher.html', '.vscode/launch.json', 'ogz-meta/health-monitor.sh'}
root_json = {'package.json', 'package-lock.json'}
suffixes = {'.js', '.cjs', '.mjs', '.py', '.sh', '.json', '.yml', '.yaml', '.service', '.timer'}
identities = []
config_sites = []
launch_sites = []
environment_sites = []
for name in tracked:
    if not name:
        continue
    rel = Path(name)
    if not (len(rel.parts) == 1 or rel.parts[0] in allowed or name in explicit):
        continue
    if rel.suffix not in suffixes and name != 'Dockerfile' and name not in explicit:
        continue
    if len(rel.parts) == 1 and rel.suffix == '.json' and name not in root_json:
        continue
    if any(part in {'node_modules', 'fixtures', 'test', 'tests', 'backup', 'backups'} for part in rel.parts):
        continue
    if name.startswith('config/') and len(rel.parts) > 2:
        continue
    if rel.name in {'credentials.json', 'secrets.json'} or rel.name.startswith('.env'):
        continue
    p = root / rel
    if not p.is_file() or p.is_symlink():
        continue
    raw = p.read_bytes()
    source = raw.decode('utf8')
    identities.append({'path': name, 'sha256': hashlib.sha256(raw).hexdigest(), 'lines': len(source.splitlines())})
    for line, text in enumerate(source.splitlines(), 1):
        if re.search(r'\b(?:ConfigLoader\.(?:get\w*|load|snapshot|saveSettings)|getConfigValue|getConfigSection|readTradingConfig)\s*\(', text):
            config_sites.append({'path': name, 'line': line, 'code': text.strip()})
        if re.search(r'\b(?:pm2\s+(?:start|restart|reload|stop|delete|save|resurrect|startup)|run-empire-v2\.js|launch-ogzprime|start-ogzprime|ExecStart=)', text):
            launch_sites.append({'path': name, 'line': line, 'code': text.strip()})
        if re.search(r'process\s*\.\s*env|dotenv', text):
            environment_sites.append({'path': name, 'line': line, 'code': text.strip()})

for filename, value in [('census-source-identities.json', identities), ('config-call-sites.json', config_sites),
                        ('launch-call-sites.json', launch_sites), ('environment-call-sites.json', environment_sites)]:
    (out / filename).write_text(json.dumps(value, indent=2) + '\n')
print(json.dumps({'sourceFilesScanned': len(identities), 'configCallSites': len(config_sites),
                  'launchCallSites': len(launch_sites), 'environmentCallSites': len(environment_sites),
                  'launchFiles': sorted({x['path'] for x in launch_sites}),
                  'environmentFiles': sorted({x['path'] for x in environment_sites})}, indent=2))
