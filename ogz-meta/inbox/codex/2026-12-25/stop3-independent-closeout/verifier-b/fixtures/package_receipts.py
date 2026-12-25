#!/usr/bin/env python3
"""Verify and compact this lane's already completed execution receipts; no probes."""
import collections
import gzip
import hashlib
import io
import json
from pathlib import Path
import shlex
import subprocess
import tarfile

ROOT = Path(__file__).resolve().parents[7]
PACKET = Path(__file__).resolve().parent.parent
HEAD = '3b751e40ca8ecd6a5bea2c12bbc562268f12067f'
TREE = '235e4a55cfc15cca268373068cf0bdcfeb9feec5'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, sort_keys=True) + '\n')


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True).strip()


assert ROOT == Path('/opt/ogzprime/OGZPMLV2')
assert git('rev-parse', 'HEAD') == HEAD
assert git('rev-parse', 'HEAD^{tree}') == TREE
assert git('branch', '--show-current') == 'codex/archive-legacy-env'
assert git('status', '--porcelain', '--untracked-files=no') == ''
tracked = set(git('ls-files').splitlines())
receipts = []
sources = {}
fixtures = {}
loaded = {}
members = []

failed = {
    'item1-startup': 'Fixture failure: historical adapter stub lacked subscribeToTicker; corrected in startup-current.cjs.',
    'item1-startup-current': 'Fixture failure: fixed future fixture event clock disagreed with Date.now mark-age validation; corrected in startup-current-v2.cjs.',
    'item3-4-8-contracts': 'Fixture failure: first-bar opening-window assertion omitted the prior bar required to derive native interval; corrected in remaining-contracts-v2.cjs.'
}


def classification(label):
    if label in failed:
        return 'fixture_failure', failed[label]
    if label == 'capability':
        return 'isolation_capability', 'Disposable namespace/private-path exclusion check.'
    if label == 'item7-header':
        return 'bounded_execution_incomplete_seam', 'Other header cases execute; bot-close seam had no authenticated viewer, so retained-page disconnect assertion was not established. Corrected successor retained separately.'
    if label.startswith('item8-l02-'):
        return 'author_verification', 'B authored L-02 comparator; A supplies independent review. This rerun uses delivered current source.'
    if label in {'item6-volume', 'item6-volume-admission', 'item8-boundaries', 'item8-custody', 'item8-custody-health-consumer', 'item8-matching-producer', 'item3-4-8-contracts-current'}:
        return 'diagnostic_execution', 'Exit zero means diagnostic assertions completed, not that reproduced limitations are repaired; see REPORT.md.'
    if label.startswith('item7-'):
        return 'bounded_consumer_execution', 'Actual current consumer/producer execution with declared synthetic input or DOM seam; see REPORT.md for missing producer reasons and control decisions.'
    return 'bounded_mechanism_execution', 'Named isolated mechanism and contrasts only; not a universal strategy or runtime acceptance claim.'


for receipt_path in sorted((PACKET / 'runs').glob('*/receipt.json')):
    receipt = json.loads(receipt_path.read_text())
    label = receipt['label']
    assert receipt['head'] == HEAD == receipt['headAfter'], label
    assert receipt['tree'] == TREE, label
    assert not receipt['trackedStatusAfter'], label
    assert receipt['sourceBefore'] == receipt['sourceAfter'], label
    for path, expected in receipt['sourceBefore'].items():
        actual = digest((ROOT / path).read_bytes())
        assert actual == expected, (label, path)
        sources.setdefault(path, {'sha256': expected, 'runs': []})['runs'].append(label)
    for path, expected in receipt['fixtures'].items():
        assert digest((ROOT / path).read_bytes()) == expected, (label, path)
        fixtures.setdefault(path, {'sha256': expected, 'runs': []})['runs'].append(label)
    for record in receipt['loadedSourceRecords']:
        for path, identity in record.items():
            assert identity['equalsDisk'], (label, path)
            assert digest((ROOT / path).read_bytes()) == identity['sha256'], (label, path)
            item = loaded.setdefault(path, {'sha256': identity['sha256'], 'bytes': identity['bytes'], 'tracked': path in tracked, 'runs': []})
            assert item['sha256'] == identity['sha256'], path
            if label not in item['runs']:
                item['runs'].append(label)
    for stream in ['stdout.log', 'stderr.log']:
        data = (receipt_path.parent / stream).read_bytes()
        assert receipt[stream] == {'sha256': digest(data), 'bytes': len(data)}, (label, stream)
    category, detail = classification(label)
    receipts.append({
        'label': label, 'exitCode': receipt['exitCode'], 'classification': category,
        'detail': detail, 'seconds': receipt['seconds'],
        'receipt': str(receipt_path.relative_to(PACKET)),
        'command': receipt['command'],
        'commandShell': shlex.join(receipt['command']),
        'stdoutMember': f'runs/{label}/stdout.log', 'stderrMember': f'runs/{label}/stderr.log'
    })
    for artifact in sorted(receipt_path.parent.iterdir()):
        if artifact.name == 'receipt.json' or not artifact.is_file():
            continue
        data = artifact.read_bytes()
        members.append({'path': str(artifact.relative_to(PACKET)), 'bytes': len(data), 'sha256': digest(data)})

archive = PACKET / 'execution-evidence.tar.gz'
with archive.open('wb') as raw:
    with gzip.GzipFile(filename='', mode='wb', fileobj=raw, mtime=0, compresslevel=9) as compressed:
        with tarfile.open(fileobj=compressed, mode='w') as output:
            for member in members:
                data = (PACKET / member['path']).read_bytes()
                info = tarfile.TarInfo(member['path'])
                info.size = len(data)
                info.mode = 0o644
                info.mtime = 0
                output.addfile(info, io.BytesIO(data))

with tarfile.open(archive, 'r:gz') as retained:
    assert retained.getnames() == [m['path'] for m in members]
    for member in members:
        data = retained.extractfile(member['path']).read()
        original = (PACKET / member['path']).read_bytes()
        assert data == original
        assert len(data) == member['bytes'] and digest(data) == member['sha256']

prior_reviews = [
    'ogz-meta/inbox/codex/2026-12-25/strategy-nonfiring-reasons/runtime/runtime-review.md',
    'ogz-meta/inbox/codex/2026-12-24/measurement-learning-activation/runtime-review.md',
    'ogz-meta/inbox/codex/2026-12-24/tpo-control-activation/runtime-review.md'
]
settings = json.loads((ROOT / 'config/settings.json').read_text())
source_manifest = {
    'head': HEAD, 'tree': TREE, 'branch': git('branch', '--show-current'),
    'trackedStatus': git('status', '--porcelain', '--untracked-files=no'),
    'meaning': 'Hash inventory, not a claim every loaded module was fully read. Receipt sourceBefore/sourceAfter and compiled-equals-disk records are unchanged. VM/extracted consumers use explicit source identities.',
    'explicitSources': sources, 'compiledModules': loaded, 'fixtures': fixtures,
    'publishedSettings': {
        'positionSizing.learningSizing': settings['positionSizing']['learningSizing'],
        'features.enableLearning': settings['features']['enableLearning'],
        'pid.enabled': settings['pid']['enabled'],
        'trai.enabled': settings['trai']['enabled'], 'trai.mode': settings['trai']['mode']
    },
    'retainedPreviouslyAcceptedReviewIdentities': {
        path: {'sha256': digest((ROOT / path).read_bytes()), 'bytes': (ROOT / path).stat().st_size}
        for path in prior_reviews
    },
    'limits': ['No current runtime source/env identity was captured.', 'No verifier-a artifact was read.', 'Retained reviews certify their own frozen windows, not a new activation of this HEAD.']
}
write_json(PACKET / 'SOURCE-MANIFEST.json', source_manifest)
write_json(PACKET / 'RUN-INDEX.json', {
    'head': HEAD, 'tree': TREE, 'count': len(receipts),
    'exitCounts': dict(collections.Counter(str(r['exitCode']) for r in receipts)),
    'interpretation': 'Diagnostic success can reproduce an unresolved failure. Three exit-one attempts are fixture failures; no exit code is whole-stop acceptance.',
    'runs': receipts
})
write_json(PACKET / 'execution-evidence-manifest.json', {
    'archive': archive.name, 'archiveSha256': digest(archive.read_bytes()), 'archiveBytes': archive.stat().st_size,
    'memberCount': len(members), 'uncompressedBytes': sum(m['bytes'] for m in members),
    'verification': 'Reopened completed gzip/tar archive and compared every member byte-for-byte with untouched raw originals; checked member size and SHA-256.',
    'rawOriginalsPreserved': True,
    'delivery': 'Retain complete logs and expanded decoded/summary payloads once through this archive. Keep fixtures, receipts, compact index, source manifest, CENSUS and REPORT directly readable. Raw originals remain local; do not stage duplicate expanded outputs.',
    'members': members
})
lines = [
    '**Verifier B executable receipt index.** Source `' + HEAD + '`. Exact argument arrays and shell-rendered commands are in [RUN-INDEX.json](RUN-INDEX.json).',
    '',
    'All runs use `python3 scripts/test-isolated.py`; `identity.cjs` records compiled JavaScript without changing its bytes or exports. Synthetic state/configuration lives only in that disposable snapshot. The evidence archive contains complete streams and expanded JSON payloads, indexed by the same `runs/<label>/...` member path. Raw originals remain local and unchanged.',
    '',
    '| Run | Exit | Evidence classification | Receipt |',
    '| --- | ---: | --- | --- |'
]
for row in receipts:
    lines.append(f"| `{row['label']}` | {row['exitCode']} | {row['classification']} | [receipt]({row['receipt']}) |")
lines.extend(['', 'The three fixture failures and the first incomplete header-disconnect seam are explained in REPORT.md. `item8-l02-*` is author verification, not B\'s independent vote. Read each diagnostic result and its consumer limit; 59 exit-zero processes do not mean 59 repaired defects or whole-stop acceptance.', ''])
(PACKET / 'RUNS.md').write_text('\n'.join(lines))
print(json.dumps({'runs': len(receipts), 'exits': dict(collections.Counter(str(r['exitCode']) for r in receipts)),
                  'explicitSources': len(sources), 'compiledPaths': len(loaded),
                  'compiledTrackedPaths': sum(v['tracked'] for v in loaded.values()),
                  'archiveBytes': archive.stat().st_size, 'archiveSha256': digest(archive.read_bytes()),
                  'members': len(members), 'verifiedAllBytes': True}))
