"""Select exact pinned source inside mandatory disposable isolation only."""
from pathlib import Path
import hashlib, json, os, subprocess, sys
subprocess.run(['node', '-e', 'require("./test/helpers/require-isolation.cjs")()'], check=True)
packet=json.loads(Path(__file__).with_name('source-variants.json').read_text())
for path,digest in packet['workingHashes'].items():
    assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==digest, path+' working source drift'
mode=sys.argv[1]
if mode!='working':
    view=packet['variants'][mode]
    subprocess.run(['git','apply','--check','-'],input=view['patch'],text=True,check=True)
    subprocess.run(['git','apply','-'],input=view['patch'],text=True,check=True)
    for path,digest in view['hashes'].items():
        assert hashlib.sha256(Path(path).read_bytes()).hexdigest()==digest, path+' candidate mismatch'
    print('PINNED_SOURCE '+json.dumps({'mode':mode,'ref':view['ref'],'hashes':view['hashes']}),flush=True)
else:
    print('PINNED_SOURCE '+json.dumps({'mode':mode,'hashes':packet['workingHashes']}),flush=True)
os.execvp(sys.argv[2],sys.argv[2:])
