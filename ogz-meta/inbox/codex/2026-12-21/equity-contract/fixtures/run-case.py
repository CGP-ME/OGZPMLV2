import hashlib, json, pathlib, subprocess, sys
base=pathlib.Path('ogz-meta/inbox/codex/2026-12-21/equity-contract')
variant=sys.argv[1]
fixtures=[str(base/'fixtures'/n) for n in ['equity-path.cjs','candle-price.cjs','dashboard-consumers.cjs']]
cmd=['python3','scripts/test-isolated.py']
for p in fixtures: cmd+=['--fixture',p]
if variant!='working':
    driver=str(base/'fixtures/source-variant.py'); payload=str(base/'private/fixtures/source-variants.json')
    cmd+=['--fixture',driver,'--fixture',payload,'--','python3',driver,payload,variant,'node',fixtures[0]]
else: cmd+=['--','node',fixtures[0]]
if variant=='before': cmd+=['before']
log=base/('final-'+variant+'.log')
with log.open('w') as output: result=subprocess.run(cmd,stdout=output,stderr=subprocess.STDOUT,timeout=90)
receipt={'command':cmd,'exitCode':result.returncode,'fixtures':{p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest() for p in fixtures}}
(base/('final-'+variant+'-command.json')).write_text(json.dumps(receipt,indent=2)+'\n')
lines=log.read_text().splitlines(); matches=[l.split(' ',1)[1] for l in lines if l.startswith('EQUITY_CONTRACT_RESULT ')]
if matches:
    data=json.loads(matches[-1]);(base/('RESULTS-final-'+variant+'.json')).write_text(json.dumps(data,indent=2)+'\n')
    print(json.dumps({'variant':variant,'exitCode':result.returncode,'cases':[{'direction':x['direction'],'missingEquity':[m['equity'] for m in x['missing']],'entryReason':x['entryAttempt']['result']['reason'],'entryAccepted':x['entryAttempt']['result'].get('orderAccepted'),'recoveredEquity':x['recovered']['equity'],'recoveredEntry':x['recoveredEntry']['result']['success'],'exitWhileOtherMissing':x['exit']['result']['success'],'pricePacketEquityMissing':x['missingPricePacket']['equity'],'pricePacketEquityRecovered':x['recoveredPricePacket']['equity'],'heroUnavailable':x['panels']['unavailable']['heroText'],'openPnlUnavailable':x['panels']['unavailable']['aggregatePnl'],'riskUnavailable':x['panels']['unavailable']['riskText'],'openPnlAfterPriceBeforeSnapshot':x['panels']['priceBeforeAccountSnapshot']['aggregatePnl']} for x in data['observations']]},indent=2))
else: print('\n'.join(lines[-20:]))
raise SystemExit(result.returncode)
