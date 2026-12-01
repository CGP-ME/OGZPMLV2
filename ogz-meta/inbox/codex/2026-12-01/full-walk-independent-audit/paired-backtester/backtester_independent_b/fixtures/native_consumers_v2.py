"""Isolated native consumer observations, with synthetic inputs and no method stubs."""
from pathlib import Path
import base64, hashlib, json, math, os, runpy, subprocess

ROOT = Path.cwd()
WORK = Path('/tmp/backtester-independent-b-v2')
WORK.mkdir()
settings = json.loads((ROOT/'config/settings.json').read_text())
env_file = WORK/'inert.env'
env_file.write_text(''.join(f'{k}=synthetic-offline-unusable\n' for k in ['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET',settings['trai']['llm']['apiKeyEnv']]))
identity = dict(broker='alpaca',assetClass='stocks',tradingPair='TSLA',symbols=['TSLA'],candleTimeframe='15m')
candles=[]
for i in range(360):
    o=100+3*math.sin(i*.23)+.008*i
    c=100+3*math.sin((i+1)*.23)+.008*(i+1)
    candles.append(dict(timestamp=1736173800000+i*900000,open=o,high=max(o,c)+.45,low=min(o,c)-.45,close=c,volume=100000,symbol='TSLA',timeframe='15m',complete=True))

def native(name, overrides):
    folder=WORK/name
    folder.mkdir()
    data=folder/'tsla-15m-synthetic.json'; data.write_text(json.dumps(candles))
    descriptor=dict(schemaVersion=1,launchProfile='backtest-all',identity=identity,data=dict(candleFile=str(data)),report=dict(tag=name,outputDir=str(folder/'reports')),state=dict(stateFile=str(folder/'state/account.json'),dataDir=str(folder/'state'),freshStart=True),services=dict(dashboard=False,notifications=False,sentry=False,webhookOrders=False),feeProfile='ttp_real',overrides=overrides)
    desc=folder/'descriptor.json';desc.write_text(json.dumps(descriptor))
    env=dict(os.environ,BACKTEST_RUN_DESCRIPTOR_PATH=str(desc),DOTENV_CONFIG_PATH=str(env_file))
    cmd=['node','run-empire-v2.js']
    result=subprocess.run(cmd,cwd=ROOT,env=env,text=True,capture_output=True)
    (folder/'runner.stdout').write_text(result.stdout);(folder/'runner.stderr').write_text(result.stderr)
    (folder/'command.json').write_text(json.dumps(dict(command=cmd,exitCode=result.returncode),indent=2))
    return env

env=native('prop-percent-05',{'strategies.soloFilter':['PropSafeEMAPullback'],'exitContracts.PropSafeEMAPullback.stopLossPercent':-.5})
native('prop-percent-50',{'strategies.soloFilter':['PropSafeEMAPullback'],'exitContracts.PropSafeEMAPullback.stopLossPercent':-5})

script=WORK/'native-consumers.js'
script.write_text(r'''
'use strict';
const fs=require('fs'), path=require('path'),vm=require('vm');
const root=process.cwd();
const load=p=>require(path.join(root,p));
const ConfigLoader=load('foundation/ConfigLoader');
const snapshot=ConfigLoader.load({silent:true});
const Recorder=load('core/BacktestRecorder');
const FeeModel=load('core/FeeModel');
const fee=FeeModel.fromTradingConfig();
const recorder=new Recorder({startingBalance:10000,feeModel:fee});
const scope={symbol:'TSLA',brokerId:'alpaca',accountId:'backtest',accountIdSource:'backtest',assetClass:'stocks',executionMode:'backtest',timeframe:'15m',scopeKey:'backtest:alpaca:backtest:stocks:TSLA:15m',scopeKeyVersion:2};
for(let i=0;i<2;i++)recorder.recordTrade({...scope,tradeId:'SYNTHETIC_ONE_ENTRY',direction:'long',positionEffect:'close_long',entryTime:'2025-01-06T14:30:00.000Z',exitTime:`2025-01-06T${i===0?'15:00':'15:15'}:00.000Z`,entryPrice:100,exitPrice:101+i,entryOrderQuantity:10,entryOrderQuantityUnit:'shares',remainingOrderQuantityBeforeExit:i===0?10:5,remainingOrderQuantityUnit:'shares',exitOrderQuantity:5,exitOrderQuantityUnit:'shares',closedOrderQuantity:5,quantityUnit:'shares',entryFeeQuantity:5,exitFeeQuantity:5,size:500,strategyName:'EMASMACrossover',confidence:80,exitReason:i===0?'profit_tier_1':'take_profit',isPartialClose:i===0,partialFraction:i===0?.5:0});
const expectedFees=fee.calculateOrderFee({notionalUsd:1000,quantity:10,side:'entry'})+fee.calculateOrderFee({notionalUsd:505,quantity:5,side:'exit'})+fee.calculateOrderFee({notionalUsd:510,quantity:5,side:'exit'});
const output=path.dirname(__filename);
const csv=path.join(output,'native-recorder.csv');recorder.exportCSV(csv);
const html=fs.readFileSync(path.join(root,'public/command-center.html'),'utf8');
const helpers=html.slice(html.indexOf('    function detectFormat('),html.indexOf('    function processData('))+html.slice(html.indexOf('    function processOGZPrime('),html.indexOf('    function processTradingView('));
const sandbox={buildMetrics:(trades,source)=>({trades,source})};vm.createContext(sandbox);vm.runInContext(helpers,sandbox);
let csvObservation;try{csvObservation={success:true,result:sandbox.processOGZPrime(sandbox.parseCSV(fs.readFileSync(csv,'utf8')).rows)}}catch(e){csvObservation={success:false,name:e.name,error:e.message}}
fs.writeFileSync(path.join(output,'consumer-observations.json'),JSON.stringify({configuration:snapshot.fingerprint,feeModel:ConfigLoader.get('fees'),perTradeFees:recorder.trades.map(t=>t.feesDollars),reportedFees:recorder.getSummary().totalFeesPaid,expectedActualOrderFees:expectedFees,csvObservation},null,2));
''')
cmd=['node',str(script)]
result=subprocess.run(cmd,cwd=ROOT,env=env,text=True,capture_output=True)
(WORK/'consumers.stdout').write_text(result.stdout);(WORK/'consumers.stderr').write_text(result.stderr)
(WORK/'consumers-command.json').write_text(json.dumps(dict(command=cmd,exitCode=result.returncode),indent=2))

matrix=runpy.run_path(str(ROOT/'tools/backtest-matrix.py'))
plan=dict(baseProfile='backtest-all',identity=identity,strategies=['EMASMACrossover'],feeProfile='ttp_real',confidence=[.5],atrMinPercent=[.4],stopLoss=dict(values=[-.8],paths=['exitContracts.EMASMACrossover.stopLossPercent'],unit='percent'))
cells=matrix['validate_plan'](plan,settings)
(WORK/'python-plan.json').write_text(json.dumps(plan,indent=2))
if isinstance(cells,list):
    result=matrix['run_cell'](dict(plan=plan,cell=cells[0],candles=candles))
else: result=cells
(WORK/'python-cell-result.json').write_text(json.dumps(result,indent=2))

for file in sorted(WORK.rglob('*')):
    if file.is_file():
        raw=file.read_bytes();print('SYNTHETIC_ARTIFACT '+json.dumps(dict(path=str(file.relative_to(WORK)),sha256=hashlib.sha256(raw).hexdigest(),base64=base64.b64encode(raw).decode())))
for directory in sorted(Path('/tmp').glob('matrix-cell-*')):
    for file in sorted(directory.rglob('*')):
        if file.is_file():
            raw=file.read_bytes();print('SYNTHETIC_ARTIFACT '+json.dumps(dict(path='python-cell-native/'+str(file.relative_to(directory)),sha256=hashlib.sha256(raw).hexdigest(),base64=base64.b64encode(raw).decode())))
