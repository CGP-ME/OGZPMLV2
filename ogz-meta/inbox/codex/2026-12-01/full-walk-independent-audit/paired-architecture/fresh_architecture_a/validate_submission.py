#!/usr/bin/env python3
"""Validate only submission structure/receipts and read-only source identity."""
import collections
import datetime
import hashlib
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path('/opt/ogzprime/OGZPMLV2')
OUT = pathlib.Path(__file__).resolve().parent
errors = []
checks = collections.Counter()


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check(condition, description):
    checks['assertions'] += 1
    if not condition:
        errors.append(description)


json_files = list(OUT.rglob('*.json'))
for path in json_files:
    try:
        json.loads(path.read_text())
        checks['json_files'] += 1
    except Exception as exc:
        errors.append(f'JSON {path.name}: {exc}')

manifest = json.loads((OUT / 'source-manifest.json').read_text())
sources = {r['path']: r for r in manifest['files']}
for name, record in sources.items():
    path = ROOT / name
    check(path.is_file(), f'missing source: {name}')
    check(digest(path) == record['sha256'], f'source drift: {name}')
    check(record['unique_lines_read'] == sum(b-a+1 for a, b in record['read_spans']), f'span count: {name}')
    if record['read_classification'] == 'full':
        check(record['read_spans'] == [[1, record['total_lines']]], f'false full read: {name}')
    checks['source_versions'] += 1

graph = json.loads((OUT / 'GRAPH.json').read_text())
nodes = {n['id']: n for n in graph['nodes']}
edges = {e['id']: e for e in graph['edges']}
check(len(nodes) == len(graph['nodes']), 'duplicate node ID')
check(len(edges) == len(graph['edges']), 'duplicate edge ID')
for row in graph['nodes'] + graph['edges']:
    check(bool(row['anchors']), f'no anchors: {row["id"]}')
    for anchor in row['anchors']:
        name, line = anchor['path'], anchor['line']
        record = sources.get(name)
        check(record is not None, f'anchor absent from source manifest: {row["id"]}:{name}')
        if record:
            check(anchor['sha256'] == record['sha256'], f'anchor hash: {row["id"]}:{name}')
            check(any(a <= line <= b for a, b in record['read_spans']), f'anchor outside read spans: {row["id"]}:{name}:{line}')
        checks['graph_anchors'] += 1
for row in graph['edges']:
    check(row['producer'] in nodes and row['consumer'] in nodes, f'unknown endpoint: {row["id"]}')
    for field in ['interface', 'identity_scope', 'units', 'time_semantics', 'authority', 'observable_side_effect', 'implementation_status', 'evidence_level', 'producer_process', 'consumer_process']:
        check(bool(row.get(field)), f'missing {field}: {row["id"]}')

architecture = (OUT / 'ARCHITECTURE.md').read_text()
map_edges = []
node_pattern = re.compile(r'  ([A-Z][A-Z0-9_]*)\["([^"\n]+)"\]')
edge_pattern = re.compile(r'  ([A-Z][A-Z0-9_]*) (-->|-\.->)\|"(E\d+) ([^"\n]+)"\| ([A-Z][A-Z0-9_]*)')
for path in sorted(OUT.glob('map-*.mmd')):
    text = path.read_text()
    lines = text.splitlines()
    check(lines[0] == 'flowchart LR', f'Mermaid header: {path.name}')
    map_nodes = set()
    local_edges = []
    for line in lines[1:]:
        node = node_pattern.fullmatch(line)
        edge = edge_pattern.fullmatch(line)
        check(node is not None or edge is not None, f'Mermaid constrained grammar: {path.name}: {line}')
        if node:
            map_nodes.add(node.group(1))
            check(node.group(1) in nodes, f'Mermaid unknown node: {node.group(1)}')
        if edge:
            source, arrow, eid, interface, target = edge.groups()
            local_edges.append((source, target))
            map_edges.append(eid)
            check(eid in edges, f'Mermaid unknown edge: {eid}')
            if eid in edges:
                record = edges[eid]
                check((source, target) == (record['producer'], record['consumer']), f'Mermaid edge endpoints: {eid}')
                check(interface == record['interface'], f'Mermaid edge interface: {eid}')
    for source, target in local_edges:
        check(source in map_nodes and target in map_nodes, f'Mermaid undeclared endpoint: {path.name}:{source}:{target}')
    check(('```mermaid\n' + text.rstrip() + '\n```') in architecture, f'embedded map differs: {path.name}')
    checks['mermaid_maps'] += 1
check(collections.Counter(map_edges) == collections.Counter(edges.keys()), 'map edge set/multiplicity differs from GRAPH.json')

link_pattern = re.compile(r'\]\((/opt/ogzprime/OGZPMLV2/[^)]+)\)')
for path in OUT.glob('*.md'):
    for target in link_pattern.findall(path.read_text()):
        match = re.fullmatch(r'(.+):(\d+)', target)
        filename, line = (match.group(1), int(match.group(2))) if match else (target, None)
        linked = pathlib.Path(filename)
        check(linked.is_file(), f'missing link: {path.name}: {target}')
        if line is not None and linked.is_file():
            relative = linked.relative_to(ROOT).as_posix()
            record = sources.get(relative)
            check(record is not None, f'linked source absent from read ledger: {path.name}: {target}')
            if record:
                check(any(a <= line <= b for a, b in record['read_spans']), f'link outside read spans: {path.name}: {target}')
        checks['markdown_file_links'] += 1

for prefix in ['experiment-v1', 'harvest-v1']:
    receipt = json.loads((OUT / (prefix + '.receipt.json')).read_text())
    fixture = ROOT / receipt['fixture']
    check(digest(fixture) == receipt['fixture_sha256'], f'fixture mismatch: {prefix}')
    for stream in ['stdout', 'stderr']:
        check(digest(OUT / (prefix + '.' + stream + '.txt')) == receipt[stream + '_sha256'], f'{stream} mismatch: {prefix}')
    check(receipt['exit_status'] == 0, f'experiment exit: {prefix}')
    check(receipt['mocked_production_methods'] == [], f'experiment mocks: {prefix}')
    check(receipt['command'] == ['python3', 'scripts/test-isolated.py', '--fixture', receipt['fixture'], '--', 'node', receipt['fixture']], f'isolated invocation: {prefix}')
    check(not list((OUT / 'fixtures').glob('generated-*')), 'generated fixture data escaped disposable namespace')
    checks['experiment_receipts'] += 1

prompt = ROOT / 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/paired-architecture/PAIR-PROMPT.md'
check(digest(prompt) == 'c884fb30e3d191f65fc2832b632304432fbd3ffaafa997686e923dd9039e82c9', 'assignment changed')
git_commands = []
for command in [['git', 'branch', '--show-current'], ['git', 'rev-parse', 'HEAD'], ['git', 'rev-parse', 'HEAD^{tree}'], ['git', 'status', '--short', '--branch', '--untracked-files=no'], ['git', 'diff', '--cached', '--quiet'], ['git', 'diff', '--cached', '--stat']]:
    result = subprocess.run(command, cwd=ROOT, text=True, capture_output=True, check=False)
    git_commands.append({'command': command, 'exit_status': result.returncode, 'stdout': result.stdout, 'stderr': result.stderr})
check(git_commands[0]['stdout'].strip() == 'codex/archive-legacy-env', 'selected branch changed')
report = {
    'validated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'scope': 'submission structural consistency and read-only source identity; no application execution or runtime acceptance',
    'result': 'consistent' if not errors else 'issues_require_resolution',
    'counts': dict(checks),
    'graph_nodes': len(nodes), 'graph_edges': len(edges),
    'errors': errors,
    'mermaid_validation': 'constrained standard flowchart syntax, endpoint/edge consistency and exact embedded text; no installed parser/browser render invoked',
    'git_metadata': git_commands,
    'index': {'bytes': (ROOT / '.git/index').stat().st_size, 'sha256': digest(ROOT / '.git/index')},
    'no_source_drift': not any(e.startswith('source drift:') for e in errors),
}
(OUT / 'VALIDATION.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({k: v for k, v in report.items() if k not in ['git_metadata']}, indent=2))
raise SystemExit(0 if not errors else 1)
