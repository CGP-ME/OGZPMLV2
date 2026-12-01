"""Write source identity and audit coverage. Never imports application code.

Uses original read/search receipts. Rehashes only actually read, permitted
source/operating files. The accidentally scanned generated JSON inputs are
identified from receipt metadata and are never reopened here.
"""
from pathlib import Path
import datetime
import hashlib
import json
import re
import subprocess

ROOT = Path('/opt/ogzprime/OGZPMLV2')
OUT = Path(__file__).resolve().parent
SPEC = 'ogz-meta/inbox/fable/2026-09-09/OGZ-WALK-SPEC-2026-09-03-TREY-VERBATIM.md'
PROMPT = 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/PAIR-PROMPT.md'
NOW = datetime.datetime.now(datetime.timezone.utc).isoformat()

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def ranges(values):
    answer = []
    for value in sorted(values):
        if answer and value == answer[-1][1] + 1:
            answer[-1][1] = value
        else:
            answer.append([value, value])
    return answer

def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, indent=2) + '\n')

reads = [json.loads(x) for x in (OUT / 'source-reads.jsonl').read_text().splitlines()]
initial_inventory = json.loads((OUT / 'source-inventory.json').read_text())
expanded = json.loads((OUT / 'expanded-caller-searches.json').read_text())
caller = json.loads((OUT / 'caller-searches.json').read_text())
lexical = json.loads((OUT / 'lexical-imports.json').read_text())
excluded = sorted(x['path'] for x in initial_inventory if x['path'].startswith(('backtest/results/', 'public/performance/')))
by_path = {}
for name, inventory in [('source-inventory.json', initial_inventory), ('expanded-caller-searches.json', expanded['files'])]:
    for row in inventory:
        item = by_path.setdefault(row['path'], {'path': row['path'], 'inventory_records': [], 'read_records': []})
        item['inventory_records'].append({'artifact': name, 'sha256': row['sha256'], 'bytes': row.get('bytes'), 'total_lines': row.get('lines', row.get('total_lines'))})
for row in reads:
    item = by_path.setdefault(row['path'], {'path': row['path'], 'inventory_records': [], 'read_records': []})
    item['read_records'].append(row)

drift = []
for path, item in by_path.items():
    item['absolute_path'] = str(ROOT / path)
    item['classification'] = 'accidental_generated_artifact_scan' if path in excluded else ('operating_requirement_partial' if path == SPEC else 'implementation_or_tooling_source')
    covered = set()
    for row in item['read_records']:
        for low, high in row['read_ranges']:
            covered.update(range(low, high + 1))
    item['read_ranges'] = ranges(covered)
    item['unique_lines_read'] = len(covered)
    item['read_sha256_versions'] = sorted(set(x['sha256'] for x in item['read_records']))
    item['read_timestamps_utc'] = [x['utc'] for x in item['read_records']]
    if item['read_records']:
        raw = (ROOT / path).read_bytes()
        current_hash = digest(raw)
        total = len(raw.decode('utf-8').splitlines())
        item['current_sha256'] = current_hash
        item['current_bytes'] = len(raw)
        item['total_lines'] = total
        item['current_rehash_utc'] = NOW
        item['coverage'] = 'full' if len(covered) == total else 'partial'
        item['changed_since_examined'] = len(item['read_sha256_versions']) != 1 or current_hash not in item['read_sha256_versions']
        if item['changed_since_examined']:
            drift.append(path)
    else:
        item['coverage'] = 'inventory_or_regex_only_not_a_full_or_partial_read'
        item['current_rehash_utc'] = None
        item['changed_since_examined'] = 'not_rechecked'
    del item['read_records']

implementation_reads = [x for x in by_path.values() if x['read_ranges'] and x['classification'] == 'implementation_or_tooling_source']
stats = {
    'line_numbered_read_records': len(reads),
    'line_numbered_files_including_requirement_reread': len({x['path'] for x in reads}),
    'implementation_and_tooling_files_actually_read': len(implementation_reads),
    'implementation_full_files': sum(x['coverage'] == 'full' for x in implementation_reads),
    'implementation_partial_files': sum(x['coverage'] == 'partial' for x in implementation_reads),
    'implementation_unique_lines_read': sum(x['unique_lines_read'] for x in implementation_reads),
    'requirement_reread_unique_lines': by_path[SPEC]['unique_lines_read'],
    'initial_inventory_files_including_scope_exception': len(initial_inventory),
    'initial_lexical_require_matches_not_verified_edges': len(lexical),
    'expanded_inventory_search_files_including_scope_exception': len(expanded['files']),
    'accidental_generated_artifact_scans': len(excluded),
    'union_inventory_and_read_paths': len(by_path),
    'examined_source_files_with_hash_drift': len(drift),
}

operating = [
    ('AGENTS.md', [[1, 233]]),
    ('ogz-meta/AGENTS.md', [[1, 529]]),
    ('ogz-meta/Alignment/README.md', [[1, 175]]),
    ('ogz-meta/Alignment/TREY-DOCTRINE-FABLE-LANE.md', [[1, 81]]),
    ('ogz-meta/Alignment/TREY-RULINGS.md', [[1, 49]]),
    ('trai_brain/mercury-bridge/README.md', [[1, 287]]),
    ('mercury.ignore', [[1, 53]]),
    ('ogz-meta/ROUTING.md', [[1, 24]]),
    (PROMPT, [[1, 54]]),
    (SPEC, [[1, 168], [173, 173], [234, 252]]),
]
alignment_text = (OUT / 'ALIGNMENT-RECEIPT.md').read_text()
operating_manifest = []
for path, spans in operating:
    raw = (ROOT / path).read_bytes()
    h = digest(raw)
    item = {'path': path, 'absolute_path': str(ROOT / path), 'sha256': h,
            'total_lines': len(raw.decode('utf-8').splitlines()), 'read_ranges': spans,
            'coverage': 'partial_with_boundary_heading' if path == SPEC else 'full',
            'matches_accepted_receipt_hash': h in alignment_text,
            'evidence': 'ALIGNMENT-RECEIPT.md; parent verified before Phase 2'}
    operating_manifest.append(item)
assert all(x['matches_accepted_receipt_hash'] for x in operating_manifest)

commands = [
    ['pwd'], ['git', 'branch', '--show-current'], ['git', 'rev-parse', 'HEAD'],
    ['git', 'rev-parse', 'HEAD^{tree}'],
    ['git', 'status', '--short', '--branch', '--untracked-files=no'],
    ['git', 'diff', '--cached', '--stat'], ['git', 'diff', '--cached', '--quiet'],
]
metadata = []
for command in commands:
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True)
    metadata.append({'argv': command, 'exit_code': result.returncode, 'stdout': result.stdout, 'stderr': result.stderr})
identity = {
    'utc': NOW, 'root': str(ROOT), 'author': 'fresh_architecture_b',
    'initial_head': '7cca10cd515bd3163c62a885b45a021504646657',
    'initial_head_tree': 'c4cc687a96885f3bf3b1626e5fc6049dc39eea48',
    'initial_branch': 'codex/archive-legacy-env',
    'initial_metadata_evidence': 'ALIGNMENT-RECEIPT.md',
    'final_read_only_git_commands': metadata,
    'working_tree_source_identity_rule': 'Hashes of actual examined working-tree bytes outrank HEAD and include inherited modifications.',
    'examined_source_drift_paths': drift,
    'head_movement_limit': 'Parent warned that research commits may advance HEAD. Commit contents were not read; no attribution of every commit is inferred. All actually examined source hashes were checked independently.',
    'runtime_remote_index_status': 'No running process, environment, broker, remote SHA, provider, RAG index or index freshness was checked.',
    'mutations': 'No application, configuration, runtime or Git mutation. Own evidence directory only.',
}
write('source-identity.json', identity)
write('source-manifest.json', {
    'schema_version': 1, 'generated_utc': NOW, 'root': str(ROOT),
    'scope': 'Implementation discovery plus separate operating receipt. Inventory/regex entries do not establish reading.',
    'coverage_method': 'Numbered source reads logged in source-reads.jsonl; duplicate spans merged. Recovered identified tool-output truncations before relying on coverage. Whole-file hashes identify bytes, not semantic read coverage.',
    'statistics': stats, 'operating_alignment': operating_manifest,
    'files': [by_path[p] for p in sorted(by_path)],
})

scope_provenance = []
for name, obj in [('source-inventory.json', initial_inventory), ('caller-searches.json', caller), ('expanded-caller-searches.json', expanded), ('lexical-imports.json', lexical)]:
    if name == 'source-inventory.json':
        records = [x for x in obj if x['path'] in excluded]
        scope_provenance.append({'artifact': name, 'excluded_input_metadata_records': len(records), 'retained_fields': sorted(records[0]), 'excluded_input_content_records': 0})
    elif name == 'lexical-imports.json':
        matches = [x for x in obj if x.get('source') in excluded]
        scope_provenance.append({'artifact': name, 'excluded_input_metadata_records': 0, 'excluded_input_content_records': len(matches)})
    else:
        records = [x for x in obj['files'] if x['path'] in excluded]
        matches = [x for values in obj['results'].values() for x in values if x.get('path') in excluded]
        scope_provenance.append({'artifact': name, 'excluded_input_metadata_records': len(records), 'retained_fields': sorted(records[0]), 'excluded_input_content_records': len(matches)})
assert all(x['excluded_input_content_records'] == 0 for x in scope_provenance)
write('scope-exception-provenance.json', {
    'utc': NOW, 'method': 'Read only retained receipt metadata/results. Did not reopen excluded inputs.',
    'affected_paths': excluded, 'original_operations': ['read_bytes', 'sha256', 'UTF-8 decode', 'line splitting', 'lexical require regex', 'caller regex scan'],
    'retained_artifact_provenance': scope_provenance,
    'data_contents_retained_from_excluded_inputs': False,
    'note': 'Input values, account identifiers and trade-record contents were not retained by these receipts. Filenames/digests/counts remain. Original receipts were not rewritten.',
})

graph = json.loads((OUT / 'architecture-evidence.json').read_text())
nodes = {x['id'] for x in graph['nodes']}
assert len(nodes) == len(graph['nodes'])
assert len({x['id'] for x in graph['edges']}) == len(graph['edges'])
anchor_gaps = []
for record in graph['nodes'] + graph['edges']:
    for anchor in record['anchors']:
        covered = {n for a, b in by_path[anchor['path']]['read_ranges'] for n in range(a, b + 1)}
        missing = [n for n in range(anchor['start_line'], anchor['end_line'] + 1) if n not in covered]
        if missing:
            anchor_gaps.append({'record': record['id'], 'path': anchor['path'], 'missing_ranges': ranges(missing)})
for edge in graph['edges']:
    assert edge['producer'] in nodes and edge['consumer'] in nodes
    for key in ['interface', 'identity_scope', 'units_time', 'authority', 'side_effects', 'status', 'evidence_level']:
        assert edge[key]
report_citation_gaps = []
for name in ['ARCHITECTURE.md', 'FINDINGS.md']:
    for match in re.finditer(r'\]\(/opt/ogzprime/OGZPMLV2/([^\s)]+?):(\d+)\)', (OUT / name).read_text()):
        path, number = match.group(1), int(match.group(2))
        spans = by_path.get(path, {}).get('read_ranges', [])
        if not any(a <= number <= b for a, b in spans):
            report_citation_gaps.append({'artifact': name, 'path': path, 'line': number})
map_checks = []
for path in sorted(OUT.glob('*.mmd')):
    text = path.read_text()
    declarations = re.findall(r'^  ([A-Za-z0-9_]+)\[".*"\]$', text, re.M)
    edges = re.findall(r'^  ([A-Za-z0-9_]+) (?:-->|-\.->)\|"(E[0-9]+) [^\n]+"\| ([A-Za-z0-9_]+)$', text, re.M)
    assert text.startswith('flowchart LR\n')
    assert len(declarations) == len(set(declarations))
    assert all(a in declarations and b in declarations for a, _, b in edges)
    assert all(i in {x['id'] for x in graph['edges']} for _, i, _ in edges)
    map_checks.append({'artifact': path.name, 'nodes': len(declarations), 'edges': len(edges), 'structural_check': 'pass', 'rendered': False})
assert not anchor_gaps
assert not report_citation_gaps
assert not drift
write('validation.json', {
    'utc': NOW, 'scope': 'Pure metadata/text/graph checks; no application imports or provider calls.',
    'graph_nodes': len(graph['nodes']), 'graph_edges': len(graph['edges']),
    'anchor_read_coverage_gaps': anchor_gaps, 'report_citation_read_gaps': report_citation_gaps,
    'examined_source_hash_drift': drift, 'all_alignment_hashes_match_accepted_receipt': True,
    'maps': map_checks, 'mermaid_limit': 'Flowchart text and graph references validated structurally; no Mermaid renderer installed or invoked.',
})

table = ['| Source | Coverage | Unique lines / file lines | Actual merged read spans | SHA-256 |', '|---|---|---:|---|---|']
for item in sorted(implementation_reads, key=lambda x: x['path']):
    spans = ', '.join(str(a) if a == b else f'{a}-{b}' for a, b in item['read_ranges'])
    table.append(f"| `{item['path']}` | {item['coverage']} | {item['unique_lines_read']} / {item['total_lines']} | {spans} | `{item['current_sha256']}` |")
(OUT / 'coverage-table.md').write_text('\n'.join(table) + '\n')
coverage_path = OUT / 'COVERAGE.md'
if coverage_path.exists():
    start = '<!-- EXACT_READ_TABLE_BEGIN -->'
    end = '<!-- EXACT_READ_TABLE_END -->'
    block = start + '\n' + '\n'.join(table) + '\n' + end
    coverage_text = coverage_path.read_text()
    placeholder = '<!-- Exact table inserted from coverage-table.md by the final evidence writer. -->'
    if placeholder in coverage_text:
        coverage_text = coverage_text.replace(placeholder, block)
    elif start in coverage_text and end in coverage_text:
        coverage_text = re.sub(re.escape(start) + r'.*?' + re.escape(end), lambda _: block, coverage_text, flags=re.S)
    coverage_path.write_text(coverage_text)
print(json.dumps({'statistics': stats, 'source_drift': drift, 'graph_anchor_gaps': anchor_gaps, 'citation_gaps': report_citation_gaps, 'maps': map_checks}, indent=2))
