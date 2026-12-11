#!/usr/bin/env python3
"""Remove only the eight verified source snapshots in the authorized first batch."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import time


BASE = Path('/opt/ogzprime/archives/2026-12-11-storage')
REPO = Path('/opt/ogzprime/OGZPMLV2')
PARENT = REPO / 'ogz-meta/cognition-history/mercury-runs'
CATALOG_HASH = 'ec2ff9ec6fd6652991eaa27c091be1093ab8b13c5f13b57051350472fa26c6ab'
DESTINATION = r'Q:\Mercury Archive\2026-12-11-storage'


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def write_new(path, value):
    with path.open('x') as out:
        json.dump(value, out, indent=2)
        out.write('\n')
        out.flush()
        os.fsync(out.fileno())


def main():
    os.umask(0o077)
    raw_catalog = (BASE / 'CATALOG.json').read_bytes()
    require(hashlib.sha256(raw_catalog).hexdigest() == CATALOG_HASH, 'Catalog changed')
    catalog = json.loads(raw_catalog)
    receipt = json.loads((BASE / 'WINDOWS-RECEIPT.json').read_text(encoding='utf-8-sig'))
    require(receipt['catalog_sha256'] == CATALOG_HASH, 'Windows catalog mismatch')
    require(receipt['destination'] == DESTINATION, 'Windows destination mismatch')
    require(receipt['archives_verified'] == len(catalog) == 8, 'Batch count mismatch')
    expected = {}
    for row in catalog:
        require(Path(row['run']).name == row['run'], 'Invalid source name')
        for kind in ('archive', 'manifest'):
            path = BASE / row[kind]
            require(Path(row[kind]).name == row[kind], 'Invalid archive member name')
            require(hashlib.sha256(path.read_bytes()).hexdigest() == row[kind + '_sha256'],
                    'Local archive or manifest changed')
            expected[path.name] = {'file': path.name, 'bytes': path.stat().st_size,
                                   'sha256': row[kind + '_sha256']}
    received = {item['file']: item for item in receipt['verified_files']}
    require(len(received) == len(receipt['verified_files']) == len(expected) == 16,
            'Windows file count mismatch')
    require(received == expected, 'Windows file verification mismatch')
    spec = importlib.util.spec_from_file_location('batch_validation', Path(__file__).with_name('prepare_batch.py'))
    validation = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(validation)
    sources = []
    for row in catalog:
        source = PARENT / row['run']
        require(not source.is_symlink(), 'Source is a symbolic link')
        manifest = json.loads((BASE / row['manifest']).read_text())
        require(validation.snapshot(source) == manifest, 'Source changed since archiving')
        tracked = subprocess.check_output(['git', 'ls-files', '--', str(source)], cwd=REPO)
        require(not tracked, 'Source contains tracked files')
        sources.append((row, source, manifest))
    use = json.loads((BASE / 'CLEANUP-USE-FINAL.json').read_text())
    require(0 <= time.time() - use['verified_epoch'] < 120, 'Refresh process-use inspection')
    require(not use['inaccessible_processes'] and not use['selected_source_references']
            and not use['mercury_processes'], 'Archive source use is unresolved')
    write_new(BASE / 'REMOVAL-PLAN.json', {
        'catalog_sha256': CATALOG_HASH, 'windows_destination': DESTINATION,
        'receipt_sha256': hashlib.sha256((BASE / 'WINDOWS-RECEIPT.json').read_bytes()).hexdigest(),
        'runs': [row['run'] for row in catalog],
        'restore': 'Verify catalog hashes, then tar --zstd -xpf ARCHIVE -C NEW_EMPTY_DIRECTORY',
        'preserved': 'Local compressed archives, Windows copy, manifests and separate run ledgers',
    })
    removed = []
    for row, source, manifest in sources:
        # Only manifest-listed regular files are unlinked. Unexpected additions
        # prevent directory removal rather than being recursively deleted.
        for name, item in manifest.items():
            if item['type'] == 'file':
                (PARENT / name).unlink()
        directories = [PARENT / name for name, item in manifest.items()
                       if item['type'] == 'directory' and PARENT / name != source]
        for directory in sorted(directories, key=lambda p: len(p.parts), reverse=True):
            directory.rmdir()
        require(not list(source.iterdir()), 'Unexpected source contents remain')
        marker = source / 'ARCHIVED.md'
        with marker.open('x') as out:
            out.write(f'# Archived review snapshot\n\nArchived on 2026-12-11 after byte verification.\n\n'
                      f'Local archive: `{BASE / row["archive"]}`\n\n'
                      f'Windows archive: `{DESTINATION}\\{row["archive"]}`\n\n'
                      f'Archive SHA-256: `{row["archive_sha256"]}`\n\n'
                      f'Catalog: `{BASE / "CATALOG.json"}`\n\n'
                      'Verify the hash and restore into a new empty directory; do not extract over the live repository.\n')
            out.flush()
            os.fsync(out.fileno())
        item = {'run': row['run'], 'original_files_removed': row['files'],
                'original_content_bytes_removed': row['source_bytes'],
                'remaining_allocated_bytes': source.stat().st_blocks * 512 + marker.stat().st_blocks * 512,
                'recovery_marker': str(marker)}
        write_new(BASE / (row['run'] + '.removal.json'), item)
        removed.append(item)
    result = {'completed_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
              'windows_destination': DESTINATION, 'runs': removed,
              'original_files_removed': sum(x['original_files_removed'] for x in removed),
              'original_content_bytes_removed': sum(x['original_content_bytes_removed'] for x in removed),
              'local_archives_retained': True, 'windows_receipt_verified': True}
    write_new(BASE / 'REMOVAL-RESULTS.json', result)
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
