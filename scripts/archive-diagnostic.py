#!/usr/bin/env python3
"""Archive an append-only diagnostic file; explicitly release its verified prefix.

Never use for trading state or journals. Capture and release are separate commands.
Release requires the captured file to remain unchanged until verification, and
preserves the inode and any append racing after that verification. This requires
Linux collapse-range support; an unsupported filesystem leaves the file intact.
"""
import argparse
import ctypes
import errno
import fcntl
import gzip
import hashlib
import json
import os
from pathlib import Path
import stat
import sys
from datetime import datetime, timezone

CHUNK = 4 * 1024 * 1024


def stamp():
    return datetime.now(timezone.utc).isoformat()


def identity(s):
    return {'device': s.st_dev, 'inode': s.st_ino, 'bytes': s.st_size,
            'mtimeNs': s.st_mtime_ns, 'allocatedBytes': s.st_blocks * 512}


def write_receipt(path, value):
    temp = Path(str(path) + '.partial')
    with temp.open('x') as out:
        json.dump(value, out, indent=2)
        out.write('\n')
        out.flush()
        os.fsync(out.fileno())
    # Archive and custody records are immutable: even overlapping caller paths
    # cannot replace a previously published artifact.
    os.link(temp, path)
    temp.unlink()
    fd = os.open(str(Path(path).parent), os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def digest(stream, length=None):
    h = hashlib.sha256()
    size = 0
    while length is None or size < length:
        block = stream.read(CHUNK if length is None else min(CHUNK, length - size))
        if not block:
            break
        h.update(block)
        size += len(block)
    return size, h.hexdigest()


def open_regular(path, writable=False):
    fd = os.open(path, (os.O_RDWR if writable else os.O_RDONLY) | os.O_NOFOLLOW)
    s = os.fstat(fd)
    if not stat.S_ISREG(s.st_mode) or s.st_nlink != 1:
        os.close(fd)
        raise ValueError('source must be a regular file with one link')
    return fd


def capture(source, archive):
    source = str(Path(source).absolute())
    archive = Path(archive).absolute()
    receipt = Path(str(archive) + '.receipt.json')
    if archive.exists() or receipt.exists():
        raise ValueError('destination already exists; preserve and inspect it')
    archive.parent.mkdir(parents=True, exist_ok=True)
    partial = Path(str(archive) + '.partial')
    fd = open_regular(source)
    try:
        before = os.fstat(fd)
        h = hashlib.sha256()
        with partial.open('xb') as raw:
            with gzip.GzipFile(filename='', mode='wb', fileobj=raw, compresslevel=1, mtime=0) as zipped:
                remaining = before.st_size
                while remaining:
                    block = os.read(fd, min(CHUNK, remaining))
                    if not block:
                        raise ValueError('source shortened during capture')
                    zipped.write(block)
                    h.update(block)
                    remaining -= len(block)
            raw.flush()
            os.fsync(raw.fileno())
        after = os.fstat(fd)
        if (after.st_ino, after.st_size, after.st_mtime_ns) != (before.st_ino, before.st_size, before.st_mtime_ns):
            raise ValueError('source changed during capture; partial archive retained')
        with gzip.open(partial, 'rb') as check:
            decoded = digest(check)
        if decoded != (before.st_size, h.hexdigest()):
            raise ValueError('archive verification failed; source preserved')
        with partial.open('rb') as check:
            compressed = digest(check)
        # A capture can never replace a previously published archive, even if
        # another capture won after our initial existence check.
        os.link(partial, archive)
        partial.unlink()
        result = {'status': 'archive_verified', 'utc': stamp(), 'source': source,
                  'sourceIdentity': identity(before), 'archive': str(archive),
                  'decodedBytes': decoded[0], 'decodedSha256': decoded[1],
                  'archiveBytes': compressed[0], 'archiveSha256': compressed[1],
                  'scope': 'diagnostic console only; no financial record deletion'}
        write_receipt(receipt, result)
        return result
    finally:
        os.close(fd)


def release(receipt_path):
    receipt_path = Path(receipt_path)
    r = json.loads(receipt_path.read_text())
    completed = Path(str(receipt_path) + '.released.json')
    if completed.exists():
        return {'status': 'already_released', 'receipt': str(completed)}
    with Path(r['archive']).open('rb') as check:
        if digest(check) != (r['archiveBytes'], r['archiveSha256']):
            raise ValueError('archive changed; source preserved')
    fd = open_regular(r['source'], True)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if completed.exists():
            return {'status': 'already_released', 'receipt': str(completed)}
        try:
            os.getxattr(fd, 'user.ogz_diagnostic_retention')
        except OSError as error:
            if error.errno != errno.ENODATA:
                raise
        else:
            # One owner advances a stream's prefix cursor. Archival capture is
            # still available, but cannot invalidate automatic retention ages.
            return {'status': 'blocked', 'reason': 'prefix_owned_by_diagnostic_retention',
                    'source': r['source'], 'sourcePreserved': True, 'archivePreserved': True}
        intent_path = Path(str(receipt_path) + '.release-intent.json')
        if intent_path.exists():
            raise ValueError('previous release intent has no completion; inspect before any retry')
        before = os.fstat(fd)
        expected = r['sourceIdentity']
        if (before.st_dev, before.st_ino) != (expected['device'], expected['inode']):
            raise ValueError('source identity changed; source preserved')
        if (before.st_size, before.st_mtime_ns) != (expected['bytes'], expected['mtimeNs']):
            raise ValueError('captured source generation changed; capture current file before release')
        with os.fdopen(os.dup(fd), 'rb') as check:
            if digest(check, r['decodedBytes']) != (r['decodedBytes'], r['decodedSha256']):
                raise ValueError('captured prefix no longer matches; source preserved')
        current = os.fstat(fd)
        if current.st_size != before.st_size or current.st_mtime_ns != before.st_mtime_ns:
            raise ValueError('source changed during verification; retry after inspection')
        block = os.fstatvfs(fd).f_frsize
        cut = ((r['decodedBytes'] - 1) // block) * block
        if cut <= 0:
            return {'status': 'nothing_releasable', 'bytes': r['decodedBytes']}
        intent = {'status': 'release_intent', 'utc': stamp(), 'archiveReceipt': str(receipt_path),
                  'source': r['source'], 'before': identity(before), 'releasePrefixBytes': cut,
                  'retainedOriginalOffset': cut, 'firstRetainedLineMayBePartial': True}
        write_receipt(intent_path, intent)
        libc = ctypes.CDLL(None, use_errno=True)
        libc.fallocate.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_longlong, ctypes.c_longlong]
        if libc.fallocate(fd, 8, 0, cut) != 0:
            code = ctypes.get_errno()
            raise OSError(code, os.strerror(code))
        os.fsync(fd)
        result = {**intent, 'status': 'verified_prefix_released', 'finishedUtc': stamp(),
                  'after': identity(os.fstat(fd)), 'archivePreserved': True,
                  'appendedTailPreserved': True}
        write_receipt(completed, result)
        return result
    finally:
        os.close(fd)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    c = sub.add_parser('capture')
    c.add_argument('--source', required=True)
    c.add_argument('--archive', required=True)
    d = sub.add_parser('release')
    d.add_argument('--receipt', required=True)
    args = parser.parse_args()
    try:
        result = capture(args.source, args.archive) if args.command == 'capture' else release(args.receipt)
        print(json.dumps(result, indent=2))
        if result.get('status') == 'blocked':
            return 1
    except (OSError, ValueError, KeyError) as error:
        print(json.dumps({'status': 'blocked', 'errorType': type(error).__name__, 'reason': str(error)}), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
