"""Retain a fixed read-only log window from the activation's saved byte offsets."""
from pathlib import Path
import datetime
import hashlib
import json

packet = Path(__file__).resolve().parent.parent
offsets = json.loads((packet / 'private/before-log-offsets.json').read_text())
rows = []
for service, streams in offsets.items():
    for key, original in streams.items():
        source = Path(original['path'])
        stat = source.stat()
        assert stat.st_ino == original['inode'] and stat.st_size >= original['size']
        with source.open('rb') as stream:
            stream.seek(original['size'])
            body = stream.read(stat.st_size - original['size'])
        kind = 'stdout' if key == 'pm_out_log_path' else 'stderr'
        destination = packet / f'private/{service}-{kind}.log'
        destination.write_bytes(body)
        destination.chmod(0o600)
        rows.append({'service': service, 'stream': kind,
                     'capturePath': str(destination.relative_to(packet)),
                     'startByte': original['size'], 'endByte': stat.st_size,
                     'bytes': len(body), 'sha256': hashlib.sha256(body).hexdigest()})
receipt = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'windows': rows}
(packet / 'log-windows.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({'capturedAt': receipt['capturedAt'],
                  'windows': [{key: row[key] for key in ('service', 'stream', 'bytes')}
                              for row in rows]}))
