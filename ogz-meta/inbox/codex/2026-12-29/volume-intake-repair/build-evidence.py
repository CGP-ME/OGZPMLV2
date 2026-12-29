"""Compact only synthetic isolated evidence; never include runtime/private."""
from pathlib import Path
import hashlib, json, tarfile
base = Path(__file__).resolve().parent
selected = []
for p in sorted(base.rglob('*')):
    relative = p.relative_to(base)
    if not p.is_file() or relative.parts[0] == 'runtime':
        continue
    if p.name in ('isolated-evidence.tar.gz', 'member-manifest.json', 'MANIFEST.md', 'README.md'):
        continue
    if p.suffix in ('.json', '.log', '.cjs', '.py', '.diff'):
        selected.append(p)
archive = base / 'isolated-evidence.tar.gz'
with tarfile.open(archive, 'w:gz') as stream:
    for p in selected:
        stream.add(p, arcname=str(p.relative_to(base)))
with tarfile.open(archive, 'r:gz') as stream:
    for member in stream.getmembers():
        assert stream.extractfile(member).read() == (base / member.name).read_bytes(), member.name
members = {str(p.relative_to(base)): {'bytes': p.stat().st_size, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for p in selected}
sha = hashlib.sha256(archive.read_bytes()).hexdigest()
(base / 'member-manifest.json').write_text(json.dumps({'archiveSha256': sha, 'members': members}, indent=2) + '\n')
(base / 'MANIFEST.md').write_text('Source: the isolated volume repair executions on December 29, 2026. Kept to preserve exact before/after commands, fixtures, outputs, candidate source identities and declared seams. Runtime/private is excluded.\n\n'
    + f'`isolated-evidence.tar.gz`: {archive.stat().st_size} bytes, SHA-256 `{sha}`; {len(members)} members reopened and byte-compared with their originals. `member-manifest.json` lists each size/hash.\n\n'
    + 'Expanded originals remain local. Extract this archive beneath this packet to inspect the complete outputs and original fixture paths; do not overwrite later source or runtime material. Per-run command receipts are also retained as small direct files. An exit-zero diagnostic may reproduce a defect; use README and the complete actual output for the behavioral result.\n')
print(json.dumps({'archive': str(archive), 'bytes': archive.stat().st_size, 'members': len(members), 'sha256': sha}))
