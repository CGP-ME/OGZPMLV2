#!/usr/bin/env python3
"""Assemble current source identity, honest read coverage, and read-only Git receipts."""
import collections, datetime, hashlib, json, os, pathlib, subprocess
root = pathlib.Path('/opt/ogzprime/OGZPMLV2')
out = root / 'ogz-meta/inbox/codex/2026-12-01/full-walk-independent-audit/trai'
records = [json.loads(s) for s in (out / 'source-reads.jsonl').read_text().splitlines()]
excluded = []
truncated = {('core/trai_core.js', 1, 1132), ('core/NewsSearchProvider.js', 1, 200),
             ('core/TradeIntelligenceEngine.js', 90, 205), ('public/js/panels/trai-brain.js', 498, 570),
             ('ogzprime-ssl-server.js', 2350, 2393)}
seen = set()
by_path = collections.defaultdict(list)
for number, record in enumerate(records, 1):
    key = (record['path'], record['start'], record['end'])
    if key in truncated and key not in seen:
        excluded.append({'record_number': number, **record, 'reason': 'Initial tool response truncated; repaired by subsequent reads. Not credited as a full read.'})
        seen.add(key)
        continue
    by_path[record['path']].append(record)
manifest = []
for path, reads in sorted(by_path.items()):
    blob = (root / path).read_bytes()
    line_count = len(blob.splitlines())
    ranges = []
    for start, end in sorted((r['start'], r['end']) for r in reads):
        if ranges and start <= ranges[-1][1] + 1:
            ranges[-1][1] = max(ranges[-1][1], end)
        else: ranges.append([start, end])
    omitted = []; last = 1
    for start, end in ranges:
        if start > last: omitted.append([last, start - 1])
        last = end + 1
    if last <= line_count: omitted.append([last, line_count])
    sha = hashlib.sha256(blob).hexdigest()
    manifest.append({'path': path, 'lines': line_count, 'read_ranges': ranges, 'unread_ranges': omitted,
                     'complete_read': not omitted, 'sha256_at_manifest': sha,
                     'observed_sha256': sorted(set(r['sha256'] for r in reads)),
                     'unchanged_since_reads': all(r['sha256'] == sha for r in reads),
                     'first_read': min(r['observed_at'] for r in reads), 'last_read': max(r['observed_at'] for r in reads)})
(out/'SOURCE-MANIFEST.json').write_text(json.dumps({'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'note': 'Only numbered source reads count as reading. Search/import/hash inventories are not full reads. Unread ranges remain explicit. Declared initial truncations are excluded; repeated complete reads repair coverage.',
    'excluded_truncated_read_attempts': excluded, 'files': manifest}, indent=2)+'\n')
def spans(v): return ', '.join(str(a) if a==b else f'{a}-{b}' for a,b in v) or 'none'
lines=['# Source read coverage', '', 'Source identities and ranges are independent of caller-search inventories. Complete means every line was retrieved and read after repairing truncated output. Partial means exactly the ranges below, without implying the rest was examined.', '', '| Path | Lines | Read ranges | Unread ranges | Complete | SHA-256 |', '| --- | ---: | --- | --- | --- | --- |']
for f in manifest: lines.append(f"| `{f['path']}` | {f['lines']} | {spans(f['read_ranges'])} | {spans(f['unread_ranges'])} | {f['complete_read']} | `{f['sha256_at_manifest']}` |")
(out/'COVERAGE.md').write_text('\n'.join(lines)+'\n')
env = {**os.environ, 'GIT_OPTIONAL_LOCKS':'0'}
git = {}
for name, args in {'branch':['branch','--show-current'],'head':['rev-parse','HEAD'],'tree':['rev-parse','HEAD^{tree}'],
                   'tracked_status':['status','--short','--branch','--untracked-files=no'],
                   'staged_names':['diff','--cached','--name-status'], 'tracked_dirty_names':['diff','--name-only']}.items():
    command = ['git', *args]
    r = subprocess.run(command,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    git[name]={'argv':command,'exit_code':r.returncode,'stdout':r.stdout.decode(),'stderr':r.stderr.decode()}
index=(root/'.git/index').read_bytes()
git.update(observed_at=datetime.datetime.now(datetime.timezone.utc).isoformat(),index_sha256=hashlib.sha256(index).hexdigest(),source_drift=[f['path'] for f in manifest if not f['unchanged_since_reads']])
(out/'GIT-RECEIPT.json').write_text(json.dumps(git,indent=2)+'\n')
print(json.dumps({'files':len(manifest),'full_reads':sum(f['complete_read'] for f in manifest),'partial_reads':sum(not f['complete_read'] for f in manifest),'read_lines':sum(sum(b-a+1 for a,b in f['read_ranges']) for f in manifest),'excluded_attempts':len(excluded),'source_drift':git['source_drift'],'head':git['head']['stdout'].strip(),'index_sha256':git['index_sha256']},indent=2))
