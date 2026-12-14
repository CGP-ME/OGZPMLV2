"""Read-only live maintenance preflight: descriptor metadata, never log contents.

Run under the retention unit's execution properties. This does not import bot
modules, run maintenance, signal another process, or connect to any socket.
"""
import errno
import json
import os
from pathlib import Path
import socket

root = Path('/opt/ogzprime/OGZPMLV2')
internals = json.loads((root / 'config/internals.json').read_text())
logs = Path(internals['services']['supervisor']['pm2Home']) / 'logs'
targets = {}
for app in ('ogz-prime-v2', 'ogz-supervisor', 'ogz-websocket', 'ogz-stripe'):
    for suffix in ('out', 'error'):
        path = logs / (app + '-' + suffix + '.log')
        s = path.stat()
        targets[(s.st_dev, s.st_ino)] = path.name
matches = []
errors = []
inspected = 0
for proc in Path('/proc').iterdir():
    if not proc.name.isdigit() or int(proc.name) == os.getpid():
        continue
    try:
        if proc.stat().st_uid != os.getuid():
            continue
        inspected += 1
        for descriptor in (proc / 'fd').iterdir():
            try:
                s = descriptor.stat()
                name = targets.get((s.st_dev, s.st_ino))
                if name is None:
                    continue
                lines = (proc / 'fdinfo' / descriptor.name).read_text().splitlines()
                flags = int(next(x.split()[1] for x in lines if x.startswith('flags:')), 8)
                matches.append({'file': name, 'pid': int(proc.name), 'fd': descriptor.name,
                                'writable': bool(flags & os.O_ACCMODE),
                                'append': bool(flags & os.O_APPEND)})
            except FileNotFoundError:
                continue
    except FileNotFoundError:
        continue
    except PermissionError:
        errors.append({'pid': int(proc.name), 'reason': 'writer_inspection_denied'})

denied = {}
for name, operation in (
    ('socketCreation', lambda: socket.socket(socket.AF_UNIX)),
    ('signalZeroSelf', lambda: os.kill(os.getpid(), 0)),
    ('procMemoryWriteOpen', lambda: os.open('/proc/self/mem', os.O_WRONLY)),
):
    try:
        result = operation()
    except OSError as error:
        denied[name] = error.errno
    else:
        denied[name] = False
        if isinstance(result, socket.socket):
            result.close()
        elif isinstance(result, int):
            os.close(result)
caps = {line.split(':')[0]: line.split(':')[1].strip()
        for line in Path('/proc/self/status').read_text().splitlines()
        if line.startswith(('CapEff:', 'CapBnd:', 'CapAmb:', 'NoNewPrivs:', 'Seccomp:'))}
ok = (not errors and bool(matches) and all(not m['writable'] or m['append'] for m in matches)
      and denied['socketCreation'] == errno.EPERM
      and denied['signalZeroSelf'] == errno.EPERM
      and denied['procMemoryWriteOpen'] == errno.EROFS)
print(json.dumps({'status': 'verified' if ok else 'failed', 'sameUidProcessesInspected': inspected,
                  'matchingDescriptors': matches, 'errors': errors, 'controlDenials': denied,
                  'processSecurity': caps, 'logContentsRead': False, 'logBytesModified': 0,
                  'otherProcessesSignalled': 0}, indent=2))
raise SystemExit(0 if ok else 1)
