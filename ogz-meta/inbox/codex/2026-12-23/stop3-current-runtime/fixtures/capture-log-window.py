"""Bounded read of new PM2 bytes; never truncates or rotates a process log."""
from pathlib import Path
import hashlib
import json
import re

packet = Path(__file__).resolve().parents[1]
private = packet / 'private'
starts = json.loads((private / 'before-log-offsets.json').read_text())
after_starts = json.loads((private / 'after-log-offsets.json').read_text())
max_bytes = 2 * 1024 * 1024
rows = []
for name, paths in starts.items():
    for stream, original in paths.items():
        path = Path(original['path'])
        current = path.stat()
        continuous = current.st_ino == original['inode'] and current.st_size >= original['size']
        anchor = 'before_activation'
        start = original['size'] if continuous else 0
        if not continuous:
            later = after_starts[name][stream]
            if current.st_ino == later['inode'] and current.st_size >= later['size']:
                start = later['size']
                anchor = 'after_activation_with_startup_gap'
            else:
                anchor = 'unattributed_after_rotation'
        requested = current.st_size - start
        limited = requested > max_bytes
        if limited:
            start = current.st_size - max_bytes
        with path.open('rb') as source:
            source.seek(start)
            body = source.read(min(max_bytes, current.st_size - start))
        target = private / f'{name}-{stream}-window.log'
        target.write_bytes(body)
        target.chmod(0o600)
        text = body.decode(errors='replace')
        counts = {pattern: len(re.findall(pattern, text, flags=re.I)) for pattern in
                  ['uncaughtException', 'unhandledRejection', 'FATAL', 'ConfigLoader.*ERROR',
                   'NATIVE_HISTORY_RESTORE', 'CANDLE_HISTORY_APPLIED', 'OUTCOME.*skipped',
                   '429', 'ENTRY.*refus', 'error']}
        rows.append({'process': name, 'stream': stream, 'originalOffsetContinuous': continuous, 'observationAnchor': anchor,
                     'boundedTailOnly': limited, 'bytes': len(body), 'newBytesAtCapture': requested,
                     'sha256': hashlib.sha256(body).hexdigest(), 'markerCounts': counts})
(packet / 'log-window.json').write_text(json.dumps(rows, indent=2) + '\n')
print(json.dumps(rows, indent=2))
