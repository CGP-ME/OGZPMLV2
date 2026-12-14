#!/usr/bin/env python3
"""Retire only the eight named PM2 console streams under canonical storage policy.

Linux append-only maintenance. The configured byte budget is a cleanup target,
not a filesystem quota: writes between checks can exceed it. Financial records,
application JSONL, journals, banks and review evidence are outside this owner.
"""
import argparse
import ctypes
import errno
import fcntl
import hashlib
import json
import os
from pathlib import Path
import stat
import sys
import time
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
APP_NAMES = ('ogz-prime-v2', 'ogz-supervisor', 'ogz-websocket', 'ogz-stripe')


def writer_problem(device, inode):
    """Collapse preserves concurrent O_APPEND writes, not positional writers."""
    for process in Path('/proc').iterdir():
        if not process.name.isdigit() or int(process.name) == os.getpid():
            continue
        try:
            if process.stat().st_uid != os.getuid():
                continue
            for descriptor in (process / 'fd').iterdir():
                try:
                    target = descriptor.stat()
                    if (target.st_dev, target.st_ino) != (device, inode):
                        continue
                    info = (process / 'fdinfo' / descriptor.name).read_text()
                    flags = int(next(line.split()[1] for line in info.splitlines() if line.startswith('flags:')), 8)
                    if flags & os.O_ACCMODE and not flags & os.O_APPEND:
                        return {'reason': 'non_append_writer', 'pid': int(process.name)}
                except FileNotFoundError:
                    continue  # Descriptor closed while inspecting; no live writer.
        except FileNotFoundError:
            continue  # Process exited during inspection.
        except PermissionError:
            return {'reason': 'writer_inspection_denied', 'pid': int(process.name)}
    return None


def write_json(path, value):
    temporary = path.with_suffix(path.suffix + '.next')
    with temporary.open('w') as stream:
        json.dump(value, stream, separators=(',', ':'))
        stream.write('\n')
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)
    directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(directory)
    finally:
        os.close(directory)


def policy(root):
    settings_bytes = (root / 'config/settings.json').read_bytes()
    internals_bytes = (root / 'config/internals.json').read_bytes()
    settings = json.loads(settings_bytes)
    internals = json.loads(internals_bytes)
    p = settings['observability']['diagnostics']
    target = p['maxBytes']
    days = p['maxAgeDays']
    if type(target) is not int or target < 1048576 or type(days) not in (int, float) or not 1 <= days <= 365:
        raise ValueError('invalid canonical diagnostic budget/age; no cleanup performed')
    if p['fullPolicy'] != 'expire_old_diagnostics':
        raise ValueError('unknown diagnostic full policy; no cleanup performed')
    return p, Path(internals['services']['supervisor']['pm2Home']) / 'logs', {
        'settingsRevision': settings['revision'], 'internalsRevision': internals['revision'],
        'settingsFileSha256': hashlib.sha256(settings_bytes).hexdigest(),
        'owner': 'config/settings.json:observability.diagnostics',
    }


def maintain(root=ROOT, now=None):
    now = time.time() if now is None else now
    p, logdir, config = policy(root)
    output = root / 'data/diagnostic-retention'
    output.mkdir(parents=True, exist_ok=True)
    lock = (output / 'maintenance.lock').open('a')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    state_path = output / 'state.json'
    state = json.loads(state_path.read_text()) if state_path.exists() else {'version': 1, 'files': {}}
    date = datetime.fromtimestamp(now, timezone.utc).strftime('%Y-%m-%d')
    daily_path = output / (date + '.json')
    daily = json.loads(daily_path.read_text()) if daily_path.exists() else {'dateUtc': date, 'files': {}}
    opened = []
    unmeasured = []
    absent = []
    errors = []
    try:
        pending_path = output / 'pending.json'
        if pending_path.exists():
            pending = json.loads(pending_path.read_text())
            saved = state['files'].get(pending['file'])
            if saved and saved['identity'] == pending['identity'] and saved['releasedBytes'] >= pending['to']:
                pending_path.unlink()
            else:
                result = {'status': 'degraded', 'reason': 'unfinished_retirement_requires_inspection',
                          'pending': pending, 'tradingControl': 'none',
                          'utc': datetime.fromtimestamp(now, timezone.utc).isoformat()}
                write_json(output / 'status.json', result)
                return result
        for app in APP_NAMES:
            for suffix in ('out', 'error'):
                name = app + '-' + suffix + '.log'
                path = logdir / name
                try:
                    fd = os.open(path, os.O_RDWR | os.O_NOFOLLOW)
                except FileNotFoundError:
                    absent.append(name)
                    continue
                try:
                    fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                except BlockingIOError:
                    os.close(fd)
                    unmeasured.append(name)
                    errors.append({'file': name, 'reason': 'another_storage_operation_owns_file'})
                    continue
                # Measure only after ownership: archive release may have won
                # the lock and shortened this inode since our open.
                s = os.fstat(fd)
                if not stat.S_ISREG(s.st_mode) or s.st_nlink != 1:
                    os.close(fd)
                    unmeasured.append(name)
                    errors.append({'file': name, 'reason': 'not_single_link_regular_file'})
                    continue
                # Claim prefix removal under the same inode lock used by the
                # archive helper. Captures remain allowed; independent collapse
                # would invalidate this owner's dated logical offsets.
                try:
                    owner = os.getxattr(fd, 'user.ogz_diagnostic_retention')
                except OSError as error:
                    if error.errno != errno.ENODATA:
                        os.close(fd)
                        raise
                    os.setxattr(fd, 'user.ogz_diagnostic_retention', b'v1', flags=os.XATTR_CREATE)
                    os.fsync(fd)
                    owner = b'v1'
                if owner != b'v1':
                    os.close(fd)
                    unmeasured.append(name)
                    errors.append({'file': name, 'reason': 'unknown_prefix_owner'})
                    continue
                prior = state['files'].get(name)
                if prior is None or [s.st_dev, s.st_ino] != prior['identity']:
                    prior = {'identity': [s.st_dev, s.st_ino], 'releasedBytes': 0, 'observations': []}
                    state['files'][name] = prior
                if prior.get('inspectionRequired'):
                    os.close(fd)
                    unmeasured.append(name)
                    errors.append({'file': name, 'reason': prior['inspectionRequired'], 'inspectionRequired': True})
                    continue
                end = s.st_size + prior['releasedBytes']
                observations = prior['observations']
                if observations and end < observations[-1]['end']:
                    prior['inspectionRequired'] = 'unexpected_external_shrink'
                    os.close(fd)
                    unmeasured.append(name)
                    errors.append({'file': name, 'reason': 'unexpected_external_shrink', 'inspectionRequired': True})
                    continue
                if not observations or end > observations[-1]['end']:
                    # A checkpoint is conservative: unclassified initial bytes are
                    # first observed now; no invented creation timestamps.
                    if observations and int(now // 60) == int(observations[-1]['time'] // 60):
                        observations[-1] = {'end': end, 'time': now}
                    else:
                        observations.append({'end': end, 'time': now})
                age_end = prior['releasedBytes']
                for observation in observations:
                    if observation['time'] <= now - p['maxAgeDays'] * 86400:
                        age_end = observation['end']
                opened.append({'name': name, 'fd': fd, 'size': s.st_size, 'state': prior,
                               'ageBytes': max(0, age_end - prior['releasedBytes'])})
        before = sum(item['size'] for item in opened)
        write_json(state_path, state)
        remaining = before
        retired = []
        for item in sorted(opened, key=lambda item: item['size'], reverse=True):
            fd, size, prior, name = item['fd'], item['size'], item['state'], item['name']
            block = os.fstatvfs(fd).f_frsize
            size_excess = min(size, max(0, remaining - p['maxBytes']))
            age_cut = (item['ageBytes'] // block) * block
            size_cut = ((size_excess + block - 1) // block) * block
            # Age expiry cannot round into recently observed bytes. Size pressure
            # is the separately authorized reason to retire a newer prefix.
            cut = min(((size - 1) // block) * block, max(age_cut, size_cut))
            if cut <= 0:
                continue
            current = os.fstat(fd)
            if current.st_size < size:
                errors.append({'file': name, 'reason': 'size_changed_before_retirement'})
                continue
            problem = writer_problem(current.st_dev, current.st_ino)
            if problem:
                errors.append({'file': name, **problem})
                continue
            start = prior['releasedBytes']
            # Persist exact intent before touching bytes. If interrupted, an
            # unexpected shrink stops subsequent maintenance of this file.
            intent = {'file': name, 'identity': prior['identity'], 'from': start, 'to': start + cut,
                      'timeUtc': datetime.fromtimestamp(now, timezone.utc).isoformat(),
                      'policy': p, 'reason': 'size' if size_cut > age_cut else 'age',
                      'ageEligibleBytes': item['ageBytes'], 'sizePressureBytes': size_excess}
            write_json(output / 'pending.json', intent)
            libc = ctypes.CDLL(None, use_errno=True)
            libc.fallocate.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_longlong, ctypes.c_longlong]
            if libc.fallocate(fd, 8, 0, cut) != 0:
                code = ctypes.get_errno()
                errors.append({'file': name, 'reason': 'collapse_failed', 'errno': code})
                break  # Keep the sole pending intent; never overwrite it for another file.
            os.fsync(fd)
            prior['releasedBytes'] += cut
            prior['observations'] = [x for x in prior['observations'] if x['end'] > prior['releasedBytes']]
            key = name + ':' + ':'.join(str(x) for x in prior['identity'])
            entry = daily['files'].setdefault(key, {'file': name, 'identity': prior['identity'],
                      'from': start, 'to': start, 'operations': 0, 'firstUtc': intent['timeUtc']})
            entry.update({'to': start + cut, 'lastUtc': intent['timeUtc'], 'operations': entry['operations'] + 1})
            policy_total = entry.setdefault('policyTotals', {}).setdefault(config['settingsFileSha256'], {
                'policy': p, 'settingsRevision': config['settingsRevision'],
                'reasonBytes': {'age': 0, 'size': 0}, 'operations': 0})
            policy_total['reasonBytes'][intent['reason']] += cut
            policy_total['operations'] += 1
            write_json(daily_path, daily)
            write_json(state_path, state)
            (output / 'pending.json').unlink()
            remaining -= cut
            retired.append(intent)
        write_json(state_path, state)
        after = sum(os.fstat(item['fd']).st_size for item in opened)
        complete = not unmeasured
        result = {'status': 'degraded' if errors else 'ok', 'utc': datetime.fromtimestamp(now, timezone.utc).isoformat(),
                  'policy': p, 'configuration': config,
                  'measurementComplete': complete, 'unmeasuredFiles': unmeasured, 'absentFiles': absent,
                  'consoleBytesBefore': before if complete else None,
                  'consoleBytesAfter': after if complete else None,
                  'overTargetBytes': max(0, after - p['maxBytes']) if complete else None,
                  'maintainedFilesBytesBefore': before, 'maintainedFilesBytesAfter': after,
                  'retiredThisCheckBytes': sum(x['to']-x['from'] for x in retired),
                  'retiredThisCheck': retired, 'errors': errors,
                  'limit': 'periodic cleanup target; growth between checks and a final filesystem block per file can exceed target',
                  'ageLimit': 'observed prefix age; checkpoint coalescing adds up to one minute plus scheduler delay; partial eligible blocks are retained until the whole block qualifies',
                  'protected': 'all files outside the eight named PM2 stdout/stderr paths; no trading authority',
                  'archiveRequiredForRoutineExpiry': False}
        write_json(output / 'status.json', result)
        return result
    finally:
        for item in opened:
            os.close(item['fd'])
        lock.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--status', action='store_true')
    args = parser.parse_args()
    try:
        if args.status:
            result = json.loads((ROOT / 'data/diagnostic-retention/status.json').read_text())
            result['statusAgeSeconds'] = time.time() - datetime.fromisoformat(result['utc']).timestamp()
            result['inspectionNote'] = 'Last recorded result; inspect service/timer state as well as this age.'
        else:
            result = maintain()
        print(json.dumps(result, indent=2), file=sys.stdout if result['status'] == 'ok' else sys.stderr)
        return 0 if result['status'] == 'ok' else 1
    except (OSError, ValueError, KeyError) as error:
        failure = {'status': 'maintenance_failed', 'utc': datetime.now(timezone.utc).isoformat(),
                   'reason': str(error), 'tradingControl': 'none'}
        if not args.status:
            try:
                output = ROOT / 'data/diagnostic-retention'
                output.mkdir(parents=True, exist_ok=True)
                write_json(output / 'status.json', failure)
            except OSError as receipt_error:
                failure['statusReceiptError'] = str(receipt_error)
        print(json.dumps(failure), file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
