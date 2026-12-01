from pathlib import Path
import hashlib,json,math,collections

OUT=Path(__file__).resolve().parent
RUN=OUT/'run-v1'
ART=RUN/'artifacts'
checks=[]
def check(name,value,details=None):checks.append({'name':name,'ok':bool(value),'details':details})
check('isolation-exit',json.loads((RUN/'command.json').read_text())['exitCode']==0)
for result in json.loads((ART/'results.json').read_text()):
 check(result['label']+':expected-exit',result.get('exitCode')==(1 if result['label']=='base-profile' else 0))
actual={x['path']:x['sha256'] for x in json.loads((ART/'restored-source.json').read_text())}
expected={x['path']:x['sha256'] for x in json.loads((OUT/'RESTORE-MANIFEST.json').read_text())}
check('exact-source-restoration',actual==expected)
for line in (RUN/'stdout').read_text().splitlines():
 if line.startswith('SYNTHETIC_ARTIFACT '):
  x=json.loads(line[len('SYNTHETIC_ARTIFACT '):]);data=(ART/x['path']).read_bytes();check('artifact:'+x['path'],hashlib.sha256(data).hexdigest()==x['sha256'])
consumer=json.loads((ART/'fee-consumer.json').read_text())
for key,value in {'entry1000':5,'maker1000':5,'exit1100':5.5,'taker1100':5.5,'roundTripEqual':10,'roundTripUnequal':10.5,'roundTripPercent':1}.items():check('actual-FeeModel:'+key,consumer[key]==value)
check('percent-units',consumer['fees']['makerFee']==.005 and consumer['fees']['takerFee']==.005 and consumer['fees']['totalRoundTrip']==.01)
stock=json.loads((ART/'stock-rejection.json').read_text());check('stock-rejected',stock['rejected'] and 'not verified for stocks' in stock['error'])
producer=json.loads((ART/'producer-receipt.json').read_text());check('worker-fees-equal-consumer',producer['worker']['resolved']['fees']==consumer['fees']);check('temporary-label-preserved','Arbitrary rates pending operator account fees; not verified Kraken costs.' in producer['profile']['description'])
report_path=next(ART.rglob('report-BTC-USD.json'));report=json.loads(report_path.read_text());trades=report['trades']
check('native-360-zero-errors',report['summary']['candlesProcessed']==360 and report['summary']['errors']==0 and report['summary']['executionErrors']==0)
check('natural-long-and-short',set(t['direction'] for t in trades)=={'long','short'})
compact=[]
for index,t in enumerate(trades,1):
 entry=t['entryPrice']*t['closedOrderQuantity']*.005;exit=t['exitPrice']*t['closedOrderQuantity']*.005
 for name,value,expected_value in [('entry',t['entryFeeDollars'],entry),('exit',t['exitFeeDollars'],exit),('sum',t['feesDollars'],entry+exit),('net',t['netPnlDollars'],t['rawPnlDollars']-entry-exit)]:check(f'close:{index}:{name}',math.isclose(value,expected_value,abs_tol=1e-8,rel_tol=1e-10),{'actual':value,'expected':expected_value})
 compact.append({k:t.get(k) for k in ['tradeNumber','direction','entryPrice','exitPrice','closedOrderQuantity','entryFeeDollars','exitFeeDollars','feesDollars','rawPnlDollars','netPnlDollars']})
check('recorded-summary-fees',math.isclose(report['summary']['totalFeesPaid'],sum(t['feesDollars'] for t in trades),abs_tol=1e-8))
result={'base':'1ae7abbb67e530be9ceedfe47da0f8ba7ebe22e6','candidate':'e4d3db99466122b3b9cbbe6d8ab1100c838440b4','checks':checks,'total':len(checks),'passed':sum(c['ok'] for c in checks),'failures':[c for c in checks if not c['ok']],'native':{'report':str(report_path.relative_to(OUT)),'candles':report['summary']['candlesProcessed'],'directions':dict(collections.Counter(t['direction'] for t in trades)),'recordedFees':report['summary']['totalFeesPaid'],'netPnl':report['summary']['netPnlDollars'],'windowEndPositions':report['windowEndPositions'],'closedRows':compact},'limitation':'The one terminal diagnostic close is outside the 49 recorded close rows and their fee sum. No complete final-account fee reconciliation is claimed.'}
(OUT/'BEHAVIOR-RECEIPT.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:result[k] for k in ['total','passed','failures']}))
raise SystemExit(0 if not result['failures'] else 1)
