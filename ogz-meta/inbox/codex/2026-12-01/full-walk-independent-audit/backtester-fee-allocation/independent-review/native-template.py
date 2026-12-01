"""Fee review: exact pinned overlays and actual native execution in approved isolation."""
from pathlib import Path
import base64, hashlib, json, math, os, subprocess, sys, zlib

assert Path('/run/ogz-helper-isolation.json').is_file()
ROOT=Path.cwd(); WORK=Path('/tmp/fee-review-independent-b'); WORK.mkdir()
OVERLAYS=__OVERLAYS__
checks=[]; outcomes=[]
for version,profile in [('base','backtest-all'),('candidate','backtest-all'),('base','backtest-trey-spec'),('candidate','backtest-trey-spec')]:
    for path,encoded in OVERLAYS[version].items(): (ROOT/path).write_bytes(base64.b64decode(encoded))
    label=version+'-'+profile; folder=WORK/label;folder.mkdir()
    checks.append(dict(case=label,files=[dict(path=p,sha256=hashlib.sha256((ROOT/p).read_bytes()).hexdigest()) for p in sorted(OVERLAYS[version])]))
    settings=json.loads((ROOT/'config/settings.json').read_text())
    inert=folder/'inert.env';inert.write_text(''.join(f'{key}=synthetic-offline-unusable\n' for key in ['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET',settings['trai']['llm']['apiKeyEnv']]))
    rows=[]
    for i in range(360):
        o=100+3*math.sin(i*.23)+.008*i;c=100+3*math.sin((i+1)*.23)+.008*(i+1)
        rows.append(dict(timestamp=1736173800000+i*900000,open=o,high=max(o,c)+.45,low=min(o,c)-.45,close=c,volume=100000,symbol='TSLA',timeframe='15m',complete=True))
    data=folder/'tsla-15m-synthetic.json';data.write_text(json.dumps(rows))
    descriptor=dict(schemaVersion=1,launchProfile=profile,identity=dict(broker='alpaca',assetClass='stocks',tradingPair='TSLA',symbols=['TSLA'],candleTimeframe='15m'),data=dict(candleFile=str(data)),report=dict(tag='fee-review-'+label,outputDir=str(folder/'reports')),state=dict(stateFile=str(folder/'state/account.json'),dataDir=str(folder/'state'),freshStart=True),services=dict(dashboard=False,notifications=False,sentry=False,webhookOrders=False),feeProfile='ttp_real',overrides={})
    if profile=='backtest-trey-spec':descriptor['tuningProfile']='trey-spec'
    desc=folder/'descriptor.json';desc.write_text(json.dumps(descriptor))
    entry=folder/'observed-native.cjs';entry.write_text("""'use strict';
const fs=require('fs'); const path=require('path');
const Bot=require(process.cwd()+'/run-empire-v2.js');
const {subscribeTrace}=require(process.cwd()+'/core/TraceSpine.js');
const stateManager=require(process.cwd()+'/core/StateManager.js').getInstance();
const bot=new Bot();Bot._test.installRuntimeLifecycleHandlers(bot);
const events=[];
subscribeTrace(payload=>{
 if(payload.event!=='STATE_MUTATION')return;
 events.push({trace:payload,realizedPnL:stateManager.get('realizedPnL'),trades:stateManager.getAllTrades().map(t=>({tradeId:t.orderId||t.id,entryFee:t.entryFee,entryOrderQuantity:t.entryOrderQuantity,remainingOrderQuantity:t.remainingOrderQuantity,entryPrice:t.entryPrice,direction:t.direction}))});
});
process.on('exit',()=>fs.writeFileSync(path.join(__dirname,'native-observer.json'),JSON.stringify({events,realizedPnL:stateManager.get('realizedPnL'),activeTrades:stateManager.getAllTrades(),records:bot.backtestRecorder.trades})));
bot.start().catch(error=>{console.error(error.stack);bot.shutdown(1);});
""")
    cmd=['node',str(entry)];child=subprocess.run(cmd,cwd=ROOT,env=dict(os.environ,BACKTEST_RUN_DESCRIPTOR_PATH=str(desc),DOTENV_CONFIG_PATH=str(inert)),text=True,capture_output=True)
    (folder/'runner.stdout').write_text(child.stdout);(folder/'runner.stderr').write_text(child.stderr)
    (folder/'command.json').write_text(json.dumps(dict(command=cmd,exitCode=child.returncode),indent=2))
    reports=list((folder/'reports').rglob('report*.json'))
    outcome=dict(case=label,exitCode=child.returncode,reports=len(reports))
    if len(reports)==1:
        report=json.loads(reports[0].read_text());outcome.update(summary=report['summary'],partialRows=sum(t['isPartialClose'] for t in report['trades']),directions=sorted({t['direction']for t in report['trades']}),windowEndPositions=len(report['windowEndPositions']))
    outcomes.append(outcome);print('CASE_RESULT '+json.dumps(outcome),flush=True)
(WORK/'source-checks.json').write_text(json.dumps(checks,indent=2));(WORK/'outcomes.json').write_text(json.dumps(outcomes,indent=2))
for p in sorted(WORK.rglob('*')):
    if p.is_file():
        raw=p.read_bytes();print('SYNTHETIC_ARTIFACT '+json.dumps(dict(path=str(p.relative_to(WORK)),sha256=hashlib.sha256(raw).hexdigest(),base64=base64.b64encode(raw).decode())))
sys.exit(0 if all(o['exitCode']==0 and o['reports']==1 for o in outcomes) else 1)
