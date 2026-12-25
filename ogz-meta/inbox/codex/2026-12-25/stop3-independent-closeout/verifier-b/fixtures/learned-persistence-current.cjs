 'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),cp=require('child_process');
require(path.join(process.cwd(),'test/helpers/require-isolation.cjs'))();
const {C,scope,wave,evaluate,seed,reload,UnifiedPatternMemory}=require('./learned-mechanism-current.cjs');
if(process.argv[2]==='reload'){
 const input=JSON.parse(fs.readFileSync(process.argv[3]));const m=new UnifiedPatternMemory();const evidence=m.getConfidence(input.features,input.scope,input.selection).stats.completedEvidence;
 assert.deepEqual(evidence,input.expected);console.log('RELOAD '+JSON.stringify(evidence));process.exit(0);
}
(async()=>{
 reload({enabled:true});const history=evaluate(wave(false),null).history,m=new UnifiedPatternMemory();const selected=evaluate(history,m,(memory,f,t)=>seed(memory,f,t,9,'long'));
 const input={features:selected.feature.features,scope:{...scope,featureSchema:selected.feature.featureSchema},selection:{sameDirectionOnly:true,sameStrategyOnly:false,direction:'long',strategy:'EMASMACrossover'},expected:selected.row.learningSnapshot.sizingQualification.evidence};
 const view=C.getSettingsView();const update=C.saveSettings({requestId:'fixture-persist',expectedRevision:view.configuration.settings,expectedSettingsHash:view.configuration.settingsHash,changes:{'patternMemory.persistToDisk':true}});assert(update.success,JSON.stringify(update));const saved=m.save();assert(saved.success&&!saved.skipped);
 const f=path.join(__dirname,'input.json');fs.writeFileSync(f,JSON.stringify(input));
 const child=cp.spawnSync(process.execPath,[__filename,'reload',f],{encoding:'utf8',maxBuffer:1024*1024});assert.equal(child.status,0,child.stderr+'\n'+child.stdout);assert(child.stdout.includes('RELOAD '));
 console.log('RESULT '+JSON.stringify({expected:input.expected,save:saved,childExit:child.status,reloaded:JSON.parse(child.stdout.split('\n').find(x=>x.startsWith('RELOAD ')).slice(7)),limit:'Explicit isolated save and cold read; scheduled persistence/crash windows not certified'}));process.exit(0);
})().catch(e=>{console.error(e.stack);process.exit(1)});
