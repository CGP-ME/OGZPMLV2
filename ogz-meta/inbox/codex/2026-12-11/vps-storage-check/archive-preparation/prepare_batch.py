#!/usr/bin/env python3
"""Prepare the explicitly inventoried batch. Never delete or upload originals."""
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tarfile
import time


def digest(stream):
    result = hashlib.sha256()
    for chunk in iter(lambda: stream.read(2 * 1024 * 1024), b''):
        result.update(chunk)
    return result.hexdigest()


def snapshot(directory):
    entries = {}
    for path in [directory, *sorted(directory.rglob('*'))]:
        before = path.lstat()
        item = {'mode': stat.S_IMODE(before.st_mode), 'mtime_ns': before.st_mtime_ns,
                'uid': before.st_uid, 'gid': before.st_gid}
        if stat.S_ISREG(before.st_mode):
            with path.open('rb') as source:
                item.update(type='file', bytes=before.st_size, sha256=digest(source))
        elif stat.S_ISDIR(before.st_mode):
            item['type'] = 'directory'
        else:
            raise RuntimeError(f'Unsupported source type; original retained: {path}')
        after = path.lstat()
        if (before.st_ino, before.st_size, before.st_mtime_ns, before.st_ctime_ns) != (
                after.st_ino, after.st_size, after.st_mtime_ns, after.st_ctime_ns):
            raise RuntimeError(f'Source changed during capture: {path}')
        entries[str(path.relative_to(directory.parent))] = item
    return entries


def save(path, value):
    with path.open('x') as out:
        json.dump(value, out, indent=2)
        out.write('\n')
        out.flush()
        os.fsync(out.fileno())


def verify(archive, entries):
    seen = set()
    decoder = subprocess.Popen(['zstd', '-q', '-d', '-c', str(archive)], stdout=subprocess.PIPE)
    try:
        with tarfile.open(fileobj=decoder.stdout, mode='r|') as contents:
            for member in contents:
                name = member.name.rstrip('/')
                if name in seen or name not in entries:
                    raise RuntimeError(f'Unexpected or duplicate archive entry: {name}')
                expected = entries[name]
                if (member.mode, member.uid, member.gid) != (
                        expected['mode'], expected['uid'], expected['gid']):
                    raise RuntimeError(f'Archive metadata mismatch: {name}')
                if abs(float(member.mtime) - expected['mtime_ns'] / 1e9) > 0.000001:
                    raise RuntimeError(f'Archive timestamp mismatch: {name}')
                if expected['type'] == 'directory':
                    if not member.isdir():
                        raise RuntimeError(f'Archive directory mismatch: {name}')
                else:
                    if not member.isfile() or member.size != expected['bytes']:
                        raise RuntimeError(f'Archive file mismatch: {name}')
                    with contents.extractfile(member) as body:
                        if digest(body) != expected['sha256']:
                            raise RuntimeError(f'Archive content mismatch: {name}')
                seen.add(name)
        # Consume tar padding so the decoder completes and validates its frame checksum.
        while decoder.stdout.read(2 * 1024 * 1024):
            pass
        if decoder.wait() != 0 or seen != set(entries):
            raise RuntimeError('Archive decompression failed or entries are missing')
    finally:
        decoder.stdout.close()
        if decoder.poll() is None:
            decoder.terminate()
        decoder.wait()


def main():
    os.umask(0o077)
    workspace = Path(sys.argv[1]).resolve(strict=True)
    if len(sys.argv) == 3 and sys.argv[2] == '--verify':
        catalog = json.loads((workspace / 'CATALOG.json').read_text())
        for entry in catalog:
            archive = workspace / entry['archive']
            with archive.open('rb') as body:
                if digest(body) != entry['archive_sha256']:
                    raise RuntimeError(f'Archive hash mismatch: {archive.name}')
            manifest = workspace / entry['manifest']
            with manifest.open('rb') as body:
                if digest(body) != entry['manifest_sha256']:
                    raise RuntimeError(f'Manifest hash mismatch: {manifest.name}')
            verify(archive, json.loads(manifest.read_text()))
            print(json.dumps({'verified': archive.name}), flush=True)
        return
    plan = json.loads((workspace / 'BATCH.json').read_text())
    parent = Path(plan['source_parent']).resolve(strict=True)
    if len(plan['runs']) != len(set(plan['runs'])):
        raise RuntimeError('Duplicate batch source')
    catalog = []
    for run in plan['runs']:
        if Path(run).name != run or run in ('.', '..'):
            raise RuntimeError('Batch source is not a direct child')
        source = parent / run
        if source.is_symlink():
            raise RuntimeError('Batch source is a symlink')
        entries = snapshot(source)
        total = sum(item.get('bytes', 0) for item in entries.values())
        available = os.statvfs(workspace)
        # Explicit staging reserve, unrelated to bot or trading configuration.
        if available.f_bavail * available.f_frsize < total + 8 * 1024**3 + 16 * 1024**2:
            raise RuntimeError('Insufficient staging space; originals retained')
        manifest = workspace / f'{run}.manifest.json'
        save(manifest, entries)
        partial = workspace / f'{run}.tar.zst.partial'
        archive = workspace / f'{run}.tar.zst'
        if archive.exists():
            raise RuntimeError('Archive destination already exists')
        with partial.open('xb') as out, (workspace / f'{run}.stderr').open('x') as errors:
            packer = subprocess.Popen(['nice', '-n', '10', 'tar', '--format=pax', '--sort=name',
                                       '--numeric-owner', '-cf', '-', '-C', str(parent), run],
                                      stdout=subprocess.PIPE, stderr=errors)
            try:
                compressor = subprocess.Popen(['nice', '-n', '10', 'zstd', '-q', '-3', '-T1', '-c'],
                                              stdin=packer.stdout, stdout=out, stderr=errors)
                packer.stdout.close()
                compress_status = compressor.wait()
                pack_status = packer.wait()
                if compress_status or pack_status:
                    raise RuntimeError('Compression failed; originals and partial archive retained')
            finally:
                if packer.poll() is None:
                    packer.terminate()
                packer.wait()
            out.flush()
            os.fsync(out.fileno())
        verify(partial, entries)
        if snapshot(source) != entries:
            raise RuntimeError('Original changed; archive not finalized')
        # Exclusive publication: an existing archive is never overwritten.
        os.link(partial, archive)
        partial.unlink()
        with archive.open('rb') as body:
            archive_hash = digest(body)
        with manifest.open('rb') as body:
            manifest_hash = digest(body)
        receipt = {'run': run, 'archive': archive.name, 'archive_sha256': archive_hash,
                   'manifest': manifest.name, 'manifest_sha256': manifest_hash,
                   'files': sum(item['type'] == 'file' for item in entries.values()),
                   'source_bytes': total, 'archive_bytes': archive.stat().st_size,
                   'verified_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
                   'originals_unchanged': True, 'originals_removed': False}
        save(workspace / f'{run}.receipt.json', receipt)
        catalog.append(receipt)
        print(json.dumps(receipt), flush=True)
    save(workspace / 'CATALOG.json', catalog)
    descriptor = os.open(workspace, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(descriptor)
    finally:
        os.close(descriptor)


if __name__ == '__main__':
    main()
