"""Actual native replay with existing harvest policy both off and on."""
from pathlib import Path
import base64, hashlib, json, math, os, subprocess, sys
assert Path('/run/ogz-helper-isolation.json').is_file()
ROOT=Path.cwd(); WORK=Path('/tmp/pattern-author-native');WORK.mkdir()
OVERLAYS=__OVERLAYS__
METHOD_JS=__METHOD_JS__
checks=[];results=[]
for harvest in [False,True]:
    for name,encoded in OVERLAYS['proposed'].items(): (ROOT/name).write_bytes(base64.b64decode(encoded))
    label='harvest-on' if harvest else 'harvest-off';folder=WORK/label;folder.mkdir()
    settings=json.loads((ROOT/'config/settings.json').read_text())
    internals=json.loads((ROOT/'config/internals.json').read_text());internals['patternMemory']['saveInBacktest']=harvest
    (ROOT/'config/internals.json').write_text(json.dumps(internals))
    (folder/'fixture-config-delta.json').write_text(json.dumps({'internals.patternMemory.saveInBacktest':harvest},indent=2))
    inert=folder/'inert.env';inert.write_text(''.join(f'{key}=synthetic-offline-unusable\n' for key in ['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET','WEBSOCKET_AUTH_TOKEN',settings['trai']['llm']['apiKeyEnv']]))
    rows=[]
    for i in range(360):
        o=100+3*math.sin(i*.23)+.008*i;c=100+3*math.sin((i+1)*.23)+.008*(i+1)
        rows.append(dict(timestamp=1736173800000+i*900000,open=o,high=max(o,c)+.45,low=min(o,c)-.45,close=c,volume=100000,symbol='TSLA',timeframe='15m',complete=True))
    data=folder/'tsla-15m-synthetic.json';data.write_text(json.dumps(rows))
    desc=dict(schemaVersion=1,launchProfile='backtest-all',identity=dict(broker='alpaca',assetClass='stocks',tradingPair='TSLA',symbols=['TSLA'],candleTimeframe='15m'),data=dict(candleFile=str(data)),report=dict(tag='pattern-'+label,outputDir=str(folder/'reports')),state=dict(stateFile=str(folder/'state/account.json'),dataDir=str(folder/'state'),freshStart=True),services=dict(dashboard=False,notifications=False,sentry=False,webhookOrders=False),feeProfile='ttp_real',overrides={'trai.enabled':False})
    descriptor=folder/'descriptor.json';descriptor.write_text(json.dumps(desc))
    env=dict(os.environ,DOTENV_CONFIG_PATH=str(inert),BACKTEST_RUN_DESCRIPTOR_PATH=str(descriptor))
    seed=folder/'seed.cjs';seed.write_text(METHOD_JS)
    seedcmd=['node',str(seed),'seed',str(folder/'seed-receipt.json'),'proposed']
    seeded=subprocess.run(seedcmd,cwd=ROOT,env=env,text=True,capture_output=True)
    (folder/'seed.stdout').write_text(seeded.stdout);(folder/'seed.stderr').write_text(seeded.stderr)
    (folder/'seed-command.json').write_text(json.dumps(dict(command=seedcmd,exitCode=seeded.returncode),indent=2))
    checks.append(dict(case=label,files=[dict(path=p,sha256=hashlib.sha256((ROOT/p).read_bytes()).hexdigest()) for p in sorted(OVERLAYS['proposed'])]))
    script=folder/'native.cjs';script.write_text("""'use strict';
const fs=require('fs');const path=require('path');
const Bot=require(process.cwd()+'/run-empire-v2.js');
const bot=new Bot();Bot._test.installRuntimeLifecycleHandlers(bot);
const memory=bot.patternChecker.memory;
const initial={stats:memory.getStats(),patterns:memory.patterns};
process.on('exit',()=>fs.writeFileSync(path.join(__dirname,'native-observer.json'),JSON.stringify({initial,final:{stats:memory.getStats(),patterns:memory.patterns},loopObservationCount:bot.tradingLoop._patternObservationCount||0,recorderRows:bot.backtestRecorder.trades.length,storagePath:memory.storagePath})));
bot.start().catch(error=>{console.error(error.stack);bot.shutdown(1);});
""")
    cmd=['node',str(script)];child=subprocess.run(cmd,cwd=ROOT,env=env,text=True,capture_output=True)
    (folder/'runner.stdout').write_text(child.stdout);(folder/'runner.stderr').write_text(child.stderr)
    (folder/'command.json').write_text(json.dumps(dict(command=cmd,exitCode=child.returncode),indent=2))
    reports=list((folder/'reports').rglob('report*.json'))
    result=dict(case=label,seedExitCode=seeded.returncode,exitCode=child.returncode,reports=len(reports),harvest=harvest)
    if len(reports)==1:
        report=json.loads(reports[0].read_text());result.update(summary=report['summary'],patternMemory=report.get('patternMemory'),dataCoverage=report.get('dataCoverage'),executionFailures=report.get('executionFailures'),windowEndFailures=report.get('windowEndFailures'))
    if (folder/'native-observer.json').is_file():
        obs=json.loads((folder/'native-observer.json').read_text());result.update(initialStats=obs['initial']['stats'],finalStats=obs['final']['stats'],loopObservationCount=obs['loopObservationCount'])
    results.append(result);print('CASE_RESULT '+json.dumps(result),flush=True)
(WORK/'source-checks.json').write_text(json.dumps(checks,indent=2));(WORK/'results.json').write_text(json.dumps(results,indent=2))
for p in sorted(WORK.rglob('*')):
    if p.is_file():
        raw=p.read_bytes();print('SYNTHETIC_ARTIFACT '+json.dumps(dict(path=str(p.relative_to(WORK)),sha256=hashlib.sha256(raw).hexdigest(),base64=base64.b64encode(raw).decode())))
sys.exit(0 if all(r['seedExitCode']==0 and r['exitCode']==0 and r['reports']==1 for r in results) else 1)
