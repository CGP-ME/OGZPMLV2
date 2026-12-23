from pathlib import Path
import gzip,hashlib,json,subprocess,sys
p=Path(__file__).resolve().parent
meta=json.loads(gzip.decompress((p/'source-pin-metadata.json.gz').read_bytes()))
ref=sys.argv[1] if len(sys.argv)>1 else meta['candidate']
def git_source(name):
    source=ref if name=='config/settings.json' else meta['base']
    return subprocess.check_output(['git','show',source+':'+name]).decode()
overlay={name:git_source(name) for name in meta['overlayPaths']}
for name,body in overlay.items():
    assert hashlib.sha256(body.encode()).hexdigest()==meta['manifest'][name]['sha256'],name
baseline=subprocess.check_output(['git','show',meta['base']+':config/settings.json']).decode()
bundle={'base':meta['base'],'candidate':meta['candidate'],'manifest':meta['manifest'],'overlay':overlay,'baselineConfig':baseline,'baselineConfigSha256':meta['baselineConfigSha256']}
raw=(json.dumps(bundle,indent=2)+'\n').encode()
assert hashlib.sha256(raw).hexdigest()==meta['bundleSha256']
target=p/'source-pin.json';target.write_bytes(raw);target.chmod(0o600)
print('Recreated exact source-pin bundle; SHA256 '+meta['bundleSha256'])
