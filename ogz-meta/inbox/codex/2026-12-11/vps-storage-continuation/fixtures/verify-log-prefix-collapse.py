#!/usr/bin/env python3
"""Synthetic append/collapse verification; run only through test-isolated.py."""
import ctypes
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time


ROOT = Path.cwd()
assert Path('/run/ogz-helper-isolation.json').is_file()
FS = subprocess.check_output(['stat', '-f', '-c', '%T', '.'], text=True).strip()
assert FS == 'ext2/ext3', f'An isolated ext4-backed workspace is required, got {FS}'
libc = ctypes.CDLL(None, use_errno=True)
libc.fallocate.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_longlong, ctypes.c_longlong]
libc.fallocate.restype = ctypes.c_int
initial = 8192
total = 32768
cut = 2048 * 64


def row(number):
    return (f'{number:012d}:' + 'x' * 50 + '\n').encode()


writer_source = r"""
const fs = require('fs');
const out = fs.createWriteStream(process.argv[1], { flags: 'a', highWaterMark: 4096 });
let next = 8192;
out.on('error', error => { console.error(error); process.exitCode = 1; });
async function append() {
  while (next < 32768) {
    const lines = [];
    for (let n = 0; n < 128 && next < 32768; n++, next++)
      lines.push(String(next).padStart(12, '0') + ':' + 'x'.repeat(50) + '\n');
    if (!out.write(lines.join(''))) await new Promise(resolve => out.once('drain', resolve));
    await new Promise(resolve => setTimeout(resolve, 1));
  }
  out.end();
}
append().catch(error => { console.error(error); process.exitCode = 1; out.destroy(); });
"""

results = []
with tempfile.TemporaryDirectory(dir=ROOT, prefix='synthetic-log-') as directory:
    for attempt in range(3):
        path = Path(directory) / f'append-{attempt}.log'
        path.write_bytes(b''.join(row(n) for n in range(initial)))
        inode = path.stat().st_ino
        prefix = path.read_bytes()[:cut]
        writer = subprocess.Popen(['node', '-e', writer_source, str(path)], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        while path.stat().st_size <= initial * 64 + 8192 and writer.poll() is None:
            time.sleep(0.001)
        assert writer.poll() is None, 'Writer finished before the concurrent operation'
        descriptor = os.open(path, os.O_WRONLY)
        try:
            before = os.fstat(descriptor)
            started = time.monotonic()
            status = libc.fallocate(descriptor, 0x08, 0, cut)
            assert status == 0, os.strerror(ctypes.get_errno())
            os.fsync(descriptor)
            elapsed = time.monotonic() - started
        finally:
            os.close(descriptor)
        stdout, stderr = writer.communicate()
        assert writer.returncode == 0 and not stderr, stderr.decode()
        restored = prefix + path.read_bytes()
        expected = b''.join(row(n) for n in range(total))
        assert restored == expected, 'Missing, duplicated, reordered or changed bytes'
        assert path.stat().st_ino == inode
        assert path.stat().st_size == total * 64 - cut
        results.append({'attempt': attempt + 1, 'records_preserved': total,
                        'prefix_bytes_archived': cut, 'same_inode': True,
                        'collapse_seconds': elapsed,
                        'whole_stream_sha256': hashlib.sha256(restored).hexdigest()})
print(json.dumps({'filesystem': FS, 'kernel': os.uname().release,
                  'scope': 'Synthetic Node append stream only; no PM2 or live log mutation',
                  'results': results}, indent=2))
