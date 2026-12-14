import gzip, hashlib, importlib.util, json, os
from pathlib import Path
assert Path('/run/ogz-helper-isolation.json').is_file()
spec=importlib.util.spec_from_file_location('archive_diagnostic','scripts/archive-diagnostic.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
w=Path('diagnostic-archive-rehearsal');w.mkdir()
s=w/'console.log'; a=w/'console.log.gz'
original=b''.join((f'console-{i:05d}:'.encode()+b'x'*110+b'\n') for i in range(20000))
s.write_bytes(original)
r=mod.capture(s,a)
assert gzip.decompress(a.read_bytes()) == original
writer=os.open(s,os.O_WRONLY|os.O_APPEND)
tail=b'written after archive capture\n'
before=s.stat()
released=mod.release(str(a)+'.receipt.json')
cut=released['releasePrefixBytes']
assert s.read_bytes()==original[cut:]
os.write(writer,tail+b'written after collapse\n');os.close(writer)
assert s.read_bytes()==original[cut:]+tail+b'written after collapse\n'
assert s.stat().st_ino==before.st_ino
assert s.stat().st_blocks < before.st_blocks
assert mod.release(str(a)+'.receipt.json')['status']=='already_released'
s2=w/'changed.log';s2.write_bytes(original);a2=w/'changed.gz';mod.capture(s2,a2)
s2.write_bytes(b'X'+original[1:])
try: mod.release(str(a2)+'.receipt.json');raise AssertionError('changed prefix accepted')
except ValueError as e: assert 'generation changed' in str(e) or 'prefix' in str(e)
assert s2.read_bytes()==b'X'+original[1:]
s3=w/'bad-archive.log';s3.write_bytes(original);a3=w/'bad-archive.gz';mod.capture(s3,a3);a3.write_bytes(b'corrupted')
try: mod.release(str(a3)+'.receipt.json');raise AssertionError('corrupt archive accepted')
except ValueError as e: assert 'archive changed' in str(e)
assert s3.read_bytes()==original
# An ambiguous release intent cannot be retried even with repeated bytes.
s4=w/'repeated.log';s4.write_bytes(b'R'*32768);a4=w/'repeated.gz';mod.capture(s4,a4)
Path(str(a4)+'.receipt.json.release-intent.json').write_text('{}')
try: mod.release(str(a4)+'.receipt.json');raise AssertionError('ambiguous retry accepted')
except ValueError as e: assert 'previous release intent' in str(e)
assert s4.read_bytes()==b'R'*32768
# Two valid captures cannot release the same original generation twice.
s5=w/'overlap.log';s5.write_bytes(b'P'*12288);a5=w/'overlap-a.gz';b5=w/'overlap-b.gz';mod.capture(s5,a5);mod.capture(s5,b5)
mod.release(str(a5)+'.receipt.json')
with s5.open('ab') as out: out.write(b'P'*8192)
assert s5.stat().st_size==12288
try: mod.release(str(b5)+'.receipt.json');raise AssertionError('overlapping capture accepted')
except ValueError as e: assert 'generation changed' in str(e)
assert s5.read_bytes()==b'P'*12288
# Both captures pass preflight; delay the second until the first publishes.
import threading
first=w/'first.log';second=w/'second.log';dest=w/'collision.gz'
first.write_bytes(b'first capture'*5000);second.write_bytes(b'second capture'*5000)
barrier=threading.Barrier(2);published=threading.Event();original_open=mod.open_regular;outcomes={}
def delayed_open(path,writable=False):
 if not writable and Path(path) in (first.absolute(),second.absolute()):
  barrier.wait(timeout=10)
  if Path(path)==second.absolute(): assert published.wait(10)
 return original_open(path,writable)
mod.open_regular=delayed_open
def run_capture(name,path):
 try: outcomes[name]=mod.capture(path,dest)
 except OSError as error: outcomes[name]={'refused':error.errno}
 finally:
  if name=='first': published.set()
t1=threading.Thread(target=run_capture,args=('first',first));t2=threading.Thread(target=run_capture,args=('second',second))
t1.start();t2.start();t1.join();t2.join();mod.open_regular=original_open
assert outcomes['first']['status']=='archive_verified'
assert outcomes['second'].get('refused')==17,outcomes
assert gzip.decompress(dest.read_bytes())==first.read_bytes()
# A receipt publication cannot replace an archive at a colliding artifact path.
collision_bytes=dest.read_bytes()
try: mod.write_receipt(dest, {'collision':True});raise AssertionError('published archive replaced by receipt')
except FileExistsError: pass
assert dest.read_bytes()==collision_bytes
print(json.dumps({'status':'verified','decodedBytes':len(original),'releasedBytes':cut,'retainedBytes':s.stat().st_size,'inodePreserved':True,'openAppendDescriptorWorksAfterRelease':True,'overlappingCaptureGenerationRefused':True,'idempotentRelease':True,'changedPrefixRefused':True,'corruptArchiveRefused':True,'ambiguousRetryRefused':True,'competingCaptureCannotReplaceArchive':True,'receiptCannotReplacePublishedArtifact':True,'noProductionFilesOpened':True}))
