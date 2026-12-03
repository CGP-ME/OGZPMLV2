"""Capture bounded append-only log windows from the saved pre-restart offsets."""
from pathlib import Path
import datetime
import hashlib
import json

packet = Path(__file__).resolve().parent.parent
offsets = json.loads((packet / 'private/before-log-offsets.json').read_text())
result = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'windows': []}
for service, streams in offsets.items():
    for key, start in streams.items():
        source = Path(start['path'])
        stat = source.stat()
        assert stat.st_ino == start['inode'], 'Log rotated; capture requires a new custody boundary'
        length = stat.st_size - start['size']
        assert 0 <= length <= 64 * 1024 * 1024, 'Window exceeds bounded capture'
        with source.open('rb') as stream:
            stream.seek(start['size'])
            raw = stream.read(length)
        assert len(raw) == length
        # Retain only complete log lines; explicitly record any unfinished suffix.
        end = raw.rfind(b'\n') + 1 if raw else 0
        complete = raw[:end]
        kind = 'stdout' if key == 'pm_out_log_path' else 'stderr'
        dest = packet / f'private/after-{service}-{kind}.log'
        dest.write_bytes(complete)
        dest.chmod(0o600)
        result['windows'].append({
            'service': service, 'stream': kind, 'sourcePath': str(source),
            'sourceInode': stat.st_ino, 'startByte': start['size'],
            'endByte': start['size'] + end, 'discardedIncompleteBytes': length - end,
            'bytes': len(complete), 'sha256': hashlib.sha256(complete).hexdigest(),
            'capturePath': str(dest.relative_to(packet))})
(packet / 'log-windows.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result, indent=2))
