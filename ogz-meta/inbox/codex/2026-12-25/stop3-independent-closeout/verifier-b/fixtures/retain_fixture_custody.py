#!/usr/bin/env python3
"""Retain exact external fixture bytes after first-pass freeze; no application run."""
from pathlib import Path
import hashlib
import json
import shlex
import subprocess

ROOT = Path(__file__).resolve().parents[7]
PACKET = Path(__file__).resolve().parent.parent
PIN = '3b751e40ca8ecd6a5bea2c12bbc562268f12067f'
packet_relative = str(PACKET.relative_to(ROOT))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(path, value):
    path.write_text(json.dumps(value, indent=2, sort_keys=True) + '\n')


frozen = {
    'REPORT.md': '6bdedb3834212a47d26cc08b980a41569eef9a2c0ab12e2c4ac2da494a1734c9',
    'CENSUS.md': '50a292082c38d7e5a361b843794395e42ff9a454a9bb96c38f3e4ac0d23e249c',
    'execution-evidence.tar.gz': '61afb2f05dc91dfc018fd9891530ddb3ab8f39c7f18333352ef13a5ca73211a3',
    'SOURCE-MANIFEST.json': '2c4ffc80d3ddfe8e88aff87b7ff3b6175dd0c592b1bd505dad38b52d23f2f381'
}
for name, expected in frozen.items():
    assert sha((PACKET / name).read_bytes()) == expected, name

tracked = set(subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', PIN], cwd=ROOT, text=True).splitlines())
receipts = [json.loads(p.read_text()) for p in sorted((PACKET / 'runs').glob('*/receipt.json'))]
items = {}
for receipt in receipts:
    for path, expected in receipt['fixtures'].items():
        item = items.setdefault(path, {'sha256': expected, 'runs': []})
        assert item['sha256'] == expected, path
        item['runs'].append(receipt['label'])

relocations = {}
for path, item in items.items():
    original = ROOT / path
    data = original.read_bytes()
    assert sha(data) == item['sha256'], path
    item['bytes'] = len(data)
    if path in tracked:
        committed = subprocess.check_output(['git', 'show', PIN + ':' + path], cwd=ROOT)
        assert committed == data, path
        item['custody'] = 'exact_committed_pin_bytes'
        item['availableAt'] = path
    elif path.startswith(packet_relative + '/'):
        item['custody'] = 'lane_delivery_fixture'
        item['availableAt'] = path
    else:
        copy = PACKET / 'fixtures' / 'provenance-copies' / path
        copy.parent.mkdir(parents=True, exist_ok=True)
        if copy.exists():
            assert copy.read_bytes() == data, path
        else:
            copy.write_bytes(data)
        assert copy.read_bytes() == original.read_bytes()
        item['custody'] = 'external_uncommitted_exact_provenance_copy'
        item['availableAt'] = str(copy.relative_to(ROOT))
        item['originalPreserved'] = True
        relocations[path] = item['availableAt']

unaccounted = set()
for receipt in receipts:
    for capture in receipt['loadedSourceRecords']:
        for path in capture:
            if path not in tracked and path not in items:
                unaccounted.add(path)
assert not unaccounted, sorted(unaccounted)

commands = []
for receipt in receipts:
    original_command = receipt['command']
    relocated_command = [relocations.get(arg, arg) for arg in original_command]
    if relocated_command != original_command:
        commands.append({'label': receipt['label'], 'originalCommand': original_command,
                         'relocatedCommand': relocated_command,
                         'relocatedCommandShell': shlex.join(relocated_command)})

save(PACKET / 'FIXTURE-CUSTODY.json', {
    'pin': PIN, 'checkedFixtureCount': len(items),
    'counts': {kind: sum(item['custody'] == kind for item in items.values()) for kind in
               ['exact_committed_pin_bytes', 'lane_delivery_fixture', 'external_uncommitted_exact_provenance_copy']},
    'fixtures': items, 'unaccountedUntrackedCompiledPaths': sorted(unaccounted),
    'frozenIdentitiesPreserved': frozen,
    'limits': [
        'Original command receipts and frozen evidence are unchanged. Five path-relocated command arrays are supplied separately for the provenance-copy locations; they were not executed in this exchange.',
        'The copied completed-learning fixture has an unused historical base branch requiring base-source.json. The retained command uses its candidate branch, which does not read or write that source overlay; no base branch execution is supported by this packet.',
        'All retained commands still require the named pinned source, installed dependencies and mandatory isolation capability. No inherited original is proposed for staging.'
    ]
})
save(PACKET / 'FIXTURE-COMMAND-RELOCATION.json', {
    'reason': 'Five external uncommitted fixture originals are retained byte-for-byte under this lane. Substitute only their fixture and node-entry path arguments when reproducing from proposed delivery.',
    'sourceIdentityAndFixtureBytesUnchanged': True, 'executedDuringExchange': False,
    'mapping': relocations, 'commands': commands
})
for name, expected in frozen.items():
    assert sha((PACKET / name).read_bytes()) == expected, name
print(json.dumps({'fixtures': len(items), 'committed': sum(v['custody'] == 'exact_committed_pin_bytes' for v in items.values()),
                  'lane': sum(v['custody'] == 'lane_delivery_fixture' for v in items.values()),
                  'copies': len(relocations), 'relocatedCommands': len(commands), 'frozenBytesPreserved': True}))
