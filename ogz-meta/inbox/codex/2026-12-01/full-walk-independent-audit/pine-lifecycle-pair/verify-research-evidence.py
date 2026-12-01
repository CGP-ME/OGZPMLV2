#!/usr/bin/env python3
"""Read-only identity/coverage verification; imports no trading modules.

Print JSON to stdout. This checks retained evidence, not Pine correctness,
actual agent cognition, deployment or broker execution.
"""
import datetime
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[6]
PACKET = Path(__file__).resolve().parent
checks = []


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def identity(path, expected, kind):
    file = Path(path)
    if not file.is_absolute():
        file = ROOT / file
    actual = sha(file.read_bytes()) if file.is_file() else None
    checks.append({'kind': kind, 'path': str(file.relative_to(ROOT)),
                   'expected': expected, 'actual': actual,
                   'matches': actual == expected})


baseline = json.loads((PACKET / 'DISPATCH-BASELINE.json').read_text())
for name, expected in baseline['inheritedDirtySha256'].items():
    if name != 'CHANGELOG.md':
        identity(name, expected, 'inherited dirty file')

# Only the parent's documented prefix may differ from the inherited changelog.
old_head_log = git('show', baseline['head'] + ':CHANGELOG.md')
head_log = git('show', 'HEAD:CHANGELOG.md')
working_log = (ROOT / 'CHANGELOG.md').read_bytes()
inherited_log = None
if head_log.endswith(old_head_log):
    committed_prefix = head_log[:len(head_log) - len(old_head_log)]
    if working_log.startswith(committed_prefix):
        inherited_log = working_log[len(committed_prefix):]
    else:
        pending_file = PACKET / 'CHANGELOG-ENTRY.md'
        if pending_file.exists():
            all_prefix = pending_file.read_bytes() + committed_prefix
            if working_log.startswith(all_prefix):
                inherited_log = working_log[len(all_prefix):]
actual_log = sha(inherited_log) if inherited_log is not None else None
checks.append({'kind': 'inherited changelog after exact parent-prefix removal',
               'path': 'CHANGELOG.md',
               'expected': baseline['inheritedDirtySha256']['CHANGELOG.md'],
               'actual': actual_log,
               'matches': actual_log == baseline['inheritedDirtySha256']['CHANGELOG.md']})
identity(PACKET / 'PAIR-PROMPT.md', baseline['technicalPromptSha256'], 'shared prompt')

attempts = []
for receipt in sorted((PACKET / 'a').glob('diagnostic-*/result.json')):
    data = json.loads(receipt.read_text())
    attempts.append({'receipt': str(receipt.relative_to(ROOT)),
                     'exitStatus': data['exitStatus']})
    for group in ['fixtureIdentity', 'sourceIdentity']:
        for name, details in data[group].items():
            identity(name, details['sha256'], 'A ' + group)
    for stream in ['stdout', 'stderr']:
        identity(receipt.parent / (stream + '.log'), data[stream + 'Sha256'], 'A log')
for receipt in sorted((PACKET / 'b/diagnostics').glob('*.receipt.json')):
    data = json.loads(receipt.read_text())
    attempts.append({'receipt': str(receipt.relative_to(ROOT)),
                     'exitStatus': data['exit_status']})
    for group in ['fixtures', 'source_sha256']:
        for name, expected in data[group].items():
            identity(name, expected, 'B ' + group)
    for stream in ['stdout', 'stderr']:
        identity(data[stream], data[stream + '_sha256'], 'B log')

coverage = {}
required = sorted((ROOT / 'pine-transpiler/core').glob('*.js'))
required += sorted((ROOT / 'pine-transpiler/corpus').glob('*.pine'))
for lane, filename, fields in [
    ('a', 'SOURCE-READS.jsonl', ('start', 'end', 'lines')),
    ('b', 'READ-MANIFEST.jsonl', ('read_start', 'read_end', 'total_lines')),
]:
    ranges = {}
    for line in (PACKET / lane / filename).read_text().splitlines():
        data = json.loads(line)
        identity(data['path'], data['sha256'], lane + ' source read')
        ranges.setdefault(data['path'], set()).update(range(data[fields[0]], data[fields[1]] + 1))
    rows = []
    for file in required:
        name = str(file.relative_to(ROOT))
        count = len(file.read_text().splitlines())
        missing = sorted(set(range(1, count + 1)) - ranges.get(name, set()))
        rows.append({'path': name, 'lines': count, 'missingReadLines': missing})
    coverage[lane] = rows

for bundle in [PACKET / 'a/fixtures/corpus-sources-v1.json',
               PACKET / 'b/fixtures/corpus-source-v1.json']:
    for row in json.loads(bundle.read_text()):
        identity(row['path'], row['sha256'], 'corpus source')
        actual = sha(row['source'].encode())
        checks.append({'kind': 'embedded corpus bytes', 'path': row['path'],
                       'bundle': str(bundle.relative_to(ROOT)),
                       'expected': row['sha256'], 'actual': actual,
                       'matches': actual == row['sha256']})

freezes = {}
a_manifest = PACKET / 'a/FREEZE-MANIFEST.sha256'
identity(a_manifest, 'cf71765498917f876059950b74139958fb238cfe894ab32188b815c9dbfffdb5',
         'A manifest identity supplied by investigator')
identity(PACKET / 'a/FREEZE-RECEIPT.json',
         'fd439a9de92617b4f3c76c4f25ff77e13ca03e1b121375006220d4d1d9ee8dcc',
         'A freeze receipt identity supplied by investigator')
for line in a_manifest.read_text().splitlines():
    expected, name = line.split('  ', 1)
    identity(PACKET / 'a' / name, expected, 'A frozen artifact')
freezes['a'] = json.loads((PACKET / 'a/FREEZE-RECEIPT.json').read_text())

b_manifest = PACKET / 'b/FREEZE-MANIFEST.json'
identity(b_manifest, 'fb73f2ae6f72f00f004f44256159059163d37b8e5d527c544537fba042fcf6f9',
         'B manifest identity supplied by investigator')
b_freeze = json.loads(b_manifest.read_text())
for item in b_freeze['files']:
    identity(item['path'], item['sha256'], 'B frozen artifact')
freezes['b'] = {key: value for key, value in b_freeze.items() if key != 'files'}

result = {
    'checkedAtUtc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'branch': git('branch', '--show-current').decode().strip(),
    'head': git('rev-parse', 'HEAD').decode().strip(),
    'stagedPaths': git('diff', '--cached', '--name-only').decode().splitlines(),
    'scope': 'Artifact/source identity, inherited-work preservation and recorded read-range coverage only',
    'limits': 'No semantic rerun, no full raw-output manual-read claim, no runtime or external parity proof; logged exit codes include deliberately observed failures',
    'attempts': attempts,
    'freezes': freezes,
    'identityCheckCount': len(checks),
    'mismatches': [check for check in checks if not check['matches']],
    'requiredCoreAndCorpusReadCoverage': coverage,
    'checks': checks,
}
print(json.dumps(result, indent=2))
