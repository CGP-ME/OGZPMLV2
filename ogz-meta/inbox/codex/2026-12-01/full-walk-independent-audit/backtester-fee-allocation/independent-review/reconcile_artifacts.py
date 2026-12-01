"""Read saved synthetic native evidence only; no application imports."""
from pathlib import Path
from collections import defaultdict
import csv, hashlib, json, math, re

OUT=Path(__file__).resolve().parent
failures=[]; cases=[]; comparisons=[]
close=lambda a,b: math.isclose(a,b,rel_tol=1e-10,abs_tol=1e-9)
for run in ['native-v1','native-v2-partials']:
    root=OUT/run/'artifacts'
    for folder in sorted(p for p in root.iterdir() if p.is_dir()):
        reports=list((folder/'reports').rglob('report*.json'))
        if len(reports)!=1:failures.append([str(folder),'report_count']);continue
        report=json.loads(reports[0].read_text());rows=report['trades'];observer=json.loads((folder/'native-observer.json').read_text())
        openings={};fills=defaultdict(list);previous=0
        for event in observer['events']:
            fields=event['trace']['fields'];now=event['realizedPnL']
            if fields['operation']=='openPosition':
                trade=next(t for t in event['trades'] if t['tradeId']==fields['orderId'])
                openings[trade['tradeId']]=trade
                if not close(trade['entryFee'],previous-now):failures.append([str(folder),'entry_fee_delta',trade['tradeId']])
            elif fields['operation']=='applyFill':
                actualExitFee=fields['pnlDollars']-(now-previous)
                fills[fields['orderId']].append(dict(quantity=fields['filledQuantity'],rawPnl=fields['pnlDollars'],exitFee=actualExitFee,closed=fields['closed'],remaining=fields['remainingOrderQuantity']))
            previous=now
        groups=defaultdict(list)
        for row in rows:groups[row['tradeId']].append(row)
        rowChecks=[];groupChecks=[]
        for tradeId,group in groups.items():
            entry=openings[tradeId];actualFills=fills[tradeId]
            if len(group)!=len(actualFills):failures.append([str(folder),'row_fill_count',tradeId]);continue
            for row,fill in zip(group,actualFills):
                expectedEntryFee=entry['entryFee']*fill['quantity']/entry['entryOrderQuantity']
                expectedTotal=expectedEntryFee+fill['exitFee']
                expectedNet=fill['rawPnl']-expectedTotal
                check=dict(tradeNumber=row['tradeNumber'],tradeId=tradeId,direction=row['direction'],partial=row['isPartialClose'],quantity=fill['quantity'],expectedEntryFee=expectedEntryFee,expectedExitFee=fill['exitFee'],actualRecordedFees=row['feesDollars'],recordedMinusExpectedFees=row['feesDollars']-expectedTotal,expectedNet=expectedNet,actualRecordedNet=row['netPnlDollars'])
                if not close(row['closedOrderQuantity'],fill['quantity']) or not close(row['rawPnlDollars'],fill['rawPnl']):failures.append([str(folder),'quantity_or_gross_mismatch',check])
                if folder.name.startswith('candidate'):
                    for a,b in [(row['entryOrderFeeDollars'],entry['entryFee']),(row['entryFeeDollars'],expectedEntryFee),(row['exitFeeDollars'],fill['exitFee']),(row['feesDollars'],expectedTotal),(row['netPnlDollars'],expectedNet)]:
                        if not close(a,b):failures.append([str(folder),'fee_attribution_mismatch',check])
                rowChecks.append(check)
            allocated=sum(entry['entryFee']*f['quantity']/entry['entryOrderQuantity']for f in actualFills)
            complete=actualFills[-1]['closed']
            if complete and not close(allocated,entry['entryFee']):failures.append([str(folder),'entry_fee_conservation',tradeId])
            groupChecks.append(dict(tradeId=tradeId,direction=entry['direction'],rows=len(group),entryFee=entry['entryFee'],entryQuantity=entry['entryOrderQuantity'],closedQuantity=sum(f['quantity']for f in actualFills),allocatedEntryFee=allocated,complete=complete))
        csvpath=next((folder/'reports').rglob('trades.csv'))
        with csvpath.open() as stream:csvrows=list(csv.DictReader(stream))
        if len(csvrows)!=len(rows):failures.append([str(folder),'csv_row_count'])
        if folder.name.startswith('candidate'):
            for row,csvrow in zip(rows,csvrows):
                for field,key in [('entry_order_fee_dollars','entryOrderFeeDollars'),('entry_fee_dollars','entryFeeDollars'),('exit_fee_dollars','exitFeeDollars'),('fees_dollars','feesDollars')]:
                    if not close(float(csvrow[field]),row[key]):failures.append([str(folder),'csv_fee_mismatch',row['tradeNumber'],field])
        cases.append(dict(run=run,case=folder.name,reportPath=str(reports[0].relative_to(OUT)),reportSha256=hashlib.sha256(reports[0].read_bytes()).hexdigest(),rows=len(rows),partialRows=sum(r['isPartialClose']for r in rows),fullRows=sum(not r['isPartialClose']for r in rows),directions=sorted({r['direction']for r in rows}),reportedNet=report['summary']['totalPnL'],recordedFees=sum(r['feesDollars']for r in rows),actualAllocatedFees=sum(c['expectedEntryFee']+c['expectedExitFee']for c in rowChecks),expectedClosedRowsNet=sum(c['expectedNet']for c in rowChecks),stateRealizedAtLastOrdinaryMutation=previous,stateRealizedAfterWindowEnd=observer['realizedPnL'],windowEndPositions=report['windowEndPositions'],entryCount=len(openings),rowChecks=rowChecks,groupChecks=groupChecks))
    for profile in ['backtest-all','backtest-trey-spec']:
        pair=[next((c for c in cases if c['run']==run and c['case']==v+'-'+profile),None)for v in ['base','candidate']]
        if not all(pair):continue
        reports=[json.loads((OUT/c['reportPath']).read_text())for c in pair]
        fields=['entryTime','exitTime','direction','positionEffect','entryPrice','exitPrice','size','entryOrderQuantity','closedOrderQuantity','remainingOrderQuantityBeforeExit','rawPnlDollars','isPartialClose','partialFraction','exitReason','strategyName','timeframe','symbol']
        equal=[{k:r.get(k)for k in fields}for r in reports[0]['trades']]==[{k:r.get(k)for k in fields}for r in reports[1]['trades']]
        if not equal:failures.append([run,profile,'trade_execution_changed'])
        comparisons.append(dict(run=run,profile=profile,executionFields=fields,executionFieldsEqual=equal,rows=pair[0]['rows'],baseRecordedNet=pair[0]['reportedNet'],candidateRecordedNet=pair[1]['reportedNet'],candidateMinusBaseNet=pair[1]['reportedNet']-pair[0]['reportedNet'],baseOverchargedFees=pair[0]['recordedFees']-pair[0]['actualAllocatedFees'],candidateFeeError=pair[1]['recordedFees']-pair[1]['actualAllocatedFees']))
testResults=[]
for run in ['focused-tests-v1','focused-tests-base-v1']:
    root=OUT/run/'artifacts';stderr=(root/'stderr').read_text()
    testResults.append(dict(run=run,command=json.loads((root/'command.json').read_text()),summary=re.findall(r'^(?:Test Suites:|Tests:|Snapshots:).*$',stderr,re.M),failedCases=re.findall(r'^  ● (.+)$',stderr,re.M)))
testFailuresEqual=testResults[0]['failedCases']==testResults[1]['failedCases']
if not testFailuresEqual:failures.append('focused_test_failures_differ')
result=dict(passed=not failures,failures=failures,comparisons=comparisons,cases=cases,testResults=testResults,focusedTestFailuresEqual=testFailuresEqual,limits=['Native ordinary close rows only; window-end direct StateManager closure remains the unmodified base dependency.','Successful actual state mutations and exact recorded fee conservation are asserted; no live broker/provider evidence.'])
(OUT/'RECONCILIATION.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(dict(passed=result['passed'],failures=failures,comparisons=comparisons,focusedTestFailuresEqual=testFailuresEqual),indent=2))
