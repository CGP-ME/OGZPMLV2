"""Reconcile saved synthetic outputs without importing application code."""
from pathlib import Path
import hashlib, json

ROOT=Path(__file__).resolve().parent
method=ROOT/'methods-v3/artifacts';native=ROOT/'native-v1/artifacts'
checks=[];failures=[];method_cases=[];native_cases=[]
def check(label, actual, expected):
    ok=actual==expected;checks.append(dict(check=label,actual=actual,expected=expected,passed=ok))
    if not ok: failures.append(label)

for f in sorted(method.glob('*/probe-receipt.json')):
    d=json.loads(f.read_text());label=f.parent.name
    check(label+': actual methods completed',d.get('checksPassed'),True)
    policy_disabled=label=='proposed-backtest'
    check(label+': stored bank admission',d['before']['stats']['total'],0 if policy_disabled else 1)
    check(label+': current outcomes retained',d['after']['stats']['totalOutcomes'],40 if policy_disabled else 60)
    check(label+': old bank absent from current harvest',len(d['persisted']['patterns']),2 if policy_disabled else 3)
    check(label+': original bank backup preserved',d['backup']['stats']['outcomes'],20)
    check(label+': legacy history effect',d['trai']['mapBefore']==d['trai']['mapAfter'],policy_disabled)
    check(label+': separate pack skipped',d['trai']['decision']['patternEval'] is None,policy_disabled)
    if policy_disabled:
        check(label+': current winner blocked',d['after']['confidence'],None)
        check(label+': current loser blocked',d['after']['loserConfidence'],None)
        check(label+': DTW blocked',d['after']['fuzzyConfidence'],None)
        check(label+': fast blocked',d['after']['fast']['confidence'],0)
        check(label+': regular blocked',d['after']['regular']['confidence'],0)
        check(label+': similarity blocked',d['after']['similar'],[])
    else:
        check(label+': exact success consumed',d['after']['confidence']['source'],'learned_success')
        check(label+': exact failure consumed',d['after']['loserConfidence']['source'],'learned_failure')
        check(label+': fuzzy success consumed',d['after']['fuzzyConfidence']['source'],'dtw_success')
        check(label+': fast exact consumed',d['after']['fast']['exactMatch'],True)
    method_cases.append(dict(case=label,receipt=str(f.relative_to(ROOT)),sha256=hashlib.sha256(f.read_bytes()).hexdigest(),storedOutcomes=d['before']['stats']['totalOutcomes'],finalOutcomes=d['after']['stats']['totalOutcomes'],mapBefore=d['trai']['mapBefore'],mapAfter=d['trai']['mapAfter'],packMultiplier=None if policy_disabled else d['trai']['decision']['patternEval']['confidenceMultiplier'],historyReturned=d['after']['history']))

reports={}
for r in json.loads((native/'results.json').read_text()):
    label=r['case'];folder=native/label
    report_path=next((folder/'reports').rglob('report*.json'));report=json.loads(report_path.read_text());reports[label]=report
    obs=json.loads((folder/'native-observer.json').read_text());seed=json.loads((folder/'seed-receipt.json').read_text())
    oldkeys=set(seed['snapshot']['patterns']);newkeys=set(obs['final']['patterns'])
    check(label+': native exit',r['exitCode'],0)
    check(label+': complete coverage',report['dataCoverage']['complete'],True)
    check(label+': candles processed',report['dataCoverage']['candlesProcessed'],360)
    check(label+': execution failures',report['executionFailures'],[])
    check(label+': initial bank ignored',obs['initial']['stats']['total'],0)
    check(label+': old outcomes not merged',len(oldkeys & newkeys),0)
    check(label+': learned reads disabled',obs['final']['stats']['decisionReadsEnabled'],False)
    check(label+': exact learned hits',obs['final']['stats']['exactMatches'],0)
    check(label+': fuzzy learned hits',obs['final']['stats']['dtwMatches'],0)
    check(label+': real outcomes retained',obs['final']['stats']['totalOutcomes'],49)
    check(label+': recorder outcomes agree',len(report['trades']),49)
    check(label+': report pattern counters agree',report['patternMemory']['totalOutcomes'],obs['final']['stats']['totalOutcomes'])
    check(label+': native observation count',obs['loopObservationCount'],361 if r['harvest'] else 0)
    check(label+': maturity invariant not thrown','[PATTERN][OBSERVE] memory recorded' in (folder/'runner.stderr').read_text(),False)
    storage=folder/'state'/Path(obs['storagePath']).name
    persisted=json.loads(storage.read_text())
    if r['harvest']:
        check(label+': persisted outcomes',persisted['stats']['outcomes'],49)
        check(label+': persisted observations',persisted['stats']['observations'],361)
        check(label+': persisted old bank excluded',len(oldkeys & set(persisted['patterns'])),0)
        backup=json.loads(storage.with_name(storage.stem+'.backup.json').read_text())
        check(label+': backup protects old harvest',backup['stats']['outcomes'],20)
    else:
        check(label+': persistence-off leaves disk fixture intact',persisted,seed['snapshot'])
    native_cases.append(dict(case=label,reportPath=str(report_path.relative_to(ROOT)),reportSha256=hashlib.sha256(report_path.read_bytes()).hexdigest(),coverage=report['dataCoverage'],patternMemory=report['patternMemory'],ordinaryCloseRows=len(report['trades']),terminalPositions=len(report['windowEndPositions']),warnings=dict(featureUnavailable=(folder/'runner.stderr').read_text().count('PATTERN_FEATURES_UNAVAILABLE'),concurrency=(folder/'runner.stderr').read_text().count('[ENTRY-CONCURRENCY]'))))

fields=['entryTime','exitTime','direction','positionEffect','entryPrice','exitPrice','size','entryOrderQuantity','closedOrderQuantity','remainingOrderQuantityBeforeExit','rawPnlDollars','netPnlDollars','feesDollars','isPartialClose','partialFraction','exitReason','strategyName','timeframe','symbol']
a=reports['harvest-off']['trades'];b=reports['harvest-on']['trades']
check('harvest toggle preserves compared native close fields',[[t.get(k) for k in fields] for t in a],[[t.get(k) for k in fields] for t in b])
# Compact receipt omits repeated row arrays while retaining the comparison definition.
checks[-1]['actual']={'rows':len(a),'fields':fields};checks[-1]['expected']={'rows':len(b),'fields':fields}
receipt=dict(passed=not failures,failures=failures,checks=checks,methodCases=method_cases,nativeCases=native_cases,limits=['getPatternHistory returns null on base paper too: its signature-only input lacks required features/scope.','Native replay used supported trai.enabled=false; actual TRAI pack and Map checks ran separately with enableLLM=false and synthetic constructor resources.','Existing saveInBacktest knob was changed only inside disposable config fixtures to exercise harvesting; no production configuration change proposed.','Terminal closure remains a separate base dependency: one terminal position is absent from ordinary close/outcome rows in each native run.'])
(ROOT/'BEHAVIOR-RECEIPT.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(dict(passed=receipt['passed'],checks=len(checks),failures=failures)))
raise SystemExit(0 if receipt['passed'] else 1)
