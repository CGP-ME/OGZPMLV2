#!/usr/bin/env python3
"""Archive a fixed, verified prefix of an append-only log. Never change the source."""
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import time


def digest_prefix(source, length):
    source.seek(0)
    result = hashlib.sha256()
    remaining = length
    while remaining:
        block = source.read(min(2 * 1024**2, remaining))
        if not block:
            raise RuntimeError('Source became shorter; source remains untouched')
        result.update(block)
        remaining -= len(block)
    return result.hexdigest()


def save_new(path, value):
    with path.open('x') as out:
        json.dump(value, out, indent=2)
        out.write('\n')
        out.flush()
        os.fsync(out.fileno())


def main():
    os.umask(0o077)
    source_path = Path(sys.argv[1])
    output = Path(sys.argv[2]).resolve(strict=True)
    descriptor = os.open(source_path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(descriptor, 'rb') as source:
        before = os.fstat(source.fileno())
        if not stat.S_ISREG(before.st_mode) or before.st_nlink != 1:
            raise RuntimeError('Source must be one ordinary, unlinked-to-other-names file')
        block_size = os.statvfs(source_path).f_frsize
        # Preserve at least one GiB of recent text in the proposed future operation.
        cut = ((before.st_size - 1024**3) // block_size) * block_size
        while cut > 0:
            source.seek(cut - 1)
            if source.read(1) == b'\n':
                break
            cut -= block_size
        if cut <= 0:
            raise RuntimeError('No aligned complete-line boundary; source remains untouched')
        plan = {'source': str(source_path), 'device': before.st_dev, 'inode': before.st_ino,
                'snapshot_bytes': before.st_size, 'mode': stat.S_IMODE(before.st_mode),
                'uid': before.st_uid, 'gid': before.st_gid, 'mtime_ns': before.st_mtime_ns,
                'block_size': block_size, 'proposed_prefix_removal_bytes': cut,
                'minimum_recent_bytes_retained': before.st_size - cut,
                'snapshot_started_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
                'source_modified_by_this_program': False}
        save_new(output / 'LOG-PLAN.json', plan)
        archive = output / 'ogz-prime-v2-out.log.zst'
        partial = output / 'ogz-prime-v2-out.log.zst.partial'
        if archive.exists():
            raise RuntimeError('Archive already exists; no overwrite')
        original_hash = hashlib.sha256()
        source.seek(0)
        remaining = before.st_size
        with partial.open('xb') as packed, (output / 'compression.stderr').open('x') as errors:
            compressor = subprocess.Popen(['nice', '-n', '10', 'zstd', '-q', '-3', '-T1', '-c'],
                                          stdin=subprocess.PIPE, stdout=packed, stderr=errors)
            try:
                while remaining:
                    capacity = os.statvfs(output)
                    if capacity.f_bavail * capacity.f_frsize < 8 * 1024**3:
                        raise RuntimeError('Staging reserve reached; source and partial retained')
                    data = source.read(min(2 * 1024**2, remaining))
                    if not data:
                        raise RuntimeError('Source shortened during capture')
                    original_hash.update(data)
                    compressor.stdin.write(data)
                    remaining -= len(data)
                compressor.stdin.close()
                if compressor.wait() != 0:
                    raise RuntimeError('Compression failed; source and partial retained')
            finally:
                if compressor.poll() is None:
                    compressor.terminate()
                compressor.wait()
            packed.flush()
            os.fsync(packed.fileno())
        decoded_hash = hashlib.sha256()
        decoded_bytes = 0
        decoder = subprocess.Popen(['zstd', '-q', '-d', '-c', str(partial)], stdout=subprocess.PIPE)
        try:
            for data in iter(lambda: decoder.stdout.read(2 * 1024**2), b''):
                decoded_hash.update(data)
                decoded_bytes += len(data)
            if decoder.wait() != 0 or decoded_bytes != before.st_size or decoded_hash.digest() != original_hash.digest():
                raise RuntimeError('Decoded archive differs from captured source')
        finally:
            decoder.stdout.close()
            if decoder.poll() is None:
                decoder.terminate()
            decoder.wait()
        after = os.fstat(source.fileno())
        current = source_path.stat()
        if (after.st_dev, after.st_ino) != (before.st_dev, before.st_ino) or (current.st_dev, current.st_ino) != (before.st_dev, before.st_ino):
            raise RuntimeError('Source identity changed')
        if after.st_size < before.st_size or digest_prefix(source, before.st_size) != original_hash.hexdigest():
            raise RuntimeError('Original archived bytes changed')
        os.link(partial, archive)
        partial.unlink()
        with archive.open('rb') as body:
            archive_hash = hashlib.file_digest(body, 'sha256').hexdigest()
        result = {**plan, 'archive': archive.name, 'archive_bytes': archive.stat().st_size,
                  'archive_sha256': archive_hash, 'decoded_sha256': original_hash.hexdigest(),
                  'verified_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
                  'source_bytes_after': source_path.stat().st_size,
                  'prefix_removal_executed': False, 'off_host_transfer_verified': False}
        save_new(output / 'LOG-RECEIPT.json', result)
        directory = os.open(output, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(directory)
        finally:
            os.close(directory)
        print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
