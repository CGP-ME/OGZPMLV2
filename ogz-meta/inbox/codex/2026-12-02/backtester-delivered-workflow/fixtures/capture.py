#!/usr/bin/env python3
"""Capture a bounded three-case Matrix comparison through mandatory isolation."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tarfile
import time

ROOT = Path('/opt/ogzprime/OGZPMLV2')
FIXTURES = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', required=True, help='New directory for this exact-source evidence capture')
OUTPUT = Path(parser.parse_args().output).resolve()
PIN = '88721f1778770cf1972ed76efa9d507826727f7c'
HISTORY_SHA = 'bf6d6e304cfdfee9b9122ae049997075a16c57ceaf0ccc1f32704489659a1ed4'
FOOTER = b'\nOGZ_CONFIGURED_NATIVE_CAPTURE '


def sha(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def write_json(name, value):
    (OUTPUT / name).write_text(json.dumps(value, indent=2) + '\n')


def copy_slice(source, target, start, end):
    if not 0 <= start <= end <= source.stat().st_size:
        raise ValueError('Invalid capture byte boundary')
    with source.open('rb') as src, target.open('xb') as dst:
        src.seek(start)
        remaining = end - start
        while remaining:
            chunk = src.read(min(1024 * 1024, remaining))
            if not chunk:
                raise ValueError('Capture ended before its recorded boundary')
            dst.write(chunk)
            remaining -= len(chunk)


# Preflight is metadata/byte verification only; no production module import.
pack = json.loads((FIXTURES / 'working-source-manifest.json').read_text())
if pack['sourceCommit'] != PIN:
    raise ValueError('Source carrier commit changed')
changed = subprocess.check_output(['git', 'diff', PIN, '--name-only'], cwd=ROOT, text=True).splitlines()
allowed = set(pack['inheritedChangedPaths'])
unexpected = [p for p in changed if p not in allowed and not p.endswith('.md')
              and not p.startswith('ogz-meta/inbox/')]
if unexpected:
    raise ValueError('Unexpected source changes: ' + ', '.join(unexpected))
for item in pack['verify']:
    if sha(ROOT / item['path']) != item['sha256']:
        raise ValueError('Working source identity changed: ' + item['path'])
manifest_path = FIXTURES / 'history-manifest.json'
if sha(manifest_path) != HISTORY_SHA:
    raise ValueError('Historical manifest identity changed')
history = json.loads(manifest_path.read_text())
fixture_paths = [FIXTURES / 'run-matrix.py', FIXTURES / 'source-manifest.json', manifest_path, FIXTURES / 'candidate-files.json']
for item in history['streams']:
    path = ROOT / item['fixturePath']
    if path.parent != ROOT / 'ogz-meta/inbox/codex/2026-12-02/backtester-working-lifecycle/fixtures/history' or path.is_symlink():
        raise ValueError('Unexpected historical fixture path')
    if path.stat().st_size != item['bytes'] or sha(path) != item['sha256']:
        raise ValueError('Historical fixture identity changed: ' + item['fixturePath'])
    fixture_paths.append(path)
argv = ['python3', 'scripts/test-isolated.py']
for path in fixture_paths:
    argv += ['--fixture', str(path.relative_to(ROOT))]
argv += ['--', 'python3', str((FIXTURES / 'run-matrix.py').relative_to(ROOT))]
OUTPUT.mkdir()  # Exactly one preserved attempt; never overwrite/retry in place.
started = time.time()
write_json('capture-inputs.json', {'sourceCommit': PIN, 'argv': argv, 'startedEpoch': started,
           'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
           'changedTrackedPaths': changed, 'fixtures': [
               {'path': str(p.relative_to(ROOT)), 'bytes': p.stat().st_size, 'sha256': sha(p)}
               for p in fixture_paths], 'wrapperSha256': sha(Path(__file__))})
stdout = OUTPUT / 'transport.stdout'
stderr = OUTPUT / 'transport.stderr'
print('Live original child output is streaming to ' + str(stdout) + ' and ' + str(stderr), flush=True)
with stdout.open('xb') as out, stderr.open('xb') as err:
    completed = subprocess.run(argv, cwd=ROOT, stdout=out, stderr=err,
                               env={'PATH': '/usr/bin:/bin', 'LANG': 'C.UTF-8'})
capture = {'launcherExit': completed.returncode, 'elapsedSeconds': time.time() - started,
           'extractionError': None}
try:
    with stderr.open('rb') as stream:
        stream.seek(max(0, stderr.stat().st_size - 65536))
        tail = stream.read()
    marker = tail.rfind(FOOTER)
    if marker < 0:
        raise ValueError('No final fixture receipt; raw transport retained')
    receipt = json.loads(tail[marker + len(FOOTER):])
    capture['fixture'] = receipt
    for source, name in [(stdout, 'stdout'), (stderr, 'stderr')]:
        copy_slice(source, OUTPUT / ('child.' + name), receipt[name + 'Start'], receipt[name + 'End'])
    copy_slice(stderr, OUTPUT / 'launcher.stderr', 0, receipt['stderrStart'])
    archive_path = OUTPUT / 'generated.tar.gz'
    copy_slice(stdout, archive_path, receipt['archiveStart'], receipt['archiveEnd'])
    generated = OUTPUT / 'generated'
    generated.mkdir()
    with tarfile.open(archive_path, mode='r|gz') as archive:
        for member in archive:
            relative = Path(member.name)
            if relative.is_absolute() or '..' in relative.parts or not (member.isdir() or member.isfile()):
                raise ValueError('Unexpected generated archive member: ' + member.name)
            target = generated / relative
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.extractfile(member) as src, target.open('xb') as dst:
                    for chunk in iter(lambda: src.read(1024 * 1024), b''):
                        dst.write(chunk)
except Exception as error:
    capture['extractionError'] = str(error)
capture['files'] = [{'path': str(p.relative_to(OUTPUT)), 'bytes': p.stat().st_size, 'sha256': sha(p)}
                    for p in sorted(OUTPUT.rglob('*')) if p.is_file()]
write_json('capture-receipt.json', capture)
print(json.dumps({k: capture[k] for k in ('launcherExit', 'elapsedSeconds', 'extractionError')}), flush=True)
raise SystemExit(completed.returncode if completed.returncode else (1 if capture['extractionError'] else 0))
