"""Read-only source identity and range metadata; writes only this audit directory."""
import collections
import datetime
import hashlib
import json
import pathlib
import subprocess

ROOT = pathlib.Path('/opt/ogzprime/OGZPMLV2')
OUT = ROOT / 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/exits'
baseline = json.loads((OUT / 'SOURCE-BASELINE.json').read_text())
reads = [json.loads(line) for line in (OUT / 'SOURCE-READS.jsonl').read_text().splitlines()]
by_path = collections.defaultdict(list)
for row in reads:
    by_path[row['path']].append(row)

def identity(path):
    data = (ROOT / path).read_bytes()
    return {'bytes': len(data), 'lines': len(data.splitlines()), 'sha256': hashlib.sha256(data).hexdigest()}

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True).strip()

full = set('''core/ExitContractManager.js core/FeeModel.js core/KillSwitch.js core/ModuleInitializer.js core/PolicyBuilder.js core/ProfitExitPlanner.js core/dto/ExitContractOwnership.js core/dto/FrozenExitPolicy.js core/dto/IndicatorSnapshotDTO.js core/exit/BreakEvenManager.js core/exit/MaxHoldChecker.js core/exit/StopLossChecker.js core/exit/TakeProfitChecker.js modules/DonchianBreakout.js modules/NoWickImbalance.js modules/TimeSeriesMomentum.js public/js/operator/trade-manager.js scripts/test-isolated.py tools/kill-switch.js'''.split())
all_sources = {}
changed = []
for path, old in baseline['source_files'].items():
    if not (ROOT / path).is_file():
        changed.append({'path': path, 'reason': 'missing'})
        continue
    now = identity(path)
    all_sources[path] = now
    if now['sha256'] != old['sha256']:
        changed.append({'path': path, 'baseline': old['sha256'], 'current': now['sha256']})

imported = {}
for name in ['run-v1', 'alternate-v2']:
    for line in (OUT / 'runs' / (name + '.stdout')).read_text().splitlines():
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            continue
        imported.update(row.get('loadedSourceHashes', {}))

manifest = []
for path in sorted(set(by_path) | set(imported) | {'config/settings.json', 'config/internals.json'}):
    now = identity(path)
    ranges = []
    for start, end in sorted((r['start'], r['end']) for r in by_path[path]):
        if ranges and start <= ranges[-1][1] + 1:
            ranges[-1][1] = max(ranges[-1][1], end)
        else:
            ranges.append([start, end])
    if path in full:
        assert ranges == [[1, now['lines']]], (path, ranges, now)
        coverage = 'full read; truncation recovery accounted in READ-COVERAGE-NOTES.md'
    elif ranges:
        coverage = 'selected line ranges; not full file'
    elif path.startswith('config/'):
        coverage = 'JSON field projections / search only; not full file'
    else:
        coverage = 'loaded in isolated probe; not a human full source read'
    manifest.append({'path': path, **now, 'coverage': coverage, 'requested_ranges_merged': ranges,
                     'range_request_count': len(by_path[path]), 'isolated_import_sha256': imported.get(path),
                     'recorded_read_hashes': sorted(set(r['sha256'] for r in by_path[path]))})

dirty = {}
status = subprocess.check_output(['git', 'status', '--porcelain=v1', '--untracked-files=no'], cwd=ROOT, text=True).rstrip('\n')
for line in status.splitlines():
    path = line[3:]
    if (ROOT / path).is_file():
        dirty[path] = identity(path)

record = {'captured_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
          'branch': git('branch', '--show-current'), 'HEAD': git('rev-parse', 'HEAD'),
          'tree': git('rev-parse', 'HEAD^{tree}'),
          'index_empty': subprocess.run(['git', 'diff', '--cached', '--quiet'], cwd=ROOT).returncode == 0,
          'tracked_status': status, 'dirty_file_hashes': dirty,
          'baseline_source_count': len(baseline['source_files']), 'source_changes_since_baseline': changed,
          'source_files': all_sources, 'coverage': manifest,
          'note': 'No Git mutation; HEAD may change through parent-owned research delivery. File hashes identify audited worktree source. Source metadata is not a full read. No peer packet contents opened.'}
(OUT / 'SOURCE-MANIFEST.json').write_text(json.dumps(record, indent=2) + '\n')
lines = ['# Stop 6 source identity and read coverage', '',
         'Generated from SOURCE-BASELINE.json, SOURCE-READS.jsonl and isolated import receipts. Read READ-COVERAGE-NOTES.md before interpreting ranges. Governing-document and archive-member full-read coverage is in ALIGNMENT-RECEIPT.md.', '',
         f"Captured: {record['captured_utc']}. Branch: `{record['branch']}`. HEAD: `{record['HEAD']}`. HEAD tree: `{record['tree']}`. Index empty: `{record['index_empty']}`.", '',
         f"Baseline source files checked: {len(all_sources)}. Source hash changes: {len(changed)}. Files with recorded ranges: {len(set(r['path'] for r in reads))}. Explicit full reads: {len(full)}.", '',
         '| Source path | Lines | SHA256 | Coverage | Requested ranges (merged) |',
         '|---|---:|---|---|---|']
for row in manifest:
    ranges = ', '.join(f'{a}-{b}' for a, b in row['requested_ranges_merged']) or 'none'
    lines.append(f"| `{row['path']}` | {row['lines']} | `{row['sha256']}` | {row['coverage']} | {ranges} |")
lines.extend(['', 'Every source file in the original 657-file metadata baseline is rehashed in SOURCE-MANIFEST.json. Dirty tracked-file hashes and actual tracked status are retained there separately. No production file was changed by this agent.', '',
              'The `devtools/claudito` gitlink is `56522b62f6b0e6a842f3ed2e7e2ace83b11cdf77`; its directory is empty. No submodule checkout or fetch was performed. Public proof publishing implementation was not located in the available source and is an explicit dependency gap, not a correctness claim.'])
(OUT / 'SOURCE-MANIFEST.md').write_text('\n'.join(lines) + '\n')
print(json.dumps({k: record[k] for k in ['captured_utc', 'branch', 'HEAD', 'tree', 'index_empty', 'baseline_source_count', 'source_changes_since_baseline']}, indent=2))
print('coverage entries', len(manifest), 'full source reads', len(full))
