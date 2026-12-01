"""Synthetic report -> actual harvester -> actual TRAI pack consumer; no stubs."""
from pathlib import Path
import base64, hashlib, json, os, subprocess

ROOT = Path.cwd()
WORK = Path('/tmp/backtester-independent-b-v3')
WORK.mkdir()
settings = json.loads((ROOT/'config/settings.json').read_text())
env_file = WORK/'inert.env'
env_file.write_text(''.join(f'{k}=synthetic-offline-unusable\n' for k in ['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET',settings['trai']['llm']['apiKeyEnv']]))
data = WORK/'tsla-15m-synthetic.json'
data.write_text('[]')
descriptor = dict(schemaVersion=1,launchProfile='backtest-all',identity=dict(broker='alpaca',assetClass='stocks',tradingPair='TSLA',symbols=['TSLA'],candleTimeframe='15m'),data=dict(candleFile=str(data)),report=dict(tag='harvest-consumer',outputDir=str(WORK/'reports')),state=dict(stateFile=str(WORK/'state/account.json'),dataDir=str(WORK/'state'),freshStart=True),services=dict(dashboard=False,notifications=False,sentry=False,webhookOrders=False),feeProfile='zero')
desc = WORK/'descriptor.json'
desc.write_text(json.dumps(descriptor))
inputs = WORK/'inputs'
inputs.mkdir()
trades = [dict(tradeId=f'SYNTHETIC_{i}',symbol='TSLA',timeframe='15m',strategyName='EMASMACrossover',dayOfWeek='Mon',session='morning',holdBucket='short',confidenceTier='very_high',exitType='take_profit',netPnlDollars=1) for i in range(20)]
report = dict(summary=dict(executionComplete=False,errors=1),trades=trades)
(inputs/'report-a.json').write_text(json.dumps(report))
(inputs/'report-duplicate.json').write_text(json.dumps(report))
script = WORK/'harvest-consumers.js'
script.write_text(r'''
'use strict';
const path=require('path'),fs=require('fs');
const root=process.cwd(),work=path.dirname(__filename);
const ConfigLoader=require(path.join(root,'foundation/ConfigLoader'));
ConfigLoader.load({silent:true});
const harvest=require(path.join(root,'tools/harvest-pattern-pack')).harvest;
const Integration=require(path.join(root,'core/TRAIPatternIntegration'));
const packPath=path.join(work,'harvest','pattern-pack.json');
const summary=harvest(path.join(work,'inputs'),packPath,{source:'synthetic-incomplete-duplicate-inputs'});
const consumer=new Integration(packPath);
const signal={strategy:'EMASMACrossover',strategyName:'EMASMACrossover',direction:'buy',confidence:0.9};
const context={timestamp:1736179200000,session:'morning',dayOfWeek:'Mon',holdMins:60,entryPrice:100,strategy:'EMASMACrossover',confidenceTier:'very_high',exitType:'take_profit'};
const observed={harvest:summary,pack:JSON.parse(fs.readFileSync(packPath,'utf8')),dimensions:consumer._extractDimensions(signal,context),evaluation:consumer.evaluate(signal,context)};
fs.writeFileSync(path.join(work,'harvest-observations.json'),JSON.stringify(observed,null,2));
''')
cmd=['node',str(script)]
env=dict(os.environ,BACKTEST_RUN_DESCRIPTOR_PATH=str(desc),DOTENV_CONFIG_PATH=str(env_file))
result=subprocess.run(cmd,cwd=ROOT,env=env,text=True,capture_output=True)
(WORK/'command.json').write_text(json.dumps(dict(command=cmd,exitCode=result.returncode),indent=2))
(WORK/'runner.stdout').write_text(result.stdout)
(WORK/'runner.stderr').write_text(result.stderr)
for file in sorted(WORK.rglob('*')):
    if file.is_file():
        raw=file.read_bytes()
        print('SYNTHETIC_ARTIFACT '+json.dumps(dict(path=str(file.relative_to(WORK)),sha256=hashlib.sha256(raw).hexdigest(),base64=base64.b64encode(raw).decode())))
