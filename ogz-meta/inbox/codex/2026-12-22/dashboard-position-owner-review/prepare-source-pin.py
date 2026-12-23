#!/usr/bin/env python3
"""Regenerate private minimal source edits for an exact isolated review."""
import difflib
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = ROOT / 'ogz-meta/inbox/codex/2026-12-22/dashboard-position-owner-review'
BASE = 'e11ab451516ca3540d46b6ca9acd23d74b7fc59f'
CANDIDATE = '881174048caa0600e24bfcf5820d550a7c305e78'
OWNER_REF = sys.argv[1] if len(sys.argv) > 1 else CANDIDATE
sha = lambda data: hashlib.sha256(data).hexdigest()


def edits(before, after):
    left, right = before.decode().splitlines(keepends=True), after.decode().splitlines(keepends=True)
    return [{'start': i, 'end': j, 'lines': right[k:l]}
            for kind, i, j, k, l in difflib.SequenceMatcher(None, left, right, autojunk=False).get_opcodes()
            if kind != 'equal']


def main():
    (OUT / 'fixtures').mkdir(parents=True, exist_ok=True)
    spec = importlib.util.spec_from_file_location('isolation_policy', ROOT / 'scripts/test-isolated.py')
    helper = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helper)
    manifest, changes = {}, {}
    proc = subprocess.Popen(['git', 'cat-file', '--batch'], cwd=ROOT,
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    tree = subprocess.check_output(['git', 'ls-tree', '-rz', '--full-tree', BASE], cwd=ROOT)
    for item in tree.split(b'\0'):
        if not item:
            continue
        meta, raw_name = item.split(b'\t', 1)
        name = raw_name.decode()
        mode, kind, blob = meta.decode().split()
        # Markdown is not imported by the tested consumers. Omit it rather than
        # duplicating unrelated concurrent CHANGELOG edits in a source overlay.
        if kind != 'blob' or not helper.eligible(Path(name)) or Path(name).suffix == '.md':
            continue
        if name == 'core/StateManager.js':
            blob = subprocess.check_output(['git', 'rev-parse', OWNER_REF + ':' + name], cwd=ROOT, text=True).strip()
        proc.stdin.write((blob + '\n').encode())
        proc.stdin.flush()
        header = proc.stdout.readline()
        content = proc.stdout.read(int(header.split()[-1]))
        assert proc.stdout.read(1) == b'\n'
        manifest[name] = {'gitBlob': blob, 'sha256': sha(content)}
        current = (ROOT / name).read_bytes()
        if sha(current) != sha(content):
            changes[name] = {'beforeSha256': sha(current), 'edits': edits(current, content)}
    proc.stdin.close()
    assert proc.wait() == 0
    owner_path = 'core/StateManager.js'
    candidate_owner = subprocess.check_output(['git', 'show', OWNER_REF + ':' + owner_path], cwd=ROOT)
    base_owner = subprocess.check_output(['git', 'show', BASE + ':' + owner_path], cwd=ROOT)
    pin = {'base': BASE, 'candidate': CANDIDATE, 'manifest': manifest, 'changes': changes,
           'baseOwnerSha256': sha(base_owner), 'baseOwnerEdits': edits(candidate_owner, base_owner)}
    (OUT / 'fixtures/source-pin.json').write_text(json.dumps(pin, indent=2) + '\n')
    dirty = subprocess.check_output(['git', 'diff', '--name-only'], cwd=ROOT, text=True).splitlines()
    identity = {'base': BASE, 'candidate': CANDIDATE,
                'branch': subprocess.check_output(['git', 'branch', '--show-current'], cwd=ROOT, text=True).strip(),
                'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
                'dirtyHashes': {name: sha((ROOT / name).read_bytes()) for name in dirty},
                'indexEntriesSha256': sha(subprocess.check_output(['git', 'ls-files', '--stage', '-z'], cwd=ROOT))}
    (OUT / 'review-start-identity.json').write_text(json.dumps(identity, indent=2) + '\n')
    (OUT / 'candidate.patch').write_bytes(subprocess.check_output(['git', 'diff', BASE, OWNER_REF, '--', owner_path], cwd=ROOT))
    print(json.dumps({'manifestFiles': len(manifest), 'changedPaths': list(changes),
                      'pinBytes': (OUT / 'fixtures/source-pin.json').stat().st_size,
                      'pinSha256': sha((OUT / 'fixtures/source-pin.json').read_bytes())}, indent=2))


if __name__ == '__main__':
    main()
