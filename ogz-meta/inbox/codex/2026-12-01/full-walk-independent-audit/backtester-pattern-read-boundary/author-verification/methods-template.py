"""Pinned actual-method verification. All config variation is inside isolation."""
from pathlib import Path
import base64, hashlib, json, os, subprocess, sys
assert Path('/run/ogz-helper-isolation.json').is_file()
ROOT=Path.cwd(); WORK=Path('/tmp/pattern-author-methods'); WORK.mkdir()
OVERLAYS=__OVERLAYS__
METHOD_JS=__METHOD_JS__
checks=[]; results=[]
for version in ['base','proposed']:
    for mode in ['backtest','paper']:
        for name, encoded in OVERLAYS[version].items(): (ROOT/name).write_bytes(base64.b64decode(encoded))
        label=version+'-'+mode; folder=WORK/label; folder.mkdir()
        settings=json.loads((ROOT/'config/settings.json').read_text())
        internals=json.loads((ROOT/'config/internals.json').read_text())
        # Exercise the existing harvest-on option without adding a production config key.
        internals['patternMemory']['saveInBacktest']=True
        internals['paths']['dataDir']=str(folder/'state')
        settings['trai']['patternPackPath']=str(folder/'pattern-pack.json')
        (ROOT/'config/internals.json').write_text(json.dumps(internals))
        (ROOT/'config/settings.json').write_text(json.dumps(settings))
        (folder/'fixture-config-delta.json').write_text(json.dumps({'internals.patternMemory.saveInBacktest':True,'internals.paths.dataDir':str(folder/'state'),'settings.trai.patternPackPath':str(folder/'pattern-pack.json')},indent=2))
        (folder/'pattern-pack.json').write_text(json.dumps({'version':1,'source':'synthetic-only','generated':'2025-01-01','totalTrades':100,'patterns':[{'id':'SYNTHETIC-BOOST','dimensions':{},'confidenceBoost':1.8,'stats':{'edgeScore':1}}],'antiPatterns':[]}))
        inert=folder/'inert.env';inert.write_text(''.join(f'{key}=synthetic-offline-unusable\n' for key in ['ALPACA_API_KEY','ALPACA_API_SECRET','KRAKEN_API_KEY','KRAKEN_API_SECRET','WEBSOCKET_AUTH_TOKEN',settings['trai']['llm']['apiKeyEnv']]))
        env=dict(os.environ,DOTENV_CONFIG_PATH=str(inert),PROFILE='backtest-all' if mode=='backtest' else 'paper')
        if mode=='backtest':
            data=folder/'tsla-15m-synthetic.json';data.write_text('[]')
            desc=dict(schemaVersion=1,launchProfile='backtest-all',identity=dict(broker='alpaca',assetClass='stocks',tradingPair='TSLA',symbols=['TSLA'],candleTimeframe='15m'),data=dict(candleFile=str(data)),report=dict(tag=label,outputDir=str(folder/'reports')),state=dict(stateFile=str(folder/'state/account.json'),dataDir=str(folder/'state'),freshStart=True),services=dict(dashboard=False,notifications=False,sentry=False,webhookOrders=False),feeProfile='ttp_real',overrides={'trai.enabled':False})
            descriptor=folder/'descriptor.json';descriptor.write_text(json.dumps(desc));env['BACKTEST_RUN_DESCRIPTOR_PATH']=str(descriptor)
        script=folder/'methods.cjs';script.write_text(METHOD_JS)
        checks.append(dict(case=label,files=[dict(path=p,sha256=hashlib.sha256((ROOT/p).read_bytes()).hexdigest()) for p in sorted(OVERLAYS[version])]))
        for action in ['seed','probe']:
            cmd=['node',str(script),action,str(folder/(action+'-receipt.json')),version]
            child=subprocess.run(cmd,cwd=ROOT,env=env,text=True,capture_output=True)
            (folder/(action+'.stdout')).write_text(child.stdout);(folder/(action+'.stderr')).write_text(child.stderr)
            result=dict(case=label,action=action,command=cmd,exitCode=child.returncode);results.append(result)
            (folder/(action+'-command.json')).write_text(json.dumps(result,indent=2))
            print('CASE_RESULT '+json.dumps(result),flush=True)
            if child.returncode: break
(WORK/'source-checks.json').write_text(json.dumps(checks,indent=2));(WORK/'results.json').write_text(json.dumps(results,indent=2))
for p in sorted(WORK.rglob('*')):
    if p.is_file():
        raw=p.read_bytes();print('SYNTHETIC_ARTIFACT '+json.dumps(dict(path=str(p.relative_to(WORK)),sha256=hashlib.sha256(raw).hexdigest(),base64=base64.b64encode(raw).decode())))
sys.exit(0 if all(r['exitCode']==0 for r in results) and len(results)==8 else 1)
