from pathlib import Path
import base64,hashlib,json,os,subprocess,sys
assert Path('/run/ogz-helper-isolation.json').is_file(), 'mandatory isolation absent'
r=Path(__file__).resolve().parent
payload=json.loads((r/'source.json').read_text())
outputs={}
for variant in ['base','candidate']:
    for name,data in payload['restoreBase'].items():Path(name).write_bytes(base64.b64decode(data))
    if variant=='candidate':
        for name,data in payload['candidate'].items():Path(name).write_bytes(base64.b64decode(data))
    expected=payload[variant+'Hashes']
    for name,digest in expected.items():assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,(variant,name)
    print('SOURCE_VERIFIED '+json.dumps({'variant':variant,'baseHead':payload['baseHead'],'files':len(expected),'manifestSha256':hashlib.sha256(json.dumps(expected,sort_keys=True,separators=(',',':')).encode()).hexdigest()}),flush=True)
    for name in payload['candidate']:
        if name.endswith('.js'):
            syntax=subprocess.run(['node','--check',name],capture_output=True,text=True)
            if syntax.returncode:
                print(syntax.stdout,end='');print(syntax.stderr,end='',file=sys.stderr);sys.exit(syntax.returncode)
    result=subprocess.run(['node',str(r/'behavior.cjs'),variant],capture_output=True,text=True)
    print('CHILD_BEGIN '+variant,flush=True);print(result.stdout,end='',flush=True);print(result.stderr,end='',file=sys.stderr,flush=True);print('CHILD_END '+json.dumps({'variant':variant,'exitCode':result.returncode}),flush=True)
    if result.returncode:sys.exit(result.returncode)
    line=next(line for line in result.stdout.splitlines() if line.startswith('NOWICK_RECEIPT='))
    outputs[variant]=json.loads(line[len('NOWICK_RECEIPT='):])
base=outputs['base'];candidate=outputs['candidate']
assert base['helperHashes']==candidate['helperHashes'],'unchanged detector/exit methods differ'
for a,b in zip(base['producerCases'],candidate['producerCases']):
    assert a['direction']==b['direction'] and a['formations']==b['formations'] and a['entryMode']==b['entryMode']
    assert a['selectedLevel']==b['selectedLevel']
    assert a['overrideLevels']==b['overrideLevels']
    assert a['signalDataWithoutTwin']==b['signalDataWithoutTwin']
    assert a['confidence']==b['confidence']
for a,b in zip(base['pipelineCases'],candidate['pipelineCases']):
    assert a['direction']==b['direction'] and a['formations']==b['formations']
    assert a['normalSizingMultiplier']==b['normalSizingMultiplier']
    assert len(b['handoffs'])==1
    for k in ['stopLossPercent','takeProfitPercent']:
        assert a['handoffs'][0]['plan']['exitContract'][k]==b['handoffs'][0]['plan']['exitContract'][k],k
    assert b['handoffs'][0]['plan']['requestedSizeUsd']==b['baseBudgetUsd']*b['normalSizingMultiplier']
    if a['formations']>1:assert a['handoffs'][0]['plan']['requestedSizeUsd']*2==b['handoffs'][0]['plan']['requestedSizeUsd']
print('COMPARISON='+json.dumps({'producerGeometryConfidenceAndSelectionUnchanged':True,'helperMethodHashesUnchanged':True,'ordinarySizingPreserved':True,'singleHandoffForEachCandidate':True,'sourceFilesVerifiedPerVariant':len(payload['baseHashes']),'scope':'synthetic candles and declared indicator/optional pattern inputs through actual producer, orchestrator, TradingLoop and entry planning; no order submission or fills'}),flush=True)
