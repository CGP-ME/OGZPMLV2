"""Freeze read-only research identities. No application imports or Git mutation."""
from pathlib import Path
from datetime import datetime, timezone
import collections
import hashlib
import json
import re
import subprocess

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, check=True).stdout


def text_git(*args):
    return git(*args).decode().rstrip('\n')


def artifact(path):
    raw = path.read_bytes()
    return {'path': str(path.relative_to(OUT)), 'bytes': len(raw), 'sha256': sha(raw)}


if (OUT / 'FREEZE.json').exists():
    raise SystemExit('Refusing to rewrite an existing independent freeze')

records = [json.loads(line) for line in (OUT / 'READS.jsonl').read_text().splitlines()]
groups = collections.defaultdict(list)
for record in records:
    groups[record['path']].append(record)

sources = []
for name, reads in sorted(groups.items()):
    raw = (ROOT / name).read_bytes()
    digest = sha(raw)
    if any(read['sha256'] != digest for read in reads):
        raise SystemExit('Source drift requires explicit review before freeze: ' + name)
    intervals = []
    for start, end in sorted(read['range'] for read in reads):
        if intervals and start <= intervals[-1][1] + 1:
            intervals[-1][1] = max(intervals[-1][1], end)
        else:
            intervals.append([start, end])
    notes = []
    if name == 'ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md':
        intervals = [[1, 266]]
        notes.append('Full 1-140,141-266 alignment read predates READS.jsonl; receipt ALIGNMENT.md:38. Only Part A is user specification; Part B is historical exposure, not evidence.')
    head = git('show', 'HEAD:' + name)
    sources.append({
        'path': name,
        'sha256': digest,
        'bytes': len(raw),
        'line_count': len(raw.decode().splitlines()),
        'coverage': 'full' if intervals == [[1, len(raw.decode().splitlines())]] else 'partial',
        'read_ranges_inclusive': intervals,
        'individual_read_count': len(reads),
        'first_read_at': reads[0]['read_at'],
        'last_read_at': reads[-1]['read_at'],
        'head_blob_oid': text_git('rev-parse', 'HEAD:' + name),
        'head_sha256': sha(head),
        'differs_from_head': raw != head,
        'notes': notes,
    })

inventory_only = [
    'server/dashboard-session-auth.js',
    'core/PatternMemoryBank.js',
    'core/TRAIDecisionModule.js',
    'core/DynamicPositionSizer.js',
    'core/EnhancedPatternRecognition.js',
    'brokers/CMEAdapter.js',
    'brokers/CoinbaseAdapter.js',
    'brokers/BinanceAdapter.js',
    'brokers/OandaAdapter.js',
    'brokers/TastyworksAdapter.js',
    'brokers/InteractiveBrokersAdapter.js',
    'scripts/cleanup-patterns.js',
    'scripts/test-patterns.js',
    'scripts/session-handoff-rehearsal/run.js',
    'scripts/session-handoff-rehearsal/worker.js',
    'scripts/session-handoff-rehearsal/executor-context.js',
    'tools/harvest-pattern-pack.js',
]
for name in inventory_only:
    raw = (ROOT / name).read_bytes()
    sources.append({
        'path': name, 'sha256': sha(raw), 'bytes': len(raw),
        'line_count': len(raw.decode().splitlines()),
        'coverage': 'inventory-only', 'read_ranges_inclusive': [],
        'notes': ['Path and/or bounded search hits only; metadata hashing is not a content read. No whole-file correctness conclusion.'],
    })
sources.sort(key=lambda value: value['path'])

meta = {
    'captured_at': datetime.now(timezone.utc).isoformat(),
    'branch': text_git('branch', '--show-current'),
    'head': text_git('rev-parse', 'HEAD'),
    'head_tree': text_git('rev-parse', 'HEAD^{tree}'),
    'local_origin_ref': text_git('rev-parse', 'refs/remotes/origin/codex/archive-legacy-env'),
    'remote_contacted': False,
    'tracked_status': text_git('status', '--short', '--untracked-files=no').splitlines(),
    'staged_paths': text_git('diff', '--cached', '--name-only').splitlines(),
    'scope_note': 'Shared source inherited. Agent wrote only assigned research folder. No Git mutation. Source hashes identify application independently of parent documentation commits.',
}
if meta['branch'] != 'codex/archive-legacy-env':
    raise SystemExit('Selected branch changed before freeze')
(OUT / 'GIT-IDENTITY.json').write_text(json.dumps(meta, indent=2) + '\n')

receipt = (OUT / 'ALIGNMENT.md').read_text()
repo_section = receipt.split('## Full repository read record', 1)[1].split('## Complete archive member read record', 1)[0]
archive_section = receipt.split('## Complete archive member read record', 1)[1].split('## Missing, postponed and recovered items', 1)[0]
archive_identity = re.search(r'Archive `ogz-meta/claudememories.zip` SHA-256: `([a-f0-9]{64})`', receipt).group(1)
row_pattern = re.compile(r'^\| `([^`]+)`(.*?) \| (\d+) \| `([a-f0-9]{64})` \| (.+) \|$', re.M)
def alignment_rows(section):
    return [{'path': row[0], 'version_note': row[1].strip(), 'line_count': int(row[2]), 'sha256': row[3], 'read_receipt': row[4]}
            for row in row_pattern.findall(section)]

repo_alignment = alignment_rows(repo_section)
archive_alignment = alignment_rows(archive_section)
if len(repo_alignment) != 30 or len({row['path'] for row in repo_alignment}) != 29:
    raise SystemExit('Incomplete repository alignment transcription')
if len(archive_alignment) != 57 or sum(row['read_receipt'].startswith('FULL') for row in archive_alignment) != 53:
    raise SystemExit('Incomplete archive alignment transcription')

runs = []
for invocation in sorted((OUT / 'receipts').glob('*/invocation.json')):
    value = json.loads(invocation.read_text())
    fixture = ROOT / value['argv'][3]
    if sha(fixture.read_bytes()) != value['fixture_sha256']:
        raise SystemExit('Executed fixture version was modified: ' + str(fixture))
    for name, expected in value['outputs'].items():
        raw = (invocation.parent / name).read_bytes()
        if sha(raw) != expected['sha256'] or len(raw) != expected['bytes']:
            raise SystemExit('Execution output changed: ' + str(invocation.parent / name))
    runs.append({'receipt': str(invocation.relative_to(OUT)), **value})

artifacts = [artifact(path) for path in sorted(OUT.rglob('*'))
             if path.is_file() and path.name not in ('MANIFEST.json', 'FREEZE.json')]
coverage = dict(collections.Counter(source['coverage'] for source in sources))
identity_input = '\n'.join(source['path'] + '\t' + source['sha256'] for source in sources).encode()
manifest = {
    'schema': 'independent-research-manifest-v1',
    'created_at': datetime.now(timezone.utc).isoformat(),
    'agent': '/root/walk_reconciliation_independent',
    'repo_root': str(ROOT), 'artifact_root': str(OUT),
    'git': meta,
    'source_identity_sha256': sha(identity_input),
    'source_identity_algorithm': 'SHA-256 of UTF-8 sorted path TAB sha256 records joined by newline; all listed source/inventory identities',
    'coverage_counts': coverage,
    'sources': sources,
    'alignment': {
        'receipt': 'ALIGNMENT.md',
        'repository_reads': repo_alignment,
        'archive_path': 'ogz-meta/claudememories.zip',
        'archive_sha256': archive_identity,
        'archive_members': archive_alignment,
        'method_correction': 'METHODOLOGY-EXPOSURE.md',
        'note': 'Alignment identities transcribed from the complete accepted receipt; historical documents were not reopened for this freeze.',
    },
    'diagnostic_runs': runs,
    'artifacts': artifacts,
    'limitations': [
        'Full/partial source coverage is explicit; inventory-only hashing/search is not a read.',
        'READS.jsonl records requested ranges. Known tool truncations were recovered during the pass; complete alignment truncations are recorded in ALIGNMENT.md.',
        'Synthetic component fixtures; no actual StateManager/full bot/PM2/broker/browser rehearsal.',
        'Prior technical narratives in mandatory alignment were read before research; exposure and correction preserved.',
        'No peer/prior finding comparison before freeze.',
        'No application/config/state edit, real state/bank/credentials read, provider/PM2 call, dependency install, paid review, RAG operation or Git mutation.',
        'MANIFEST.json and FREEZE.json excluded from artifact list to avoid self-reference; FREEZE binds report and manifest.',
    ],
}
(OUT / 'MANIFEST.json').write_text(json.dumps(manifest, indent=2) + '\n')
freeze = {
    'schema': 'independent-research-freeze-v1',
    'frozen_at': datetime.now(timezone.utc).isoformat(),
    'agent': '/root/walk_reconciliation_independent',
    'branch': meta['branch'], 'head': meta['head'], 'head_tree': meta['head_tree'],
    'source_identity_sha256': manifest['source_identity_sha256'],
    'report': artifact(OUT / 'REPORT.md'),
    'manifest': artifact(OUT / 'MANIFEST.json'),
    'alignment': artifact(OUT / 'ALIGNMENT.md'),
    'methodology_exposure': artifact(OUT / 'METHODOLOGY-EXPOSURE.md'),
    'independence': 'First pass frozen before peer/prior findings or comparison. Mandatory historical alignment exposure is explicitly retained; no conclusion relies solely on those descriptions.',
    'permission_boundary': 'Research only; parent handles review, changelog and Git delivery; no runtime activation.',
}
(OUT / 'FREEZE.json').write_text(json.dumps(freeze, indent=2) + '\n')
print(json.dumps({'coverage_counts': coverage, 'git': meta,
                  'report': artifact(OUT / 'REPORT.md'), 'manifest': artifact(OUT / 'MANIFEST.json'),
                  'freeze': artifact(OUT / 'FREEZE.json')}, indent=2))
