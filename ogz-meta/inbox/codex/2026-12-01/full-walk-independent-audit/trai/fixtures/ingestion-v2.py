#!/usr/bin/env python3
"""Actual ingestion methods with synthetic input only, run inside helper isolation."""
import importlib.util, json, pathlib, os
marker = json.loads(pathlib.Path('/run/ogz-helper-isolation.json').read_text())
assert marker['projectRoot'] == os.getcwd()
for namespace in ['mnt', 'net', 'pid']:
    assert os.readlink('/proc/self/ns/' + namespace) != marker['hostNamespaces'][namespace]
spec = importlib.util.spec_from_file_location('trai_data_ingestion', 'trai_brain/data_ingestion.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
marker = 'SYNTHETIC_SECRET_ABCDEFGHIJKLMNOPQRSTUVWXYZ'
message = 'Trading strategy technical development testing content only. ' + marker + ' This is a synthetic fixture and not a credential.'
base = pathlib.Path('/tmp/trai-ingestion-fixture')
base.mkdir()
sample = base / 'synthetic.json'
sample.write_text(json.dumps({'messages': [{'content': message}]}))
ingestion = module.TRAIDataIngestion()
result = ingestion.process_json_file(str(sample))
contents = [m['content'] for messages in ingestion.categories.values() for m in messages]
assert any(marker in c for c in contents)
assert ingestion.stats['secrets_filtered'] == 0
print('RECEIPT ' + json.dumps({'name': 'json_ingestion_does_not_filter', 'result': result, 'synthetic_marker_retained': True}))

sample_text = base / 'synthetic.md'
sample_text.write_text('## Trading strategy\n' + message)
stream = module.TRAIDataIngestion()
result = stream._process_large_file_streaming(str(sample_text))
contents = [m['content'] for messages in stream.categories.values() for m in messages]
assert stream.stats['secrets_filtered'] > 0
assert any(marker in c for c in contents)
assert any(marker[:20] in e['preview'] for e in stream.stats['filtered_patterns'])
print('RECEIPT ' + json.dumps({'name': 'large_file_filter_then_original_content_storage', 'result': result, 'synthetic_marker_retained': True, 'limitation': 'Direct production streaming method invoked with a short synthetic file; dispatcher size threshold not exercised.'}))

strings = base / 'strings.json'
strings.write_text(json.dumps([message]))
error = None
try:
    module.TRAIDataIngestion().process_json_file(str(strings))
except AttributeError as exc:
    error = str(exc)
assert error and 'items' in error
print('RECEIPT ' + json.dumps({'name': 'supported_string_message_shape_fails', 'error': error}))
print('ALL_SYNTHETIC_INGESTION_ASSERTIONS_PASSED')
