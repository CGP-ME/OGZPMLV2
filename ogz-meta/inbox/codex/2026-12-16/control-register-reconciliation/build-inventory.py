#!/usr/bin/env python3
"""Documentation-only census; never imports bot modules or changes configuration."""
import collections
import csv
import hashlib
import json
import subprocess
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[5]
HERE = Path(__file__).resolve().parent
REGISTER = ROOT / 'ogz-meta/inbox/codex/2026-12-10/provisional-values-register'
head = subprocess.check_output(['git', '-C', str(ROOT), 'rev-parse', 'HEAD']).decode().strip()
view = json.loads((HERE / 'settings-view.json').read_text())


def leaves(value, parts=()):
    if isinstance(value, dict):
        for key, item in value.items():
            yield from leaves(item, parts + (str(key),))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            yield from leaves(item, parts + (str(index),))
    else:
        yield parts, value


def numeric(value):
    return isinstance(value, (float, int)) and not isinstance(value, bool)


def encoded(mapping, parts):
    return json.dumps(mapping[parts], ensure_ascii=True) if parts in mapping else 'ABSENT'


rows = []
sources = {}
for filename in ('config/settings.json', 'config/internals.json'):
    working_bytes = (ROOT / filename).read_bytes()
    committed_bytes = subprocess.check_output(['git', '-C', str(ROOT), 'show', f'{head}:{filename}'])
    working = json.loads(working_bytes)
    old = dict(leaves(json.loads(committed_bytes)))
    new = dict(leaves(working))
    work_hash = hashlib.sha256(working_bytes).hexdigest()
    assert view['sources'][filename] == work_hash, 'settings view is stale: ' + filename
    sources[filename] = {'workingSha256': work_hash, 'committedSha256': hashlib.sha256(committed_bytes).hexdigest()}
    for parts in sorted(set(old) | set(new)):
        if not (numeric(old.get(parts)) or numeric(new.get(parts))):
            continue
        path = '.'.join(parts)
        lookup = path if filename.endswith('/settings.json') else 'internals.' + path
        descriptor_path = lookup if lookup in view['fields'] else None
        match = 'direct_path' if descriptor_path else 'not_matched'
        if not descriptor_path:
            owner = 'config:' + Path(filename).name + ':' + path
            candidates = [name for name, field in view['fields'].items() if field['source'] == owner]
            if len(candidates) == 1:
                descriptor_path, match = candidates[0], 'exact_source_receipt'
        if not descriptor_path and parts[-1].isdigit():
            parent = lookup.rsplit('.', 1)[0]
            if view['fields'].get(parent, {}).get('type') == 'array':
                descriptor_path, match = parent, 'array_parent'
        field = view['fields'].get(descriptor_path, {})
        explicit = (filename.endswith('/settings.json') and len(parts) >= 4
                    and parts[0] == 'strategies' and parts[2] == 'entryConfirmation'
                    and working['strategies'][parts[1]]['entryConfirmation'].get('calibration') == 'provisional')
        family = '.'.join(parts[:2]) if parts[0] in {'strategies', 'exitContracts', 'launchProfiles'} else parts[0]
        rows.append({
            'owner_file': filename, 'owner_path': path,
            'json_pointer': '/' + '/'.join(p.replace('~', '~0').replace('/', '~1') for p in parts),
            'family': family, 'committed_value': encoded(old, parts), 'working_value': encoded(new, parts),
            'working_differs': encoded(old, parts) != encoded(new, parts),
            'value_status': 'explicit_provisional' if explicit else 'existing_value_no_calibration_claim',
            'descriptor_match': match, 'descriptor_path': descriptor_path or '',
            'descriptor_unit': field.get('unit', ''), 'descriptor_label': field.get('label', ''),
            'declared_effect': field.get('effect', ''),
            'view_editable': field.get('editable', '') if descriptor_path else '',
        })

for filename, expected in view['sources'].items():
    assert hashlib.sha256((ROOT / filename).read_bytes()).hexdigest() == expected, filename

target = REGISTER / 'current-numeric-inventory.csv'
with target.open('w', newline='') as output:
    writer = csv.DictWriter(output, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
summary = {
    'checkedAtPacific': datetime.now(ZoneInfo('America/Los_Angeles')).isoformat(),
    'sourceHead': head, 'sourceFiles': sources, 'descriptorSource': view['sources'],
    'numericRows': len(rows), 'rowsByFile': dict(collections.Counter(r['owner_file'] for r in rows)),
    'workingDifferences': sum(r['working_differs'] for r in rows),
    'explicitProvisionalRows': sum(r['value_status'] == 'explicit_provisional' for r in rows),
    'descriptorMatches': dict(collections.Counter(r['descriptor_match'] for r in rows)),
    'families': dict(sorted(collections.Counter(r['owner_file'] + ':' + r['family'] for r in rows).items())),
    'inventorySha256': hashlib.sha256(target.read_bytes()).hexdigest(),
    'limits': [
        'Every numeric leaf in the union of HEAD and working versions of the two canonical files; booleans are not counted as numbers.',
        'No override precedence, active-profile status, source literal census, consumer correctness, Save or browser acceptance inferred.',
        'Descriptor matching uses direct paths, unique exact owner receipts or numeric-array parents. Unmatched is not proof that every possible editing route is absent.',
        'Existing values, operational constants and operator risk limits are not reclassified as newly chosen placeholders.',
        'Working source retains inherited changes. No production setting, runtime process or saved trading state changed.',
    ],
}
(HERE / 'inventory-summary.json').write_text(json.dumps(summary, indent=2) + '\n')
print(json.dumps({k: v for k, v in summary.items() if k not in {'families', 'descriptorSource', 'sourceFiles'}}, indent=2))
