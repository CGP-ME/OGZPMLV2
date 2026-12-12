"""Bounded synthetic admission diagnostic; run only through test-isolated.py."""
import hashlib
import json
from pathlib import Path
import runpy
import tempfile

source = Path('tools/backtest-matrix.py')
api = runpy.run_path(str(source))
row = {'timestamp': 1700000000000, 'open': 100, 'high': 101,
       'low': 99, 'close': 100, 'volume': 5}
matching = {'symbol': 'TSLA', 'timeframe': '15m', 'provider': 'alpaca'}
conflicting = {'symbol': 'NVDA', 'timeframe': '1h', 'provider': 'kraken'}
packets = {
    'matching_outer': {**matching, 'candles': [row]},
    'conflicting_outer': {**conflicting, 'candles': [row]},
    'conflicting_metadata_control': {'metadata': conflicting, 'candles': [row]},
}
observations = []
with tempfile.TemporaryDirectory(prefix='gauntlet-identity-fixture-') as fixture_dir:
    for name, packet in packets.items():
        target = Path(fixture_dir) / (name + '.json')
        target.write_text(json.dumps(packet))
        declaration = {**matching, 'candleFile': str(target)}
        result = api['load_gauntlet_inputs']({'streams': [declaration]}, {})
        rejected = api['rejected'](result)
        observation = {'case': name, 'input_outer_identity': {
            key: packet.get(key) for key in matching},
            'input_metadata': packet.get('metadata'), 'declared_identity': matching,
            'admission': 'rejected' if rejected else 'accepted'}
        if rejected:
            observation['failure'] = result
        else:
            admitted = result[('TSLA', '15m')]
            observation['forwarded_metadata'] = admitted['metadata']
            observation['forwarded_candles'] = admitted['candles']
            observation['receipt_has_input_hash'] = bool(admitted['receipt']['sha256'])
        observations.append(observation)
print(json.dumps({'diagnostic': 'gauntlet_wrapper_identity_admission',
                  'source': str(source),
                  'source_sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
                  'scope': 'Python admission only; no trading worker or price effects exercised',
                  'temporary_files_removed': True,
                  'observations': observations}, indent=2))
