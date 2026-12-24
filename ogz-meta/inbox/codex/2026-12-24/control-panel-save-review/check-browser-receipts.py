#!/usr/bin/env python3
"""Read retained private browser JSON; emit only allowlisted, sanitized joins."""
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[5]
PACKET = Path(__file__).resolve().parent
PRIVATE = ROOT / 'ogz-meta/inbox/codex/2026-12-24/stop3-customer-browser/private'
HEAD = 'e2a0f090a62105f58d12985b1680b22f51936038'
sha = lambda value: hashlib.sha256(value).hexdigest()
names = ['browser-first.json', 'browser-save.json']
receipts = [json.loads((PRIVATE / name).read_text()) for name in names]
first, saved = receipts
out = {'sourceHead': HEAD, 'privateInputs': {name: {'sha256': sha((PRIVATE / name).read_bytes()), 'bytes': (PRIVATE / name).stat().st_size} for name in names}, 'checks': [], 'limits': [
    'Retained Chromium observations, not an independent new browser session.',
    'Live Save changes only raw text 9 to 9.0; the submitted numeric value remains 9 and changed is false.',
    'One available live bot; independent multiple-owner, changed-value, stale and transport contrasts are isolated evidence.',
    'HTTP authentication startup rejections exist; no claim of an error-free browser console.',
    'Recorded response digests are compared to committed bytes; response bodies are not re-fetched here.',
]}

def check(name, actual):
    out['checks'].append({'name': name, 'passed': bool(actual)})

for name, item in zip(names, receipts):
    check(name + ': completed observation has no page errors', item['completed'] is True and item['pageErrors'] == [])
    check(name + ': control HTML served 200 and no-store', item['controlPage']['status'] == 200 and 'no-store' in item['controlPage']['cacheControl'])
    check(name + ': one available owner', item['ownerCount'] == 1)
    check(name + ': settings and internals unchanged during observation', item['before'] == item['after'])
    for path, digest in item['before'].items():
        check(name + ': ' + path + ' equals committed bytes', digest == sha(subprocess.check_output(['git', 'show', HEAD + ':' + path], cwd=ROOT)))
    relevant = [r for r in item['sourceResponses'] if r['path'] in ['/js/core.js', '/js/websocket.js', '/js/panels/configuration-settings.js', '/css/panels/configuration-settings.css']]
    check(name + ': all four control assets observed', {r['path'] for r in relevant} == {'/js/core.js', '/js/websocket.js', '/js/panels/configuration-settings.js', '/css/panels/configuration-settings.css'})
    for path in sorted({r['path'] for r in relevant}):
        expected = sha(subprocess.check_output(['git', 'show', HEAD + ':public' + path], cwd=ROOT))
        check(name + ': delivered ' + path + ' matches pin', all(r['status'] == 200 and r['deliveredSha256'] == r['localSha256'] == expected for r in relevant if r['path'] == path))

request, = saved['saveRequests']
reply = saved['saveReply']
path = 'strategies.EMASMACrossover.fastPeriod'
check('exactly one live Save, carrying numeric 9', request['type'] == 'save_settings' and request['changes'] == {path: 9})
check('request joins returned owner and request ID', request['ownerId'] == reply['ownerId'] and request['requestId'] == reply['requestId'])
check('request uses displayed revision/hash', request['expectedRevision'] == saved['configuration']['settings'] and request['expectedSettingsHash'] == saved['configuration']['settingsHash'])
check('actual reply confirms saved/applied but unchanged', reply['success'] is True and reply['saved'] is True and reply['applied'] is True and reply['changed'] is False)
check('reply values match requested value', reply['fields'][path]['value'] == request['changes'][path] == 9)
check('full configuration identity equal before/reply/after/reload', saved['configuration'] == reply['configuration'] == saved['afterSaveConfiguration'] == saved['reloadConfiguration'])
check('UI value returns to canonical 9 with Save disabled and survives reload', saved['afterSaveValue'] == saved['reloadValue'] == '9' and saved['afterSaveDisabled'] is True)
check('invalid draft names validation and sends no request', saved['invalidDraft']['requestsSent'] == 0 and 'Invalid value for EMA' in saved['invalidDraft']['message'])
check('review shows typed 9.0 before save', '9.0' in saved['reviewText'])
check('confirmation identifies the replying owner and qualifies effect/trade proof', saved['saveMessage'] == 'Bot confirmed settings saved and applied for ' + reply['ownerId'] + '. Effect timing is shown per field; this is not a trade receipt.')
check('first and save observations share the same full config identity', first['configuration'] == saved['configuration'])
controls = first['controls']
check('twenty distinct controls present and enabled', len(controls) == len({c['path'] for c in controls}) == 20 and all(c['present'] is True and c['disabled'] is False for c in controls))
for control in controls:
    field = reply['fields'][control['path']]
    raw = str(field['value']).lower() if isinstance(field['value'], bool) else str(field['value'])
    check('rendered value joins bot field: ' + control['path'], control['value'] == raw)
periods = [c for c in controls if c['path'] in [path, 'strategies.EMASMACrossover.slowPeriod']]
check('real browser also shows the mixed-timing badge discrepancy', len(periods) == 2 and all(c['effect'] == 'New trades only' and 'next_EMASMACrossover_observation_and_new_trade_reversal_policy' == reply['fields'][c['path']]['effect'] for c in periods))
out['facts'] = {'controls': len(controls), 'liveSaveRequests': len(saved['saveRequests']), 'numericValueBeforeAndAfter': 9, 'changed': reply['changed'], 'revision': reply['configuration']['settings'], 'browserVersion': saved['browserVersion'], 'invalidDraftRequests': saved['invalidDraft']['requestsSent'], 'pageErrors': len(saved['pageErrors']), 'consoleErrorCount': len(saved['consoleErrors']), 'recordedHttpStatusCounts': {str(status): sum(r['status'] == status for r in saved['http']) for status in sorted({r['status'] for r in saved['http']})}, 'mixedTimingBadges': [c['effect'] for c in periods]}
out['failed'] = [c['name'] for c in out['checks'] if not c['passed']]
(PACKET / 'browser-receipt-checks.json').write_text(json.dumps(out, indent=2) + '\n')
print(json.dumps({'checks': len(out['checks']), 'failed': out['failed'], 'facts': out['facts']}, indent=2))
raise SystemExit(bool(out['failed']))
