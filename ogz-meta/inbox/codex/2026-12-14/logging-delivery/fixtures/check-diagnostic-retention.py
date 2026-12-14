import hashlib, importlib.util, json, os, fcntl, contextlib, io, sys
from pathlib import Path
assert Path('/run/ogz-helper-isolation.json').is_file()
spec=importlib.util.spec_from_file_location('retention','scripts/diagnostic-retention.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
w=Path('retention-rehearsal').absolute();(w/'config').mkdir(parents=True);logs=w/'pm2/logs';logs.mkdir(parents=True)
(w/'config/settings.json').write_text(json.dumps({'revision':1,'observability':{'diagnostics':{'maxBytes':1048576,'maxAgeDays':1,'fullPolicy':'expire_old_diagnostics'}}}))
(w/'config/internals.json').write_text(json.dumps({'revision':1,'services':{'supervisor':{'pm2Home':str(logs.parent)}}}))
protected=w/'data/journals/trades.jsonl';protected.parent.mkdir(parents=True);protected.write_bytes(b'protected synthetic fills, fees, learning, decisions\n')
protectedHash=hashlib.sha256(protected.read_bytes()).hexdigest()
writers={}; originals={}
for app in mod.APP_NAMES:
 for suffix in ('out','error'):
  name=app+'-'+suffix+'.log';writers[name]=os.open(logs/name,os.O_WRONLY|os.O_APPEND|os.O_CREAT,0o600);originals[name]=b''
peak=0;results=[]
for turn in range(6):
 for name,fd in writers.items():
  data=(f'{name} turn {turn} '.encode()+b'x'*123+b'\n')*800
  os.write(fd,data);originals[name]+=data
 peak=max(peak,sum((logs/n).stat().st_size for n in writers))
 r=mod.maintain(w,2000000000+turn*20);results.append(r)
 assert r['status']=='ok',r
 assert r['consoleBytesAfter']<=1048576+8*4096,r
 state=json.loads((w/'data/diagnostic-retention/state.json').read_text())
 for name,original in originals.items():
  released=state['files'][name]['releasedBytes'];assert (logs/name).read_bytes()==original[released:]
for fd in writers.values():os.close(fd)
age=mod.maintain(w,2000000000+86400+300)
assert age['status']=='ok';assert age['consoleBytesAfter']<=8*4096
assert hashlib.sha256(protected.read_bytes()).hexdigest()==protectedHash
# Continuous appends must form dated checkpoints, not refresh the whole prefix age.
age_root=w/'age-check';(age_root/'config').mkdir(parents=True);age_logs=age_root/'pm2/logs';age_logs.mkdir(parents=True)
(age_root/'config/settings.json').write_text((w/'config/settings.json').read_text())
(age_root/'config/internals.json').write_text(json.dumps({'revision':1,'services':{'supervisor':{'pm2Home':str(age_logs.parent)}}}))
age_file=age_logs/'ogz-prime-v2-out.log';anchor=2000000000-2000000000%60
for offset in [0,20,40,60,80]:
 with age_file.open('ab') as out:out.write(bytes([65+offset//20])*4096)
 assert mod.maintain(age_root,anchor+offset)['status']=='ok'
age_result=mod.maintain(age_root,anchor+86450)
assert age_result['retiredThisCheckBytes']==12288,age_result
assert age_file.read_bytes()==b'D'*4096+b'E'*4096
# Age eligibility ends inside a block: retain the fresh suffix in full.
unaligned=w/'unaligned';(unaligned/'config').mkdir(parents=True);ulogs=unaligned/'pm2/logs';ulogs.mkdir(parents=True)
(unaligned/'config/settings.json').write_text((w/'config/settings.json').read_text())
(unaligned/'config/internals.json').write_text(json.dumps({'revision':1,'services':{'supervisor':{'pm2Home':str(ulogs.parent)}}}))
uf=ulogs/'ogz-prime-v2-out.log';uf.write_bytes(b'O'*5000);mod.maintain(unaligned,anchor)
with uf.open('ab') as out:out.write(b'N'*10000)
mod.maintain(unaligned,anchor+120)
u=mod.maintain(unaligned,anchor+86400+60)
assert u['retiredThisCheckBytes']==4096,u
assert uf.read_bytes()==b'O'*904+b'N'*10000
# A small aged prefix must not mislabel a larger size-driven retirement.
mixed=w/'mixed';(mixed/'config').mkdir(parents=True);mlogs=mixed/'pm2/logs';mlogs.mkdir(parents=True)
(mixed/'config/settings.json').write_text((w/'config/settings.json').read_text())
(mixed/'config/internals.json').write_text(json.dumps({'revision':1,'services':{'supervisor':{'pm2Home':str(mlogs.parent)}}}))
mf=mlogs/'ogz-prime-v2-out.log';mf.write_bytes(b'O'*4096);mod.maintain(mixed,anchor)
with mf.open('ab') as out:out.write(b'N'*2097152)
m=mod.maintain(mixed,anchor+86460)
assert m['retiredThisCheck'][0]['reason']=='size',m
assert m['retiredThisCheck'][0]['ageEligibleBytes']==4096
assert m['retiredThisCheck'][0]['sizePressureBytes']>4096
receipt_file=next((mixed/'data/diagnostic-retention').glob('20??-??-??.json'))
daily=json.loads(receipt_file.read_text());record=next(iter(daily['files'].values()));total=next(iter(record['policyTotals'].values()))
assert total['reasonBytes']['size']==m['retiredThisCheckBytes'] and total['reasonBytes']['age']==0
# A cooperating archive operation owns a selected file: totals are explicitly unknown.
lockfd=os.open(logs/'ogz-prime-v2-out.log',os.O_RDWR)
fcntl.flock(lockfd,fcntl.LOCK_EX|fcntl.LOCK_NB)
locked_bytes=(logs/'ogz-prime-v2-out.log').read_bytes()
partial=mod.maintain(w,2000000000+86400+350)
assert partial['status']=='degraded' and partial['measurementComplete'] is False,partial
assert partial['consoleBytesBefore'] is None and partial['consoleBytesAfter'] is None and partial['overTargetBytes'] is None
assert partial['unmeasuredFiles']==['ogz-prime-v2-out.log']
assert (logs/'ogz-prime-v2-out.log').read_bytes()==locked_bytes
os.close(lockfd)
# Archive capture remains supported; a second prefix-removal owner is refused.
archive_spec=importlib.util.spec_from_file_location('archive','scripts/archive-diagnostic.py');archive=importlib.util.module_from_spec(archive_spec);archive_spec.loader.exec_module(archive)
owned=w/'owned';(owned/'config').mkdir(parents=True);ologs=owned/'pm2/logs';ologs.mkdir(parents=True)
(owned/'config/settings.json').write_text((w/'config/settings.json').read_text())
(owned/'config/internals.json').write_text(json.dumps({'revision':1,'services':{'supervisor':{'pm2Home':str(ologs.parent)}}}))
of=ologs/'ogz-prime-v2-out.log';of.write_bytes(b'O'*16384)
mod.maintain(owned,anchor)
arc=owned/'before.gz';archive.capture(of,arc)
refused=archive.release(str(arc)+'.receipt.json')
assert refused['status']=='blocked' and refused['reason']=='prefix_owned_by_diagnostic_retention',refused
assert of.read_bytes()==b'O'*16384
# An observed unsupported truncate must stay invalid even after later regrowth.
with of.open('wb') as f:f.write(b'R'*4096)
shrunk=mod.maintain(owned,anchor+10);assert shrunk['status']=='degraded'
with of.open('ab') as f:f.write(b'N'*12288)
regrown=mod.maintain(owned,anchor+86460)
assert regrown['status']=='degraded' and regrown['retiredThisCheckBytes']==0
assert of.read_bytes()==b'R'*4096+b'N'*12288
# An archive release completed before adoption is safe to adopt as a fresh prefix.
priorfile=ologs/'ogz-prime-v2-error.log';priorfile.write_bytes(b'P'*16384)
priorarc=owned/'prior.gz';archive.capture(priorfile,priorarc)
assert archive.release(str(priorarc)+'.receipt.json')['status']=='verified_prefix_released'
assert priorfile.read_bytes()==b'P'*4096
mod.maintain(owned,anchor+86470)
with priorfile.open('ab') as f:f.write(b'F'*12288)
mod.maintain(owned,anchor+86480)
assert priorfile.read_bytes()==b'P'*4096+b'F'*12288
# First adoption races a supported archive release between open and lock.
race=w/'adoption-race';(race/'config').mkdir(parents=True);rlogs=race/'pm2/logs';rlogs.mkdir(parents=True)
(race/'config/settings.json').write_text((w/'config/settings.json').read_text())
(race/'config/internals.json').write_text(json.dumps({'revision':1,'services':{'supervisor':{'pm2Home':str(rlogs.parent)}}}))
rf=rlogs/'ogz-prime-v2-out.log';rf.write_bytes(b'B'*16384);ra=race/'before.gz';archive.capture(rf,ra)
original_flock=fcntl.flock;interleaved=False
def interleave(fd,operation):
 global interleaved
 descriptor=fd if isinstance(fd,int) else fd.fileno()
 if not interleaved and os.readlink('/proc/self/fd/'+str(descriptor))==str(rf):
  interleaved=True
  assert archive.release(str(ra)+'.receipt.json')['status']=='verified_prefix_released'
 return original_flock(fd,operation)
fcntl.flock=interleave
try:race_result=mod.maintain(race,anchor)
finally:fcntl.flock=original_flock
assert interleaved and race_result['status']=='ok' and race_result['consoleBytesBefore']==4096,race_result
assert mod.maintain(race,anchor+20)['status']=='ok'
with rf.open('ab') as f:f.write(b'N'*12288)
assert mod.maintain(race,anchor+40)['status']=='ok'
assert rf.read_bytes()==b'B'*4096+b'N'*12288
# A previous interrupted operation is explicit, and prevents further deletion.
pending=w/'data/diagnostic-retention/pending.json';pending.write_text(json.dumps({'file':'ogz-prime-v2-out.log','identity':[0,0],'from':0,'to':4096}))
unchanged={n:(logs/n).read_bytes() for n in writers}
blocked=mod.maintain(w,2000000000+86400+400)
assert blocked['status']=='degraded' and 'unfinished' in blocked['reason']
assert all((logs/n).read_bytes()==b for n,b in unchanged.items())
# The actual CLI sends a degraded persisted result to the systemd error channel.
mod.ROOT=w
sys.argv=['diagnostic-retention.py','--status']
out=io.StringIO();err=io.StringIO()
with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
 assert mod.main()==1
assert out.getvalue()=='' and json.loads(err.getvalue())['status']=='degraded'
print(json.dumps({'degradedCliVisibleOnStderr':True,'stdoutRemainsQuiet':True}))
print(json.dumps({'status':'verified','cleanupTargetBytes':1048576,'measuredPeakBeforeChecksBytes':peak,'lastSizeCheckBytes':results[-1]['consoleBytesAfter'],'afterAgeExpiryBytes':age['consoleBytesAfter'],'turnovers':6,'actualAppendFileDescriptors':8,'allRetainedSuffixesExact':True,'protectedTradeFileUnchanged':True,'pendingOperationVisibleAndPreserved':True,'continuousAppendAgeExpiryVerified':True,'freshBytesProtectedAtAgeBlockBoundary':True,'sizePressureReasonAndDailyTotalsCorrect':True,'skippedFileTotalsExplicitlyIncomplete':True,'singlePrefixOwnerEnforced':True,'archiveFirstAdoptionInterleavingVerified':True,'observedExternalShrinkRemainsInvalidAfterRegrowth':True,'limitation':'periodic target, not hard filesystem quota'}))
