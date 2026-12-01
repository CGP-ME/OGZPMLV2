"""Build pinned, synthetic verification inputs without importing application code."""
from pathlib import Path
import base64, hashlib, json, subprocess, sys

OUT = Path(__file__).resolve().parent
ROOT = Path('/opt/ogzprime/OGZPMLV2')
BASE = 'd1e246eee66aac7653cdf5c54dbfb493445f6f10'
PROPOSED = 'acd7c6d4d613df363d278938636bb1f8574348cc'
def git(*args):
    return subprocess.check_output(['git', '--no-optional-locks', *args], cwd=ROOT)

changed = git('diff', '--name-only', BASE, PROPOSED).decode().splitlines()
dirty = git('diff', '--name-only', BASE).decode().splitlines()
paths = sorted(set(changed + [p for p in dirty if p.startswith(('core/', 'foundation/', 'modules/', 'config/')) or p in ['run-empire-v2.js', 'ogzprime-ssl-server.js']] + [
    'config/settings.json', 'config/internals.json', 'run-empire-v2.js', 'foundation/ConfigLoader.js',
    'core/OrderExecutor.js', 'core/StateManager.js', 'core/TRAIPatternIntegration.js', 'core/PatternScope.js',
    'core/StrategyOrchestrator.js', 'core/DynamicPositionSizer.js', 'core/trai_core.js', 'core/PatternMaturity.js',
]))
overlays = {}; manifest = []
for label, ref in [('base', BASE), ('proposed', PROPOSED)]:
    overlays[label] = {}
    for path in paths:
        raw = git('show', f'{ref}:{path}')
        overlays[label][path] = base64.b64encode(raw).decode()
        target = OUT/'source'/label/path; target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(raw)
        manifest.append(dict(label=label, ref=ref, path=path, sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw)))
(OUT/'RESTORATION.json').write_text(json.dumps(manifest, indent=2)+'\n')
for template, name in [('methods-template.py', sys.argv[1] if len(sys.argv) > 1 else 'methods_v1.py')]:
    text = (OUT/template).read_text().replace('__OVERLAYS__', repr(overlays)).replace('__METHOD_JS__', repr((OUT/'fixtures/methods.cjs').read_text()))
    assert not (OUT/'fixtures'/name).exists(), 'Preserve previously executed fixture versions'
    (OUT/'fixtures'/name).write_text(text)
print(json.dumps(dict(pinnedPathsPerVersion=len(paths), fixture='fixtures/'+name)))
