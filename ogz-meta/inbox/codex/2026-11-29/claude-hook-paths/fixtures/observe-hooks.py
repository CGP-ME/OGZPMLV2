#!/usr/bin/env python3
"""Replay configured hook commands in the mandatory disposable helper snapshot."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shlex
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--phase', choices=['before', 'after'], required=True)
phase = parser.parse_args().phase
root = Path.cwd()
marker = Path('/run/ogz-helper-isolation.json')
assert marker.is_file(), 'Run through scripts/test-isolated.py'
isolation = json.loads(marker.read_text())
assert isolation['projectRoot'] == str(root)
assert not (root / '.git').exists(), 'Only a disposable source snapshot is allowed'
for namespace, host_identity in isolation['hostNamespaces'].items():
    assert os.readlink(f'/proc/self/ns/{namespace}') != host_identity

settings_path = root / '.claude/settings.json'
settings = json.loads(settings_path.read_text())
bindings = {}
for event, groups in settings['hooks'].items():
    for group in groups:
        for hook in group['hooks']:
            tokens = [hook['command'], *hook['args']] if 'args' in hook else shlex.split(hook['command'])
            name = 'pipeline' if tokens[0].endswith('enforce-pipeline.sh') else tokens[-1]
            assert name not in bindings
            bindings[name] = {'event': event, 'matcher': group.get('matcher'), **hook}
assert set(bindings) == {'prepare', 'pipeline', 'pre-edit', 'pre-read', 'pre-bash', 'post-read', 'post-edit', 'warden'}

# Warden reads Git differences. This temporary repository has one source file,
# no remote, operator state, credentials, or imported trading modules.
def git(*args):
    return subprocess.run(['git', *args], cwd=root, check=True, capture_output=True, text=True)

target = 'core/PositionTracker.js'
original = (root / target).read_bytes()
git('-c', 'init.defaultBranch=hook-fixture', 'init', '--quiet')
git('add', '--', target)
git('-c', 'user.name=Isolated Hook Receipt', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'Fixture baseline')
(root / 'ogz-meta/Alignment').mkdir(parents=True, exist_ok=True)
env = {**os.environ, 'CLAUDE_PROJECT_DIR': str(root)}
rows = []
ledgers = []

def run(name, case, cwd, session, tool_input, expected, message='', extra=None):
    hook = bindings[name]
    payload = {'session_id': session, 'cwd': str(cwd), 'tool_input': tool_input, **(extra or {})}
    if 'args' in hook:
        # Claude's documented exec-form placeholder expansion; no shell added.
        expand = lambda value: value.replace('${CLAUDE_PROJECT_DIR}', env['CLAUDE_PROJECT_DIR'])
        command = [expand(hook['command']), *map(expand, hook['args'])]
    else:
        command = ['/bin/sh', '-c', hook['command']]
    result = subprocess.run(command, cwd=cwd, env=env, input=json.dumps(payload),
                            capture_output=True, text=True)
    observed = result.stdout + result.stderr
    rows.append({'directory': str(cwd.relative_to(root)), 'hook': name, 'case': case,
                 'expectedExit': expected, 'exit': result.returncode,
                 'expectedMessage': message,
                 'behaviorMatched': result.returncode == expected and message in observed,
                 'stdout': result.stdout, 'stderr': result.stderr})

for label, cwd in [('root', root), ('alignment', root / 'ogz-meta/Alignment')]:
    session = f'isolated-hook-path-{label}'
    file_input = {'file_path': str(root / target)}
    run('prepare', 'prompt context runs', cwd, session, {}, 0, 'UserPromptSubmit',
        {'prompt': 'Inspect native-frame documentation'})
    run('pipeline', 'protected production edit blocked', cwd, session, file_input, 2, 'BLOCKED: direct edit')
    run('pipeline', 'documentation edit allowed', cwd, session, {'file_path': str(root / 'README.md')}, 0)
    run('pre-read', 'ignored state read blocked', cwd, session, {'file_path': str(root / 'data/state.json')}, 2, 'BLOCKED')
    run('pre-read', 'source read allowed', cwd, session, file_input, 0)
    run('pre-edit', 'enforcement self-edit blocked', cwd, session, {'file_path': str(settings_path)}, 2, 'protected write')
    run('pre-edit', 'edit before read blocked', cwd, session, file_input, 2, 'forced-read')
    run('pre-bash', 'ignored state shell read blocked', cwd, session, {'command': 'cat data/state.json'}, 2, 'BLOCKED')
    run('pre-bash', 'benign shell command allowed', cwd, session, {'command': 'ls -la'}, 0)
    run('post-read', 'read recorded', cwd, session, {**file_input, 'offset': 1, 'limit': 600}, 0)
    run('pre-edit', 'forced-read satisfied by recorded read', cwd, session, file_input, 0, 'read_verified')
    run('warden', 'no changed hot-path file permits finish', cwd, session, {}, 0)
    # Alter only the disposable copy so the real Stop handler has a changed
    # source file recorded by the real PostToolUse edit hook.
    (root / target).write_bytes(original + b'\n// Isolated hook-path observation only.\n')
    run('post-edit', 'edit recorded', cwd, session, file_input, 0)
    run('warden', 'changed hot-path file without proof blocks finish', cwd, session, {}, 2, 'missing_hot_path_proof')
    run('warden', 'missing session identity blocks finish', cwd, '', {}, 2, 'missing session identity')
    (root / target).write_bytes(original)
    state = root / '.claude/session-state'
    read_path = state / 'read-ledger.json'
    edit_path = state / 'edit-ledger.json'
    reads = json.loads(read_path.read_text()) if read_path.exists() else {}
    edits = json.loads(edit_path.read_text()) if edit_path.exists() else {}
    read_entries = reads.get('sessions', {}).get(session, {}).get('reads', [])
    edit_entries = edits.get('sessions', {}).get(session, {}).get('edits', [])
    ledgers.append({'directory': label, 'readFiles': [r['file'] for r in read_entries],
                    'editFiles': [r['file'] for r in edit_entries],
                    'expectedFile': target,
                    'recordedAtProjectRoot': any(r['file'] == target for r in read_entries)
                    and any(r['file'] == target for r in edit_entries)})

root_ok = all(r['behaviorMatched'] for r in rows if r['directory'] == '.')
nested_ok = all(r['behaviorMatched'] for r in rows if r['directory'] != '.')
expected_observation = (root_ok and nested_ok and all(r['recordedAtProjectRoot'] for r in ledgers)) if phase == 'after' else (
    root_ok and all(not r['behaviorMatched'] for r in rows if r['directory'] != '.')
    and any('MODULE_NOT_FOUND' in r['stderr'] for r in rows if r['hook'] == 'warden'))
source_paths = [settings_path, root / '.claude/hooks/enforce-pipeline.sh',
                *sorted((root / 'trai_brain/claude-bridge').glob('*.js')),
                root / 'trai_brain/claude-bridge/ignore-policy.json',
                root / 'trai_brain/shared/mercury-question.js', Path(__file__)]
print(json.dumps({'phase': phase, 'expectedObservationConfirmed': expected_observation,
                  'hookBindings': bindings, 'rootBehaviorMatched': root_ok,
                  'nestedBehaviorMatched': nested_ok, 'ledgers': ledgers,
                  'sourceSha256': {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
                                   for p in source_paths},
                  'observations': rows,
                  'limits': 'Direct configured-command replay with documented placeholder expansion; no Claude model turn, trading execution, host session ledger, credentials or network.'}, indent=2))
raise SystemExit(0 if expected_observation else 1)
