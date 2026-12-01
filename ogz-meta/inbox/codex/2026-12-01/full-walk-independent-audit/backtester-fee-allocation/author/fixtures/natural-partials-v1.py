"""Actual main, native synthetic bars and natural strategy partials; no method mocks."""
import base64, datetime, hashlib, importlib.util, json, math, os, subprocess, tempfile
from pathlib import Path
root=Path.cwd(); here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('matrix',root/'tools/backtest-matrix.py')
matrix=importlib.util.module_from_spec(spec); spec.loader.exec_module(matrix)
plan={'confidence':[.4],'atrMinPercent':[.1],'stopLoss':{'values':[-1],'paths':['exitContracts.EMASMACrossover.stopLossPercent'],'unit':'percent'},'baseProfile':'paper','strategies':['EMASMACrossover'],'identity':{'broker':'alpaca','assetClass':'stocks','tradingPair':'TSLA','symbols':['TSLA'],'candleTimeframe':'15m'},'feeProfile':'ttp_real'}
settings=json.loads((root/'config/settings.json').read_text())
settings['exitContracts']['EMASMACrossover']['partialExit'].update({'enabled':True,'triggerR':.2,'fraction':.5})
cell=matrix.expand_grid(plan)[0]
prepared=matrix.prepare_settings(settings,plan,cell)
assert isinstance(prepared,tuple),prepared
settings,receipt=prepared
(root/'config/settings.json').write_text(json.dumps(settings,indent=2)+'\n')
count=int(os.environ['FEE_PROOF_BARS']); candles=[]
day=datetime.datetime(2026,11,2,14,30,tzinfo=datetime.timezone.utc); previous=10.0
while len(candles)<count:
 if day.weekday()<5:
  for bar in range(26):
   i=len(candles); close=10+.55*math.sin(i/8)+.002*i
   candles.append({'timestamp':int((day+datetime.timedelta(minutes=15*bar)).timestamp()*1000),'open':previous,'high':max(previous,close)+.06,'low':min(previous,close)-.06,'close':close,'volume':10000+73*(i%17),'symbol':'TSLA','timeframe':'15m'})
   previous=close
   if len(candles)==count: break
 day+=datetime.timedelta(days=1)
assert not matrix.rejected(matrix.validate_candles(candles,plan['identity']))
work=Path(tempfile.mkdtemp(prefix='fee-proof-')); data=work/'alpaca-TSLA-15m-synthetic.json'; data.write_text(json.dumps(candles)+'\n')
descriptor={'schemaVersion':1,'launchProfile':'matrix-replay','identity':plan['identity'],'data':{'candleFile':str(data)},'report':{'tag':'fee-natural-partials','outputDir':str(work/'reports')},'state':{'stateFile':str(work/'state/state.json'),'dataDir':str(work/'state'),'freshStart':True},'services':{'dashboard':False,'notifications':False,'sentry':False,'webhookOrders':False},'feeProfile':'ttp_real','overrides':{'trai.enabled':False}}
runfile=work/'run.json'; runfile.write_text(json.dumps(descriptor,indent=2)+'\n')
envfile=work/'offline.env'; envfile.write_text('ALPACA_API_KEY=synthetic-unusable\nALPACA_API_SECRET=synthetic-unusable\n')
env=dict(os.environ,BACKTEST_RUN_DESCRIPTOR_PATH=str(runfile),DOTENV_CONFIG_PATH=str(envfile),NODE_OPTIONS='--require='+str(here/'observe-state-v1.cjs'))
print('FEE_SCENARIO '+json.dumps({'bars':count,'plan':plan,'partialExit':settings['exitContracts']['EMASMACrossover']['partialExit'],'descriptor':descriptor,'settingsSha256':hashlib.sha256((root/'config/settings.json').read_bytes()).hexdigest(),'modelAvailability':'TRAI explicitly disabled only in this disposable descriptor; no provider parity claim'}),flush=True)
child=subprocess.run(['node','run-empire-v2.js'],cwd=root,env=env,text=True,capture_output=True)
print('FEE_CHILD '+json.dumps({'command':['node','run-empire-v2.js'],'returncode':child.returncode,'stdout':child.stdout,'stderr':child.stderr}),flush=True)
for file in sorted(work.rglob('*')):
 if file.is_file() and file!=envfile:
  print('FEE_ARTIFACT '+json.dumps({'path':file.relative_to(work).as_posix(),'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'base64':base64.b64encode(file.read_bytes()).decode()}),flush=True)
print('FEE_ARTIFACT '+json.dumps({'path':'effective-synthetic-settings.json','sha256':hashlib.sha256((root/'config/settings.json').read_bytes()).hexdigest(),'base64':base64.b64encode((root/'config/settings.json').read_bytes()).decode()}),flush=True)
raise SystemExit(child.returncode)
