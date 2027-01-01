"""Read-only receipts for authorized activation; imports no trading modules."""
from pathlib import Path
import datetime, hashlib, ipaddress, json, re, subprocess, sys
from urllib.parse import urlparse

root = Path('/opt/ogzprime/OGZPMLV2')
packet = Path(__file__).resolve().parent.parent / 'runtime'
private = packet / 'private'
private.mkdir(exist_ok=True)
private.chmod(0o700)
label = sys.argv[1]
assert label in ('preflight', 'before', 'after', 'observed', 'final')

def digest(body):
    return hashlib.sha256(body).hexdigest()

def write(path, value):
    path.write_text(json.dumps(value, indent=2) + '\n')
    path.chmod(0o600)

def process_start_ticks(pid):
    # /proc/PID/stat field 22; the command in parentheses may contain spaces.
    return int(Path(f'/proc/{pid}/stat').read_text().rsplit(')', 1)[1].split()[19])

def relay_socket_pair(output, bot_pid, relay_pid, port):
    """Select the actual bot FD and the relay FD with the reverse TCP tuple."""
    def endpoint(value):
        host, number = value.rsplit(':', 1)
        address = ipaddress.ip_address(host.strip('[]'))
        address = getattr(address, 'ipv4_mapped', None) or address
        return {'address': str(address), 'port': int(number)}

    sockets = []
    for line in output.splitlines():
        fields = line.split()
        if not fields or fields[0] != 'ESTAB':
            continue
        owners = re.findall(r'pid=(\d+),fd=(\d+)', line)
        relevant = [(int(pid), int(fd)) for pid, fd in owners
                    if int(pid) in (bot_pid, relay_pid)]
        if not relevant:
            continue
        inode = re.search(r'\bino:(\d+)\b', line)
        assert inode, 'Relevant established socket has no inode'
        for pid, fd in relevant:
            sockets.append({'pid': pid, 'fd': fd, 'inode': int(inode.group(1)),
                            'local': endpoint(fields[3]), 'peer': endpoint(fields[4])})
    bots = [item for item in sockets if item['pid'] == bot_pid and item['peer']['port'] == port]
    assert len(bots) == 1, 'Expected exactly one established bot connection to the relay port'
    bot = bots[0]
    relays = [item for item in sockets if item['pid'] == relay_pid
              and item['local'] == bot['peer'] and item['peer'] == bot['local']]
    assert len(relays) == 1, 'Expected exactly one relay FD with the reverse bot TCP tuple'
    assert all(ipaddress.ip_address(bot[key]['address']).is_loopback for key in ('local', 'peer'))
    return {'bot': bot, 'relay': relays[0]}

def sanitized_scope(scope):
    fields = ('symbol', 'timeframe', 'brokerId', 'assetClass', 'executionMode')
    assert all(isinstance(scope.get(key), str) and scope[key] for key in (*fields, 'accountId'))
    assert scope['accountId'] != 'default' and scope.get('accountIdSource') != 'default'
    assert scope.get('scopeComplete') is True and scope.get('runtimeScopeStatus') == 'complete'
    return {**{key: scope[key] for key in fields}, 'accountHash': digest(scope['accountId'].encode())}

internals = json.loads((root / 'config/internals.json').read_text())
settings = json.loads((root / 'config/settings.json').read_text())
launch = {**internals['deployment']['pm2']['launchEnvironment'],
          'PM2_HOME': internals['services']['supervisor']['pm2Home']}
daemon_pid = int(Path(launch['PM2_HOME'], 'pm2.pid').read_text().strip())
assert Path(f'/proc/{daemon_pid}').exists()
assert Path(launch['PM2_HOME'], 'rpc.sock').exists(), 'No existing PM2 daemon'
roles = {'ogz-prime-v2': ('bot', 'run-empire-v2.js'),
         'ogz-websocket': ('websocket', 'ogzprime-ssl-server.js'),
         'ogz-stripe': ('checkout', 'public/stripe-checkout.js'),
         'ogz-supervisor': ('supervisor', 'scripts/supervisor-daemon.js')}
processes, offsets = [], {}
boot_id = Path('/proc/sys/kernel/random/boot_id').read_text().strip()
for process in json.loads(subprocess.check_output(['pm2', 'jlist'], cwd=root, env=launch)):
    if process['name'] not in roles:
        continue
    meta = process['pm2_env']
    role, script = roles[process['name']]
    assert meta['status'] == 'online' and process['pid'] > 0
    actual = dict(value.split('=', 1) for value in
                  Path(f'/proc/{process["pid"]}/environ').read_bytes().decode().split('\0')
                  if '=' in value)
    expected = {**launch, 'NODE_ENV': internals['deployment']['pm2'][role]['nodeEnv']}
    if role == 'bot':
        expected['PROFILE'] = internals['deployment']['pm2']['bot']['launchProfile']
    mismatches = [key for key, value in expected.items() if actual.get(key) != str(value)]
    alternate = [key for key in actual if key in
                 ('DOTENV_CONFIG_PATH', 'BACKTEST_DESCRIPTOR_PATH', 'BACKTEST_RUN_DESCRIPTOR',
                  'BACKTEST_RUN_DESCRIPTOR_PATH', 'EXECUTION_MODE', 'LIVE_TRADING')]
    assert not mismatches and not alternate, (process['name'], mismatches, alternate)
    assert Path(meta['pm_exec_path']) == root / script and Path(meta['pm_cwd']) == root
    processes.append({'name': process['name'], 'pid': process['pid'], 'status': meta['status'],
                      'startedAtMs': meta['pm_uptime'], 'restartCount': meta['restart_time'],
                      'processStartTicks': process_start_ticks(process['pid']),
                      'canonicalLaunchEnvironmentMatches': True, 'alternateOverrideKeys': alternate})
    offsets[process['name']] = {}
    for key in ('pm_out_log_path', 'pm_err_log_path'):
        path = Path(meta[key]); stat = path.stat()
        offsets[process['name']][key] = {'path': str(path), 'inode': stat.st_ino, 'size': stat.st_size}
assert len(processes) == 4
assert {process['name'] for process in processes} == set(roles)
assert internals['deployment']['pm2']['bot']['launchProfile'] == 'paper'
assert settings['launchProfiles']['paper']['mode'] == 'paper'
assert settings['launchProfiles']['paper']['confirmLive'] is False
relay_url = urlparse(internals['dashboard']['botRelayUrl'])
assert relay_url.scheme == 'ws' and relay_url.hostname in ('localhost', '127.0.0.1', '::1') and relay_url.port == 3010
by_name = {process['name']: process for process in processes}
ss_command = ['ss', '-Htnpe', '( sport = :3010 or dport = :3010 )']
socket_pair = relay_socket_pair(subprocess.check_output(ss_command, text=True, timeout=10),
                               by_name['ogz-prime-v2']['pid'], by_name['ogz-websocket']['pid'], 3010)
for endpoint in socket_pair.values():
    assert Path(f'/proc/{endpoint["pid"]}/fd/{endpoint["fd"]}').readlink() == Path(f'socket:[{endpoint["inode"]}]')

prior = json.loads((root / 'ogz-meta/inbox/codex/2026-12-24/tpo-control-activation/source-manifest.json').read_text())
source = {path: digest((root / path).read_bytes()) for path in prior}
write(private / f'{label}-source.json', source)
write(private / f'{label}-log-offsets.json', offsets)
state_bytes = (root / 'data/state-paper.json').read_bytes()
state = json.loads(state_bytes)
transition_bytes = (root / 'data/session-router/transition-state.json').read_bytes()
transition = json.loads(transition_bytes)
runtime_scope = sanitized_scope(transition['runtimeScope'])
assert runtime_scope['executionMode'] == 'paper'
trades = dict(state['activeTrades'])
assert all(trade['executionMode'] == 'paper' for trade in trades.values())
write(private / f'{label}-positions.json', trades)
write(private / f'{label}-closed-hashes.json', {str(t.get('orderId') or t.get('id') or i): digest(json.dumps(t, sort_keys=True).encode()) for i, t in enumerate(state['closedTrades'])})
assert Path('/proc/sys/kernel/random/boot_id').read_text().strip() == boot_id
assert all(process_start_ticks(process['pid']) == process['processStartTicks'] for process in processes)
summary = {'capturedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
           'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip(),
           'processes': processes, 'osBootId': boot_id, 'sourceCount': len(source),
           'relaySocketPair': socket_pair, 'relaySocketCommand': ss_command,
           'sourceManifestSha256': digest((private / f'{label}-source.json').read_bytes()),
           'configHashes': {name: digest((root / name).read_bytes()) for name in
                           ('config/settings.json', 'config/internals.json')},
           'credentialFileSha256': digest((root / '.env').read_bytes()),
           'stateSha256': digest(state_bytes), 'transitionSha256': digest(transition_bytes),
           'positions': [{'symbol': trade['symbol'], 'direction': trade['direction'],
                          'executionMode': trade['executionMode'],
                          'remainingQuantity': trade.get('remainingOrderQuantity')}
                         for trade in trades.values()],
           'closedPositions': len(state['closedTrades']), 'pauseReason': state.get('pauseReason'),
           'symbolHaltCount': len(state['symbolEntryHalts']),
           'transition': {**{key: transition.get(key) for key in ('state', 'freezeNewEntries', 'activeSession')},
                          'runtimeScope': runtime_scope}}
write(packet / f'runtime-{label}.json', summary)
print(json.dumps(summary, indent=2))
