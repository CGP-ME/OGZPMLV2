from pathlib import Path
import base64, hashlib, json, subprocess

assert Path('/run/ogz-helper-isolation.json').is_file(), 'mandatory isolation absent'
root = Path(__file__).resolve().parent
source = json.loads((root / 'pinned-source.json').read_text())
for name, content in source['restore'].items():
    Path(name).write_bytes(base64.b64decode(content))
for name, digest in source['hashes'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest() == digest, name
print('SOURCE_VERIFIED=' + json.dumps({
    'base': source['base'], 'candidateSha256': source['candidateSha256'], 'files': len(source['hashes']),
}), flush=True)

data = root / 'tsla-15m-membership.json'
data.write_text(json.dumps([{'time': 1735828200000, 'open': 100, 'high': 101, 'low': 99, 'close': 100, 'volume': 1000}]))
common = ['--data=' + str(data), '--fee-profile=ttp_real', '--profile=current-eval', '--real']
contracts = json.loads(Path('config/settings.json').read_text())['exitContracts']
names = [name for name in contracts if name != 'default']
cases = [(name, ['--solo=' + name], [name.lower()]) for name in names]
cases += [
    ('mixed_case_duplicates', ['--solo= rSi , nowickIMBALANCE , RSI '], ['rsi', 'nowickimbalance']),
    ('strategy_alias', ['--strategy', ' rSi, NoWickImbalance '], ['rsi', 'nowickimbalance']),
    ('unknown', ['--solo=RSI_typo'], None),
    ('mixed_unknown', ['--solo=RSI,RSI_typo'], None),
    ('unknown_alias', ['--strategy', 'RSI_typo'], None),
    ('default_not_strategy', ['--solo=default'], None),
    ('confluence_not_strategy', ['--solo=VolumeProfile'], None),
    ('prototype_name', ['--solo=__proto__'], None),
    ('constructor_name', ['--solo=constructor'], None),
    ('empty_membership', ['--solo=,'], None),
    ('unsupported_spaced_solo', ['--solo', 'RSI'], None),
]
summary = []
for label, arguments, expected in cases:
    command = ['node', '--require', str(root / 'capture.cjs'), 'tools/parallel-backtest.js', *common, *arguments]
    result = subprocess.run(command, capture_output=True, text=True, timeout=20)
    print('CASE=' + json.dumps({'label': label, 'command': command, 'exitCode': result.returncode,
        'stdout': result.stdout, 'stderr': result.stderr}), flush=True)
    captures = [json.loads(line.split('=', 1)[1]) for line in result.stdout.splitlines() if line.startswith('MEMBERSHIP_CAPTURE=')]
    if expected is None:
        assert result.returncode == 1 and not captures, label
        assert 'cli_input' in result.stderr, label
        summary.append({'label': label, 'admitted': False, 'workerProcessesCreated': 0})
    else:
        assert result.returncode == 73 and len(captures) == 1, label
        captured = captures[0]
        assert captured['validationErrors'] == [], label
        assert sorted(set(captured['soloStrategies'])) == sorted(expected), label
        assert sorted(name.lower() for name in captured['registeredStrategies']) == sorted(expected), label
        assert set(captured['activeStrategies']).issubset(captured['registeredStrategies']), label
        summary.append({'label': label, 'admitted': True, 'registeredStrategies': captured['registeredStrategies'],
            'activeStrategies': captured['activeStrategies'], 'workerProcessesCreated': 0})
print('MEMBERSHIP_FINISHED=' + json.dumps({'base': source['base'], 'candidateSha256': source['candidateSha256'],
    'cases': len(cases), 'results': summary, 'workerProcessesCreated': 0}), flush=True)
