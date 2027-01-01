"""Bounded read of new PM2 bytes; never truncates or rotates a process log."""
from pathlib import Path
import hashlib
import json
import re

packet = Path(__file__).resolve().parents[1] / 'runtime'
private = packet / 'private'
starts = json.loads((private / 'before-log-offsets.json').read_text())
after_starts = json.loads((private / 'after-log-offsets.json').read_text())
observed_starts = json.loads((private / 'observed-log-offsets.json').read_text())
max_bytes = 2 * 1024 * 1024
rows = []
prior_rows = json.loads((packet / 'log-window.json').read_text()) if (packet / 'log-window.json').exists() else []
for name, paths in starts.items():
    for stream, original in paths.items():
        path = Path(original['path'])
        current = path.stat()
        sampled = [original, after_starts[name][stream], observed_starts[name][stream], {'inode': current.st_ino, 'size': current.st_size}]
        sampled_shrink = any(a['inode'] == b['inode'] and b['size'] < a['size']
                             for a, b in zip(sampled, sampled[1:]))
        prior_shrink = next((row for row in prior_rows if row['process'] == name and row['stream'] == stream and row.get('observationAnchor') in ('unattributed_after_observed_same_inode_shrink', 'bounded_retained_events_after_observed_same_inode_shrink')), None)
        sampled_rotation = len({item['inode'] for item in sampled}) > 1
        if sampled_shrink or prior_shrink or sampled_rotation:
            rows.append({'process': name, 'stream': stream,
                         'originalOffsetContinuous': False,
                         'observationAnchor': 'unattributed_after_observed_same_inode_shrink',
                         'boundedTailOnly': False, 'bytes': 0,
                         'sampledInodes': [item['inode'] for item in sampled],
                         'sampledRotation': sampled_rotation,
                         'sampledSizes': prior_shrink['sampledSizes'] if prior_shrink else [item['size'] for item in sampled],
                         'priorObservedShrinkRetained': bool(prior_shrink),
                         'markerCounts': None,
                         'reason': 'Sampled shrink/rotation prevents continuous new-byte identity; historical lines are excluded.'})
            continue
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
                   '429', 'ENTRY.*refus', 'error', 'pattern_capacity', 'UnifiedPatternMemory', 'ATR.*below', 'ConfigLoader', 'OGZTPO', 'OgzTpoIntegration', 'SELECTION_COMPLETE']}
        rows.append({'process': name, 'stream': stream, 'originalOffsetContinuous': continuous, 'observationAnchor': anchor,
                     'boundedTailOnly': limited, 'bytes': len(body), 'newBytesAtCapture': requested,
                     'sha256': hashlib.sha256(body).hexdigest(), 'markerCounts': counts})
(packet / 'log-window.json').write_text(json.dumps(rows, indent=2) + '\n')
print(json.dumps(rows, indent=2))
