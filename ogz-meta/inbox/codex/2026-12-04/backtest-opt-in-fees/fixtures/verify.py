"""Pinned staged-source probes and native replays inside the mandatory helper."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

root = Path.cwd()
fixtures = Path(__file__).resolve().parent
assert subprocess.run(['node', '-e', "require('./test/helpers/require-isolation.cjs')()"], check=True).returncode == 0
carrier = json.loads((fixtures / 'private/candidate-source.json').read_text())
for name, item in carrier['restore'].items():
    target = root / name
    assert hashlib.sha256(target.read_bytes()).hexdigest() == item['workingSha256'], name
    assert hashlib.sha256(item['source'].encode()).hexdigest() == item['sha256'], name
    target.write_text(item['source'])
(root / 'backtester').mkdir(exist_ok=True)
for name, body in carrier['plans'].items():
    (root / 'backtester' / name).write_text(body)
module_spec = importlib.util.spec_from_file_location('matrix', root / 'tools/backtest-matrix.py')
m = importlib.util.module_from_spec(module_spec)
module_spec.loader.exec_module(m)
settings = json.loads((root / 'config/settings.json').read_text())
mode = sys.argv[1]
if mode == 'probe':
    result = subprocess.run(['node', str(fixtures / 'verify-fees.cjs')], text=True, capture_output=True)
    print(result.stdout, end=''); print(result.stderr, file=sys.stderr, end='')
    assert result.returncode == 0
    for name in ['single-backtest.js', 'matrix-sweep.js', 'parallel-backtest.js', 'grid-search-confidence.js', 'weekend-campaign-gauntlet.js']:
        subprocess.run(['node','--check','tools/'+name], check=True)
    work = Path('/tmp/fee-cli-probe'); work.mkdir()
    data = work/'candles.json'
    data.write_text(json.dumps([{'t':1735830000000,'o':100,'h':101,'l':99,'c':100,'v':1000}]))
    observations=[]
    for asset, broker, symbol, selected in [('stocks','alpaca','TSLA',None),('crypto','kraken','BTC-USD',None),
                                          ('stocks','alpaca','TSLA','ttp_real'),('crypto','kraken','BTC-USD','crypto_placeholder')]:
        plan = json.loads((root/'backtester/confidence-example.json').read_text())
        plan['identity'].update(assetClass=asset,broker=broker,tradingPair=symbol,symbols=[symbol])
        plan_file=work/'plan.json';plan_file.write_text(json.dumps(plan))
        args=['python3','tools/backtest-matrix.py','--plan',str(plan_file),'--data',str(data),'--dry-run']
        if selected is not None: args += ['--fee-profile',selected]
        run=subprocess.run(args,text=True,capture_output=True)
        assert run.returncode==0,run.stdout+run.stderr
        result=json.loads(run.stdout)
        assert result['plan']['feeProfile']==(selected or 'zero')
        observations.append({'assetClass':asset,'supplied':selected,'resolved':result['plan']['feeProfile'],'cells':result['total']})
    bad=[]
    for supplied in ['', 'not_a_profile', 'ttp_real']:
        args=['python3','tools/backtest-matrix.py','--plan',str(plan_file),'--data',str(data),'--dry-run','--fee-profile',supplied]
        run=subprocess.run(args,text=True,capture_output=True)
        assert run.returncode!=0
        bad.append({'supplied':supplied,'exit':run.returncode,'diagnostic':run.stdout+run.stderr})
    plan['feeProfile']='zero';plan_file.write_text(json.dumps(plan))
    run=subprocess.run(['python3','tools/backtest-matrix.py','--plan',str(plan_file),'--data',str(data),'--dry-run','--fee-profile','crypto_placeholder'],text=True,capture_output=True)
    assert run.returncode!=0 and 'conflicts' in run.stderr
    for example in ['gauntlet-example.json','competition-example.json']:
        spec=json.loads((root/'backtester'/example).read_text())
        prepared=m.prepare_gauntlet(spec, settings,json.loads((root/'config/internals.json').read_text()))
        assert not m.rejected(prepared),prepared
        assert spec['experiment']['feeProfile']=='zero'
    print('OPT_IN_PLAN_PROBE '+json.dumps({'observations':observations,'rejected':bad,'conflictRejected':True,'gauntletDefaults':'zero','candidateTree':carrier['tree']}))
else:
    assert mode in ('zero-replay','fee-replay')
    plan={'baseProfile':'paper','identity':{'broker':'alpaca','assetClass':'stocks','tradingPair':'MARA','symbols':['MARA'],'candleTimeframe':'15m'},
          'strategies':['CandlePattern'],'confidence':[0.5],'atrMinPercent':[0.1],
          'stopLoss':{'paths':['exitContracts.CandlePattern.stopLossPercent'],'unit':'percent','values':[-0.8]}}
    if mode=='fee-replay': plan['feeProfile']='ttp_real'
    cells=m.validate_plan(plan,settings); assert not m.rejected(cells),cells
    history=root/'ogz-meta/inbox/codex/2026-12-02/backtester-working-lifecycle/fixtures/history'
    streams=[]
    for frame in ['1m','5m','15m','30m','1h','4h','1d']:
        file=history/f'MARA-{frame}.json'
        rows=json.loads(file.read_text())
        streams.append({'symbol':'MARA','timeframe':frame,'provider':'alpaca','metadata':{},'candles':rows})
    outcome=m.run_cell({'plan':plan,'cell':cells[0],'streams':streams})
    print('OPT_IN_REPLAY '+json.dumps({'candidateTree':carrier['tree'],'plan':plan,'outcome':outcome}),flush=True)
    assert outcome['status']=='complete',outcome.get('failure')
    report=outcome['report']; assert report['summary']['totalTrades']>0
    fees=report['summary']['totalFeesPaid']
    assert (fees==0 if mode=='zero-replay' else fees>0),fees
